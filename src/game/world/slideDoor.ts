// The sliding door at the way in (item 410, the owner's, 2026-11-20: 「玄關試著做和式拉門」「客人進來的時候會先開拉門再脫鞋」): when it's
// wanted open, and how far open it shows as it runs. Pure rules; the door itself and who's about it are the shop's (GuestBar3D's
// GenkanDoor, in the doorway's own frame: x along the front, + toward the north wall; z out to the street, the leaves' line at DOOR_ZONE.line).

/** someone about the door, in the doorway's frame: where, how fast they're going out (z a second: + out, - in), and how long they've been
 * seen (s: one just put in at the door, coming in through it, is new) */
export type DoorWalker = { x: number; z: number; dz: number; age: number }

/** where it matters (the doorway's frame): across the way through it (x from..to); the leaves' line; out to the step's end (`out`); in to
 * where one walking out toward it is seen coming (`inside`); just in from it where one put in at the door shows (`near`) */
// (the leaves' line between the two leaves' tracks, item 415: the two on the threshold stone, z 0.388 to 0.427)
export const DOOR_ZONE = { x: [-0.36, 0.5] as [number, number], line: 0.407, out: 1.05, inside: -0.9, near: -0.15 }
/** how long one just put in at the door counts as come in through it (s); how long one out at it stands there before it's slid open for
 * them (s: shown there, they stand a moment, then it opens; one walking in from out past it has it open at once) */
export const DOOR_NEW_S = 0.6, DOOR_SEEN_S = 0.3
/** how quickly it runs open and shut (s for the whole way), and how long it's left open once no one wants it */
export const DOOR_OPEN_S = 0.42, DOOR_SHUT_S = 0.62, DOOR_HOLD_S = 0.4

/** whether anyone wants the door open: one out past it, walking in or stood there a moment; one walking out toward it; one just come in
 * at it */
export function doorWanted(ws: readonly DoorWalker[]): boolean {
  const { x, line, out, inside, near } = DOOR_ZONE
  return ws.some((w) => w.x > x[0] && w.x < x[1] && (
    (w.z > line && w.z < out && (w.dz < -0.3 || w.age >= DOOR_SEEN_S))
    || (w.dz > 0.05 && w.z > inside && w.z < out)
    || (w.age < DOOR_NEW_S && w.z > near && w.z <= line)))
}

/** wanted open: held open by the player's hand (clicked open: it stays open whoever's about), or by anyone about it (doorWanted) (item 415,
 * the owner's 「我也可以互動」) */
export const doorWantOpen = (ws: readonly DoorWalker[], held: boolean) => held || doorWanted(ws)

/** what a click on it does, as it's seen: shut or shutting, it's taken and slid open, and held open; open (or opening for someone), it's let
 * go, and shuts once no one wants it (someone in the way, it waits for them: never shut on anyone) */
export const doorClicked = (st: DoorState): boolean => !st.opening

/** the door's run: `k` how far along it is (0 shut, 1 open), `opening` which way it's going, `idle` how long it's been unwanted (s) */
export type DoorState = { k: number; opening: boolean; idle: number }
export const doorShut = (): DoorState => ({ k: 0, opening: false, idle: 0 })

/** a step of the door's run over `dt` s, wanted or not: open at once when wanted, shut once unwanted for DOOR_HOLD_S */
export function doorStep(st: DoorState, wanted: boolean, dt: number): DoorState {
  const idle = wanted ? 0 : st.idle + dt
  const opening = wanted || (st.opening && idle < DOOR_HOLD_S)
  const k = opening ? Math.min(1, st.k + dt / DOOR_OPEN_S) : Math.max(0, st.k - dt / DOOR_SHUT_S)
  return { k, opening, idle }
}

/** how far open it shows at `k` along its run (0 shut, 1 open): opening, a beat as the hand takes it, then rolled quickly and slowing to its
 * stop; shutting, run in and knocked against the jamb a little before the end, a small rebound out, and home. Never past shut */
export function doorShown(k: number, opening: boolean): number {
  const t = Math.min(1, Math.max(0, k))
  if (opening) {
    if (t < 0.06) return 0
    const u = (t - 0.06) / 0.94
    return 1 - (1 - u) ** 3
  }
  const KNOCK = 0.15
  if (t > KNOCK) { const u = (t - KNOCK) / (1 - KNOCK); return u * u * (3 - 2 * u) }
  return 0.018 * Math.sin((Math.PI * t) / KNOCK)
}

/** (item 1146, the owner's item 410: 「客人進來的時候會先開拉門再脫鞋」: a customer slides it open themselves, it doesn't open on its own as
 * they come near) a customer's hand at its pull over DOOR_PULL_S at the door: out to the pull and onto it, drawing the leaf along with it,
 * quicker as it goes, to DOOR_DRAWN of its way, let go there and back to their side, the leaf rolling on open from the speed it was let go
 * at, slowing to its stop. `hand` how far their hand's out to the pull (0 to 1), `drawn` how far open it's been slid (as shown, 0 to 1) */
export const DOOR_PULL_S = 1.2, DOOR_DRAWN = 0.45
/** the beat's times (s): the hand on the pull; let go; back to their side */
const PULL_ON_S = 0.3, PULL_LET_S = 0.7, PULL_BACK_S = 1.0
/** the leaf's speed as it's let go (shown a second: drawn quicker and quicker, from still, to DOOR_DRAWN), and how long it rolls on after */
const PULL_V = (2 * DOOR_DRAWN) / (PULL_LET_S - PULL_ON_S), PULL_ROLL_S = (2 * (1 - DOOR_DRAWN)) / PULL_V
const ease01 = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k) }
export function doorPullBeat(t: number): { hand: number; drawn: number } {
  const hand = t <= 0 ? 0 : t < PULL_ON_S ? ease01(t / PULL_ON_S) : t < PULL_LET_S ? 1 : t < PULL_BACK_S ? 1 - ease01((t - PULL_LET_S) / (PULL_BACK_S - PULL_LET_S)) : 0
  if (t <= PULL_ON_S) return { hand, drawn: 0 }
  if (t < PULL_LET_S) { const x = (t - PULL_ON_S) / (PULL_LET_S - PULL_ON_S); return { hand, drawn: DOOR_DRAWN * x * x } }
  const r = Math.min(PULL_ROLL_S, t - PULL_LET_S)
  return { hand, drawn: Math.min(1, DOOR_DRAWN + PULL_V * r - ((PULL_V * PULL_V) / (4 * (1 - DOOR_DRAWN))) * r * r) }
}
/** (item 1147: the stock keeper, a case in both hands, the fridge's back door slid with his back, as a sliding door is with full hands:
 * it had slid open by itself) his beat at it over DOOR_SHOVE_S: turned round, his back to it, backed up to its face, shuffled along it with
 * it, quicker as it goes, to DOOR_SHOVED of its way, let go, a step forward off it and turned back round, back to where he stood, the door
 * rolling on from the speed he let go of it at, slowing to its stop. `side` how far he's turned round (0 to 1), `inward` how far he's
 * backed up to its face (0 to 1), `along` how far he's shuffled along with it (0 to 1 of DOOR_SHOVED of its way: back to 0 once he's let
 * go), `on` how far along its way he is shutting it (0 to 1: with it to DOOR_SHOVED, then on to where he stands), `drawn` how far it's slid */
export const DOOR_SHOVE_S = 1.85, DOOR_SHOVED = 0.4
/** the beat's times (s): turned round; backing up to it from, and up to it; let go; off it and round again. (Item 1218: turned round as he
 * backs up, not before. What's in his arms sweeps round toward the stock behind him, the lane behind the fridges 0.74 of their units deep
 * from the back's door to the cartons: turned round by 0.4 s, backing up only from 0.2, he'd backed up an eighth of the way as it came
 * round to face them, and what he held went into them (two rows of the big oolong 4 to 7 cm, the case's corner just to them). Turning
 * till he's backed up to it, backing from 0.15, he's over half way there as it comes round to them, and not yet moved while it swings
 * past the door's face) */
const SH_TURN_S = 0.55, SH_BACK_S = 0.15, SH_IN_S = 0.55, SH_LET_S = 1.05, SH_OUT_S = 1.5
/** its speed as he lets go of it (its way a second), and how long it rolls on after */
const SH_V = (2 * DOOR_SHOVED) / (SH_LET_S - SH_IN_S), SH_ROLL_S = (2 * (1 - DOOR_SHOVED)) / SH_V
export function doorShoveBeat(t: number): { side: number; inward: number; along: number; on: number; drawn: number } {
  const off = (u: number) => ease01((u - SH_LET_S) / (SH_OUT_S - SH_LET_S))
  const side = t <= 0 ? 0 : t < SH_TURN_S ? ease01(t / SH_TURN_S) : t < SH_LET_S ? 1 : 1 - off(t)
  const inward = t <= SH_BACK_S ? 0 : t < SH_IN_S ? ease01((t - SH_BACK_S) / (SH_IN_S - SH_BACK_S)) : t < SH_LET_S ? 1 : 1 - off(t)
  if (t <= SH_IN_S) return { side, inward, along: 0, on: 0, drawn: 0 }
  if (t < SH_LET_S) { const x = (t - SH_IN_S) / (SH_LET_S - SH_IN_S); return { side, inward, along: x * x, on: DOOR_SHOVED * x * x, drawn: DOOR_SHOVED * x * x } }
  const r = Math.min(SH_ROLL_S, t - SH_LET_S)
  return { side, inward, along: 1 - off(t), on: DOOR_SHOVED + (1 - DOOR_SHOVED) * off(t),
    drawn: Math.min(1, DOOR_SHOVED + SH_V * r - ((SH_V * SH_V) / (4 * (1 - DOOR_SHOVED))) * r * r) }
}
/** the run's place (`k`, as doorStep keeps it) at which, opening, it shows `shown` open: doorShown's opening curve backwards, for the leaf
 * slid to there by a hand, to go on from there */
export function doorKOpening(shown: number): number {
  const s = Math.min(1, Math.max(0, shown))
  return s <= 0 ? 0 : 0.06 + 0.94 * (1 - Math.cbrt(1 - s))
}
