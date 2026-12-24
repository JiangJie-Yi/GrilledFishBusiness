// (item 1744, the owner's 「其他客人看到看到貓咪有機率會去嚕貓」, a shot of a customer stood by a calico out on the gravel before the shop
// at night) A customer on their way in from the street, or out to it, passing one of the neighbourhood's cats out on the strip of earth
// before the shop (guestbar/strayCat's CAT_PET.ok: on its feet or sat, not fed, in the rain, playing, up on the dumpster, startled off)
// may go over to it, crouch beside it and stroke it a few times (game/world/catPet's beats, the owner's), then go on the way they were going.
// Not one in a huff, nor anyone hurried out at closing; not one called in off the waiting bench, nor anyone coming in while others wait for
// a seat (they'd hold up the way in); one at a time (the owner too: not while he's out to it); a few a night, going out likelier than coming
// in (they've the time then).

/** how near the cat must be to them as they pass (the world's units, flat: twice the street's; the owner's PET_NEAR 2.6), coming in and going
 * out: their way crosses the strip before the door, and a cat out there to be stroked with the shop open is clear of the door's way, past
 * its far end on the side away from the dumpster, 3 of these from their way at the nearest, the strip running on 9 more. Going out they've
 * the time to walk along it to one a little further (4 s or so each way); coming in, only one near their way (a night's play, item 1744's
 * probe: a cat out there to be stroked 27 s of the night, mostly walking through) */
export const GUEST_PET_NEAR = { enter: 5.5, leave: 9 } as const
/** how likely one who may goes over to it: on the way out (fed, paid, in no hurry) and on the way in (a seat waiting for them); high, as a
 * cat that may be stroked is out front so little of the night */
export const GUEST_PET_P = { leave: 0.85, enter: 0.5 } as const
/** the most stroked by customers a night, and a cat's visit (it's had enough then: on its way) */
export const GUEST_PET_NIGHT_MOST = 5, GUEST_PET_VISIT_MOST = 2
/** how long after one's done before another goes over to it (s, the game's clock): not one after another in a line */
export const GUEST_PET_GAP_S = 20
/** (the world's units) where they crouch beside it: their feet this far from its middle, toward their way (the owner's 0.8: a customer's
 * round body bows lower over it) */
export const GUEST_PET_STAND = 0.7

export type GuestPetAsk = {
  /** on their way in from the street, or out to it */
  way: 'enter' | 'leave'
  /** leaving in a huff (waited too long, never served) */
  angry: boolean
  /** hurried out at closing (SHOP.hurry), or with their rain things in hand (an umbrella, a raincoat: it's raining or was) */
  hurry: boolean
  /** called in off the waiting bench, or others sat waiting there for a seat just now */
  queue: boolean
  /** a cat out there that may be stroked just now (strayCat's CAT_PET.ok) */
  catOk: boolean
  /** it may be stroked only by someone stood in the door's way (strayCat's CAT_PET.guestOk without CAT_PET.ok: sat or stopped by the door,
   * item 1744b): then not while anyone's waiting to come in or on their way to the door */
  inWay: boolean
  /** someone's on their way to it or at it already (the owner, another customer) */
  taken: boolean
  /** how far it is from them (the world's, flat) */
  dist: number
  /** how many customers have stroked a cat tonight, and this one on its visit */
  night: number
  visit: number
  /** how long since the last customer was done with one (s, the game's clock) */
  since: number
  /** their own draw, 0..1 (once, as they first see it) */
  roll: number
}

/** whether they may go over to it now, the draw aside (everything that rules it out) */
export function guestMayPet(a: Omit<GuestPetAsk, 'roll'>) {
  if (a.angry || a.hurry || !a.catOk || a.taken) return false
  if ((a.way === 'enter' || a.inWay) && a.queue) return false
  if (a.night >= GUEST_PET_NIGHT_MOST || a.visit >= GUEST_PET_VISIT_MOST || a.since < GUEST_PET_GAP_S) return false
  return a.dist <= GUEST_PET_NEAR[a.way]
}

/** whether they go over to it now: they may, and their draw says so */
export function guestPetWanted(a: GuestPetAsk) {
  return guestMayPet(a) && a.roll < GUEST_PET_P[a.way]
}
