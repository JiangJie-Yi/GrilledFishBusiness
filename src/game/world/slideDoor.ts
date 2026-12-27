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

/** (item 1462) whether someone's where its leaves run: in the way through it, nearer their line than a body (`IN_WAY`) */
const IN_WAY = 0.3
export const doorBlocked = (ws: readonly DoorWalker[]) => ws.some((w) => w.x > DOOR_ZONE.x[0] && w.x < DOOR_ZONE.x[1] && Math.abs(w.z - DOOR_ZONE.line) < IN_WAY)

/** wanted open: held open by the player's hand (clicked open: it stays open whoever's about), or by anyone about it (doorWanted) (item 415,
 * the owner's 「我也可以互動」) */
// (item 1462: and `open`, waiting for someone stood in the way of it to be out of it: the second in line for the genkan's step, stood just in from it, had
// it shut on them, and was put 0.13 further in in a frame)
export const doorWantOpen = (ws: readonly DoorWalker[], held: boolean, open = false) => held || doorWanted(ws) || (open && doorBlocked(ws))

/** (item 1462) the way through it, for those stepping aside for each other about it: its middle (x); how far to either side of that one's middle may be between the
 * leaves (0.24 round, going through, in an opening 0.56 across) and from where to where that is (z); how round they are; how far to either side of its middle, from
 * where to where (z), one's on it at all */
export const DOOR_THROUGH = { x: 0.149, half: 0.04, z: [0.385, 0.48], body: 0.24, on: 0.3, ends: [-0.25, 1.3] } as const
/** how far to either side of its middle one on it may be at `z`, going `vz` along it: on their way to the leaves, in line by the time they're between them; else only clear
 * of them. (Stepping aside for each other they knew nothing of the door: stood with their middle in a leaf, they were put out of it on one side of it and then the
 * other, 0.2 to 0.3 a frame) */
export function doorSide(z: number, vz: number) {
  const { half, body, z: [z0, z1] } = DOOR_THROUGH, h = z < z0 ? z0 - z : z > z1 ? z - z1 : 0
  if (Math.abs(vz) > 0.2 && (h === 0 || vz > 0 === z < z0)) return half + 0.8 * Math.max(0, h - 0.08)
  return h >= body ? Infinity : half + body - Math.sqrt(body * body - h * h)
}
const onThrough = (x: number, z: number) => Math.abs(x - DOOR_THROUGH.x) < DOOR_THROUGH.on && z > DOOR_THROUGH.ends[0] && z < DOOR_THROUGH.ends[1]
/** how far one whose way has them at (x, z), going `vz` along it, can step that way (`dx`: how much of the step's across it) before they'd be in a leaf; no end to it:
 * Infinity */
export const roomThrough = (x: number, z: number, vz: number, dx: number) => (!onThrough(x, z) || Math.abs(dx) < 0.1 ? Infinity
  : Math.max(0, (doorSide(z, vz) - Math.sign(dx) * (x - DOOR_THROUGH.x)) / Math.abs(dx)))
/** how long one stopped before it lets others out or in first, at the most (s) */
export const DOOR_TURN_S = 2.5
/** whether one stopped before it, going `out` or coming in, lets another through first, going the other way, whose way has them at (x, z) just now: its way's one body wide
 * (two meeting in it went through each other, or were put into a leaf on one side of it and then the other, up to 0.3 in a frame). Coming in, stopped out on the step: whoever's
 * in it, and those stopped just in from it, out first; going out, stopped there: one past their own stop out on the step already. `waited`: how long they have (s) */
export const doorTaken = (out: boolean, x: number, z: number, waited: number) => Math.abs(x - DOOR_THROUGH.x) < 0.35
  && (out ? z > 0.12 && z < 0.86 && waited < DOOR_TURN_S : z > -0.03 && z < 0.8 && (z > 0.1 || waited < DOOR_TURN_S))
/** whether one of the staff who stops for no one (the stock keeper out with the rubbish and back), at (x, z) going `vz` out (over 0) or in, is through it the other way before one
 * stopped before it going `out` or coming in would be: from further off (item 1462: back in with the bag, he met one going out in the doorway) */
export const doorComing = (out: boolean, x: number, z: number, vz: number) => Math.abs(x - DOOR_THROUGH.x) < 0.5
  && (out ? vz < -0.3 && z > 0.12 && z < 1.5 : vz > 0.3 && z > -0.6 && z < 0.8)
/** how round one is by the leaves and the post (item 1219): stood, hands, phone, bag and box and all; going through, their hands drawn in */
export const DOOR_R = { stand: 0.29, through: DOOR_THROUGH.body } as const
/** where those begin, either side of its middle */
const BESIDE = 0.28
/** how far one whose way has them at (x, z) can step that way (dx, dz: a length of one) before they're up against them, `r` round (or as near them as their way has them,
 * if that's nearer) */
export function roomBeside(x: number, z: number, dx: number, dz: number, r: number) {
  const [z0, z1] = DOOR_THROUGH.z
  let room = Infinity
  for (let s = -1; s <= 1; s += 2) {
    const out = s * (x - DOOR_THROUGH.x) - BESIDE
    let t = 0, near = r
    // (on by as far as they're still off it, till they aren't)
    for (let k = 0; k < 12; k++) {
      const ex = Math.min(0, out + s * dx * t), at = z + dz * t, ez = at < z0 ? at - z0 : at > z1 ? at - z1 : 0, d = Math.hypot(ex, ez)
      if (!k) near = Math.min(r, d)
      if (ex * s * dx + ez * dz >= 0) { t = Infinity; break }
      if (d - near < 0.002) break
      t += d - near
    }
    room = Math.min(room, t)
  }
  return room
}
/** where one whose way has them at (x, z), to step to (tx, tz), is kept off them: on their own side of them, straight off what's nearest (nothing made for it: the same
 * one each time) */
export function offBeside(x: number, z: number, tx: number, tz: number, r: number) {
  const [z0, z1] = DOOR_THROUGH.z, within = z < (z0 + z1) / 2, zo = z < z0 ? z - z0 : z > z1 ? z - z1 : 0
  OFF.x = tx; OFF.z = tz
  for (let s = -1; s <= 1; s += 2) {
    const near = nearOf(x, zo, s, r), ex = s * (OFF.x - DOOR_THROUGH.x) - BESIDE
    if (ex >= 0) { OFF.z = within ? Math.min(OFF.z, z0 - near) : Math.max(OFF.z, z1 + near); continue }
    const ez = OFF.z < z0 ? OFF.z - z0 : OFF.z > z1 ? OFF.z - z1 : 0, d = Math.hypot(ex, ez)
    if (d >= near) continue
    OFF.x = DOOR_THROUGH.x + s * (BESIDE + (ex / d) * near)
    OFF.z += (ez / d) * near - ez
  }
  // (between the two, near both (0.56 apart: one 0.29 round in the middle can't be that far off both): put round the one, they were 1.5 cm into the other. Straight back from
  // them till they're off both)
  for (let s = -1; s <= 1; s += 2) {
    const near = nearOf(x, zo, s, r), ex = BESIDE - s * (OFF.x - DOOR_THROUGH.x)
    if (ex > 0 && ex < near) { const back = Math.sqrt(near * near - ex * ex); OFF.z = within ? Math.min(OFF.z, z0 - back) : Math.max(OFF.z, z1 + back) }
  }
  return OFF
}
const OFF = { x: 0, z: 0 }
/** how far off the one either side (`s`) one is to be kept: `r`, or as near it as their way has them (x, `zo` out from the leaves' line), if that's nearer */
const nearOf = (x: number, zo: number, s: number, r: number) => Math.min(r, Math.hypot(Math.min(0, s * (x - DOOR_THROUGH.x) - BESIDE), zo))
/** how far back across it one stepped (ax, az) aside of their way is kept: no further off its middle than that, or than their own way has them */
export function backThrough(x: number, z: number, vz: number, ax: number, az: number) {
  if (!onThrough(x, z)) return 0
  const side = doorSide(z + az, vz), own = x - DOOR_THROUGH.x, at = own + ax
  return Math.min(Math.max(side, own), Math.max(Math.min(-side, own), at)) - at
}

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

/** (shutting) how far from the end of its run it's knocked against the jamb */
const SHUT_KNOCK = 0.15
/** how far open it shows at `k` along its run (0 shut, 1 open): opening, a beat as the hand takes it, then rolled quickly and slowing to its
 * stop; shutting, run in and knocked against the jamb a little before the end, a small rebound out, and home. Never past shut */
export function doorShown(k: number, opening: boolean): number {
  const t = Math.min(1, Math.max(0, k))
  if (opening) {
    if (t < 0.06) return 0
    const u = (t - 0.06) / 0.94
    return 1 - (1 - u) ** 3
  }
  if (t > SHUT_KNOCK) { const u = (t - SHUT_KNOCK) / (1 - SHUT_KNOCK); return u * u * (3 - 2 * u) }
  return 0.018 * Math.sin((Math.PI * t) / SHUT_KNOCK)
}

/** (item 1146, the owner's item 410: 「客人進來的時候會先開拉門再脫鞋」: a customer slides it open themselves, it doesn't open on its own as
 * they come near) a customer's hand at its pull over DOOR_PULL_S at the door: out to the pull and onto it, drawing the leaf along with it,
 * quicker as it goes, to DOOR_DRAWN of its way, let go there and back to their side, the leaf rolling on open from the speed it was let go
 * at, slowing to its stop. `hand` how far their hand's out to the pull (0 to 1), `drawn` how far open it's been slid (as shown, 0 to 1) */
export const DOOR_PULL_S = 1.2, DOOR_DRAWN = 0.45
/** (item 2012) how high up the leaf a hand slides it, of how big they are (their height 1.07): on its stile, on their toes, under the pull: that's over their heads, and their arms are short */
export const DOOR_HAND_UP = 0.78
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

/** (item 1733) the run's place at which, shutting, it shows `shown` open: doorShown's shutting curve (past the knock) backwards, for the leaf
 * slid shut to there by a hand, to roll on home from there */
export function doorKShutting(shown: number): number {
  const s = Math.min(1, Math.max(0, shown))
  if (s <= 0) return 0
  return SHUT_KNOCK + (1 - SHUT_KNOCK) * (0.5 - Math.sin(Math.asin(1 - 2 * s) / 3))
}
/**
 * (item 1733, the owner's 「老闆端魚出去餵食貓咪時開門，一手開門的細節要做到，畫面要合理。」) the owner at the way in with the cat's plate in his
 * other hand, going out to it or in from it: stopped before the door shut, his free hand out to its pull and on it, sliding it open as a
 * customer does (doorPullBeat: the leaf with the hand, let go, rolling open on), his hand back to his side; on through it as it rolls the last
 * of its way (OWN_GO). Through, stopped a step past it, turned back round to it (OWN_TURN_S: about half a turn, eased), his hand out to its pull, on it, and the leaf
 * drawn shut with it, slow to begin with and quicker, let go a little short of shut (OWN_LET), it runs home on its own and knocks; his hand
 * back to his side and turned back round to his way, on.
 * `hand` how far his hand's out on the pull (0 to 1), `drawn` how far open the leaf is as his hand has it (null: not his), `turn` how far
 * he's turned back to the door (0 to 1), `go` whether he walks on
 */
export const OWN_LEAD_S = 0.15, OWN_GO = 0.85, OWN_TURN_S = 0.55, OWN_LET = 0.12
/** the shutting's times (s, from his being turned back to it): the hand on the pull; let go; back to his side */
const SHUT_ON_S = 0.3, SHUT_LET_S = 0.75, SHUT_BACK_S = 1.0
export const OWN_OPEN_S = OWN_LEAD_S + DOOR_PULL_S, OWN_SHUT_S = OWN_TURN_S + SHUT_BACK_S + OWN_TURN_S * 0.6
export function doorShutBeat(t: number): { hand: number; drawn: number | null } {
  const hand = t <= 0 ? 0 : t < SHUT_ON_S ? ease01(t / SHUT_ON_S) : t < SHUT_LET_S ? 1 : t < SHUT_BACK_S ? 1 - ease01((t - SHUT_LET_S) / (SHUT_BACK_S - SHUT_LET_S)) : 0
  if (t <= SHUT_ON_S) return { hand, drawn: 1 }
  if (t < SHUT_LET_S) { const x = (t - SHUT_ON_S) / (SHUT_LET_S - SHUT_ON_S); return { hand, drawn: 1 - (1 - OWN_LET) * x * x } }
  return { hand, drawn: null }
}
export function ownerDoorBeat(kind: 'open' | 'shut', t: number): { hand: number; drawn: number | null; turn: number; go: boolean } {
  if (kind === 'open') {
    const b = doorPullBeat(t - OWN_LEAD_S)
    return { hand: b.hand, drawn: b.drawn, turn: 0, go: t >= OWN_LEAD_S && b.drawn >= OWN_GO }
  }
  const back = OWN_TURN_S + SHUT_BACK_S - OWN_TURN_S * 0.4
  const turn = t <= 0 ? 0 : t < OWN_TURN_S ? ease01(t / OWN_TURN_S) : t < back ? 1 : 1 - ease01((t - back) / OWN_TURN_S)
  const b = doorShutBeat(t - OWN_TURN_S)
  return { hand: b.hand, drawn: b.drawn, turn, go: t >= OWN_SHUT_S }
}
