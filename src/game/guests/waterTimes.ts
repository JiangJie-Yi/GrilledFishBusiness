// (items 1717, 1777) A customer's cup of water at the dispenser, its times (s, the game's clock): kept here so the errand's beats
// (game/guests/waterErrand) and the bar that walks them (shops/grill/guestbar/service re-exports them) read the same ones.

/** turning from the taps with the cup, to take it back to their seat */
export const WATER_TURN = 0.5
/** how long the cup takes to fill under its tap, and to drink it there */
export const WATER_FILL = 2.2, WATER_DRINK = 2.8
/** (item 1777) the dispenser dry: how long its tap's pressed for nothing (each press and the let-go after it, WATER_DRY_PRESS, twice), when the
 * cup's given up on (a look up at the bottle between), and when they turn from it */
export const WATER_DRY_PRESS = 0.65, WATER_DRY_TRY = 1.3, WATER_DRY_PUT = 2.2, WATER_DRY_GO = 2.8
