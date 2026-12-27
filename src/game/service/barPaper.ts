// (item 1216, the owner's 「這過程還是不太OK，擦桌子記得要有抹布」 over item 1210's taking the bar's papers up as the shop shuts and laying new
// ones in the getting ready) What a floor server does at each place as they go along the bar: the paper was taken up by nobody (stood out
// in the aisle behind the stools, their hands at their sides, it shrank toward them by itself and was gone), the cloth was only on the bar
// for the wipe's 1.6 s (8.5 by 5 of the bar's units, off-white on the pale wood beside the white paper: not seen), and the new one slid in
// from the bar's edge by itself. Now: up to the bar's edge first; the paper picked up by the right hand (the cloth in it), lifted and
// folded small, put on those collected in the left hand; the bar wiped with the cloth under the right hand; in the getting ready, a new one
// taken off those in the left hand, carried over its place opening out, and laid down flat. The cloth in the right hand the whole round,
// those papers in the left. Pure timing; GuestBar3D puts the hands, the cloth and the papers, roasting/placemats' ShikiPapers draws the paper.
// (Item 1237, the owner's 「外場在整理的時候是店一結束外場會把桌檯上的餐桌紙都收光，等到要開業時才會擦過一遍再全部鋪上。」: each place's paper
// was taken up and the bar wiped under it as the shop shut, and in the getting ready each place in turn wiped and a new one laid on it at
// once, one place after another as if swapping papers. Now as the shop shuts the papers are only taken up, every one; in the getting ready
// the bar's wiped all along first, then the papers laid. So `wipe`: whether the bar's wiped at the place this time (false: only taken up,
// or only laid).)

/** how long each step at a place takes (s of the game's) */
export const PAPER_BEAT = {
  /** stood square behind the place, a moment before the hand goes out; and the right hand drawn back off the place to them before they go on
   * (with it still out over the bar, it went down through the bar's edge, and the stack with it). (Item 1406, the owner's 「員工在擦桌子時，
   * 不是平移，而是有種先進來再出去的感覺」: they went in to the bar's edge from beside the seat for each place, 0.35 s, and back out, 0.5:
   * now they stand where they do it all, and go from place to place) */
  in: 0.12, out: 0.28,
  /** the right hand out to the paper's near edge; lifting it off, folding it as it comes up; onto those in the left hand */
  reach: 0.3, lift: 0.35, stow: 0.35,
  /** the bar wiped down with the cloth from side to side (barWipe's strokeAt) at a place whose paper was still down; the bare ones are wiped
   * going along the bar (barWipe's PASS) */
  wipe: 1.6,
  /** a new one taken off those in the left hand; carried over its place, opening out; let down on it, its far edge first; and (item 1957, the owner's 「店員再鋪或收墊紙的時候，
   * 樣子可以再更流暢」) smoothed flat with the palm, from its middle out to the one side, then to the other (placemat's palmAt) */
  take: 0.25, carry: 0.35, lay: 0.25, smooth: 0.52,
}
// (item 1349 drew each place's pair out from under the papers in the left hand and set it on its rest as the paper was laid. Item 1392, the
// owner's 「碟子跟筷架都沒收，直接蓋下去?」: the rest and the soy dish are washed and put away overnight with the pairs, so the papers are laid
// on the bare bar first, every one, and the settings brought out after them on a tray (game/service/barSet): the rest, the pair on it, the
// dish)
export type PaperStep = keyof typeof PAPER_BEAT

/** the steps at a place in order: stood at it; its paper taken up if one's down; wiped (if it's wiped this time); a new one laid if it's the
 * getting ready's laying; the hand back */
export function paperSteps(takeUp: boolean, layNew: boolean, wipe = true): PaperStep[] {
  return ['in', ...(takeUp ? (['reach', 'lift', 'stow'] as const) : []), ...(wipe ? (['wipe'] as const) : []),
    ...(layNew ? (['take', 'carry', 'lay', 'smooth'] as const) : []), 'out']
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
  if (step === 'smooth' || step === 'out') return { at: 'down', fold: 0 }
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
