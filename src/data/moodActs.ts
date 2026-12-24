/**
 * How far everyone in the shop goes in their feelings (item 1827, the owner's 「烤魚專案裡的 3D 人物，表情變化不太明顯，請做得活潑一點」 and
 * 「『偏美式』指的是表情的誇張程度，不是畫風。整體風格仍然偏日系」): the faces' shapes and the acting that goes with them, all of it here, so
 * how big it is is one number. The faces stay as they're drawn (each one's own eyes, brows and lines: scene/people/faceSheet); what's here is
 * how far each part of them goes, and how the head and the body go with it.
 */

/**
 * How big, over the whole shop: 1 as it is; `all` over every one of the rest, so 「再大一點」 is all: 1.2 and 「收一點」 is all: 0.8. `face` the
 * drawn faces (the brows', the eyes' and the mouth's way from rest; painted as the page loads), `body` the hops, the leans, the arms and the
 * squash and stretch, `tint` the red, the blue and the pale over the face, `hold` how long a feeling's held.
 */
export const EXAGGERATE = { all: 1, face: 1, body: 1, tint: 1, hold: 1 }
export type Exaggerated = Exclude<keyof typeof EXAGGERATE, 'all'>
/** how far back a head's thrown at the most (radians), however big the rest is made: past it the chin's up off the collar, a gap under it */
export const HEAD_BACK = 0.6
/** one of them with the whole's over it (`hold` its own alone: bigger isn't longer) */
export const far = (k: Exaggerated) => (k === 'hold' ? 1 : EXAGGERATE.all) * EXAGGERATE[k]

/**
 * (Item 1918, the owner's 「可以增加 0-100%的情緒張力表現，也就是每個情緒的細節調整，會讓整體呈現更有真實感」) how strongly each expression's shown, one by one, in
 * percent, the painted face and the acting that goes with it both: at 0 none of it (the face at ease, nothing acted out), at PLAIN as it's drawn and
 * acted here, at 100 the most (MOST times that: a head thrown back and a sleeve have little more to give). The whole shop's, over EXAGGERATE. Only those
 * moved from PLAIN are in TENSION (the character panel sets them, the browser keeps them: scene/people/tension)
 */
export const FELT = ['happy', 'laugh', 'proud', 'focused', 'mad', 'rage', 'sad', 'cry', 'panic', 'surprised', 'shy', 'tired', 'drink', 'talk', 'talkWide'] as const
export type Felt = (typeof FELT)[number]
export const PLAIN = 70
const MOST = 1.3
export const TENSION: Partial<Record<Felt, number>> = {}
/** a percentage as so many times what's drawn and acted here: 0 at 0, 1 at PLAIN, MOST at 100 */
export const strengthOf = (p: number) => (p <= PLAIN ? Math.max(0, p) / PLAIN : 1 + ((Math.min(100, p) - PLAIN) / (100 - PLAIN)) * (MOST - 1))
/** that, for a face (one that isn't an expression, the face at rest, a blink, a glance: 1) */
export const tense = (face: string) => { const p = TENSION[face as Felt]; return p === undefined ? 1 : strengthOf(p) }

/**
 * How many at once, and how often (「同一時間全店最多兩三個人在演，不要此起彼落」): `most` of them at it at once in the whole shop, the customers, the staff
 * and the owner together. The small things (a plate put down before one, how well they liked it, a grumble at the wait) only while fewer than `small` are
 * at it, and a while after the last of anyone's began (`gap` s, at least and at most, another each time: at five every time, a busy evening had one of them
 * cheer every five seconds on the dot, for minutes on end), or with it (two served at once cheer together, within `together` s); and at a plate put down,
 * one who's cheered within `plate` s has a small hop and a glad face for it. Who's let on: game/staff/moodStage
 */
export const STAGE = { most: 3, small: 2, gap: [7, 14], together: 0.8, plate: 45 } as const

/**
 * How a face is pulled, in degrees round the head (faceSheet draws in them), from the same face at rest.
 * `tilt` the brows' inner ends down (+, cross) or up (-, sad, worried); `lift` the whole brow up (+) or down over the eye; `close` the two of
 * them in toward each other; `thick` how many times as thick; `eye` how many times as wide and as tall; `mouth` its half width and its height
 */
export type FaceForm = { tilt?: number; lift?: number; close?: number; thick?: number; eye?: readonly [number, number]; mouth?: readonly [number, number] }
export const FACE_FORMS: Readonly<Record<string, FaceForm>> = {
  // ---- the five feelings, at their biggest
  // (glad: the eyes shut in high arcs, the mouth wide open, its top row of teeth and its tongue)
  laugh: { lift: 4.5, thick: 1.2, eye: [1.36, 1.36], mouth: [17, 23] },
  // (cross: the brows driven down onto the eyes in a V, the eyes cut slantwise under them; the teeth gritted, and (rage) shouting)
  mad: { tilt: 6.2, lift: -3.4, close: 1.6, thick: 1.5, eye: [1.1, 1.08], mouth: [10, 5] },
  rage: { tilt: 7.4, lift: -3.8, close: 2.2, thick: 1.75, eye: [1.2, 1.16], mouth: [16, 22] },
  // (sad: the brows in an 八, the eyes brimming, the mouth pulled down; and (cry) shut, the tears running, wailing)
  sad: { tilt: -6.4, lift: -1.2, close: 0.6, thick: 1.35, eye: [1.14, 1.12], mouth: [8.6, 6] },
  cry: { tilt: -7.4, lift: 0, close: 0.8, thick: 1.5, eye: [1.3, 1.24], mouth: [13, 22] },
  // (surprised: the brows flown up, the eyes as tall as they go, the mouth a tall O)
  surprised: { tilt: -0.6, lift: 9, thick: 1.2, eye: [1.16, 1.44], mouth: [8.4, 21] },
  // (in a flurry: the eyes going round, the brows worried, the mouth a wavering あわわ, gone pale)
  panic: { tilt: -5.4, lift: 3.4, thick: 1.25, eye: [1.42, 1.26], mouth: [18, 17] },
  // ---- the smaller ones, seen all evening: clearer than they were, not at the top of their voice
  happy: { lift: 3, thick: 1.05, eye: [1.22, 1.16], mouth: [9.4, 10] },
  proud: { lift: 3.4, tilt: 1.4, thick: 1.15, eye: [1.22, 1.16], mouth: [10.6, 7.4] },
  shy: { tilt: -3.4, lift: 1.4, mouth: [3.2, 1.6] },
  tired: { tilt: -4, lift: -2.6, mouth: [3.4, 2] },
  drink: { tilt: 4.4, lift: -1 },
  focused: { tilt: 3.6 },
  // (item 1885, the owner's 「人物講話的時候嘴巴要動大些」: they were 3.5 by 2.8 and 5 by 6.4)
  talk: { mouth: [5.6, 7.6] },
  talkWide: { mouth: [10, 17] },
}

// ---- the acting that goes with them ----------------------------------------------------------------------------------------------------
// Each feeling's come into as an animated cartoon's take is: getting ready the other way (shut up small, 0.1 to 0.3 s), out of it in a frame
// or two (the pop), past where it stops and back (the settle), then held long enough to be read across the shop, never quite still (two
// poses gone between: a tremble, a stamp, a sob), and let go. The numbers are a figure's own (it stands about 0.97 tall, its front to +z).

/** the feelings acted out: 開心, 生氣, 難過, 驚訝, 慌張 */
export const ACT_MOODS = ['joy', 'anger', 'sorrow', 'surprise', 'panic'] as const
/** and a quiet one (item 1854, the owner's 「老闆轉頭笑的樣子稍微有點詭異」): pleased with something as he's at his fire, a look round and a smile */
export type ActMood = (typeof ACT_MOODS)[number] | 'smile'
/** the faces an act puts on (both sheets have every one of them: scene/people/faceSheet; `lookR` to whichever side they're looking round to) */
export type ActFace = 'blink' | 'half' | 'lookR' | 'lookL' | 'happy' | 'laugh' | 'mad' | 'rage' | 'sad' | 'cry' | 'surprised' | 'panic'
/** (item 1918) the expression an act of a size comes to, the one whose tension it goes by */
export const actFelt = (m: ActMood, size: number): Felt => (m === 'joy' ? 'laugh' : m === 'anger' ? (size < WHOLE ? 'mad' : 'rage') : m === 'sorrow' ? (size < WHOLE ? 'sad' : 'cry') : m === 'surprise' ? 'surprised' : m === 'panic' ? 'panic' : 'happy')
/**
 * What can be moved: `up` the whole of them off the floor (of their height); `sq` stretched taller (+) or squashed (-), as much narrower or
 * wider (their volume kept); `lean` forward (+) or back, `sway` to their right, `turn` round to their left (radians); the head `nod` down (+) or
 * thrown back (-), `shake` round to their left, `tip` over to their right (radians); each hand from where it hangs (`r` the +x one, `l` the other)
 * out to its side, up, forward; `tint` how much of the feeling's wash is over the head (0..1)
 */
export const ACT_CHANNELS = ['up', 'sq', 'lean', 'sway', 'turn', 'nod', 'shake', 'tip', 'rx', 'ry', 'rz', 'lx', 'ly', 'lz', 'tint'] as const
export type ActChannel = (typeof ACT_CHANNELS)[number]
export type ActPose = Record<ActChannel, number>
/** a moment of an act: when (s from the start; in a loop 0..1 round it), what's moved by then (whatever isn't said is at rest), how it's come to
 * (`snap` quick off and settling: a pop; `fall` slow off and quick at the end: back down onto the floor; else eased at both ends), and the
 * face from the moment it sets off for it */
export type Beat = Partial<ActPose> & { t: number; e?: 'snap' | 'fall'; face?: ActFace }
/**
 * An actor plays to the house: half the shop has its back to the player (the owner and his cooks at the fire; 8 of 17 from the overview), so as
 * one acts, their face comes round to whoever's watching (the camera), no further than it takes to be seen: to `open` (radians) off it, three
 * quarters on, and nobody facing it turns at all. The head goes first, as far as `head`; the rest of the way the whole of them, up to `stand` stood
 * with nothing in hand, `seat` on their seat. One at their work, or walking, the head alone, and as far as `back` then: a look right over the
 * shoulder (the owner's at his fire all evening with his back to the player: a head turned `head` showed an ear). (Item 1854: not smiling or laughing,
 * MoodAct's `back`: a laugh right over the shoulder, held there, was a doll's head turned round.)
 */
export const TO_SIGHT = { open: 0.6, head: 1.15, back: 2.25, stand: 1.5, seat: 0.8 } as const
export type MoodAct = {
  /** getting ready, the pop, past it: from the start (s) */
  in: readonly Beat[]
  /** held: gone round, `s` seconds a round */
  loop: { s: number; beats: readonly Beat[] }
  /** how long it's held (s): at least, and at most while what brought it on goes on */
  hold: readonly [number, number]
  /** and let go (s from the hold's end), the last of it back at rest */
  out: readonly Beat[]
  /** how long before the same feeling's acted out again by the same one (s): what's left meanwhile is its face, and they're at their work */
  again: number
  /** how much of what the whole of them would turn to whoever's watching they do (TO_SIGHT; 1 all of it): cross with someone their body stays more
   * at them, their head alone coming the rest of the way */
  round: number
  /** how far their head goes round alone, the whole of them staying at their work, at the most (radians; TO_SIGHT's `back` if it isn't said) */
  back?: number
  /** how long the head takes to come round, from when, and to turn back (s; moodAct's ROUND_IN and ROUND_OUT, from the start, if it isn't said) */
  turns?: { from: number; in: number; out: number }
  /** the whole of them comes round this much too, at their work or not, a little after the head (radians) */
  follows?: number
}
/**
 * (Item 1901, the owner's 「情緒掌握應該拿捏好，除非很嚴重才有大怒或是大哭」) an act's as much of itself as its size says: at HELD, held in; under WHOLE, the
 * face it comes to is the one short of it: a frown for the shouting one, brimming eyes for the wailing one, less of the wash over their head
 */
export const HELD = 0.6
export const WHOLE = 0.75
export const HELD_FACE: Readonly<Partial<Record<ActFace, ActFace>>> = { rage: 'mad', cry: 'sad' }
/** as far as a neck goes round of itself, a little over (radians): 75 degrees */
const NECK = 1.3
/** both hands the same (out, up, forward) */
const both = (x: number, y: number, z: number) => ({ rx: x, ry: y, rz: z, lx: x, ly: y, lz: z })
export const MOOD_ACTS: Readonly<Record<ActMood, MoodAct>> = {
  // (down into a crouch, up with both arms in a Y and the head thrown back laughing; hopping from side to side)
  joy: {
    in: [
      { t: 0.17, sq: -0.2, nod: 0.24, lean: 0.07, ...both(-0.03, -0.05, -0.08), face: 'happy' },
      { t: 0.29, sq: 0.24, up: 0.19, nod: -0.44, lean: -0.08, ...both(0.13, 0.66, 0.05), e: 'snap', face: 'laugh' },
      { t: 0.46, sq: -0.17, nod: -0.3, ...both(0.17, 0.56, 0.07), e: 'fall' },
    ],
    loop: { s: 0.92, beats: [
      { t: 0, sq: -0.17, nod: -0.3, ...both(0.17, 0.56, 0.07), e: 'fall' },
      { t: 0.24, sq: 0.13, up: 0.12, nod: -0.4, sway: 0.13, tip: 0.16, rx: 0.2, ry: 0.62, rz: 0.05, lx: 0.06, ly: 0.7, lz: 0.05, e: 'snap' },
      { t: 0.5, sq: -0.17, nod: -0.3, ...both(0.17, 0.56, 0.07), e: 'fall' },
      { t: 0.74, sq: 0.13, up: 0.12, nod: -0.4, sway: -0.13, tip: -0.16, rx: 0.06, ry: 0.7, rz: 0.05, lx: 0.2, ly: 0.62, lz: 0.05, e: 'snap' },
    ] },
    hold: [1.84, 2.76],
    out: [{ t: 0.16, sq: 0.05, nod: -0.1, ...both(0.08, 0.2, 0.05), face: 'happy' }, { t: 0.4 }],
    again: 5,
    round: 1,
    back: NECK,
  },
  // (item 1854: the eyes go first, the head after them, his shoulder a little behind; the smile comes up through a blink as he gets there, a chuckle in
  // it, and it's back to his work the way it came. No laugh, no hop, his hands at what they're at)
  smile: {
    in: [
      { t: 0.34, face: 'lookR' },
      { t: 0.44, nod: 0.03, face: 'half' },
      { t: 0.56, nod: 0.02, tip: 0.02, face: 'blink' },
      { t: 1.05, sq: 0.012, nod: -0.09, tip: 0.07, lean: -0.015, face: 'happy' },
    ],
    loop: { s: 0.7, beats: [
      { t: 0, sq: 0.012, nod: -0.09, tip: 0.07, lean: -0.015, face: 'happy' },
      { t: 0.5, sq: -0.008, nod: -0.05, tip: 0.055, lean: -0.005 },
    ] },
    hold: [1.4, 1.4],
    out: [{ t: 0.3, nod: -0.02, tip: 0.03, face: 'happy' }, { t: 1.05 }],
    again: 5,
    round: 1,
    back: 1.1,
    turns: { from: 0.12, in: 0.8, out: 0.95 },
    follows: 0.3,
  },
  // (drawn back with a breath, the red coming up; out of it shouting, the head thrown back, stamping one foot and the other, a fist shaken by
  // the head (their right one, `l`) and the other at the hip; a huff)
  anger: {
    in: [
      { t: 0.22, sq: 0.12, lean: -0.18, nod: -0.06, ...both(0.03, 0.12, -0.06), tint: 0.5, face: 'mad' },
      { t: 0.31, sq: -0.16, lean: 0.16, nod: -0.44, rx: 0.06, ry: 0.07, rz: -0.04, lx: 0.12, ly: 0.64, lz: 0.16, tint: 1, e: 'snap', face: 'rage' },
      { t: 0.46, sq: 0.04, lean: 0.08, nod: -0.36, rx: 0.07, ry: 0.09, rz: -0.02, lx: 0.15, ly: 0.54, lz: 0.05, tint: 1 },
    ],
    loop: { s: 0.6, beats: [
      { t: 0, sq: -0.11, lean: 0.12, sway: 0.1, nod: -0.36, shake: 0.13, tip: 0.07, rx: 0.07, ry: 0.06, rz: -0.02, lx: 0.12, ly: 0.6, lz: 0.2, tint: 1, e: 'fall', face: 'rage' },
      { t: 0.25, sq: 0.06, up: 0.05, lean: 0.05, nod: -0.44, rx: 0.08, ry: 0.1, rz: -0.03, lx: 0.16, ly: 0.52, lz: 0.02, tint: 0.92, e: 'snap' },
      { t: 0.5, sq: -0.11, lean: 0.12, sway: -0.1, nod: -0.36, shake: -0.13, tip: -0.07, rx: 0.07, ry: 0.06, rz: -0.02, lx: 0.12, ly: 0.6, lz: 0.2, tint: 1, e: 'fall', face: 'mad' },
      { t: 0.75, sq: 0.06, up: 0.05, lean: 0.05, nod: -0.44, rx: 0.08, ry: 0.1, rz: -0.03, lx: 0.16, ly: 0.52, lz: 0.02, tint: 0.92, e: 'snap' },
    ] },
    hold: [1.8, 3],
    out: [{ t: 0.24, sq: 0.1, lean: -0.08, nod: -0.14, ...both(0.02, 0.08, 0), tint: 0.8, face: 'mad' }, { t: 0.42, sq: -0.07, lean: 0.06, nod: 0.12, tint: 0.55, e: 'snap' }, { t: 1 }],
    again: 9,
    round: 0.5,
  },
  // (a breath caught; crumpled up; the head thrown back wailing, down in a heap, the fists at the cheeks, sobbing; a sniff)
  sorrow: {
    in: [
      { t: 0.26, sq: 0.07, lean: -0.03, nod: -0.1, ...both(-0.02, 0.2, 0.1), tint: 0.3, face: 'sad' },
      { t: 0.56, sq: -0.17, lean: 0.12, nod: 0.36, ...both(-0.04, 0.26, 0.16), tint: 0.6, face: 'sad' },
      { t: 0.68, sq: 0.06, lean: -0.13, nod: -0.56, ...both(-0.03, 0.36, 0.16), tint: 1, e: 'snap', face: 'cry' },
      { t: 0.86, sq: -0.14, lean: -0.08, nod: -0.46, ...both(-0.04, 0.3, 0.17), tint: 1 },
    ],
    loop: { s: 0.52, beats: [
      { t: 0, sq: -0.14, lean: -0.08, nod: -0.44, ...both(-0.04, 0.29, 0.17), tint: 1, face: 'cry' },
      { t: 0.3, sq: -0.03, up: 0.012, lean: -0.12, nod: -0.56, sway: 0.035, tip: 0.06, ...both(-0.03, 0.34, 0.16), tint: 1, e: 'snap' },
      { t: 0.55, sq: -0.17, lean: -0.06, nod: -0.4, sway: -0.035, tip: -0.06, ...both(-0.04, 0.27, 0.17), tint: 1, e: 'fall' },
      { t: 0.78, sq: -0.08, lean: -0.09, nod: -0.48, ...both(-0.04, 0.31, 0.17), tint: 1 },
    ] },
    hold: [2.08, 3.2],
    out: [{ t: 0.3, sq: -0.09, lean: 0.08, nod: 0.24, ...both(-0.03, 0.2, 0.12), tint: 0.6, face: 'sad' }, { t: 0.95 }],
    again: 12,
    round: 1,
  },
  // (shut up small, the eyes screwed tight; up off the floor, the arms flung wide, the mouth open; held stiff, trembling)
  surprise: {
    in: [
      { t: 0.13, sq: -0.22, lean: 0.12, nod: 0.3, ...both(-0.04, 0.02, 0.06), face: 'blink' },
      { t: 0.2, sq: 0.32, up: 0.17, lean: -0.16, nod: -0.5, ...both(0.19, 0.5, 0.06), e: 'snap', face: 'surprised' },
      { t: 0.36, sq: -0.12, lean: -0.08, nod: -0.32, ...both(0.2, 0.34, 0.1), e: 'fall' },
      { t: 0.5, sq: 0.08, lean: -0.13, nod: -0.42, ...both(0.17, 0.4, 0.1) },
    ],
    loop: { s: 0.17, beats: [
      { t: 0, sq: 0.09, lean: -0.13, sway: 0.016, nod: -0.42, ...both(0.175, 0.41, 0.1), face: 'surprised' },
      { t: 0.5, sq: 0.065, lean: -0.13, sway: -0.016, nod: -0.42, ...both(0.165, 0.39, 0.1) },
    ] },
    hold: [1.19, 1.7],
    out: [{ t: 0.16, sq: -0.07, nod: 0.08, ...both(0.04, 0.1, 0.05) }, { t: 0.4 }],
    again: 2,
    round: 1,
  },
  // (a flinch; gone pale, hopping on the spot, one arm up and the other, the head from side to side; the hands out at their sides, hardly before
  // them: a cook's went 3 cm into the pots at his station)
  panic: {
    in: [
      { t: 0.1, sq: -0.17, lean: -0.05, nod: 0.14, ...both(-0.02, 0.06, 0.05), face: 'blink' },
      { t: 0.18, sq: 0.22, up: 0.12, lean: -0.05, nod: -0.44, ...both(0.13, 0.5, 0.04), tint: 1, e: 'snap', face: 'panic' },
      { t: 0.3, sq: -0.09, sway: 0.08, nod: -0.36, shake: 0.36, rx: 0.13, ry: 0.58, rz: 0.04, lx: 0.12, ly: 0.18, lz: 0.04, tint: 1, e: 'fall' },
    ],
    loop: { s: 0.46, beats: [
      { t: 0, sq: -0.09, sway: 0.1, turn: 0.1, nod: -0.36, shake: 0.42, rx: 0.13, ry: 0.6, rz: 0.04, lx: 0.12, ly: 0.18, lz: 0.04, tint: 1, e: 'fall', face: 'panic' },
      { t: 0.25, sq: 0.07, up: 0.05, nod: -0.42, ...both(0.15, 0.4, 0.05), tint: 1, e: 'snap' },
      { t: 0.5, sq: -0.09, sway: -0.1, turn: -0.1, nod: -0.36, shake: -0.42, rx: 0.12, ry: 0.18, rz: 0.04, lx: 0.13, ly: 0.6, lz: 0.04, tint: 1, e: 'fall' },
      { t: 0.75, sq: 0.07, up: 0.05, nod: -0.42, ...both(0.15, 0.4, 0.05), tint: 1, e: 'snap' },
    ] },
    hold: [1.84, 2.76],
    out: [{ t: 0.2, sq: -0.07, nod: 0.16, ...both(0.02, 0.1, 0.06), tint: 0.6 }, { t: 0.7 }],
    again: 9,
    round: 1,
  },
}
/** the wash each has over the head (sRGB), how much of it at most (over the brow; `low` of that at the chin): a cross head flushed from the brow down,
 * its skin's own at the chin, a sad one a little violet over the brow (its tears, a light blue, are what's seen: on a blue face they were lost), a
 * frightened one gone pale green-blue from the top down (a manga's 青ざめる): two blues, those two were one from across the shop.
 * Chosen by the yellow lamps of the evening, beside the fire (「夜裡黃燈下看一次，不要紅到像受傷」): the lamps take the green and the blue out of what's
 * there, so a red with little of either (it was 0.86, 0.17, 0.1, two thirds of it at the chin) was a sunburn's all over, and the darker violet a bruise's */
export const ACT_TINTS: Readonly<Partial<Record<ActMood, { c: readonly [number, number, number]; k: number; low: number }>>> = {
  anger: { c: [0.93, 0.36, 0.26], k: 0.72, low: 0.5 },
  sorrow: { c: [0.52, 0.58, 0.88], k: 0.38, low: 0.06 },
  panic: { c: [0.62, 0.86, 0.9], k: 0.82, low: 0.25 },
}
