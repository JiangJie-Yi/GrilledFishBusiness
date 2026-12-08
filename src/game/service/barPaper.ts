// (item 1216, the owner's 「這過程還是不太OK，擦桌子記得要有抹布」 over item 1210's taking the bar's papers up as the shop shuts and laying new
// ones in the getting ready) What a floor server does at each place as they go along the bar: the paper was taken up by nobody (stood out
// in the aisle behind the stools, their hands at their sides, it shrank toward them by itself and was gone), the cloth was only on the bar
// for the wipe's 1.6 s (8.5 by 5 of the bar's units, off-white on the pale wood beside the white paper: not seen), and the new one slid in
// from the bar's edge by itself. Now: up to the bar's edge first; the paper picked up by the right hand (the cloth in it), lifted and
// folded small, put on those collected in the left hand; the bar wiped with the cloth under the right hand; in the getting ready, a new one
// taken off those in the left hand, carried over its place opening out, and laid down flat. The cloth in the right hand the whole round,
// those papers in the left. Pure timing; GuestBar3D puts the hands, the cloth and the papers, barTableware's ShikiPapers draws the paper.
// (Item 1237, the owner's 「外場在整理的時候是店一結束外場會把桌檯上的餐桌紙都收光，等到要開業時才會擦過一遍再全部鋪上。」: each place's paper
// was taken up and the bar wiped under it as the shop shut, and in the getting ready each place in turn wiped and a new one laid on it at
// once, one place after another as if swapping papers. Now as the shop shuts the papers are only taken up, every one; in the getting ready
// the bar's wiped all along first, then the papers laid. So `wipe`: whether the bar's wiped at the place this time (false: only taken up,
// or only laid).)

/** how long each step at a place takes (s of the game's) */
export const PAPER_BEAT = {
  /** up to the bar's edge between the stools from beside the seat; and back out after, the right hand first drawn back off the place (in
   * OUT_HANDS of it: stepped back with it still out over the bar, it went down through the bar's edge, and the stack with it) */
  in: 0.35, out: 0.5,
  /** the right hand out to the paper's near edge; lifting it off, folding it as it comes up; onto those in the left hand */
  reach: 0.3, lift: 0.35, stow: 0.35,
  /** the bar wiped down with the cloth, two strokes along and back (as where a plate's been cleared: guestbar/service's WIPE_S) */
  wipe: 1.6,
  /** a new one taken off those in the left hand; carried over its place, opening out; laid down flat, the hand drawn back off it */
  take: 0.25, carry: 0.35, lay: 0.3,
  /** (item 1349, the owner's 「下班時，筷子得洗、得收」: the pairs washed and put away overnight) its pair, off those held under the papers in
   * the left hand: the right hand over to its ends out past the stack's front, the pair drawn out by them, carried over to its rest by the
   * new paper and set on it (PAIR_PULL, PAIR_OUT, PAIR_DOWN) */
  pair: 0.8,
}
/** (item 1349) how far into the 'pair' beat the hand's on the pair's ends (it's drawn out from then), it's out from under the papers (carried
 * over from then), and it's down on its rest (the hand up off it after) */
export const PAIR_PULL = 0.3, PAIR_OUT = 0.45, PAIR_DOWN = 0.85
export type PaperStep = keyof typeof PAPER_BEAT
/** how much of the step back out goes on the right hand's coming back to them off the place, before they move */
export const OUT_HANDS = 0.5

/** the steps at a place in order: up to the bar; its paper taken up if one's down; wiped (if it's wiped this time); a new one laid and its
 * pair set by it if it's the getting ready's laying; back */
export function paperSteps(takeUp: boolean, layNew: boolean, wipe = true): PaperStep[] {
  return ['in', ...(takeUp ? (['reach', 'lift', 'stow'] as const) : []), ...(wipe ? (['wipe'] as const) : []),
    ...(layNew ? (['take', 'carry', 'lay', 'pair'] as const) : []), 'out']
}
/** how long the whole of it takes at a place */
export const paperLen = (takeUp: boolean, layNew: boolean, wipe = true) => paperSteps(takeUp, layNew, wipe).reduce((a, s) => a + PAPER_BEAT[s], 0)
/** when a step begins (s from their coming up to the place); -1 if it isn't one of theirs there */
export function paperStart(step: PaperStep, takeUp: boolean, layNew: boolean, wipe = true) {
  let at = 0
  for (const s of paperSteps(takeUp, layNew, wipe)) { if (s === step) return at; at += PAPER_BEAT[s] }
  return -1
}
/** which step they're at `t` into it, and how far through it (0..1); before it, the first; past it, the last at its end */
export function paperAt(t: number, takeUp: boolean, layNew: boolean, wipe = true): { step: PaperStep; k: number } {
  const steps = paperSteps(takeUp, layNew, wipe)
  let at = 0
  for (const s of steps) {
    const len = PAPER_BEAT[s]
    if (t < at + len) return { step: s, k: Math.max(0, (t - at) / len) }
    at += len
  }
  return { step: steps[steps.length - 1], k: 1 }
}
const ease = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x) }
/** how far they've come in to the bar's edge (0 beside the seat, 1 at the bar), eased: in at the start, there throughout, back out at the end
 * once the right hand's back to them */
export function paperIn(t: number, takeUp: boolean, layNew: boolean, wipe = true) {
  const { step, k } = paperAt(t, takeUp, layNew, wipe)
  return step === 'in' ? ease(k) : step === 'out' ? 1 - ease((k - OUT_HANDS) / (1 - OUT_HANDS)) : 1
}
/**
 * Where the place's paper is `t` into it: 'down' on the bar at its place; 'hand' in the right hand (lifted and folded, carried to those in
 * the left hand; or a new one off them, carried over its place opening out, and laid); 'gone' among those in the left hand (taken up, or
 * not yet laid). And how far it's folded: 0 flat; to a half as it's lifted (its far half along the bar over onto the near one); to a
 * quarter as it's put on those in the left hand (the far half from them over onto the near); a new one opened out the other way as it's
 * carried over its place, flat before it's down. A place neither taken up nor laid at (wiped bare, its paper taken up the night before):
 * 'gone' throughout, there's none there
 */
export function paperWhere(t: number, takeUp: boolean, layNew: boolean, wipe = true): { at: 'down' | 'hand' | 'gone'; fold: number } {
  const { step, k } = paperAt(t, takeUp, layNew, wipe)
  const before = (s: PaperStep) => { const a = paperStart(s, takeUp, layNew, wipe); return a >= 0 && t < a }
  if (takeUp && before('lift')) return { at: 'down', fold: 0 }
  if (step === 'lift') return { at: 'hand', fold: 0.5 * ease(k) }
  if (step === 'stow') return { at: 'hand', fold: 0.5 + 0.5 * ease(k) }
  if (!layNew) return { at: 'gone', fold: 1 }
  if (step === 'take') return { at: 'hand', fold: 1 }
  if (step === 'carry') return { at: 'hand', fold: 1 - ease(Math.min(1, k / 0.85)) }
  if (step === 'lay') return { at: k >= 1 ? 'down' : 'hand', fold: 0 }
  if (step === 'pair' || step === 'out') return { at: 'down', fold: 0 }
  return { at: 'gone', fold: 1 }
}
/** how many more (or fewer) papers are in the left hand `t` into it than when they came up to the place: one more once the one taken up's
 * on them, one fewer from when a new one's taken off them */
export function paperStackDelta(t: number, takeUp: boolean, layNew: boolean, wipe = true) {
  let d = 0
  if (takeUp && t >= paperStart('stow', takeUp, layNew, wipe) + PAPER_BEAT.stow) d++
  if (layNew && t >= paperStart('take', takeUp, layNew, wipe)) d--
  return d
}
/** where the cloth is: on the bar under the right hand while it's wiped, else in the right hand */
export const clothOn = (t: number, takeUp: boolean, layNew: boolean, wipe = true): 'bar' | 'hand' =>
  (paperAt(t, takeUp, layNew, wipe).step === 'wipe' ? 'bar' : 'hand')
/** how far through the wipe they are (0..1), or null while they aren't wiping */
export function paperWipe(t: number, takeUp: boolean, layNew: boolean, wipe = true) {
  const { step, k } = paperAt(t, takeUp, layNew, wipe)
  return step === 'wipe' ? k : null
}
