// (item 1407, the owner's 「這裡放掛勾，掛幾條抹布，都從這拿，有需要洗滌再從流理台洗完再拿回來晾乾」, a ring round the stock room's far end wall)
// The shop's cloths hang there in a row, each on its own peg: four for the bar, two for the floor. A floor server takes a dry one for the day,
// keeps it tucked in at their waist and wipes the bar with it. Once it's wiped so many places it's washed at the sink, wrung out, brought back and
// hung on its own peg to dry, a dry one taken instead; as the shop shuts, each washes theirs and hangs it up. A floor cloth goes with the
// sweeping things to a broken glass, and is hung up again wet. (Till then two hung on the sink cabinet's rail for the getting ready alone
// (items 1273, 1291), and the ones they cleared a place with came out of nowhere.) Pure: whose each is, how used and how wet, what a server's
// wants, the hand's beats at the pegs; GuestBar3D walks them there, dining/clothHooks draws the pegs.

export type ClothKind = 'table' | 'floor'
/** the pegs along the rack, each with a cloth of its own */
export const CLOTH_PEGS: readonly ClothKind[] = ['table', 'table', 'table', 'table', 'floor', 'floor']
/** a cloth (its place in the list is its peg): whose it is (a floor server's number; -1, on its peg), how many places it's wiped since it was
 * washed, the game's minute it's dry by */
export interface Cloth { kind: ClothKind; by: number; used: number; dryAt: number }
export const newCloths = (): Cloth[] => CLOTH_PEGS.map((kind) => ({ kind, by: -1, used: 0, dryAt: 0 }))

/** how long a wet one takes to dry on its peg (the game's minutes) */
export const DRY_MIN = 90
/** how many places one wipes before it's washed: with nothing else to do from the first, before another's wiped from the second */
export const CLOTH_DUE = 6, CLOTH_MUST = 14

/** which of a kind someone has; -1 none */
export function clothOf(list: readonly Cloth[], who: number, kind: ClothKind): number {
  for (let n = 0; n < list.length; n++) if (list[n].by === who && list[n].kind === kind) return n
  return -1
}
/** how wet one is at the game's minute `now`: 1 just washed, 0 dry */
export const clothWet = (c: Pick<Cloth, 'dryAt'>, now: number) => Math.min(1, Math.max(0, (c.dryAt - now) / DRY_MIN))
/** which of a kind is taken: one on its peg and dry, the least used of them, of those the one dry the longest (so they take turns); -1 none */
export function clothPick(list: readonly Cloth[], kind: ClothKind, now: number): number {
  let best = -1
  for (let n = 0; n < list.length; n++) {
    const c = list[n]
    if (c.kind !== kind || c.by >= 0 || c.dryAt > now) continue
    const b = best < 0 ? undefined : list[best]
    if (!b || c.used < b.used || (c.used === b.used && c.dryAt < b.dryAt)) best = n
  }
  return best
}
/** one of a kind taken whatever it's like: as clothPick, or with none dry the one nearest it (there's something spilt to wipe up either way; a server
 * with none can't clear a place without); -1 only with none there */
export function clothAny(list: readonly Cloth[], kind: ClothKind, now: number): number {
  let best = clothPick(list, kind, now)
  if (best >= 0) return best
  for (let n = 0; n < list.length; n++) if (list[n].kind === kind && list[n].by < 0 && (best < 0 || list[n].dryAt < list[best].dryAt)) best = n
  return best
}
/** one washed at the sink and wrung out: clean, and wet */
export function clothWashed(c: Cloth, now: number) { c.used = 0; c.dryAt = now + DRY_MIN }
/** the clock gone back since they were washed (a new game begun): none further from dry than one washed now */
export function clothsHeld(list: Cloth[], now: number) { for (const c of list) if (c.dryAt > now + DRY_MIN) c.dryAt = now + DRY_MIN }

/** what a floor server's wants: 'none', they haven't one; 'due', washed once they've nothing else to do; 'must', before they wipe another place */
export type ClothNeed = 'none' | 'due' | 'must'
export function clothNeed(list: readonly Cloth[], who: number): ClothNeed | undefined {
  const n = clothOf(list, who, 'table')
  if (n < 0) return 'none'
  return list[n].used >= CLOTH_MUST ? 'must' : list[n].used >= CLOTH_DUE ? 'due' : undefined
}

const ease = (k: number) => {
  const c = Math.min(1, Math.max(0, k))
  return c * c * (3 - 2 * c)
}

/** the hand at the cloth at their waist (s of the game's): to it, and back from it; it's drawn out, or tucked in, over the `grab` round the hand's being
 * there */
export const WAIST_BEAT = { to: 0.3, from: 0.32, grab: 0.1 }
export const WAIST_S = WAIST_BEAT.to + WAIST_BEAT.from
/** how far on its way to the waist the hand is `t` into it (the figure eases it) */
export const waistReach = (t: number) => Math.max(0, t < WAIST_BEAT.to ? t / WAIST_BEAT.to : 1 - (t - WAIST_BEAT.to) / WAIST_BEAT.from)
/** how far the cloth's gone over from the one to the other (out of the waist into the hand, or back) */
export const waistMoved = (t: number) => Math.min(1, Math.max(0, (t - WAIST_BEAT.to) / WAIST_BEAT.grab + 0.5))
/** a server's bar cloth as their hand has it: drawn out (or being drawn out), or tucked in; how long since that began */
export interface Rag { out: boolean; t: number }
/** the cloth wanted in hand, or tucked in: the hand sets out for the waist. Changing their mind on the way there, it turns back, the cloth left as it was;
 * on the way back, it sets out again from where it is; just as it's at the waist, once that's done (so neither the hand nor the cloth jumps) */
export function ragTurn(r: Rag, want: boolean) {
  if (want === r.out) return
  const { to, from, grab } = WAIST_BEAT, k = waistReach(r.t)
  if (r.t < to - grab / 2) r.t = to + from * (1 - k)
  else if (r.t >= to + grab / 2 && k <= 1 - grab / 2 / to) r.t = to * k
  else return
  r.out = want
}

/** washing one at the sink (s of the game's): rubbed under the tap, wrung out over the basin, and lifted out before them */
export const CLOTH_WASH = { rub: 2.5, wring: 0.85, lift: 0.36 }
export const CLOTH_WASH_S = CLOTH_WASH.rub + CLOTH_WASH.wring + CLOTH_WASH.lift
/** how far it's wrung up into a roll `t` into washing it: 0 open in the water, 1 tight between the hands */
export const clothRoll = (t: number) => ease((t - CLOTH_WASH.rub) / (CLOTH_WASH.wring * 0.45))
/** how far it's lifted out of there, coming open again as it goes */
export const clothLift = (t: number) => ease((t - CLOTH_WASH.rub - CLOTH_WASH.wring) / CLOTH_WASH.lift)

/** the right hand's beats at the pegs (s of the game's): out to the first one, a moment there (half way through it the cloth's hung up, or taken), over
 * to the next with one to hang and another to take, a moment there, and back to them */
export const HOOK_BEAT = { reach: 0.42, hold: 0.22, over: 0.34, back: 0.42 }
/** how long it all takes: one hung up, one taken, or the one and then the other */
export const hookLen = (hang: boolean, take: boolean) => HOOK_BEAT.reach + HOOK_BEAT.hold + (hang && take ? HOOK_BEAT.over + HOOK_BEAT.hold : 0) + HOOK_BEAT.back
/** where the hand is at the pegs: before them (0), at the first peg (1), at the second (2) or back to them (3), `k` of the way from the one to the other;
 * whether the one they brought is on its peg, and whether the one they take is off its */
export interface HookAt { from: 0 | 1 | 2; to: 1 | 2 | 3; k: number; hung: boolean; took: boolean }
export const newHookAt = (): HookAt => ({ from: 0, to: 1, k: 0, hung: false, took: false })
export function hookAt(t: number, hang: boolean, take: boolean, out: HookAt): HookAt {
  const { reach, hold, over, back } = HOOK_BEAT, two = hang && take, next = reach + hold + over
  out.hung = hang && t >= reach + hold / 2
  out.took = take && t >= (two ? next : reach) + hold / 2
  if (t < reach + hold) { out.from = 0; out.to = 1; out.k = ease(t / reach) }
  else if (two && t < next + hold) { out.from = 1; out.to = 2; out.k = ease((t - reach - hold) / over) }
  else { out.from = two ? 2 : 1; out.to = 3; out.k = ease((t - (two ? next : reach) - hold) / back) }
  return out
}
