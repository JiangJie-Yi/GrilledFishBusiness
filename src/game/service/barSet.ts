// (item 1392, the owner's, 2026-12-09: 「碟子跟筷架都沒收，直接蓋下去?」, over a place's new paper being laid in the getting ready over its
// soy dish and its chopstick rest, both left on the bar overnight) A place's setting is its chopstick rest, its pair on the rest and its soy
// dish on the paper. As the shop shuts, the floor's round for the pairs (game/service/closeUp) takes all of it up onto the tray, the pair,
// then the rest, then the dish; they're washed by hand with the pairs at the sink and put away in the cabinets, the bar bare overnight. In
// the getting ready the papers are laid first, every one (game/service/barPaper: no pair's drawn out from under them any more), and only
// then does a floor server bring the settings out of the cabinets on a tray: at each place its rest set down by the paper's near edge, its
// pair laid on the rest, its dish set on the paper. Nothing's ever under a paper as it's laid. Pure: GuestBar3D says where things are and
// moves the hands.

/** how long each is at a place (s of the game's): the right hand from the tray out to it, off the tray, over to its place and down, and
 * back to the tray (a tenth of a second less, what's carried went faster than a hand goes (StaffFigure's HAND_SPEED), the hand up to 5 cm
 * behind it) */
export const SET_BEAT = { rest: 0.8, pair: 0.8, dish: 0.9 }
export type SetStep = keyof typeof SET_BEAT
/** how far into its beat it's taken up off the tray (in the hand from then) and set down at its place (there from then; the hand up off it
 * and back to the tray after) */
export const SET_UP = 0.3, SET_DOWN = 0.78

/** what's set at a place, in order, each only if it's off the place: the rest first (the pair lies on it), then the pair, then the dish */
export function setSteps(rest: boolean, pair: boolean, dish: boolean): SetStep[] {
  const out: SetStep[] = []
  if (rest) out.push('rest')
  if (pair) out.push('pair')
  if (dish) out.push('dish')
  return out
}
/** how long the whole of it takes at a place */
export const setLen = (steps: readonly SetStep[]) => steps.reduce((a, s) => a + SET_BEAT[s], 0)
/** which beat they're at `t` into the place (its index in `steps`), and how far through it (0..1); past the last, null */
export function setAt(t: number, steps: readonly SetStep[]): { step: SetStep; i: number; k: number } | null {
  let at = 0
  for (let i = 0; i < steps.length; i++) {
    const len = SET_BEAT[steps[i]]
    if (t < at + len) return { step: steps[i], i, k: Math.max(0, (t - at) / len) }
    at += len
  }
  return null
}
/** when one of the place's things is taken up off the tray, `t` into the place (its beat's SET_UP); -1 if it isn't one of them */
export function setUpAt(steps: readonly SetStep[], step: SetStep) {
  let at = 0
  for (const s of steps) {
    if (s === step) return at + SET_UP * SET_BEAT[s]
    at += SET_BEAT[s]
  }
  return -1
}
/** whether one of the place's things is set down at its place `t` into it (its beat's SET_DOWN passed) */
export function setDown(t: number, steps: readonly SetStep[], step: SetStep) {
  let at = 0
  for (const s of steps) {
    if (s === step) return t >= at + SET_DOWN * SET_BEAT[s]
    at += SET_BEAT[s]
  }
  return false
}

/** the tray loaded at the cabinets: a moment for the drawer, then each kind of thing on it taken out at once and set on it (the dishes a
 * stack, the rests a handful, the pairs a bundle), a beat each: the right hand into the cabinet's front for it over the first SET_LOAD_REACH
 * of its beat, onto the tray with it over the rest; a moment after the last. `kinds`, how many kinds there are to put on it */
export const SET_LOAD_AT = 0.25, SET_LOAD_BEAT = 0.55, SET_LOAD_REACH = 0.4, SET_LOAD_AFTER = 0.1
export const setLoadS = (kinds: number) => (kinds > 0 ? SET_LOAD_AT + SET_LOAD_BEAT * kinds + SET_LOAD_AFTER : 0)
/** which kind's beat it is `t` into the loading (its index in the order they're taken out; -1 before the first) */
export const setLoadIndex = (t: number) => (t < SET_LOAD_AT ? -1 : Math.floor((t - SET_LOAD_AT) / SET_LOAD_BEAT))
/** how far the hand's reached into the cabinet for the `i`th kind (0 at the tray, 1 in the cabinet's front) */
export const setReach = (t: number, i: number) => Math.min(1, Math.max(0, (t - SET_LOAD_AT - i * SET_LOAD_BEAT) / (SET_LOAD_REACH * SET_LOAD_BEAT)))
/** how far the `i`th kind is out of the cabinet onto the tray (0 in it still, 1 on the tray) */
export const setLoaded = (t: number, i: number) =>
  Math.min(1, Math.max(0, (t - SET_LOAD_AT - i * SET_LOAD_BEAT - SET_LOAD_REACH * SET_LOAD_BEAT) / ((1 - SET_LOAD_REACH) * SET_LOAD_BEAT)))

/** (as the shop shuts) what's washed is taken up out of the sink onto the tray the same way, a kind at a time; and put away in the cabinets the
 * way it's loaded, back to front (the last put on it first): how long into the loading they are, `t` into putting `kinds` kinds away */
export const setAwayAt = (t: number, kinds: number) => setLoadS(kinds) - t

/** what's off the places just now */
export interface SettingOff {
  /** the places whose paper's off (not laid yet: nothing's set on a bare place) */
  away: ReadonlySet<number>
  /** the places whose rest, pair or dish is off them */
  rest: ReadonlySet<number>
  pair: ReadonlySet<number>
  dish: ReadonlySet<number>
}
/** a place wants its setting: its new paper down, and something of its setting off it */
export const wantsSet = (o: SettingOff, s: number) => !o.away.has(s) && (o.rest.has(s) || o.pair.has(s) || o.dish.has(s))
/** how many of `seats` places want their setting */
export function setsWanted(o: SettingOff, seats: number) {
  let n = 0
  for (let s = 0; s < seats; s++) if (wantsSet(o, s)) n++
  return n
}
/** the bar as the one going along it with the settings sees it */
export interface SetRound {
  seats: number
  /** whether a place's setting is on their tray, not set yet */
  onTray: (seat: number) => boolean
  /** how far a place is from them (their own counter's the nearer) */
  far: (seat: number) => number
}
/** the nearest place whose setting is on their tray; -1 none left (no function made for it: asked as they finish each place) */
export function setJob(r: SetRound): number {
  let best = -1, bd = Infinity
  for (let s = 0; s < r.seats; s++) {
    if (!r.onTray(s)) continue
    const d = r.far(s)
    if (d < bd) { bd = d; best = s }
  }
  return best
}
