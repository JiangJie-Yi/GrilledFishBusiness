/**
 * A face's life between its expressions (item 368, the owner's, 2026-11-19: 「人物表情實在很僵硬」: a face was one of eight pictures, swapped
 * in a frame; a blink every 3.4 s on the dot, one frame shut; the eyes never anywhere but straight ahead): what the eyes and the mouth are
 * doing at a moment, for any figure (the owner, the staff, the customers), each its own by its seed.
 *  - a blink closes and opens: half shut, shut, half shut, open (down quick, up slower, 0.25 s in all), at no fixed beat (3 to 6 s apart, each a
 *    little their own; a cool one's further apart, `tempo`), now and then twice (item 1855: 「即便是冷淡平靜的角色性格，也要有符合活人的感覺」);
 *  - a new face comes through a blink: the eyes close on the old one and open on the new (an animator's way of hiding the swap), never cut;
 *  - the eyes glance aside now and then while the figure's at ease, and go first where the head's turning;
 *  - a word said: the mouth by its line's own characters (game/world/speechPace's mouthOf: item 1885), or, with no line up (two chatting), in
 *    syllables, about six and a half to the second, a phrase and a pause; wider and oftener wide the louder they are; shut once it's said.
 * Pure (no three, no React): the figures map what it says onto their pictures (scene/faceSheet's frames).
 */

/** a blink's parts (s): down to half, shut, up from half */
export const BLINK_HALF = 0.04
export const BLINK_SHUT = 0.1
export const BLINK_UP = 0.11
export const BLINK_LEN = BLINK_HALF + BLINK_SHUT + BLINK_UP
/** between blinks (s, times how slow theirs come: FaceLife's `tempo`), how far off that each one's own may be, and how often one's a double */
export const BLINK_GAP: [number, number] = [3, 6]
export const OWN_BLINK = 0.1
export const DOUBLE_BLINK = 0.2
/** (item 1855) a new face waits this long after the last blink for the one it comes through (s): two of them wanted by turns, a frame each, set the blink off
 * again and again on its way up, and the eyes stood half shut for as long as that went on (the owner's 24 s at his fire) */
export const BLINK_REST = 0.35
/** (item 1855) glad for a long while (a good meal's: a whole minute), the smile comes and goes, the eyes open between: shut in their arcs all that time
 * was a mask. How long it's on at first, then off and on again (s) */
export const GLAD = { first: [2.8, 3.8], off: [3, 5.5], on: [1.8, 3] } as const satisfies Record<string, readonly [number, number]>
/** whether it shows, `s` into it (seconds), for one of `seed`; (item 1969) `much`: longer on and sooner back for one given to smiling, the other way for one who isn't */
export function gladShows(seed: number, s: number, much = 1): boolean {
  let t = span(GLAD.first, draw(seed, 91)) * Math.min(1, much)
  if (s < t) return true
  for (let i = 0; i < 200; i++) {
    t += span(GLAD.off, draw(seed, 92 + i * 2)) / much
    if (s < t) return false
    t += span(GLAD.on, draw(seed, 93 + i * 2)) * Math.sqrt(much)
    if (s < t) return true
  }
  return false
}
/** a glance aside: how long it's held, how long between (s) */
export const GLANCE_HOLD: [number, number] = [0.5, 1.4]
export const GLANCE_GAP: [number, number] = [2.5, 7.5]
/** (item 1855) at their work the eyes come up off it too, this many times as seldom, and as short as this against one at ease */
export const WORK_GLANCE = { gap: 2.2, hold: 0.6 } as const
/** the head turning faster than this (rad/s): the eyes look that way */
export const TURN_LOOK = 0.12
/** a syllable (s), and a phrase of them (item 1885): so many said, then the mouth shut for the last two or three of them */
export const SYLLABLE = 0.155
export const PHRASE = 12
/** where in a syllable the mouth's open (0..1), and where it's all the way: open, wide, on its way shut */
export const SAID = { open: 0.1, wide: 0.24, close: 0.7, shut: 0.86 } as const
/** how often a syllable's a wide one, for one as loud as `loud` (0..1: game/world/speechPace's Voice) */
export const wideShare = (loud: number) => Math.min(1, Math.max(0, 0.1 + 0.85 * loud))
/** a syllable's mouth, `u` of the way through it */
export const saidAt = (u: number, wide: boolean): 0 | 1 | 2 => (u < SAID.open || u >= SAID.shut ? 0 : wide && u >= SAID.wide && u < SAID.close ? 2 : 1)

export type FaceLife = {
  seed: number
  /** how slow their blinks come against the usual (1; a cool one's more), their own in it */
  tempo: number
  /** a counter for the draws */
  n: number
  /** the blink under way since (s; -1 none), the next due at, one more to follow right after */
  blinkAt: number
  /** and when the last of them was over */
  blinked: number
  nextBlink: number
  again: boolean
  /** a glance aside: which way (-1, 0, 1), till when, the next at */
  look: -1 | 0 | 1
  lookUntil: number
  nextLook: number
  /** the way the last glance went (the next likelier the other way, as eyes come back across) */
  lastLook: -1 | 1
  /** (item 1969) how often they look away and how long for, times the usual (game/staff/nature's Manner) */
  glance: number
  gaze: number
  /** the face shown, and the one wanted (shown once a blink's shut over the change) */
  shown: string
  want: string
}
/** a draw in 0..1 from the seed and the counter: the same figure, the same draws */
export const draw = (seed: number, n: number) => { const x = Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x) }
const span = (r: readonly [number, number], u: number) => r[0] + (r[1] - r[0]) * u

export function newFaceLife(seed: number, face = 'idle', t = 0, slow = 1): FaceLife {
  const tempo = slow * (1 - OWN_BLINK + 2 * OWN_BLINK * draw(seed, 0.75))
  return { seed, tempo, n: 1, blinkAt: -1, blinked: -1e9, nextBlink: t + span(BLINK_GAP, draw(seed, 0)) * tempo, again: false, look: 0, lookUntil: 0, nextLook: t + span(GLANCE_GAP, draw(seed, 0.5)), lastLook: draw(seed, 0.25) < 0.5 ? -1 : 1, glance: 1, gaze: 1, shown: face, want: face }
}

/** a face put on at once, the eyes open on it (item 1827: one that's acted out, game/staff/moodAct: the pop of it is the point, no blink over the
 * change), the next blink and glance a while after; their own again after it comes through a blink as ever */
export function holdFace(s: FaceLife, t: number, face: string) {
  s.shown = s.want = face
  s.blinkAt = -1
  s.again = false
  s.look = 0
  s.nextBlink = Math.max(s.nextBlink, t + 1)
  s.nextLook = Math.max(s.nextLook, t + 1)
}

export type FaceMoment = {
  /** the face to show (a change waits for the eyes to close) */
  face: string
  /** where the eyelids are */
  blink: 'open' | 'half' | 'shut'
  /** a glance aside: -1 one way, 1 the other, 0 ahead */
  look: -1 | 0 | 1
  /** the mouth in a word: 0 shut, 1 a little open, 2 wide; 0 not talking */
  mouth: 0 | 1 | 2
  /** a word of theirs is being said (its mouth shut between two syllables or not) */
  said: boolean
}

/**
 * The face's moment at `t` s (moving `s` on): `want` the face the figure means (its mood, its work); `free` whether its eyes may wander (at
 * ease, not at a task, not talking), `work` though it's at one: seldom and short; `turn` how fast its head's turning (rad/s, + one way); `talk` whether a word
 * of its is up; `mouth` its line's own mouth just now (speechPace's mouthAt); with none, `rate` its syllables against the usual (the speaker's pace,
 * game/world/speechPace, item 1099: an old one's mouth slower, a delinquent's quicker) and `loud` how loud it is (0..1)
 */
export function faceNow(s: FaceLife, t: number, want: string, o: { free?: boolean; work?: boolean; turn?: number; talk?: boolean; rate?: number; loud?: number; mouth?: 0 | 1 | 2 } = {}): FaceMoment {
  // ---- a change of face: a blink set off now, the new face shown from its shut (one under way that hasn't shut yet does for it; past that, or only just
  // over, a moment after)
  s.want = want
  if (s.shown !== want && s.blinkAt < 0 && t - s.blinked >= BLINK_REST) { s.blinkAt = t; s.again = false }
  // ---- blinking at no fixed beat
  if (s.blinkAt < 0 && t >= s.nextBlink) {
    s.blinkAt = t
    s.again = draw(s.seed, s.n++) < DOUBLE_BLINK
  }
  let blink: FaceMoment['blink'] = 'open'
  if (s.blinkAt >= 0) {
    const u = t - s.blinkAt
    if (u >= BLINK_HALF && u < BLINK_HALF + BLINK_SHUT) s.shown = s.want
    if (u < BLINK_HALF) blink = 'half'
    else if (u < BLINK_HALF + BLINK_SHUT) blink = 'shut'
    else if (u < BLINK_LEN) blink = 'half'
    else {
      // (over: a second straight after it, or the next a while off)
      s.nextBlink = s.again ? s.blinkAt + BLINK_LEN + 0.07 : t + span(BLINK_GAP, draw(s.seed, s.n++)) * s.tempo
      s.again = false
      s.blinkAt = -1
      s.blinked = t
    }
  }
  // ---- the eyes: first where the head's turning; at ease, a glance aside now and then
  let look: FaceMoment['look'] = 0
  if (o.talk || !o.free) { s.look = 0; s.nextLook = Math.max(s.nextLook, t + 1) }
  else if (Math.abs(o.turn ?? 0) > TURN_LOOK) look = (o.turn ?? 0) > 0 ? 1 : -1
  else {
    if (s.look !== 0 && t >= s.lookUntil) { s.look = 0; s.nextLook = t + (span(GLANCE_GAP, draw(s.seed, s.n++)) * (o.work ? WORK_GLANCE.gap : 1)) / s.glance }
    if (s.look === 0 && t >= s.nextLook) {
      s.look = draw(s.seed, s.n++) < 0.7 ? (-s.lastLook as -1 | 1) : s.lastLook
      s.lastLook = s.look
      s.lookUntil = t + span(GLANCE_HOLD, draw(s.seed, s.n++)) * (o.work ? WORK_GLANCE.hold : s.gaze)
    }
    look = s.look
  }
  // ---- the mouth in a word: its line's own; or each syllable open in its middle, wide or a little by the draw, shut a while at a phrase's end
  let mouth: FaceMoment['mouth'] = 0
  if (o.talk && o.mouth !== undefined) mouth = o.mouth
  else if (o.talk) {
    const k = t * (o.rate ?? 1) / SYLLABLE + s.seed * 3.1, i = Math.floor(k), u = k - i, r = draw(s.seed + 7, i)
    const phrase = Math.floor(i / PHRASE), rest = draw(s.seed + 3, phrase) < 0.5 ? 2 : 3
    if (i - phrase * PHRASE < PHRASE - rest) mouth = saidAt(u, r < wideShare(o.loud ?? 0.5))
  }
  return { face: s.shown, blink, look, mouth, said: !!o.talk }
}
