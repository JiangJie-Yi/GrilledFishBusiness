// (items 1273, 1291, the owner's 「抹布都從紅框這個區域拿」 and 「在擦桌子時，不必拿餐墊紙」) The floor's servers' cloths hang folded over the
// rail on the sink cabinet's end, one each, over the dish towel there. In the getting ready a server comes up to it, reaches out and takes
// theirs off, wipes the bar with it alone in hand, and brings it back and hangs it up again before the new papers are taken out. Pure: the
// beats at the rail, where the hand is in them, whether the cloth's on the rail; GuestBar3D says where the rail is and draws it all

/** how many cloths hang on the rail: one for each of the floor's servers (one at each of the bar's two gates) */
export const CLOTH_SLOTS = 2
/** the beats at the rail (s of the game's): the hand out to the cloth, a moment there as it's taken hold of (or let go of), the hand back
 * before them */
export const CLOTH_BEAT = { reach: 0.42, hold: 0.22, back: 0.4 }
/** how long taking the cloth off the rail (or hanging it up) takes */
export const CLOTH_S = CLOTH_BEAT.reach + CLOTH_BEAT.hold + CLOTH_BEAT.back
/** which of the rail's cloths a floor server takes: the first along from the end they stand at that's still on it and no one else is taking
 * (`busy`); -1 none. Hung back up where it was taken from (no function made for it: asked as they come up to the rail) */
export function clothPick(busy: (slot: number) => boolean): number {
  for (let k = 0; k < CLOTH_SLOTS; k++) if (!busy(k)) return k
  return -1
}
const ease = (k: number) => {
  const c = Math.min(1, Math.max(0, k))
  return c * c * (3 - 2 * c)
}
/** how far out to the rail the hand is `t` into taking the cloth off or hanging it up: 0 before them, 1 at the cloth on the rail; eased in
 * and out */
export function clothReach(t: number): number {
  const { reach, hold, back } = CLOTH_BEAT
  if (t <= reach) return ease(t / reach)
  if (t <= reach + hold) return 1
  return 1 - ease((t - reach - hold) / back)
}
/** whether the cloth's hanging on the rail `t` into taking it off (till it's taken hold of, half way through the moment at the rail) or
 * into hanging it up (from its being let go of, at the same moment) */
export function clothOnRail(t: number, hanging: boolean): boolean {
  const at = CLOTH_BEAT.reach + CLOTH_BEAT.hold / 2
  return hanging ? t >= at : t < at
}
