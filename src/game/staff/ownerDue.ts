/**
 * (item 1843) The owner wanted off his fire by one of the floor's jobs (the washing up, the charcoal, his rice, out to the stone lantern): off in the middle of
 * what he was at, what he'd in his tongs went on by itself through the air, and they hung there where he'd stood. So the job asks for him, and he's off once his
 * hands are empty: what's in them where it goes, what's done off the fire, his tongs down on their rest (tongsRest). No longer than `most` for all of it: the
 * job doesn't wait on a fire that's one after another done; what's done after `off` of it stays on, unless it's late (`LEFT.late`).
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

/** how far through its grilling (1: done, 2.2: burnt) what's done is taken off yet by him, asked for so long that he's about to be off (`late`: as good till then as one
 * just done, Roasting's tasteOf) */
export const LEFT = { late: 1.6 }
/** whether what's done, `r` of the way through, comes off the fire now: at once; him asked for all that while (`long`), what's late */
export const comesOff = (r: number, long = false) => r >= (long ? LEFT.late : 0)
