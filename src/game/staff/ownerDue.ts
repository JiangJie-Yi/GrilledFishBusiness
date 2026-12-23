/**
 * (item 1843) The owner wanted off his fire by one of the floor's jobs (the washing up, the charcoal, his rice, out to the stone lantern): off in the middle of
 * what he was at, what he'd in his tongs went on by itself through the air, and they hung there where he'd stood. So the job asks for him, and he's off once his
 * hands are empty: what's in them where it goes, what's done off the fire, his tongs down on their rest (tongsRest). No longer than `most` for all of it: the
 * job doesn't wait on a fire that's one after another done; what's done after `off` of it stays on, unless it's late (`LEFT.late`).
 * While he's out nothing goes on the fire, and what's done waits on it for him, drawn up out of the heat (`outOfHeat`: a cook's way with what can't come off yet),
 * till it's all but burnt (`LEFT.most`): that one comes off by itself, as they all did, so no more of it's burnt than was. It stays drawn up till he's taken it.
 * Pure: shops/grill/bar's OWNER_DUE keeps it, staff/Boss says when his hands are empty.
 */
export type OwnerDue<J> = {
  /** the job that's asked for him, when it did last and since when (ms, the shop's frames' clock) */
  by: J | null
  askedAt: number
  since: number
  /** his hands are empty (his own frame's) */
  clear: boolean
}
export const newDue = <J>(): OwnerDue<J> => ({ by: null, askedAt: -1e9, since: 0, clear: true })
/** (ms) `kept`: a job that's not asked for him again for so long wants him no more; `off`: how long he goes on taking what's done off the fire, asked for; `most`:
 * he's off after that whatever he's at */
export const DUE = { kept: 700, off: 8000, most: 12000 }

/** whether one of them's asking for him just now */
export const isDue = <J>(d: OwnerDue<J>, now: number) => d.by !== null && now - d.askedAt < DUE.kept
/** ... and has been for so long that what's done is left on the fire */
export const dueLong = <J>(d: OwnerDue<J>, now: number) => isDue(d, now) && now - d.since > DUE.off
/** asked by the job `by` each time round while it wants him, nothing else in its way: true, he's off on it now. (Another's asked for him first: not yet) */
export function readyFor<J>(d: OwnerDue<J>, by: J, now: number) {
  if (d.by !== by || !isDue(d, now)) {
    if (isDue(d, now)) return false
    d.by = by
    d.since = now
  }
  d.askedAt = now
  if (!d.clear && now - d.since <= DUE.most) return false
  d.by = null
  return true
}

/** a frame on, the job `by` still asking for him between two askings of its own (the lantern's round has its look every 400 ms of the wall's clock, at x2 800 of this
 * one: past `kept`, he'd have had his tongs down and taken them up again before the next, and never been off) */
export const stillDue = <J>(d: OwnerDue<J>, by: J, now: number) => { if (d.by === by && isDue(d, now)) d.askedAt = now }

/** how far through its grilling (1: done, 2.2: burnt) what's done is taken off yet by him, asked for so long that he's about to be off (`late`: as good till then as one
 * just done, Roasting's tasteOf); and how far on it's left for him while he's out (`most`: a little dry by then. At the one figure for both, what was just short of
 * it as he went was off by itself a moment after, through the air) */
export const LEFT = { late: 1.6, most: 2 }
/** whether what's done, `r` of the way through, comes off the fire now: with him there (or none of his business), at once; him asked for all that while (`long`),
 * what's late; and with him `gone`, by itself before it's burnt */
export const comesOff = (r: number, gone: boolean, long = false) => r >= (gone ? LEFT.most : long ? LEFT.late : 0)
/** whether what's `r` of the way through is drawn up out of the heat for him (`was`: it has been): with him out (`left`) as soon as it's done, and from then on till
 * it's off the fire. (Were it only while he's out, all of it would go on at its whole pace the moment he's back, he taking one after another: the last of six burnt) */
export const outOfHeat = (r: number, left: boolean, was: boolean) => was || (left && r >= 1)
/** how much of its pace it goes on cooking at so (`up`): only just. (At the whole of it what grills in 11 s was late six seconds after it was done; the washing up
 * has him out for half a minute and more) */
export const LEFT_PACE = 0.1
export const leftPace = (up: boolean) => (up ? LEFT_PACE : 1)
/** how far through it he takes it off: as the cook likes it (`pull`), or drawn up, as it is: done, and hardly getting any further */
export const takenFrom = (pull: number, up: boolean) => (up ? 1 : pull)
