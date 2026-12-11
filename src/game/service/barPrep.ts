// (item 1237, the owner's 「這邊需要注意一下，外場在整理的時候是店一結束外場會把桌檯上的餐桌紙都收光，等到要開業時才會擦過一遍再全部鋪上。」)
// Which place along the bar a floor server sees to next as the shop shuts and in the getting ready. Each server had their own half of the
// bar's places, and in the getting ready each place in turn was wiped and a new paper laid on it at once, one after another, as if the papers
// were being swapped; the one who got in first stood idle with their half done while the other, in late, laid theirs after the doors had
// opened. Now the floor's servers work off one list together: whoever's free takes the nearest place still to do that no one else is on.
// As the shop shuts, every place's paper is taken up (the bar bare overnight, not wiped then); in the getting ready, the bar's wiped all
// along first (a paper still down taken up before it's wiped), and only then is a new paper laid at each place, each one only once it's been
// wiped. Pure: GuestBar3D says where the places are from the one choosing and which the others are on.

/** the bar as a server sees it, choosing where to go next */
export interface BarRound {
  /** how many places there are along the bar */
  seats: number
  /** the places whose paper's been taken up (the bar bare there) */
  away: ReadonlySet<number>
  /** the places wiped in this getting ready */
  wiped: ReadonlySet<number>
  /** whether another server's on their way to a place or at it now */
  claimed: (seat: number) => boolean
  /** how far a place is from the one choosing (the way they'd go: the places on their own stretch of the bar the nearer) */
  far: (seat: number) => number
}
/** what's to be done at a place in the getting ready: wiped (its paper taken up first if one's still down), or a new paper laid */
export interface PrepJob { seat: number; lay: boolean }

/** which places are wanted: their paper still down; not wiped yet; wiped and still bare */
const DOWN = 0, UNWIPED = 1, TO_LAY = 2
/** the nearest of the places wanted, no one else on it; -1 none (no function made for it: asked each frame a server stands free) */
function nearest(r: BarRound, want: typeof DOWN | typeof UNWIPED | typeof TO_LAY) {
  let best = -1, bd = Infinity
  for (let s = 0; s < r.seats; s++) {
    const ok = want === DOWN ? !r.away.has(s) : want === UNWIPED ? !r.wiped.has(s) : r.wiped.has(s) && r.away.has(s)
    if (!ok || r.claimed(s)) continue
    const d = r.far(s)
    if (d < bd) { bd = d; best = s }
  }
  return best
}

/** as the shop shuts: the nearest place whose paper's still down, no one else on it; -1 none left */
export function closeJob(r: BarRound): number {
  return nearest(r, DOWN)
}

/**
 * In the getting ready: the nearest place not wiped yet, no one else on it; with every place wiped or someone on it, the nearest wiped
 * place still bare, no one else on it, for its new paper. Written into `out` (none made: it's asked each frame a server stands free); false
 * when there's nothing left for them to do
 */
export function prepJob(r: BarRound, out: PrepJob): boolean {
  let seat = nearest(r, UNWIPED), lay = false
  if (seat < 0) { seat = nearest(r, TO_LAY); lay = true }
  if (seat < 0) return false
  out.seat = seat
  out.lay = lay
  return true
}

/**
 * (item 1291, the owner's 「在擦桌子時，不必拿餐墊紙」) In the getting ready the bar's wiped with the cloth alone in hand, and only then are the new papers
 * taken out at their place to lay them (item 1216 had the papers on their left hand all through the wiping). With the cloth: the nearest place not
 * wiped yet, no one else on it; -1 none
 */
export function wipeJob(r: BarRound): number {
  return nearest(r, UNWIPED)
}
/** (item 1291) with the papers in hand: the nearest place wiped and still bare, no one else on it; -1 none (one not wiped yet isn't laid) */
export function layJob(r: BarRound): number {
  return nearest(r, TO_LAY)
}
/** (item 1407) how many places still to wipe are worth a trip for a cloth of their own with another server wiping already: of fewer, the other's done
 * before they're back with it */
export const CLOTH_WORTH = 3
/**
 * (items 1291, 1407, the owner's 「這裡放掛勾，掛幾條抹布，都從這拿」) What a floor server at their place sets off to do in the getting ready: 'wipe', out to the
 * bar with the cloth at their waist (`has`); 'cloth', to the stock room's pegs for one first (`can`: the way there free just now); 'papers', the new papers
 * taken out to lay at the places wiped; null, nothing for them yet. `wiping`: another of the floor's at the wiping
 */
export function prepStart(r: BarRound, has: boolean, can: boolean, wiping: boolean): 'wipe' | 'cloth' | 'papers' | null {
  let left = 0
  for (let s = 0; s < r.seats; s++) if (!r.wiped.has(s) && !r.claimed(s)) left++
  if (left && has) return 'wipe'
  if (left && can && (!wiping || left >= CLOTH_WORTH)) return 'cloth'
  if (nearest(r, TO_LAY) >= 0) return 'papers'
  return left && can ? 'cloth' : null
}

/** (item 1238) how long a place's stretch of the aisle takes to sweep (s of the game's) */
export const TIDY_S = 2.6
/**
 * (item 1238, the owner's 「閉店時，有人物在店內時，應該要找事做。」: the bar ready, the floor's servers stood at their places till the doors
 * opened, seven seconds and more) the getting ready's last: the floor swept along behind the stools, a place's stretch of the aisle at a
 * time, off one list as the bar is: the nearest place whose stretch isn't swept yet, no one else on it; -1 none left
 */
export function sweepJob(r: BarRound, swept: ReadonlySet<number>): number {
  // (no function made for it: asked each frame a server stands free)
  let best = -1, bd = Infinity
  for (let s = 0; s < r.seats; s++) {
    if (swept.has(s) || r.claimed(s)) continue
    const d = r.far(s)
    if (d < bd) { bd = d; best = s }
  }
  return best
}

/** how many new papers are still to be laid this getting ready: a place is ready once it's been wiped and has its new one. (Item 1406) `but`: the
 * places left out for now, someone sat at them (the owner's companion before the shop opens: they're done once she's gone up) */
export function papersToLay(r: Pick<BarRound, 'seats' | 'away' | 'wiped'>, but?: (seat: number) => boolean) {
  let n = 0
  for (let s = 0; s < r.seats; s++) if ((!r.wiped.has(s) || r.away.has(s)) && !but?.(s)) n++
  return n
}

/** whether the bar's ready for the day: every place wiped and its new paper laid (but those left out for now: papersToLay) */
export const barReady = (r: Pick<BarRound, 'seats' | 'away' | 'wiped'>, but?: (seat: number) => boolean) => papersToLay(r, but) === 0
