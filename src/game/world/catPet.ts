// (item 1680, the owner's 「如果老闆出門有看到貓，記得摸一下貓。」, a shot of him out before the door, a stray cat at his feet that he walked
// past) The owner out of the door on his round to the stone lantern (guestbar/lanternRound) with one of the neighbourhood's cats out on the
// street's strip of earth (guestbar/strayCat) near enough: he goes over to it on his way, crouches beside it, strokes it from its head along
// its back a few times as it pushes its head up into his hand, gets up and goes on with what he was out for. Once a round at most; not while
// the shop's busy (the kitchen waiting on him); not one being fed, in the rain, up on the dumpster, playing, startled off at its trot.

/** how near (the world's metres, flat) the cat must be to him for him to go over to it: the strip before the door from the lantern's gravel,
 * a few steps (further, it's a walk out of his way, not on it) */
export const PET_NEAR = 2.6
/** how many seats taken has the shop busy (as staff/Boss's `busy`): he doesn't stop for a cat then */
export const PET_BUSY_SEATS = 3
/** (the street's units: the world's twice) where he crouches beside it along the strip: his feet this far from its middle (its head toward
 * him: 0.8 m of the world's, his belly 0.47 out from his feet, its head 0.2 out from its middle, 13 cm between; at catFeed's STAND_OFF, 0.66,
 * his hand stroking from his knee fell 0.55 m short of its head: tests/e2e/_pet1680.mjs outside git); how far from the door's way's edges that
 * must be (he isn't to crouch in the way in, with the shop open); how far along the strip from where he comes out onto it (the door's lane)
 * it must be for him to come out onto the strip clear of it (his belly 0.235 of these, its half 0.2) */
export const PET_STAND = 0.4, PET_DOOR_CLEAR = 0.25, PET_LANE_MIN = 0.55
/** how long it waits for him (s): he's not there by then (held up, called in), it goes on its way */
export const PET_WAIT_MOST = 14

/** whether he goes over to it now */
export function petWanted(s: {
  /** he's at the door or out past it (off the floor's level), on his round */
  out: boolean
  /** he's stroked one already this round */
  petted: boolean
  /** a cat out there that may be stroked just now (strayCat's) */
  catOk: boolean
  /** how far it is from him (the world's, flat) */
  dist: number
  /** the shop open, how many seats are taken, whether the kitchen's waiting on him (his fire held for him) */
  open: boolean
  seats: number
  held: boolean
  /** a cat's being fed (he's out to that one, or it's called) */
  feeding: boolean
}) {
  if (!s.out || s.petted || !s.catOk || s.feeding) return false
  if (s.open && (s.seats >= PET_BUSY_SEATS || s.held)) return false
  return s.dist <= PET_NEAR
}

/** which side of it he crouches (`k`: +1 its +x side, -1 its -x), along the strip at `x` (the street's): between it and where he comes out
 * onto the strip (`lane`: the door's lane, his way out of the door; on its far side he'd walk past it, by its nose), no further along than the
 * front's straight (`ends`), and out of the door's way unless no one's to come in or out (`wayOk`: the shop shut). None (null) if it's sat
 * too near the lane (he'd come out onto it), or that side won't do */
export function petSide(x: number, lane: number, door: readonly [number, number], ends: readonly [number, number], wayOk = false): 1 | -1 | null {
  if (Math.abs(x - lane) < PET_LANE_MIN) return null
  const k: 1 | -1 = lane > x ? 1 : -1, sx = x + k * PET_STAND
  if (sx < ends[0] || sx > ends[1]) return null
  return wayOk || sx < door[0] - PET_DOOR_CLEAR || sx > door[1] + PET_DOOR_CLEAR ? k : null
}

/** his beats beside it (s): crouched down, turned to it (a breath held over it first: `look`); his hand out to its head; STROKES strokes
 * along its back; his hand back to his knee; a moment there, looking at it; up again */
export const PET_BEAT = { look: 0.35, kneel: 0.55, reach: 0.4, stroke: 2.7, back: 0.35, linger: 0.5, rise: 0.55 }
export type PetBeat = keyof typeof PET_BEAT
export const PET_ORDER: readonly PetBeat[] = ['look', 'kneel', 'reach', 'stroke', 'back', 'linger', 'rise']
export const PET_STROKES = 3
export const petLen = () => PET_ORDER.reduce((a, b) => a + PET_BEAT[b], 0)
/** which beat `t` is in and how far through it (0..1); past the end, the last, through */
export function petBeat(t: number): { beat: PetBeat; k: number } {
  let at = 0
  for (const b of PET_ORDER) {
    if (t < at + PET_BEAT[b]) return { beat: b, k: Math.max(0, (t - at) / PET_BEAT[b]) }
    at += PET_BEAT[b]
  }
  return { beat: 'rise', k: 1 }
}
/** how far down he is (0 standing, 1 crouched): down through `kneel`, held, up through `rise` */
export function petCrouch(t: number) {
  const b = petBeat(t)
  if (b.beat === 'look') return 0
  if (b.beat === 'kneel') return b.k
  if (b.beat === 'rise') return 1 - b.k
  return 1
}
/** which stroke he's in (0..PET_STROKES-1) at `t`, -1 none; each begins at its head */
export function strokeOf(t: number) {
  const b = petBeat(t)
  return b.beat === 'stroke' ? Math.min(PET_STROKES - 1, Math.floor(b.k * PET_STROKES)) : -1
}
/** his hand along a stroke (`q` 0..1 through it): `along` 0 over its head to 1 between its shoulders, then lifted back to its head (`lift`
 * 0..1 of the way up and over); PET_ALONG of it along its fur */
export const PET_ALONG = 0.6
export function strokeHand(q: number) {
  if (q < PET_ALONG) { const u = q / PET_ALONG; return { along: u * u * (3 - 2 * u), lift: 0 } }
  const w = (q - PET_ALONG) / (1 - PET_ALONG)
  return { along: 1 - w * w * (3 - 2 * w), lift: Math.sin(Math.PI * w) }
}
