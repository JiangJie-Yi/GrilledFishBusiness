// (items 1404, 1456) The owner setting off on a way of his (home, out to a cat, to the shrine, up to his bath): his first steps, and his turn to
// his way. The frame his way's worked out in can be a slow one, and the next was taken in full: he went 13 cm in it (item 1404), and turned
// as much as 34 degrees, the view through his eyes swung 30 cm (item 1456). And through his eyes, as he set off he turned at the most anyone in
// the shop turns (6 rad/s, item 242) from the first frame, while he went on along his way at his full pace, his back to it: the view swung 7 cm
// a frame for a third to half a second, as much as walking moves it in three. Pure: staff/Boss walks him.

/** (item 1404) the first steps of a way of his (his frame's measure), taken as if no frame of them were longer than at 30 frames a second (s) */
export const FIRST = { steps: 0.2, dt: 1 / 30 }
/** (items 1404, 1456) how long a frame of `dt` s is to him `d` along his way (his frame's measure): to his step and his turn alike */
export const firstDt = (d: number, dt: number) => (d < FIRST.steps ? Math.min(dt, FIRST.dt) : dt)

/**
 * (item 1456) Through his own eyes (view 0), on his way (to it, to his cook table at its end, the plate in his hands to its point on ahead; his
 * futon in his arms aside, turned as its way's worked out for), he turns as one does who's to look where he goes: no faster than `turn` (rad/s;
 * the player's own A and D turn him at 2.4), up to that from still over `rise` (s), and he doesn't go on along his way with his back to it: at
 * his full pace while it's no more than `near` (rad) off the way he faces, slowed to `least` of it as it comes to `far` off. Where his way is,
 * for that and to turn to: the point on it `lead` on ahead of him (his frame's measure), so he's turning into a bend as he comes to it, round
 * it as soon as he would have been at the most anyone turns
 */
export const OWN_EYES = { turn: 3.5, rise: 0.25, near: Math.PI / 4, far: (3 * Math.PI) / 4, least: 0.15, lead: 0.2 }

/** (item 1456) how much of his pace he goes at through his own eyes, his way `off` (rad, either way round) from where he faces */
export function ownPace(off: number) {
  const a = Math.abs(Math.atan2(Math.sin(off), Math.cos(off)))
  const u = Math.min(1, Math.max(0, (a - OWN_EYES.near) / (OWN_EYES.far - OWN_EYES.near)))
  return 1 - (1 - OWN_EYES.least) * u * u * (3 - 2 * u)
}

/**
 * (item 1456) a turn of his through his own eyes: `turn` (rad, as worked out for a frame of `dt` s) held to no faster than OWN_EYES.turn, and to
 * no faster than he was turning that way the frame before (`spin`, rad/s) and what he picks up in `dt`; turning the other way, from still.
 * Turning faster than that already (set off as he was turned to something at his place, at the most anyone turns), let down to it at the same
 * rate, not at a stroke. Slowing to where he's to face is as it comes (the last of a turn eases into place as anyone's does)
 */
export function ownTurn(turn: number, spin: number, dt: number) {
  if (!(dt > 0)) return 0
  const up = (OWN_EYES.turn / OWN_EYES.rise) * dt
  const most = (was: number) => Math.min(Math.max(OWN_EYES.turn, was - up), was + up)
  const hi = most(Math.max(spin, 0)), lo = -most(Math.max(-spin, 0))
  return Math.max(lo * dt, Math.min(hi * dt, turn))
}

/**
 * (item 1456) how fast he turned (rad/s) over a frame of `dt` s, from facing `was` to facing `now`, for his turns through his own eyes next frame
 * to carry on from (ownTurn's `spin`): no faster than anyone turns (`most`, staff/commuteWalk's TURN_RATE; a little over, for the sums, as it).
 * Faster than that he was put round at a stroke (sat down at his till, set down where he was carried to), not turning: still
 */
export function spinOf(was: number, now: number, dt: number, most: number) {
  if (!(dt > 0) || !Number.isFinite(was) || !Number.isFinite(now)) return 0
  const w = Math.atan2(Math.sin(now - was), Math.cos(now - was)) / dt
  return Math.abs(w) > most * 1.05 ? 0 : Math.max(-most, Math.min(most, w))
}

/**
 * (item 1843) Off on a way of theirs by the figure that walks the floor for them (the owner's out to the stone lantern, to the sink, to the charcoal and home
 * from them, out on the floor; a cook's for the plates, lending the floor a hand): turned to it first, and on along it as they come round to it, picking up
 * their pace. They were at their full pace from the first frame whichever way it lay, and it lies behind the owner at his fire: he went off 60 to 80 cm
 * backward, a cook after plates as much as 110. Over the first `over` of their way (m, the world's), less and less of it: stood still with their way `far`
 * round from where they face (rad) or more, at their pace with it `near` or less; and from `slow` of it up to all of it over the first `up`. With their way
 * right behind them it takes them 0.28 s more, stood turning 0.2 of it. (Item 1848: a second of it (`most`) and they're off all the same, should anything keep them from coming round)
 */
export const TURN_FIRST = { over: 0.5, near: Math.PI / 4, far: (3 * Math.PI) / 4, slow: 0.5, up: 0.25, most: 1 }

/**
 * (item 1848) What the floor's staff are stood at as they set off with nothing in their hands but their tray, empty (GuestBar3D's phases): their own place, the sink, the racks, the takeaway stand.
 * From these they turn to their way first as well. Not off the bar (a step back from it, turning as they go: pivotDir), nor in the stock room's lane (one body wide: turnClear), nor with anything to
 * carry, nor on from one way to the next: those are as they were. They'd been off at their full pace whichever way it lay, some 120 times a night: 20 cm backward each time on average, from the
 * takeaway stand 93 and as much as 120. (Item 1850: and from the bins with what they've cleared, scraped off, on their tray: two sharp turns to the sink, 60 to 80 cm of it backward, some 20 times a night)
 */
export const STANDS_FREE: ReadonlySet<string> = new Set(['idle', 'drop', 'wash', 'handwash', 'unloadPut', 'standPut', 'hand', 'skPut', 'toss'])
/**
 * (item 1848) and off from right up to something (the sink, a rack, the takeaway stand, the till: all of those but their own place), a half step off along their way as they turn, `pace` of theirs at
 * the least to begin with, eased out by `by` (m, the world's): turned on the spot, the tray hugged to them came round through the sink's cabinet, 8 cm in for 0.13 s
 */
export const HALF_STEP = { by: 0.15, pace: 0.8 }
/** (item 1848) and the stock keeper's chore he comes home from empty-handed, from up against a wall: the water's paper cups (guestbar/stocker). Not from a toilet's new roll: turned on the spot in its stall
 * his hand went through the bowl beside him, 23 cm; out of there backward, turning as he goes, as he was */
export const HOME_FREE: ReadonlySet<string> = new Set(['cups'])
/** (item 1848) still turning to it first, `s` seconds after setting off and `gone` along their way (m, the world's) */
export const stillTurning = (s: number, gone: number) => gone < TURN_FIRST.over && s <= TURN_FIRST.most
/** (item 1848) dev, window.__setsOff.on = false: the floor's staff and the stock keeper as they were, only the owner and a cook lent to the floor turning first (to measure one beside the other) */
export const SETS_OFF = { on: true }

/** (item 1843) how much of their pace they go at, `gone` along their way (m, the world's) with it `off` (rad, either way round) from where they face;
 * `ramped`, their walk picks up its pace from still by itself (guestbar/walking's rampedAlong): only their turn to come first; `stepOff` (item 1848), a half step off first (HALF_STEP) */
export function setOffPace(off: number, gone: number, ramped = false, stepOff = false) {
  if (gone >= TURN_FIRST.over) return 1
  const smooth = (x: number) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u) }
  const a = Math.abs(Math.atan2(Math.sin(off), Math.cos(off)))
  const round = smooth((TURN_FIRST.far - a) / (TURN_FIRST.far - TURN_FIRST.near)), on = smooth(gone / TURN_FIRST.over)
  const pace = (round + (1 - round) * on) * (ramped ? 1 : TURN_FIRST.slow + (1 - TURN_FIRST.slow) * Math.min(1, Math.max(0, gone) / TURN_FIRST.up))
  return stepOff ? Math.max(pace, HALF_STEP.pace * (1 - smooth(gone / HALF_STEP.by))) : pace
}
