// The shop's raw rice (item 1952, the owner's 「把原本的保溫桶改成白米桶，旁邊除了有米袋也有米桶，米袋都倒進去保存，烹飪時會挖米桶的米」): bought by the 5 kg sack, a sack stands
// sewn up on the mat beside the bin till the bin's low, then it's cut open and poured in, and a pot's rice is measured out of the bin. The stock's one number (economy's 'Onigiri':
// portions, some gone as each bowl or ball is sold), so what's in the bin is what's neither in a sack nor out of it already (cooking, or cooked and waiting): it drops as a pot's rice
// is measured out, and not a second time as those bowls are sold. Pure rules: the shop's own are kitchen/riceStore's, drawn by dining/riceBin and riceSacks.
// Item 2021, the owner's 「米袋要這樣放(圖1)，然後可以通過觸發來打開米袋，米有不同種類可以選購」: the sacks are of seven rices (game/kitchen/riceKinds), some 2 kg, some 10; those sewn up lie
// stacked at the back, as many as two opened ones stand at the front, their necks rolled down, and it's out of an opened one that the bin's filled; a 10 kg one's more than there's room for, and what's
// left in it stands there till the next time. What a game from before then kept is all of the shop's plain rice, and reads the same.
import { RICE_PLAIN, isRice, type RiceId } from '@/data/rice'
import { RICE_FULL } from './rice'
import { blend, isPlain, pure, readMix, sackHolds, tidy, type RiceMix } from './riceKinds'

/** a 5 kg sack: about 33 合, sixty portions (economy's PACK); a portion's 0.55 合 */
export const RICE_SACK = 60
export const GO_EACH = 0.55
/** what the bin holds (44 合: its window's full); how many sacks there's room for by it, any more of them in the warming counter's cupboard */
export const BIN_MOST = 80
export const SACKS_MOST = 2
/** (item 2021) how many lie sewn up at the back of the mat (the owner's picture: three, one on the others); how many opened ones stand before them; how many sewn ones there's room for in
 * all, the cupboard's with them */
export const LYING_MOST = 3
export const OPEN_MOST = 2
export const SEWN_MOST = 6
/** down to a pot's worth, the next sack's opened */
export const BIN_LOW = RICE_FULL
/** the most rice the shop keeps (seven sacks' worth); ordered once there's less than four sacks' worth, the bin's with it, so there's a full one by the bin when it's low
 * (was: ordered at less than a pot, a sack brought as the last of the one before was scooped, nothing by the bin to pour into it. Item 2021: two sacks' worth, three at most, till then:
 * one lay there as a rule, and there was no room for another rice beside the plain one) */
export const RICE_CAP = 7 * RICE_SACK
export const RICE_KEPT = 4 * RICE_SACK

/** a sack that's been opened: which rice, how much is left in it (portions) */
export type OpenSack = { kind: RiceId; left: number }
/** the sacks still sewn up, by the bin or in the cupboard, as of when the stock was this much. (Item 2021) What's as it always was is left unsaid: which rice each of them is (none said:
 * the plain one), those opened, the one of them the player's said to use next, and how much of what's in the bin is which */
export type RiceHeld = { sacks: number; stock: number; sewn?: readonly RiceId[]; open?: readonly OpenSack[]; chosen?: number; mix?: RiceMix }

// (asked every frame: nothing made anew for it)
const ALL_PLAIN: (readonly RiceId[])[] = [], NONE_OPEN: readonly OpenSack[] = []
export const sewnIn = (h: RiceHeld): readonly RiceId[] => h.sewn ?? (ALL_PLAIN[h.sacks] ??= Array.from({ length: h.sacks }, () => RICE_PLAIN))
export const openIn = (h: RiceHeld): readonly OpenSack[] => h.open ?? NONE_OPEN
const andSewn = (n: number, id: RiceId) => n + sackHolds(id), andLeft = (n: number, s: OpenSack) => n + s.left
const sewnHold = (sewn: readonly RiceId[]) => sewn.reduce(andSewn, 0)
const openHold = (open: readonly OpenSack[]) => open.reduce(andLeft, 0)
/** put together, what's as it always was left unsaid */
function heldOf(stock: number, sewn: readonly RiceId[], open: readonly OpenSack[] = [], mix?: RiceMix, chosen?: number): RiceHeld {
  const h: RiceHeld = { sacks: sewn.length, stock }
  if (sewn.some((id) => id !== RICE_PLAIN)) h.sewn = sewn
  if (open.length) h.open = open
  if (chosen !== undefined && chosen >= 0 && chosen < open.length) h.chosen = chosen
  if (mix && !isPlain(mix)) h.mix = mix
  return h
}

/** portions as 合, as it's said */
export const goOf = (portions: number) => Math.round(Math.max(0, portions) * GO_EACH)

/** the sacks there are of `stock` portions, `out` of them out of the bin already (cooking, cooked): as many as are whole */
export const sacksOf = (stock: number, out: number) => Math.max(0, Math.floor((stock - out) / RICE_SACK))

/** the most the stock goes down by at once as customers order: more than that, it's hours gone by at a stroke */
const ORDERED_AT_ONCE = 12
/** the sacks now, from what there was (`was`: null, a game from before there was a bin, or a new one): one more for each delivered (the stock up by a sack's worth, give or take what's
 * been sold since); and with nobody there to have poured one as the bin ran out (a night gone by at a stroke), as many as are left whole. Otherwise a sack's rice is only ever in the
 * bin once somebody's poured it. A portion's off the stock as it's ordered and out of the cooker only as it's filled: with the bin empty, a few ordered and not cooked yet are owed
 * out of the next sack, stood there sewn up till it's poured (it went into the bin by itself at the first order of the first day, and so did the one brought then).
 * (Item 2021: a sack whose rice is known comes by sacksCame, the stock and it together: one that's only seen by the stock's going up is the plain one. What was poured with nobody there: the
 * opened ones first, then those sewn up) */
export function heldNow(was: RiceHeld | null, stock: number, out: number): RiceHeld {
  if (!was) return { sacks: sacksOf(stock, out), stock }
  const came = Math.max(0, Math.floor((stock - was.stock + RICE_SACK / 2) / RICE_SACK))
  const sewn = [...sewnIn(was), ...Array.from({ length: came }, () => RICE_PLAIN)], open = openIn(was).map((s) => ({ ...s }))
  let bin = stock - out - sewnHold(sewn) - openHold(open), mix = was.mix, chosen = was.chosen
  if (bin < -(was.stock - stock > ORDERED_AT_ONCE ? 0 : RICE_FULL)) {
    while (bin < 0 && (open.length || sewn.length)) {
      if (!open.length) { const kind = sewn.pop()!; open.push({ kind, left: sackHolds(kind) }) }
      const i = Math.min(chosen ?? 0, open.length - 1), s = open[i], n = Math.min(s.left, BIN_MOST - bin)
      mix = blend(mix, bin, pure(s.kind), n)
      s.left = tidy(s.left - n)
      bin += n
      if (s.left < CRUMBS) { open.splice(i, 1); chosen = undefined }
    }
  }
  return heldOf(stock, sewn, open, mix, chosen)
}
/** less than this left in a sack (portions: some forty grams), it's empty: shaken out with the rest */
export const CRUMBS = 0.5
/** no more than this over what there's room for (portions), it's all shaken in, the bin a little heaped: nobody carries a cupful back in its sack */
const HEAPED = 4

/** (item 2021) sacks brought in, each of its own rice: sewn up, the stock that much more */
export const sacksCame = (h: RiceHeld, kinds: readonly RiceId[]): RiceHeld => heldOf(tidy(h.stock + sewnHold(kinds)), [...sewnIn(h), ...kinds], openIn(h), h.mix, h.chosen)
/** (item 2021) the `i`th of those sewn up opened and stood at the front (null: there are two there already, or there's no such sack). Nothing's in the bin by it, nor gone */
export function opened(h: RiceHeld, i: number): RiceHeld | null {
  const sewn = sewnIn(h), open = openIn(h), kind = sewn[i]
  if (!kind || open.length >= OPEN_MOST) return null
  return heldOf(h.stock, sewn.filter((_, k) => k !== i), [...open, { kind, left: sackHolds(kind) }], h.mix, h.chosen)
}
/** which of the `by` lying there whoever's about to fill the bin opens (-1: none): the top one of the rice that's bought in as a rule, so what the player's got in for a night of its own is
 * theirs to open; else the top one */
export function nextSewn(h: RiceHeld, by: number, usual: RiceId = RICE_PLAIN): number {
  const n = Math.min(by, h.sacks), i = sewnIn(h).slice(0, n).lastIndexOf(usual)
  return i >= 0 ? i : n - 1
}
/** which of the opened ones the bin's filled out of next (-1: none's open): the one the player's said, else the one that's been open longest */
export const nextOpen = (h: RiceHeld) => (openIn(h).length ? Math.min(h.chosen ?? 0, openIn(h).length - 1) : -1)
/** (item 2021) the player's word: this one next */
export const asNext = (h: RiceHeld, i: number): RiceHeld => heldOf(h.stock, sewnIn(h), openIn(h), h.mix, i)

/** how many of the `sacks` lie on the mat by the bin, `was` of the `before` till now (`was` less than 0: not known). (Item 2021) Those that come in are in the stock room till somebody's carried them
 * over (`onMore`; guestbar/sackRound): they'd dropped onto it out of the air. None left there to pour, and nobody to bring any (`bare`, by `bareFor`): there they are after all */
export function onMat(was: number, before: number, sacks: number, bare: boolean, most = SACKS_MOST): number {
  const left = was < 0 ? most : Math.max(0, was - Math.max(0, before - sacks))
  return Math.min(sacks, left === 0 && bare ? most : left)
}
/** (item 2021) one carried over and laid on those there */
export const onMore = (was: number, sacks: number, most = SACKS_MOST) => Math.min(sacks, most, was + 1)
/** (item 2021) how long the bin may be wanting a sack with none by it and nobody bringing one (s of the game) till they're there after all: not at all with the shop open (till the stock keeper (`keeper`: there tonight) has had time to come with one); a little as the evening's
 * got ready; else there's most of the day for it */
export const bareFor = (open: boolean, minute: number, keeper = false) => (open ? (keeper ? BARE.keeper : 0) : minute >= BARE.ready && minute < BARE.opens ? BARE.short : BARE.long)
const BARE = { ready: 15.5 * 60, opens: 16.5 * 60, short: 10, long: 120, keeper: 45 } as const

/** what's in the bin (portions); with the next sack being poured in, `ran` of it (0..1) so far, `n` portions of it in all */
export const inBin = (h: RiceHeld, out: number) => inBinPouring(h, out, 0, 0)
export const inBinPouring = (h: RiceHeld, out: number, ran: number, n = pourOf(h, out)) => Math.max(0, tidy(rawBin(h, out) + ran * n))
/** the same, less what's owed out of it (ordered and not cooked yet, the bin empty) */
const rawBin = (h: RiceHeld, out: number) => h.stock - sewnHold(sewnIn(h)) - openHold(openIn(h)) - out
/** how much of the next sack goes in: all that's left in it, or as much as there's room for (none opened: of the top one, once it is) */
export function pourOf(h: RiceHeld, out: number): number {
  const i = nextOpen(h), left = i >= 0 ? openIn(h)[i].left : h.sacks ? sackHolds(sewnIn(h)[h.sacks - 1]) : 0
  const room = Math.max(0, tidy(BIN_MOST - Math.max(0, rawBin(h, out))))
  return left <= room + HEAPED ? left : room
}
/** how far up its window that is (0..1) */
export const binLevel = (portions: number) => Math.min(1, Math.max(0, portions / BIN_MOST))
/** the bin down to this, the next sack's poured in: a pot's worth; (item 2021) one the player's said to use, as soon as all of it goes in */
export const poursAt = (h: RiceHeld) => (h.chosen === undefined || nextOpen(h) < 0 ? BIN_LOW : Math.max(BIN_LOW, tidy(BIN_MOST - openIn(h)[nextOpen(h)].left)))
/** whether the next sack's to be opened: one there, and the bin down to a pot's worth */
export const wantsPour = (h: RiceHeld, out: number) => (h.sacks > 0 || openIn(h).length > 0) && inBin(h, out) <= poursAt(h)
/** the cooker emptied for a fresh pot, `left` portions in it cooked on the business day `cooked`: how many of them come off the stock then. What's over from the night before was never
 * sold, and so never taken off it (it went back into the bin by itself as the doors opened); none of today's */
export const tippedOut = (left: number, cooked: number, today: number) => (cooked === today ? 0 : Math.max(0, left))
/** a sack poured in: one fewer, its rice the bin's. (Item 2021) `n` portions of it, on the `was` there were in there: what's left in it stood back where it was; the bin some of both */
export function pouredIn(h: RiceHeld, n = Infinity, was = 0): RiceHeld {
  const from = openIn(h).length || !h.sacks ? h : heldOf(h.stock, sewnIn(h).slice(0, -1), [{ kind: sewnIn(h)[h.sacks - 1], left: sackHolds(sewnIn(h)[h.sacks - 1]) }], h.mix)
  const i = nextOpen(from)
  if (i < 0) return h
  const open = openIn(from), s = open[i], ran = Math.min(s.left, n), left = tidy(s.left - ran), done = left < CRUMBS
  return heldOf(from.stock, sewnIn(from), done ? open.filter((_, k) => k !== i) : open.map((x, k) => (k === i ? { ...x, left } : x)), blend(from.mix, was, pure(s.kind), ran), done ? undefined : from.chosen)
}

/** kept with the game (the sacks; what's in the bin follows from the stock) */
export const RICE_KEY = 'jgs-rice-1'
/** (item 2021: with them the rice that's bought in as a rule, and that it's from since there were others: `v` 2) */
export const riceText = (h: RiceHeld, usual: RiceId = RICE_PLAIN) => JSON.stringify({ ...heldOf(h.stock, sewnIn(h), openIn(h), h.mix, h.chosen), ...(usual !== RICE_PLAIN ? { usual } : {}), v: 2 })
/** as it was kept: the sacks of a game from before there were others, all the plain rice; a rice that isn't known, that too; the weight's the stock's, whatever's said here */
export function readRice(text: string | null): RiceHeld | null {
  if (!text) return null
  try {
    const v = JSON.parse(text) as Partial<RiceHeld> | null
    if (!v || !Number.isFinite(v.sacks) || !Number.isFinite(v.stock)) return null
    const sacks = Math.max(0, Math.floor(v.sacks!)), said: readonly unknown[] = Array.isArray(v.sewn) ? v.sewn : []
    const sewn = Array.from({ length: sacks }, (_, i): RiceId => { const id = said[i]; return isRice(id) ? id : RICE_PLAIN })
    const open = (Array.isArray(v.open) ? (v.open as Partial<OpenSack>[]) : []).flatMap((s): OpenSack[] => {
      const kind = isRice(s?.kind) ? s.kind : RICE_PLAIN, left = Number.isFinite(s?.left) ? Math.min(sackHolds(kind), s.left!) : 0
      return left >= CRUMBS ? [{ kind, left }] : []
    }).slice(0, OPEN_MOST)
    return heldOf(Math.max(0, v.stock!), sewn, open, readMix(v.mix), Number.isInteger(v.chosen) ? v.chosen : undefined)
  } catch { return null }
}
/** (item 2021) the rice bought in as a rule, as it was kept (none said: the plain one) */
export function readUsual(text: string | null): RiceId {
  try { const id = (JSON.parse(text ?? 'null') as { usual?: unknown } | null)?.usual; return isRice(id) ? id : RICE_PLAIN } catch { return RICE_PLAIN }
}
/** (item 2021) with two of them or more by the bin and none open: one's stood at the front open, as one is in any shop that's running (a new shop's first day; a game from before they were
 * opened); not a grain more or less */
export const oneOpen = (h: RiceHeld): RiceHeld => (h.sacks >= 2 && !openIn(h).length ? opened(h, 0) ?? h : h)
/** (item 2021) as it was kept: one from before sacks were opened and stood at the front has one of them stood so */
export function asKept(text: string | null): RiceHeld | null {
  const h = readRice(text)
  try { return h && !((JSON.parse(text ?? 'null') as { v?: unknown } | null)?.v) ? oneOpen(h) : h } catch { return h }
}
