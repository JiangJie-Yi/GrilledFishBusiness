/**
 * (item 1561, the owner's 「扇子請配在老闆腰間，有時會放在桌上」) where the owner's uchiwa is, and how it goes from one place to another: in its
 * holder on the cook table (團扇立て, on the seasonings' ledge), tucked in at his waist (its handle down behind his apron's cord, its paper up
 * against his side), or in his right hand, fanning the coals.
 *
 * Through business it's kept on him: drawn from his waist for a bout of fanning and tucked back in after. Now and then it's put down on the
 * table instead: something needing both his hands comes up as he fans (a piece to carry off the fire, a skewer to push through), and the
 * fan's put back in its holder there and then; the next bout he takes it up from there, and after that bout it's at his waist again. Shut
 * (the night's leaving, and after), it's put back in its holder: fanned from it and put back after, and taken off his waist at his first free
 * moment at his place, before he goes off for the night (to the till, a cat, his bath, his futon). In his nightwear it's never on him.
 *
 * Every move a hand's: out to the fan first (back to his waist, out to its holder), it's taken, pulled out along its handle, brought where
 * it's going (past where it's going a little, if that's his hand: the fan's follow-through), pushed in along its handle (a little past and
 * back: pressed home), held a beat, and the hand let go back to what it's doing. Out of sight, at once. Timed by how far it goes in the
 * game (staff/bossFanPose: from his waist round his right side, clear of his head, and up behind the rack over it to where he fans, 1.1 to
 * 1.3 of his own height's units; his hand out to its holder's grip 0.66): about 2.3 of those a second on the way, 4 to 5 at the quickest
 * (0.07 to 0.08 a frame), a quick hand's, not a flick that skips frames. His hand out to it and back to what it's doing after, round his
 * side from before him (at his fire, his board: 0.85 of his units away), in 0.3 s (in 0.16 his hand went 8 of his units a second at the
 * quickest, 0.26 a frame: it jumped).
 * Pure: Boss's frame steps it (`fanStep`) and draws the fan and his hand from it (`fanBeat`).
 */

export type FanPlace = 'holder' | 'waist' | 'hand'
export type FanMoveKind = 'take' | 'draw' | 'tuck' | 'put' | 'stash'

/** each beat of a move, as a share of it: [from, to] (none: not in this move) */
export type FanBeats = {
  /** the hand out to the fan where it is */
  reach?: [number, number]
  /** the fan pulled out along its handle (up out of the cord, or its holder) */
  out?: [number, number]
  /** brought from there to where it's going */
  carry: [number, number]
  /** pushed in along its handle where it's going */
  in?: [number, number]
  /** the hand on it there a beat */
  hold?: [number, number]
  /** the hand back to what it's doing */
  back?: [number, number]
}
export type FanMove = { from: FanPlace; to: FanPlace; s: number; beats: FanBeats }

/**
 * The moves: how long each takes (s) and its beats. Drawn: back to his waist first (the anticipation), out, up and over to the fire, a
 * little past (`OVER`, the follow-through) and settled into his stroke (0.99 s); tucked: down round his side and in behind the cord,
 * pressed home and a beat with his hand on it, and his hand back (1.08 s). From the holder and back to it, nearer his hand: 0.73 and 0.8 s;
 * off his waist into the holder, round his side and over the counter, 1.5 s. (The shop measured, item 1561: drawn in 0.42 s and tucked in
 * 0.46, straight up past his head, the fan crossed 0.2 of the shop a frame and went through the side of his head; then 0.95, 1, 0.68, 0.75
 * and 1.4 s, his hand round his side at the cook table's height, through its chopping board: kept up over it, the longer way round, his
 * hand's given that much longer to go round, no quicker than it was, 5 of his heights a second at most)
 */
export const FAN_MOVES: Record<FanMoveKind, FanMove> = {
  draw: { from: 'waist', to: 'hand', s: 0.99, beats: { reach: [0, 0.385], out: [0.385, 0.46], carry: [0.46, 1] } },
  take: { from: 'holder', to: 'hand', s: 0.73, beats: { reach: [0, 0.452], out: [0.452, 0.562], carry: [0.562, 1] } },
  tuck: { from: 'hand', to: 'waist', s: 1.08, beats: { carry: [0, 0.48], in: [0.48, 0.595], hold: [0.595, 0.648], back: [0.648, 1] } },
  put: { from: 'hand', to: 'holder', s: 0.8, beats: { carry: [0, 0.4], in: [0.4, 0.56], hold: [0.56, 0.625], back: [0.625, 1] } },
  stash: { from: 'waist', to: 'holder', s: 1.5, beats: { reach: [0, 0.253], out: [0.253, 0.31], carry: [0.31, 0.67], in: [0.67, 0.745], hold: [0.745, 0.783], back: [0.783, 1] } },
}
/** how far past his hand the fan goes as it's drawn, of the way (the follow-through, settled back by the end), and past home as it's pushed
 * in at his waist, of its push (pressed down into the cord and let come back up); stood in its holder, a touch only (its handle's in a
 * tube) */
export const FAN_OVER = { hand: 0.06, waist: 0.15, holder: 0.02 }
/** (item 1829) both his hands wanted (a piece to take off the fire): so much brisker about putting it away; and the moment it's out of his hand, stood in
 * its holder, down in his cord or back in the one it was coming out of, that hand's off to what it's wanted for from there (it went all the way home
 * first, and his tongs with it: a second before he'd his tongs in his hand) */
export const FAN_WANTED = 1.2

export type FanState = {
  /** where it is; mid-move, where it was */
  at: FanPlace
  move: FanMoveKind | null
  /** how far into the move (s) */
  t: number
  /** going back the way it came this frame: on its way into his hand and he's left off fanning, its `t` running back down to where it was */
  back?: boolean
}
/** a fan's state as the day begins: in its holder */
export const fanStart = (): FanState => ({ at: 'holder', move: null, t: 0, back: false })

export type FanNow = {
  /** his act's the fan's (the coals fanned by him) */
  fanning: boolean
  /** the shop open and not being shut up: the fan kept on him between bouts */
  business: boolean
  /** what he's at needs both his hands (a piece carried off the fire, a skewer pushed through) */
  bothHands: boolean
  /** at his place at the fire, the holder in his reach, his right hand free for it */
  atHolder: boolean
  /** the one in the holder can be taken up (not in the player's hand) */
  free: boolean
  /** in his work clothes */
  dressed: boolean
  /** his own figure drawn (not up the stair, behind the staff's door, out on the floor as a figure of his own): out of sight, a move's done
   * at once */
  seen: boolean
}

/** whether he can fan just now: it's on him, or in its holder within his reach and free to be taken */
export const canFan = (s: FanState, n: Pick<FanNow, 'atHolder' | 'free' | 'dressed'>) =>
  n.dressed && (s.at !== 'holder' || s.move !== null || (n.atHolder && n.free))

/** the fan off him: in its holder or on its way back into it. Before he goes off for the night it's there */
export const fanHome = (s: FanState) => s.at === 'holder' && s.move === null

/** the move to make now, from where it is, by what's so; null: it stays */
export function fanMoveFor(s: FanState, n: FanNow): FanMoveKind | null {
  if (s.move) return null
  if (n.fanning) {
    if (s.at === 'waist') return 'draw'
    if (s.at === 'holder') return n.atHolder && n.free ? 'take' : null
    return null
  }
  if (s.at === 'hand') {
    // (through business, back at his waist; put down instead with both his hands wanted, or shut; out of the holder's reach, on him for now)
    if (n.business && !n.bothHands) return 'tuck'
    return n.atHolder ? 'put' : 'tuck'
  }
  // (shut, off him into its holder at his first free moment at his place)
  if (s.at === 'waist' && !n.business && n.atHolder) return 'stash'
  return null
}

/** a frame `dt` (s) on, `s` stepped where it is (nothing made: Boss's frame steps his every frame): a move under way goes on, one done ends
 * where it's going, the next begun as what's so asks. On its way into his hand and he's left off fanning (a piece to take off the fire with
 * both his hands, gone off to something else), it goes back the way it came, as far as it had come, into his cord or its holder again; on
 * into his hand again if he fans again before it's there (item 1561: drawn on into his hand as he reached for a piece, it was brought to the
 * piece as if to fan it, its paper down into the fire). Gives back `s` */
export function fanStep(s: FanState, n: FanNow, dt: number): FanState {
  // (changed into his nightwear: in its holder (it was put there before he went to change; and if it wasn't, it's there now))
  if (!n.dressed) { s.at = 'holder'; s.move = null; s.t = 0; s.back = false; return s }
  if (s.move) {
    const mv = FAN_MOVES[s.move]
    s.back = mv.to === 'hand' && !n.fanning
    const d = n.bothHands ? dt * FAN_WANTED : dt, b = mv.beats
    s.t += s.back ? -d : d
    const off = n.bothHands && (s.back ? s.t <= (b.reach ? b.reach[1] : 0) * mv.s : !!b.hold && s.t >= b.hold[0] * mv.s)
    // (done, or back where it was: out of sight, at once)
    if (!n.seen || off || (s.back ? s.t <= 0 : s.t >= mv.s)) {
      if (!s.back) s.at = mv.to
      s.move = null; s.t = 0; s.back = false
    }
  }
  const next = fanMoveFor(s, n)
  if (next) {
    if (n.seen) { s.move = next; s.t = 0; s.back = false }
    else s.at = FAN_MOVES[next].to
  }
  return s
}

export type FanBeat = {
  /** the fan in his hand now (from its being taken till it's let go); not: where it was or where it's put */
  held: boolean
  /** his hand on its way out to it (0 his own pose .. 1 at it) */
  reach: number
  /** pulled out along its handle (0 home .. 1 out) */
  out: number
  /** from where it was to where it's going (0 .. 1, past 1 a moment as it's drawn: the follow-through) */
  carry: number
  /** pushed in along its handle where it's going (0 not yet .. 1 home; past 1 a moment: pressed home) */
  in: number
  /** his hand back to his own pose (0 on the fan .. 1 his own) */
  back: number
  /** the fan stood in its holder now (not yet taken out of it, or put back and let go) */
  inHolder: boolean
}
/** a beat to be filled (`fanBeat`'s out) */
export const fanBeatOf = (): FanBeat => ({ held: false, reach: 0, out: 0, carry: 0, in: 0, back: 0, inHolder: false })
/** eased both ways */
const smooth = (k: number) => k * k * (3 - 2 * k)
const share = (u: number, b?: [number, number]) => (b ? Math.min(1, Math.max(0, (u - b[0]) / (b[1] - b[0]))) : 0)
/** eased out to 1 + `over` by `top` of the way and eased back to 1 by its end: gone a little past and settled, no start or stop sudden */
const pastAndBack = (k: number, over: number, top = 0.65) =>
  k <= top ? (1 + over) * smooth(k / top) : 1 + over * (1 - smooth((k - top) / (1 - top)))
/** where a move is at `t` (s) into it, into `out` (nothing made with one given) */
export function fanBeat(kind: FanMoveKind, t: number, out: FanBeat = fanBeatOf()): FanBeat {
  const mv = FAN_MOVES[kind], b = mv.beats, u = Math.min(1, Math.max(0, t / mv.s))
  const grabAt = b.reach ? b.reach[1] : 0, letAt = b.hold ? b.hold[0] : b.in ? b.in[1] : 1
  const c = share(u, b.carry)
  const pushed = share(u, b.in)
  const over = FAN_OVER[mv.to]
  out.held = u >= grabAt && u < letAt
  out.reach = b.reach ? smooth(share(u, b.reach)) : 1
  out.out = b.out ? smooth(share(u, b.out)) : mv.from === 'hand' ? 0 : 1
  // (into his hand: past it late in the way, 0.8 of it, and back; not early: the way's quickest then, kept down)
  out.carry = mv.to === 'hand' ? pastAndBack(c, over, 0.8) : smooth(c)
  out.in = b.in ? pastAndBack(pushed, over) : 0
  out.back = b.back ? smooth(share(u, b.back)) : 0
  out.inHolder = (mv.from === 'holder' && u < grabAt) || (mv.to === 'holder' && u >= letAt)
  return out
}
