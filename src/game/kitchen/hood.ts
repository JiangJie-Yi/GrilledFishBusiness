// The hood over the hearth (item 1655, the owner's, 2026-12-13: 「點抽油煙管會打開並吸燻烤的煙，打開時會一直抖動」): its fan spun up as it's
// switched on and run down as it's switched off, and how the duct shakes while it runs: a fine fast buzz (its fan's blades, some 24 a second
// at full speed, slower as it spins up and down) over a slow sway on its ceiling mount, a jolt as the motor kicks in, a smaller one as it's cut.
// The duct's turned about its mount at the room's top by these (radians about the room's x and z): its hood, a metre and more under it, moves
// a few millimetres. Pure: the hood's own (shops/grill/decor/hearthLamp) runs them each frame by the scene's clock.
// (Item 1881, the owner's, 2026-12-24: 「要點自然微彎，開機時的抖動感需更真實」: it was turned stiff, all of it, about its mount, a buzz that was
// there at once and never changed. It's a thin flexible duct hung from the ceiling, its motor over it: switched on, a lurch and a held
// breath, the motor's low growl, and the shake starts at the ceiling's joint and runs down the duct ring by ring to the hood; through the
// middle of its spin-up the duct's own rate is met and it swings widest, then it settles to a fine tremble; every ten seconds or so the
// belly of it sings along for a moment and knocks; cut, it coasts down through that rate again and the hood swings twice and hangs still.
// How far each part of it is off its place is worked out here (hoodBend: a table down the duct); the hood's own moves its points by it.)

/** how long the switch is pressed before the fan turns: a lurch, then nothing (s: the relay closed, the motor taking hold) */
export const LURCH_S = 0.24
/** how long the fan takes to spin up from rest, and to run down to rest (s of the scene's clock: the game's) */
export const SPIN_UP_S = 2.4, SPIN_DOWN_S = 2.6
/** the fan's spin `dt` on (0 at rest .. 1 running), switched on or off `kick` s ago: held through the lurch, then up and down at a steady
 * rate (its look eased: spinLook) */
export function spinStep(spin: number, on: boolean, dt: number, kick = 99) {
  if (!(dt > 0) || (on && kick < LURCH_S)) return spin
  return on ? Math.min(1, spin + dt / SPIN_UP_S) : Math.max(0, spin - dt / SPIN_DOWN_S)
}
/** how much of its running it's at, as it sounds and shakes: slow to start, quick through the middle, easing into full speed; coasting down
 * the same way back */
export const spinLook = (spin: number) => spin * spin * (3 - 2 * spin)

/** the buzz's rate at full speed (a second), and at the start of its spin-up (its share of that: it rises with the spin) */
export const BUZZ_HZ = 24
const BUZZ_LOW = 0.2
/** the slow sway's rate (a second) */
export const SWAY_HZ = 0.85
/** how fast its buzz runs at a spin (a second) */
export const buzzHz = (spin: number) => BUZZ_HZ * (BUZZ_LOW + (1 - BUZZ_LOW) * spinLook(spin))

/** the buzz's and the sway's phases, run on by `dt` at a spin (radians; the buzz's rate rises and falls with the spin, so its phase is run
 * on, not worked out from the time: worked out from the time, its rate changing would jump it) */
export function shakePhases(ph: { buzz: number; sway: number }, spin: number, dt: number) {
  if (!(dt > 0)) return ph
  ph.buzz = (ph.buzz + 2 * Math.PI * buzzHz(spin) * dt) % (2 * Math.PI * 1000)
  ph.sway = (ph.sway + 2 * Math.PI * SWAY_HZ * dt) % (2 * Math.PI * 1000)
  return ph
}

/** how far things move (the room's metres): the tremble it settles to and the slow sway under it, at the hood; how much wider it swings
 * where the spin meets the duct's own rate (RING_AT, RING_WIDE of the spin), up and (a share of it) coasting down; the lurch as it's switched,
 * and up (its hood plucked up); the last swings once it's stopped. In the grill's view a pixel's some 5 mm: the tremble's just seen, the
 * spin-up plainly */
export const TREMBLE = 0.0034, SWAY = 0.0022, RING = 0.014, RING_DOWN = 0.6, LURCH = 0.009, PLUCK = 0.004, SWING = 0.011
const RING_AT = 0.4, RING_WIDE = 0.17
/** how long the shake takes from the ceiling's joint down to the hood (s), and how much of a turn behind the joint the hood is */
export const TRAVEL_S = 0.55
const LAG = 2.4
/** the lurch's dying away (s) and ringing (a second); the last swings' (their rate, their dying away, over by SWING_S) */
const LURCH_DIE = 0.13, LURCH_HZ = 6.5, SWING_HZ = 1.05, SWING_DIE = 1.2
export const SWING_S = 2.4

/** the belly's rattle at full speed: one in every RATTLE_EVERY seconds, somewhere in it (never the same place two running), RATTLE_S long,
 * this much wider at its height (the room's metres), as its knock's heard (rattleKnock) */
export const RATTLE_EVERY = 11, RATTLE_S = 1.0, RATTLE = 0.007
const rattleAt = (k: number) => { const h = Math.sin(k * 12.9898 + 4.1) * 43758.5453; return k * RATTLE_EVERY + 3 + (h - Math.floor(h)) * (RATTLE_EVERY - 5) }
/** how much of a rattle there is `run` seconds after it came up to speed (0 none .. 1 its height) */
export function rattle(run: number) {
  if (!(run > 0)) return 0
  const u = (run - rattleAt(Math.floor(run / RATTLE_EVERY))) / RATTLE_S
  return u > 0 && u < 1 ? Math.sin(Math.PI * u) ** 2 : 0
}
/** whether its knock falls between two moments of its running (the rattle's height, once each) */
export function rattleKnock(from: number, to: number) {
  if (!(to > from) || to <= 0) return false
  const at = rattleAt(Math.floor(to / RATTLE_EVERY)) + RATTLE_S / 2
  return at > from && at <= to
}

/** how the hood's doing just now: its phases, its spin, how long since it was switched (and whether that was off), how long it's been up to
 * speed (`run`), how long since it came to rest (`rest`; 99: long since) */
export type HoodNow = { buzz: number; sway: number; spin: number; kick: number; cut: boolean; run: number; rest: number }
/** the places down it: BENDS + 1, from the mount (0) to the hood's mouth (1); the collar, under which the hood's stiff */
export const BENDS = 24, COLLAR = 0.77
const ease = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t) }

/** whether anything of it moves */
export const hoodStirs = (n: HoodNow) => n.spin > 0 || n.kick < LURCH_DIE * 8 || n.rest < SWING_S

/** how far `h` down it (0 the mount .. 1 the mouth) is off its place across (`side` 0 the room's x, 1 its z) */
function offAt(h: number, side: 0 | 1, n: HoodNow, sing: number) {
  const s = spinLook(n.spin), b = n.buzz, w = n.sway, up = !n.cut
  // (the shake got down as far as this yet: from the joint on, switched on; coasting down it's all of it already)
  const here = up ? ease((n.kick - LURCH_S - TRAVEL_S * h) / 0.22) : 1
  const ring = RING * (up ? 1 : RING_DOWN) * (n.spin > 0 ? Math.exp(-(((n.spin - RING_AT) / RING_WIDE) ** 2)) : 0)
  const lag = LAG * h, belly = Math.sin(Math.PI * Math.min(1, h * 1.12) ** 0.9), hang = h ** 1.3
  const a = side ? 1.31 : 1, c = side ? 2.3 : 0
  // (its foot: the hood hung on it, swung; its belly: the duct between, the wave seen running down it)
  const tremble = TREMBLE * s * (0.55 * hang * Math.sin(a * b - lag + c) + 0.6 * belly * Math.sin(1.73 * a * b - 1.7 * lag + 1.1 + c))
  const wide = ring * (0.72 * hang * Math.sin(0.5 * a * b - lag + c) + 0.5 * belly * Math.sin(a * b - 1.6 * lag + 0.6 + c))
  let x = here * (tremble + wide + SWAY * s * hang * Math.sin((side ? 0.83 : 1) * w + (side ? 1.7 : 0)))
  x += RATTLE * sing * (0.85 * belly * Math.sin(1.4 * a * b + c) + 0.2 * hang * Math.sin(b + c))
  // (the lurch as it's switched on, a share of it as it's cut; the last swings)
  if (n.kick < LURCH_DIE * 8) x += (side ? 0.45 : 1) * LURCH * (up ? 1 : 0.4) * hang * Math.exp(-n.kick / LURCH_DIE) * Math.sin(2 * Math.PI * LURCH_HZ * n.kick)
  if (n.rest < SWING_S) x += (side ? 0.4 : 1) * SWING * hang * Math.exp(-n.rest / SWING_DIE) * (1 - n.rest / SWING_S) * Math.sin(2 * Math.PI * SWING_HZ * n.rest)
  return x
}

/** how far each place down it is off its own just now, into `out` (BENDS + 1 pairs: the room's x and z, metres); under the collar the hood's
 * one stiff piece, turned as the duct's foot is. Returns how far the hood's plucked up */
export function hoodBend(out: Float32Array, n: HoodNow): number {
  if (!hoodStirs(n)) { out.fill(0); return 0 }
  const sing = n.spin >= 1 ? rattle(n.run) : 0
  const d = 1 / BENDS
  for (let side = 0 as 0 | 1; side < 2; side++) {
    const foot = offAt(COLLAR, side as 0 | 1, n, sing), lean = (foot - offAt(COLLAR - d, side as 0 | 1, n, sing)) / d
    for (let k = 0; k <= BENDS; k++) {
      const h = k * d
      out[k * 2 + side] = h <= COLLAR ? offAt(h, side as 0 | 1, n, sing) : foot + lean * (h - COLLAR)
    }
  }
  return n.cut || n.kick > 0.3 ? 0 : PLUCK * Math.sin(Math.PI * n.kick / 0.3) ** 2
}
