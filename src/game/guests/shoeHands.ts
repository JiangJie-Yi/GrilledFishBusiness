/**
 * (item 1502) A customer's hands at the genkan's shoe cupboard, over to their cubby and back: kept out in front of its doors' faces as they turn
 * there on the spot.
 *
 * Stood at their cubby (item 1463's stand: as near its handle as their figure, turned to it, is clear of it), their round middle is so near its
 * doors that a hand hanging at their side, turned toward them, is in them: as they came up to it and turned to its handle, and as they turned
 * away from it to go back (item 1496), the hand on its side went 1 to 6 cm into the cubbies and their doors (the hand's swing as they stepped
 * round on the spot took it further). There's no room for a hand between their middle and the doors (their belly some 0.19 out from their middle
 * line there, the doors 0.28 to 0.31, a mitten 0.11 across; the room's measures), so a hand that would go into them goes round their middle
 * instead, at its height and as far out from it as it was, to where it's just clear of them; on the side of them it was on, as it can't get to
 * the other side but through them: turning away from the cupboard, the hand on its side stays by it as they turn, and comes back to their side
 * as they step off. Turned the other way round it would be the other hand: from facing its handle to their way back, whichever way they turn,
 * one hand comes round to the doors.
 *
 * Its doors' faces run only as far as the cupboard's ends. One stood at a cubby at an end of it (its door swinging open toward that end, they
 * stand out past it) has the hand on that side hanging beside the cupboard's end, further in than the line of its faces, clear of it (9 cm):
 * kept before that line as if it ran on, it was sent round in front of them, where the door swung open into it. Beside an end it's left; come
 * into the cupboard from beside its end (turning), it's kept beside it, as in through the end's side it'd go.
 *
 * Round their middle, never across it, though (its middle line, from one hand's side to the other's). Turned to their handle with the doors
 * coming round from the side a hand was drawn in on (squeezing past them on their way over, it's before their belly), the hand kept just before
 * them went round in front of them with them, over to the other side: left there before the door they opened, the door swung into it (4.6 cm);
 * turned further round, it was at their other hip, their arms crossed as the other went over to the handle, or that one, the one for the handle,
 * cut back in through their belly to get to it. Where it would go across, and, before them, where it's going is across the doors from it (its
 * side of the way in the other one: round on its own side, it'd be held there), it's pushed straight back off them instead, and goes on to
 * where it's going along them, pressing on its own belly if it must: no nearer their middle line than the doors leave room for (0.24 to 0.27 of
 * a figure's 0.31 out at their side; the hand on the door's handle already comes as near).
 *
 * Pure: across (x, z) in the body's frame; the way into the doors across (a unit) and how far along it a hand's middle may be.
 */

/** a point across, in the body's frame (x across, z ahead): a hand's middle */
export type Across = { x: number; z: number }

/** which side of the body's middle line `h` is, along the way into the doors (`ux`, `uz`): +1 toward (-uz, ux), -1 the other */
export const sideOf = (h: Across, ux: number, uz: number) => (h.z * ux - h.x * uz >= 0 ? 1 : -1)

/**
 * A hand's middle `h` kept no further along the way into the doors (`ux`, `uz`, a unit across) than `most`: if it's further, turned round the
 * body's middle line, as far out from it as it is, to where it's just that far along, on the side `side` (+1 toward (-uz, ux), -1 the other; 0:
 * the side it's on). Returns the side it was turned to, or 0: clear as it was, or nowhere round at that far out is (the body itself up against
 * them; left as it was).
 */
export function roundOff(h: Across, ux: number, uz: number, most: number, side = 0): number {
  if (h.x * ux + h.z * uz <= most) return 0
  const r = Math.hypot(h.x, h.z)
  if (!(r > 1e-9) || most <= -r) return 0
  const s = side > 0 ? 1 : side < 0 ? -1 : sideOf(h, ux, uz)
  const c = most / r, sn = Math.sqrt(Math.max(0, 1 - c * c))
  h.x = r * (c * ux - s * sn * uz)
  h.z = r * (c * uz + s * sn * ux)
  return s
}

/** how far a box about a hand's middle reaches along the way `n` (a unit: nx, ny, nz, the body's frame), the hand turned `tilt` about its own
 * x: `m` its lowest x, y, z and its highest, the hand's own frame. A mitten's side 6.7 to 7.6 cm, its front 6 cm, its corner 9 cm across; tipped
 * as it holds a handle, its foot and back come forward too */
export function boxReach(m: readonly number[], nx: number, ny: number, nz: number, tilt = 0) {
  const c = Math.cos(tilt), s = Math.sin(tilt), hy = ny * c + nz * s, hz = nz * c - ny * s
  return (nx >= 0 ? m[3] * nx : m[0] * nx) + (hy >= 0 ? m[4] * hy : m[1] * hy) + (hz >= 0 ? m[5] * hz : m[2] * hz)
}

/** how far one steps back from the doors as they turn away from them, from `stand` out from them: out to where a hand hanging at their side,
 * swung round, is clear of them (`reach` out from their middle line, mitten and all, and `clear`); none if they're that far out already, `most`
 * at the most (one stood further out from them than that for a deep bow isn't drawn back) */
export const stepBack = (stand: number, reach: number, clear: number, most: number) => Math.min(most, Math.max(0, reach + clear - stand))

/** which way one faces turning away from the doors to go back (radians, as Math.atan2(x, z)): toward where they go back to (`hx`, `hz`) from
 * where their step back (`by` along the way out of the doors, `ox`, `oz`, a unit) takes them from where they stood (`sx`, `sz`); their way on
 * (`on`) if that's nowhere, or more back into the doors than along them (item 1501: going out, stopped for their shoes on their way to the door a
 * centimetre or two out from their stand by the door, stepped back past it: they turned back to the doors, shuffled up to them and turned again) */
export function backFace(sx: number, sz: number, hx: number, hz: number, ox: number, oz: number, by: number, on: number) {
  const dx = hx - (sx + ox * by), dz = hz - (sz + oz * by)
  return Math.hypot(dx, dz) > 1e-3 && -(dx * ox + dz * oz) <= Math.abs(dx * oz - dz * ox) ? Math.atan2(dx, dz) : on
}

/**
 * Where a hand's middle `h` is to the cupboard's front from above, for offFront: before its doors' faces (no further in than `most` along the
 * way in, `ux`, `uz`), or across them (0); further in than that beside one of its ends, past `lo` (-1) or past `hi` (+1) along (-uz, ux) (its
 * mitten's reach across taken off them).
 */
export function endOf(h: Across, ux: number, uz: number, most: number, lo: number, hi: number) {
  if (h.x * ux + h.z * uz <= most) return 0
  const s = h.z * ux - h.x * uz
  return s <= lo ? -1 : s >= hi ? 1 : 0
}

/**
 * A hand's middle `h` kept out of the cupboard from above: further in than `most` along the way in (`ux`, `uz`) and across between `lo` and
 * `hi` (along (-uz, ux), its mitten's reach across taken off its ends) is in it; anywhere else is clear of it. In it: round their middle
 * (roundOff) to just before its doors' faces, on the side `side`; or, where it was beside one of its ends (`end`, endOf's), round to just past
 * that end, still beside it, the way it came (before its faces if it can't get there). Not round across their middle line (x 0), though, nor,
 * before them (z over 0: where the doors swing out), round on its side where it's going (`toward`: the side of the way in that's on, sideOf's;
 * 0 not said) is on the other: pushed straight back off the doors' faces instead (along the way in), just before them. (Behind them it's left
 * round its side: turned away from the doors, it's out of their way there, and back at their side as they step off, not pressed into them.)
 * Returns as roundOff, or 2: pushed straight back.
 */
export function offFront(h: Across, ux: number, uz: number, most: number, lo: number, hi: number, side = 0, end = 0, toward = 0): number {
  const s = h.z * ux - h.x * uz, d = h.x * ux + h.z * uz - most
  if (d <= 0 || s <= lo || s >= hi) return 0
  const x = h.x, z = h.z
  const back = () => { h.x = x - d * ux; h.z = z - d * uz; return 2 }
  const by = end > 0 ? roundOff(h, uz, -ux, -hi, 1) : end < 0 ? roundOff(h, -uz, ux, lo, -1) : 0
  if (by && x * h.x >= 0) return by
  h.x = x; h.z = z
  if (toward && z > 0 && toward !== (side || sideOf(h, ux, uz))) return back()
  const round = roundOff(h, ux, uz, most, side)
  return round && x * h.x < 0 ? back() : round
}

/** a hand's middle `h`, eased from where it was (`was`) toward where it's going (`to`) along a straight line, kept at least as far out from the
 * body's middle line as the nearer of the two: round the body, not in through it (a hand coming back from round their back cut in through their
 * belly on the straight) */
export function keepOut(h: Across, was: Across, to: Across) {
  const want = Math.min(Math.hypot(was.x, was.z), Math.hypot(to.x, to.z)), r = Math.hypot(h.x, h.z)
  if (r >= want || !(r > 1e-9)) return
  h.x *= want / r
  h.z *= want / r
}
