// The menus (item 1964, the owner's 「元寶往左移，然後增加一疊menu，總共12份」): twelve of them in a pile at the till's corner by the gate, as many fewer there as are out along the bar.
// One's taken off the top by a server with nothing else to do, as a customer sits down who doesn't order by their phone (the card at their place), and laid before them (「拿」); opened,
// gone down with a finger, what they'd like called out, shut and put away in the drawer under their place (「看」, item 1966's); and once they're done with it fetched, by whoever's free
// again, back onto the pile (「還」), or kept there for the next one to sit down, who takes it out themself. None for them in a while: the card then, as anyone's. Pure (BDD `menus`):
// guestbar/barMenus has where each of them is as it goes, GuestBar3D the servers' ways.
import { isChild, kindOf } from '@/data/guests'

/** how many there are in all */
export const MENUS = 12
/** where one is: on the pile, in a server's hands, open before a customer, in the drawer at their place; (item 1961) in both their hands, had out of that again to pass the time with */
export type MenuAt = 'pile' | 'staff' | 'open' | 'drawer' | 'hand'
/** one of them: which; where; how high on the pile (the later put back the higher); the place it's at or meant for (-1: none); the server with it, or on their way for it (-1: none);
 * when it was laid before a customer (the bar's clock, s), and whether what they'd like's been called out since */
export type Menu = { readonly n: number; at: MenuAt; up: number; seat: number; by: number; t0: number; told: boolean }
export const newMenus = (): Menu[] => Array.from({ length: MENUS }, (_, n) => ({ n, at: 'pile', up: n, seat: -1, by: -1, t0: 0, told: false }))

/** those on the pile, from its foot up */
export const onPile = (all: readonly Menu[]) => all.filter((m) => m.at === 'pile').sort((a, b) => a.up - b.up)
/** 「拿」: the top one off it into server `by`'s hands for place `seat`; none left, null */
export function takeMenu(all: readonly Menu[], by: number, seat: number): Menu | null {
  const m = onPile(all).at(-1)
  if (!m) return null
  m.at = 'staff'; m.by = by; m.seat = seat; m.told = false
  return m
}
/** laid before the customer at its place; or out of the drawer there again, for the next one to sit down */
export function layMenu(m: Menu, now: number) { m.at = 'open'; m.by = -1; m.t0 = now; m.told = false }
/** 「看」: the one before a customer, or in their drawer */
export const menuAt = (all: readonly Menu[], seat: number) => all.find((m) => m.seat === seat && (m.at === 'open' || m.at === 'drawer')) ?? null
/** done with, into the drawer */
export function stowMenu(m: Menu) { m.at = 'drawer'; m.told = true }
/** (item 1961) whether there's one in the drawer at `seat` for whoever's sat there to have out again (or they have it): no server on their way for it */
export const menuKept = (all: readonly Menu[], seat: number) => all.some((m) => m.seat === seat && (m.at === 'hand' || (m.at === 'drawer' && m.by < 0)))
/** (item 1961) taken out of the drawer at `seat` in their hands (`has`), or back in it */
export function menuHeld(all: readonly Menu[], seat: number, has: boolean) {
  for (const m of all) if (m.seat === seat && m.at === (has ? 'drawer' : 'hand')) { m.at = has ? 'hand' : 'drawer'; m.by = -1; return }
}
/** out of the drawer into server `by`'s hands */
export function fetchMenu(m: Menu, by: number) { m.at = 'staff'; m.by = by; m.seat = -1 }
/** 「還」: back onto the pile, on top of it */
export function returnMenu(all: readonly Menu[], m: Menu) {
  m.up = Math.max(-1, ...all.filter((x) => x.at === 'pile').map((x) => x.up)) + 1
  m.at = 'pile'; m.seat = -1; m.by = -1; m.told = false
}
/** those lying in drawers with no one on their way for them and nobody sat there (`free`), to be fetched: from the place nearest `near` along the bar on; at most `most` */
export function menusDue(all: readonly Menu[], near: number, most: number, free: (seat: number) => boolean = () => true): Menu[] {
  return all.filter((m) => m.at === 'drawer' && m.by < 0 && free(m.seat)).sort((a, b) => Math.abs(a.seat - near) - Math.abs(b.seat - near)).slice(0, most)
}
/** a server with nothing else to do goes round for them once so many are away from the pile: a trip for one alone isn't worth it, and it's as good left for the next at its place */
export const FETCH_FROM = 3, FETCH_MOST = 4

/** whether one who's just sat down wants one: they've what they'd like to call out (no card to it), they're grown up, whoever they're with hasn't one, and the shop's taking orders yet */
export const wantsMenu = (c: { id: number; phone: boolean; mateHas: boolean; last: boolean }) => !c.phone && !c.mateHas && !c.last && !isChild(c.id)
/** (the bar's clock, s) sat down: so long for a server to be off for one; with one on their way, so long for it to come; then they do without */
export const MENU_ASK = 5, MENU_WAIT = 26
/** what one who does without does: their phone to the card there, those who've one about them; the old and the monk call it out, as ever */
const NO_PHONE = new Set(['grandpa', 'grandma', 'ama', 'monk'])
export const cardInstead = (id: number) => !isChild(id) && !NO_PHONE.has(kindOf(id).kind)

/**
 * One with it before them, `t` s in (the bar's clock): the cover lifted and laid over to the right (`cover`, 0 shut .. 1 flat), their finger down the pages (`finger`: across the open
 * two from the left, down from the head, 0 .. 1; null: not on it), what they'd like called out at `told`, the cover back over it; the drawer pulled out (`out`, 0 .. 1), the menu up off
 * the bar, back over its edge and down into that (`stow`, 0 .. 1), and the drawer pushed home
 */
export const READ = { lift: [0.7, 1.7], read: [1.9, 9.6], told: 9.9, shut: [10.4, 11.3], pull: [11.5, 12.1], stow: [12.2, 13.7], push: [13.9, 14.4], over: 14.7 } as const
/** and one out of the drawer again for the next to sit there: so long before it's before them (`t` below 0: the drawer out, the menu up out of it and onto the bar, the drawer home) */
export const TAKE_OUT = 3.7
const TAKES = { pull: [-3.4, -2.8], stow: [-2.7, -1.25], push: [-1.05, -0.5] } as const
/** what the hand's at: the cover; a page, the finger on it; the drawer's pull; the menu on its way in or out of that; null, nothing of it */
export type MenuBeat = { cover: number; finger: readonly [number, number] | null; hand: 'cover' | 'page' | 'pull' | 'menu' | null; stow: number; out: number }
/** sooner over, their food on its way to them: from wherever they are in it, what they'd like told and the cover shut */
export const hurried = (t: number) => (t >= READ.shut[0] ? 0 : READ.shut[0] - Math.max(t, 0))
const ss = (x: number, a: number, b: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
/** where the finger stops, and for how much of the reading it's got to each: down the right page (it's bound on the right, so that's the first), over, down the left, and back to what
 * they'll have */
const STOPS: readonly (readonly [number, number, number])[] = [[0.62, 0.24, 0], [0.62, 0.47, 0.2], [0.62, 0.7, 0.36], [0.12, 0.26, 0.52], [0.12, 0.44, 0.68], [0.12, 0.62, 0.84], [0.62, 0.3, 1]]
export function menuBeat(t: number): MenuBeat {
  const k = (t - READ.read[0]) / (READ.read[1] - READ.read[0])
  let finger: [number, number] | null = null
  if (k >= 0 && k <= 1) {
    let i = 0
    while (i < STOPS.length - 2 && k > STOPS[i + 1][2]) i++
    const a = STOPS[i], b = STOPS[i + 1], e = ss((k - a[2]) / (b[2] - a[2]), 0.55, 1)
    finger = [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e]
  }
  const B = t < 0 ? TAKES : READ, out = ss(t, B.pull[0], B.pull[1]) * (1 - ss(t, B.push[0], B.push[1])), gone = ss(t, B.stow[0], B.stow[1])
  const atDrawer = t >= B.pull[0] - 0.35 && t < B.push[1] + 0.2 ? (t >= B.stow[0] - 0.08 && t < B.stow[1] + 0.05 ? 'menu' : 'pull') : null
  if (t < 0) return { cover: 0, finger: null, hand: atDrawer, stow: 1 - gone, out }
  const cover = ss(t, READ.lift[0], READ.lift[1]) * (1 - ss(t, READ.shut[0], READ.shut[1]))
  const hand = atDrawer ?? (t >= READ.lift[0] - 0.35 && t < READ.shut[1] + 0.1 ? (t < READ.read[0] || t > READ.read[1] ? 'cover' : 'page') : null)
  return { cover, finger, hand, stow: gone, out }
}
