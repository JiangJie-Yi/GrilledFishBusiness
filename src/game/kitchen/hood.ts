// The hood over the hearth (item 1655, the owner's, 2026-12-13: 「點抽油煙管會打開並吸燻烤的煙，打開時會一直抖動」): its fan spun up as it's
// switched on and run down as it's switched off, and how the duct shakes while it runs: a fine fast buzz (its fan's blades, some 24 a second
// at full speed, slower as it spins up and down) over a slow sway on its ceiling mount, a jolt as the motor kicks in, a smaller one as it's cut.
// The duct's turned about its mount at the room's top by these (radians about the room's x and z): its hood, a metre and more under it, moves
// a few millimetres. Pure: the hood's own (shops/grill/decor/hearthLamp) runs them each frame by the scene's clock.

/** how long the fan takes to spin up from rest, and to run down to rest (s of the scene's clock: the game's) */
export const SPIN_UP_S = 0.6, SPIN_DOWN_S = 1.0
/** the fan's spin `dt` on (0 at rest .. 1 running), switched on or off: up and down at a steady rate (its look eased: spinLook) */
export function spinStep(spin: number, on: boolean, dt: number) {
  if (!(dt > 0)) return spin
  return on ? Math.min(1, spin + dt / SPIN_UP_S) : Math.max(0, spin - dt / SPIN_DOWN_S)
}
/** how much of its running it's at, as it sounds and shakes: slow to start, quick through the middle, easing into full speed; coasting down
 * the same way back */
export const spinLook = (spin: number) => spin * spin * (3 - 2 * spin)

/** the buzz's rate at full speed (a second), and at the start of its spin-up (its share of that: it rises with the spin) */
export const BUZZ_HZ = 24
const BUZZ_LOW = 0.3
/** the slow sway's rate (a second) */
export const SWAY_HZ = 0.85
/** how far it turns on its mount (radians): the buzz, the sway, the jolt as the motor kicks in (and as it's cut, this share of it) and how
 * fast that dies away (s) and rings (a second). At the hood's mouth, 1.13 m under the mount: the buzz up to some 4 mm, the sway 2.7, the
 * jolt 6.5. Seen: the grill's view has the hood some 0.2 px a millimetre (1440 x 860), so a shiver of a pixel or two there (the first try's
 * 1.5 mm buzz and 2.5 mm sway were under a pixel: nothing seen to shake); close by, a rattle */
export const BUZZ_TURN = 0.0034, SWAY_TURN = 0.0024, KICK_TURN = 0.0075, CUT_SHARE = 0.5, KICK_DIE_S = 0.14, KICK_HZ = 7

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

/** how it's turned on its mount just now (radians about the room's x and z), into `out`: the buzz (two rates a little apart beating against
 * each other, across and along, so it's no steady wobble) and the sway, as much as it's spun up; and the jolt, `kick` s after it was switched
 * (on: whole; `cut`, off: a share of it), dying away. At rest and long since switched: still */
export function shakeOf(out: { x: number; z: number }, ph: { buzz: number; sway: number }, spin: number, kick: number, cut = false) {
  const s = spinLook(spin)
  const b = ph.buzz, w = ph.sway
  let x = BUZZ_TURN * s * (0.62 * Math.sin(b) + 0.38 * Math.sin(1.73 * b + 1.1)) + SWAY_TURN * s * Math.sin(w)
  let z = BUZZ_TURN * s * (0.6 * Math.cos(1.31 * b + 0.4) + 0.4 * Math.sin(2.17 * b + 2.3)) + SWAY_TURN * s * 0.7 * Math.sin(0.83 * w + 1.7)
  if (kick >= 0 && kick < KICK_DIE_S * 8) {
    const k = KICK_TURN * (cut ? CUT_SHARE : 1) * Math.exp(-kick / KICK_DIE_S) * Math.sin(2 * Math.PI * KICK_HZ * kick)
    x += k
    z += k * 0.45
  }
  out.x = x
  out.z = z
  return out
}
