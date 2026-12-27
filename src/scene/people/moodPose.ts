/**
 * The feelings acted out (item 1827: data/moodActs has the acts and how big they are, game/staff/moodAct when each is begun and what it comes
 * to at any moment) laid over whatever a figure's doing: the body's hop, lean, squash and stretch, the head thrown back or shaken, the arms,
 * the wash over the head. Only how they're drawn: where they go, what they carry and how long their work takes are as they were. What they've
 * no room for just now (a tray in their hands, a knife on the board, bent to the floor) is left out, eased in and out.
 */
import { createContext } from 'react'
import * as THREE from 'three'
import { ACT_CHANNELS, ACT_TINTS, actFelt, far, MOOD_ACTS, tense, TO_SIGHT, type ActFace, type ActMood, type ActPose, WHOLE } from '@/data/moodActs'
import { actS, endAct, faceAt, goesOver, holdOf, missedBy, newAct, offFrom, bodyRound, poseAt, restPose, roundAt, stepAct, tenseOf, toSight, type ActState } from '@/game/staff/moodAct'
import { began, goesAlong, mayAct, newStage, together, type Weight } from '@/game/staff/moodStage'
import { clampReach } from '@/game/guests/motion'
import { PASS_POSES, passPoseOf, type PassPose } from './passPose'
import { MOVES } from './tension'

/** how much of it they've room for (0..1): the body's lean and squash, its hops off the floor, the head's, each hand's (`r` the +x one), and how
 * far out to their sides the arms may go (`wide`: the next one along sat close by them); how far down and forward the head and the body may go
 * (`dip`: a tray or a dish held up before them, the face stays off it); how far back and over to either side (`near`: someone sat right beside
 * them); and how far the whole of them may turn round to whoever's watching (`spin`, radians: moodActs' TO_SIGHT) */
export type Room = { body: number; up: number; head: number; r: number; l: number; wide: number; dip: number; near: number; spin: number }
export const newRoom = (v = 0): Room => ({ body: v, up: v, head: v, r: v, l: v, wide: 1, dip: 1, near: 1, spin: 0 })
/** `dip` with something held up before them; `near` with someone sat right beside them (the till's two seats: a bun went into the next one's head) */
export const HELD_DIP = 0.25
export const BESIDE = 0.25

/** how much is left of going one way with anyone right there (`k` 0..1, passPose's Crowd), or squeezing past someone (`by` 0..1) */
const roomLeft = (k: number, by: number) => 1 - (1 - BESIDE) * Math.min(1, Math.max(0, k, by))

export type Actor = {
  s: ActState
  /** this frame's, as much as they've room for */
  p: ActPose
  /** whether they're at it now, and the face it has them make (null: their own) */
  on: boolean
  face: ActFace | 'proud' | null
  room: Room
  /** the other way about: the one-armed ones with the other hand */
  flip: boolean
  /** each a little their own: how big, and how long before they begin (s, of LAG) */
  own: number
  lag: number
  want: ActMood | null
  /** drawn more than once, and this figure out of sight: what it's told comes over them where it stands (`want` is the one's that's seen then), kept for as
   * long as that goes on; and when it was last to be seen (s) */
  told: ActMood | null
  seenAt: number
  /** whether that's a thing of its own (stepAct's `news`), and when they'd begin on it (s) */
  news: boolean
  wantAt: number
  /** kept back from it just now: as many of the shop at theirs as may be (moodStage); and whether for good (`late`: had late it'd be out of place) */
  kept: boolean
  late: boolean
  /** whose it is, among those of the shop at theirs, when they're drawn more than once, one of them to be seen at a time (null: whoever `act`'s told) */
  as: string | null
  /** not to be seen just now (`sight`): in the toilet with its door shut; another of the figures they're drawn as is the one that's seen */
  hid: boolean
  /** how far round from where they face whoever's watching is (radians: `sight`), and how far into coming round to them (0..1) */
  off: number
  round: number
  /** the turn their head and the whole of them are making (radians), a moment behind where it's to be, and the act it's for (when that began) */
  head: number
  body: number
  since: number
  /** what's been missed of their face over the shoulder they look round by (moodAct's missedBy), where whoever's watching was the last frame (`off`), and
   * when that was (s) */
  missed: number
  offWas: number
  ranAt: number
  /** who's right by them while they're at it (guestbar/passSqueeze has it, on whoever moves them); null: nobody told (the viewer) */
  by: PassPose | null
  /** the expression last pressed in the character viewer (`pressed`), and whether what they were at has been let go of for it, its face off them */
  asked?: string | null
  bare: boolean
  /** how far the tension had been moved as it was last acted out there (item 1918: tension's MOVES) */
  moved?: number
}
/** (s) what comes over several of them at once isn't begun by all in the one frame: up to this long after, each their own; a fright sooner */
export const LAG = 0.34
export const LAG_FRIGHT = 0.12
/** how much bigger or smaller one's are than another's */
export const OWN_SIZE = 0.1
const frac = (x: number) => x - Math.floor(x)
export function newActor(seed: number, as: string | null = null): Actor {
  return { s: newAct(), p: restPose(), on: false, face: null, room: newRoom(), flip: false,
    own: 1 + OWN_SIZE * (2 * frac(Math.sin(seed * 12.71 + 4.1) * 4375.85) - 1), lag: frac(Math.sin(seed * 7.93 + 1.7) * 9241.37), want: null, told: null, seenAt: -1e9, news: false, wantAt: -1e9, kept: false, late: false, as, hid: false, off: 0, round: 0, head: 0, body: 0, since: -1e9, missed: 0, offWas: 0, ranAt: -1e9, by: null, bare: false }
}

/** (in development, `__act(who, mood, t)`: one of them at a feeling now ('*' everyone; an id, 'owner'), held at `t` seconds of it if it's given;
 * mood null: nothing acted out by them till it's let go of with `__act(who)`, for the checks and their pictures) */
type Forced = { mood: ActMood | null; t: number | null; at: number }
const FORCED = new Map<string, Forced>()
/** (in development) what each of them's acting just now, and the times each was begun (`by` each feeling); and each one's own, with what room they
 * have */
const ACTING = new Map<string, { mood: ActMood | null; begun: number; by: Partial<Record<ActMood, number>> }>()
const ACTORS = new Map<string | number, Actor>()
/** who of the whole shop's at it just now (the character viewer's are on none of it) */
const SHOP_STAGE = newStage()
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, {
  __act: (who: string | number, mood?: ActMood | null, t?: number) => {
    if (mood === undefined) FORCED.delete(String(who))
    else FORCED.set(String(who), { mood: mood && mood in MOOD_ACTS ? mood : null, t: t ?? null, at: performance.now() / 1000 })
  },
  __acting: ACTING,
  __stage: SHOP_STAGE,
  __actors: ACTORS,
})

/** of those drawn more than once (`as`), the figure that's to be seen, as last looked; and how long after it was last seen another of theirs still goes on
 * from it (s) */
const SEEN_AS = new Map<string, Actor>()
const SEEN_FOR = 1
/** the one of them out of sight, `a`, at whatever the one that's seen, `o`, is at, however that came over them (what's heard where he's left standing isn't
 * what's heard where he's seen): coming to be the one that's seen it's half way through the same cheer, the arms and the head where the other's were (as far
 * as it's room for them, and round to whoever's watching over the same shoulder, a moment to come to its own), with as long to go before the next */
function goAlong(a: Actor, o: Actor) {
  const s = a.s, q = o.s
  s.mood = q.mood; s.at = q.at; s.hold = q.hold; s.size = q.size; s.want = q.want; s.cutAt = q.cutAt; s.news = q.news; s.left = q.left
  Object.assign(s.last, q.last); Object.assign(s.from, q.from)
  a.want = o.want; a.news = o.news; a.wantAt = o.wantAt; a.kept = o.kept; a.late = o.late; a.flip = o.flip; a.bare = o.bare
  Object.assign(a.room, o.room)
  a.head = o.head; a.body = o.body; a.since = o.since
  a.off = o.off; a.offWas = o.offWas; a.missed = o.missed
  if (s.mood && a.as !== null) goesAlong(SHOP_STAGE, a.as, s)
}

/** (in development) one's gone from the shop: no more of them kept */
export const forgetActor = (who: string | number) => { ACTORS.delete(who) }

/** where whoever's watching is from them, a frame's, whether they're to be seen at all, and who's right by them: `o` the frame they stand in as they face
 * (their place's, before any act turns them) */
export function sight(a: Actor, o: THREE.Object3D, camera: THREE.Object3D) {
  let up: THREE.Object3D | null = o
  while (up?.visible) up = up.parent
  a.hid = !!up
  a.by = a.on ? PASS_POSES.get(o) ?? passPoseOf(o) ?? null : null
  const e = o.matrixWorld.elements, c = camera.matrixWorld.elements
  a.off = offFrom(Math.atan2(c[12] - e[12], c[14] - e[14]) - Math.atan2(e[8], e[10]), a.on ? a.off : 0)
}
const TURNED = { head: 0, body: 0 }
/** the head's own shake and the turn of it together, at the most (radians) */
const HEAD_TURN = TO_SIGHT.back + 0.2
/** how soon it's followed as whoever's watching goes round them, or they walk round (per s), and no faster than this, their head and the whole of them
 * (radians a second, the page's own clock's, as the acts go): by a share of what was left alone, the head was from one shoulder to the other within a frame
 * or two, the back of it between (staff/commuteWalk's turnEase, the same of the way they walk) */
const ROUND_AFTER = 12, HEAD_RATE = 8, BODY_RATE = 5
const follow = (from: number, to: number, s: number, rate: number) => from + Math.min(rate * s, Math.max(-rate * s, (to - from) * Math.min(1, s * ROUND_AFTER)))
/** the least of that there's still left of their own, their feet taking them round the same way (or whoever's watching going round them): as fast a turn
 * again on top of the other, off from their place half way through looking back over their shoulder, was a whip of it, half way round in a frame or two */
const OWN_LEAST = 0.2
/** one of a size this small or less does it where they stand, one of the other or more comes all the way round */
const ROUND_FROM = 0.5, ROUND_ALL = 0.9
const ease = (from: number, to: number, k: number) => (Math.abs(to - from) < 0.004 ? to : from + (to - from) * k)
/**
 * A frame of it: `want` what comes over them just now (null: nothing), `room` what they've free for it, `now` and `dt` in seconds, `size` how big
 * this one is, `most` how long at the most before they begin (s: none, for what's come to them alone), `news` a thing of its own (stepAct's), `weight` how
 * much it matters that it's seen, with the rest of the shop at theirs (moodStage; null: nothing to do with them, the character viewer's). True while
 * they're at it: `a.p` what to lay on, `a.face` their face.
 */
export function act(a: Actor, who: string | number, want: ActMood | null, room: Room, now: number, dt: number, size = 1, most = LAG, news = false, weight: Weight | null = null): boolean {
  if (import.meta.env?.DEV) ACTORS.set(who, a)
  let ran = now - a.ranAt
  a.ranAt = now
  // (the one of theirs that was seen last; not one long gone, whatever that was at is over)
  const last = a.as === null ? undefined : SEEN_AS.get(a.as), seen = last && now - last.seenAt < SEEN_FOR ? last : undefined
  if (a.as !== null && !a.hid && last !== a) {
    SEEN_AS.set(a.as, a)
    // (come to be the one that's seen: on from where the other was, one put there only now too, that's had no time to go along with it. And what it's been
    // told as it stood out of sight isn't come over them only now: they were seen at it elsewhere, or not at all. Back at his fire at the end of a start,
    // the face still asked for there, the owner had it all over again)
    // (and from when the other was last gone through, this same frame maybe: its head on its way round went on for two frames in the one)
    if (seen) {
      goAlong(a, seen)
      ran = now - seen.ranAt
      if (want && want === a.told && want !== a.want) { a.want = a.s.want = want; a.kept = a.late = false }
    }
  }
  if (!a.hid) a.seenAt = now
  a.told = a.hid || want === a.told ? want : null
  // (the shop stood still, `dt` none of it (the developer's mode, the day's sheet up): nothing more comes over anyone, what's begun is gone through: the
  // acts go by the page's own clock, and those cross with the wait stamped away at it again and again in a shop that stood still. Nor is one only now gone
  // out of sight, no other of theirs seen yet, told anything (the staff's hear nothing there): whichever's seen next goes on from what it had)
  if (dt <= 0 || (a.hid && seen === a)) { want = a.want; news = a.news }
  // (grumbling at the wait and then walking out over it: the same feeling, another thing of theirs)
  if (want !== a.want || (news && !a.news)) { a.want = want; a.kept = a.late = false; a.wantAt = now + a.lag * (want === 'surprise' ? Math.min(most, LAG_FRIGHT) : most) }
  a.news = !!want && news
  const f = FORCED.size ? FORCED.get(String(who)) ?? FORCED.get('*') : undefined
  // (out of sight: at what the one of their figures that's seen is at, the arms and the head left where that one has them)
  const along = !f && a.hid && !!seen && seen !== a
  let t = now
  if (f && !f.mood) { a.s.mood = null; a.s.want = null } else if (f?.mood) {
    // (held at a moment of it, or gone through once from when it was asked for; with what's free of them now)
    if (!a.on || a.s.mood !== f.mood) Object.assign(a.room, room)
    a.s.mood = f.mood
    a.s.at = f.t !== null ? now - f.t : f.at
    a.s.hold = holdOf(f.mood)[0]
    a.s.size = a.own
    a.s.cutAt = -1e9
    a.s.want = f.mood
    a.bare = false
  } else if (along) goAlong(a, seen)
  else {
    // (`heard`: they've begun on it, or needn't (stepAct's `again`): nobody's asked for a place for it again. A thing of its own is asked for as it comes,
    // though they've been at the same: one walking out half way through a grumble went at it over three at theirs)
    const had = a.s.mood, since = a.s.at, heard = a.s.want === want && (!news || a.s.news)
    let due = now >= a.wantAt || heard ? want : null
    // (no room for one more of the shop just now: it's on their face alone, till there is, if it's still on them by then. Not a fright, had late, nor what's
    // come over several of them at once (a treat for all the staff: the rest cheering once the three had done was a second wave of it), but one walking out
    // has their turn yet. Nor is anything begun while the shop stands still, nor by one out of sight)
    if (weight && due && !heard) {
      if (dt <= 0 || a.hid) due = null
      else if ((a.late && weight !== 'sure') || !mayAct(SHOP_STAGE, a.as ?? who, due, weight, now, a.wantAt)) {
        if (!a.kept) a.late = due === 'surprise' || (weight !== 'lost' && together(SHOP_STAGE, due, now))
        a.kept = true
        due = null
      } else a.kept = false
    }
    stepAct(a.s, due, now, a.own * size, news)
    if (a.s.mood && (a.s.mood !== had || a.s.at !== since)) {
      a.bare = false
      if (weight) began(SHOP_STAGE, a.as ?? who, weight, a.s, now)
      // (begun: with the hand that's free, for the one-armed)
      if (!had) { a.room.body = room.body; a.room.up = room.up; a.room.head = room.head; a.room.r = room.r; a.room.l = room.l; a.room.wide = room.wide; a.room.dip = room.dip; a.room.near = room.near; a.room.spin = room.spin }
      a.flip = room.l < 0.5 && room.r >= 0.5
      if (import.meta.env?.DEV) {
        const was = ACTING.get(String(who)), by = was?.by ?? {}
        by[a.s.mood] = (by[a.s.mood] ?? 0) + 1
        ACTING.set(String(who), { mood: a.s.mood, begun: (was?.begun ?? 0) + 1, by })
      }
    }
  }
  a.on = poseAt(a.s, t, a.p)
  a.face = a.on && !a.bare ? faceAt(a.s, t) : null
  // (item 1854: their eyes to the side their head's about to come round to; nobody to look round to, straight ahead)
  if (a.face === 'lookR' && a.off < TO_SIGHT.open) a.face = a.off < -TO_SIGHT.open ? 'lookL' : null
  a.round = 0
  const by = a.by
  if (!a.on) { if (by) by.yaw = 0; return false }
  t = along ? 0 : Math.min(1, dt * 9)
  const R = a.room, p = a.p
  R.body = ease(R.body, room.body, t); R.up = ease(R.up, room.up, t); R.head = ease(R.head, room.head, t); R.r = ease(R.r, room.r, t); R.l = ease(R.l, room.l, t); R.wide = ease(R.wide, room.wide, t); R.dip = ease(R.dip, room.dip, t); R.near = ease(R.near, room.near, t); R.spin = ease(R.spin, room.spin, t)
  if (a.flip) {
    let v = p.rx; p.rx = p.lx; p.lx = v
    v = p.ry; p.ry = p.ly; p.ly = v
    v = p.rz; p.rz = p.lz; p.lz = v
    p.sway = -p.sway; p.turn = -p.turn; p.shake = -p.shake; p.tip = -p.tip
  }
  p.up *= R.up
  p.sq *= R.body; p.lean *= R.body; p.sway *= R.body; p.turn *= R.body
  p.nod *= R.head; p.shake *= R.head; p.tip *= R.head
  p.nod *= p.nod > 0 ? R.dip : R.near
  p.lean *= p.lean > 0 ? R.dip : R.near
  p.tip *= R.near; p.sway *= R.near
  p.rx *= R.r * R.wide; p.ry *= R.r; p.rz *= R.r
  p.lx *= R.l * R.wide; p.ly *= R.l; p.lz *= R.l
  // (someone right by them, on the way by behind their stool, setting their dish down before them (they're all joy just then), stood beside them,
  // squeezing past: their head and hands not into that one, whichever way they are from it as it's turned; every other way as far as ever)
  if (by) {
    const side = roomLeft(by.beside, by.k), fore = roomLeft(by.before, by.k), back = roomLeft(by.behind, by.k)
    p.nod *= p.nod > 0 ? fore : back
    p.lean *= p.lean > 0 ? fore : back
    p.tip *= side; p.sway *= side
    p.rx *= side; p.lx *= side
    p.rz *= fore; p.lz *= fore
  }
  // (their face round to whoever's watching, as they come up out of getting ready; a small one's done where they stand)
  if (a.off && a.s.mood) {
    a.round = roundAt(a.s, now) * Math.min(1, Math.max(0, (a.s.size * Math.min(1, tenseOf(a.s)) - ROUND_FROM) / (ROUND_ALL - ROUND_FROM)))
    t = along || dt <= 0 || ran > 0.5 ? 0 : Math.min(0.1, ran)
    // (how far their feet have turned them since the last frame, or whoever's watching gone round them)
    const feet = a.offWas - a.off
    // (gone past their back: too much missed of their face by the one shoulder, over the other)
    if (!along) {
      const spin = Math.max(R.spin, room.spin)
      a.missed = missedBy(a.missed, a.off, spin, a.s.mood, t)
      if (goesOver(a.missed, a.off, spin, a.s.mood, actS(a.s) - (now - a.s.at))) { a.off -= Math.sign(a.off) * 2 * Math.PI; a.missed = 0 }
    }
    toSight(a.off, R.spin, a.s.mood, TURNED)
    // (followed as they walk about or go from one feeling into another, not put: from one shoulder to the other it comes round by the front)
    if (a.since === a.s.at || a.s.cutAt === a.s.at) {
      if (feet * (TURNED.head + TURNED.body - a.head - a.body) > 0) t *= Math.max(OWN_LEAST, 1 - Math.abs(feet) / ((HEAD_RATE + BODY_RATE) * t))
      a.head = follow(a.head, TURNED.head, t, HEAD_RATE)
      a.body = follow(a.body, TURNED.body, t, BODY_RATE)
    } else if (!along) { a.head = TURNED.head; a.body = TURNED.body }
    a.since = a.s.at
    a.offWas = a.off
    p.turn += a.body * bodyRound(a.round, a.s.mood)
    p.shake = Math.min(HEAD_TURN, Math.max(-HEAD_TURN, p.shake + a.head * a.round * R.head))
  }
  if (by) by.yaw = p.turn + p.shake
  return true
}
/** (the character viewer, before a frame's `act`) `face` the expression pressed just now: another one than the last, what they're at is let go of there and
 * then, its face off them at once, and the new one's acted out from its beginning, though it be the same act as the last one's (their glad face and their
 * proud one). Pressed half way through a cheer, a face with nothing to act out had waited the three seconds till the cheer was over. (Item 1918: and its
 * tension moved, it's acted out again, as soon as what they're at is over: that goes by it meanwhile) */
export function pressed(a: Actor, face: string | null, now: number) {
  if (a.asked === face && (a.moved === MOVES.now || a.on)) return
  a.asked = face
  a.moved = MOVES.now
  a.s.as = face === 'happy' || face === 'proud' ? face : null
  a.want = a.s.want = null
  a.s.news = false
  a.bare = true
  endAct(a.s, now)
}
/** one's gone, or drawn elsewhere: nothing left half way */
export function dropAct(a: Actor) {
  a.s.mood = null
  a.s.want = null
  a.on = false
  a.face = null
  a.round = 0
  if (a.by) a.by.yaw = 0
  a.by = null
  for (const c of ACT_CHANNELS) a.p[c] = 0
}
/** a figure inside it makes the face asked of it and no more, square on: its feeling's colour over it (`tinted`), nothing of the act (the character
 * viewer's pictures of each expression, item 1826) */
export const FaceOnly = createContext(false)
export function tinted(a: Actor, mood: ActMood | null, size = 1): boolean {
  dropAct(a)
  a.on = !!mood
  a.s.mood = mood
  a.p.tint = mood ? Math.min(1, far('tint') * (size < WHOLE ? size : 1) * tense(actFelt(mood, size))) : 0
  return a.on
}
/** how far through it they are (s from its start), and how long it all is: for whatever's timed by it */
export const actT = (a: Actor, now: number) => (a.s.mood ? now - a.s.at : -1)
export const actLen = (a: Actor) => actS(a.s)

/** the body's, over what's set on it this frame: `tall` their height in their own units, their front to +z. Turned first, then leant as they face
 * (its rotation's order YXZ while they're at it, put back by `upright`) */
export function layBody(p: ActPose, body: THREE.Object3D, tall: number) {
  if (body.rotation.order !== 'YXZ') body.rotation.order = 'YXZ'
  if (p.up) body.position.y += p.up * tall
  if (p.lean) body.rotation.x += p.lean
  if (p.sway) body.rotation.z -= p.sway
  if (p.turn) body.rotation.y += p.turn
  if (p.sq) {
    // (their volume kept: as much narrower as they're taller)
    const h = 1 + p.sq, w = 1 / Math.sqrt(h)
    body.scale.x *= w
    body.scale.y *= h
    body.scale.z *= w
  }
}
/** nothing acted out: turned as it's always been */
export function upright(body: THREE.Object3D) { if (body.rotation.order !== 'XYZ') body.rotation.order = 'XYZ' }
/**
 * How high up them (their own frame) a head thrown back, nodded or tipped goes round: over the neck and under its own middle (round the neck's foot
 * its chin came up off the collar, 8 cm of dark seen under it at 25 degrees); and how far it's let down as it tips (`SINK` of the tilt's sine, less the
 * `SLACK` its foot is down in the collar at rest): the collar's rim shut on it whichever way it goes, from the models' own outlines at 5 to 40
 * degrees
 */
const TIP_AT = 0.68, SINK = 0.08, SLACK = 0.005
const GIVE = new THREE.Vector3()
/** that, from where a head turned about `neck` (its bone's height up them) is */
export function headGive(p: ActPose, neck: number): THREE.Vector3 {
  const h = TIP_AT - neck, x = h * Math.sin(p.tip), z = h * Math.cos(p.tip) * Math.sin(p.nod), up = Math.cos(p.tip) * Math.cos(p.nod), c = Math.cos(p.shake), s = Math.sin(p.shake)
  return GIVE.set(-(x * c + z * s), h * (1 - up) - Math.max(0, SINK * Math.sqrt(Math.max(0, 1 - up * up)) - SLACK), x * s - z * c)
}
/** and the head's (its rotation in the order YXZ: turned, then nodded, then tipped; `neck` its bone's height up them), over where it's set this
 * frame; `keep` how much of where they were looking is left, coming round to whoever's watching */
export function layHead(p: ActPose, head: THREE.Object3D, neck: number, keep = 1) {
  head.rotation.x += p.nod
  head.rotation.y = head.rotation.y * keep + p.shake
  head.rotation.z -= p.tip
  head.position.add(headGive(p, neck))
}
/** the shoulders (the figures' own frame, the +x one's; the other's mirrored) and how far a hand goes from its own */
export const SHOULDER = { x: 0.2, y: 0.6, z: 0.08 } as const
export const ARM = 0.66
const SH = { x: 0, y: 0, z: 0 }
/** a hand hangs with its fingers down: turned up (radians) by the time it's as high as the head's middle, from half way up the body */
const HAND_UP = -1.4, UP_FROM = 0.4, UP_TO = 0.9
/** a hand's (`side` 1 the +x one), from wherever it's been put this frame: as far as the arm goes, its fingers turned up as it goes up. `rest` where it
 * hangs, for a figure whose hands' places are reckoned from there, their turning its own (the owner's) */
export function layHand(p: ActPose, hand: THREE.Object3D, side: 1 | -1, rest?: THREE.Vector3) {
  const x = side > 0 ? p.rx : p.lx, y = side > 0 ? p.ry : p.ly, z = side > 0 ? p.rz : p.lz
  if (!x && !y && !z) return
  const h = hand.position
  if (rest) h.add(rest)
  h.x += side * x
  h.y += y
  h.z += z
  SH.x = side * SHOULDER.x; SH.y = SHOULDER.y; SH.z = SHOULDER.z
  clampReach(h, SH, ARM)
  if (rest) h.sub(rest)
  else hand.rotation.x += (HAND_UP * Math.min(1, Math.max(0, (h.y - UP_FROM) / (UP_TO - UP_FROM))) - hand.rotation.x) * Math.min(1, Math.abs(y) / 0.3)
}

// ---- the wash over the head ---------------------------------------------------------------------------------------------------------------

/** a stretch of a figure's points that's its head's skin: their colours (`col`, their own), the colour they have (`base`, linear) and how high
 * up the face each is (0 the chin, 1 the brow and up) */
/** (item 1951: `lit`: how much each takes of a light held before the chest: litFrom) */
export type HeadSkin = { col: THREE.BufferAttribute; start: number; count: number; base: THREE.Color; h: Float32Array; lit?: Float32Array }
/** how high each of the points `start` to `start + count` is on the head, `lo` to `hi` its foot and its top */
export function heightsOn(pos: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, start: number, count: number, lo: number, hi: number): Float32Array {
  const h = new Float32Array(count)
  for (let i = 0; i < count; i++) h[i] = THREE.MathUtils.smoothstep(pos.getY(start + i), lo + (hi - lo) * 0.3, lo + (hi - lo) * 0.75)
  return h
}
/** (item 1951, the owner's 「使用手機的時候要有點回饋感」) how much each of them takes of what a phone held up before the chest gives off: the front of the face, the chin and the cheeks more than the brow */
export function litFrom(pos: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, start: number, count: number, lo: number, hi: number): Float32Array {
  const w = new Float32Array(count), mid = (lo + hi) / 2, r = (hi - lo) / 2
  for (let i = 0; i < count; i++) w[i] = THREE.MathUtils.smoothstep((pos.getZ(start + i) * 0.8 - (pos.getY(start + i) - mid) * 0.6) / r, 0.1, 0.85)
  return w
}
/** one's head as it was made, whatever's on it (a copy of a figure's, taken while it was red with rage) */
export function plainHead(skins: readonly HeadSkin[]) {
  for (const { col, start, count, base } of skins) {
    for (let i = 0; i < count; i++) col.setXYZ(start + i, base.r, base.g, base.b)
    col.addUpdateRange(start * col.itemSize, count * col.itemSize)
    col.needsUpdate = true
  }
}
/** what's on a head now, so it's written only as it moves */
export type HeadWash = { mood: ActMood | null; k: number; gloom: number; r: number; g: number; b: number }
export const newWash = (): HeadWash => ({ mood: null, k: 0, gloom: 0, r: 0, g: 0, b: 0 })
/** (item 1951) how much a phone's screen lit up brightens the face over it, at its most; in how many steps (written again only at a step) */
const GLOW = 0.42, GLOW_STEPS = 12
const step = (x: number) => Math.round(x * GLOW_STEPS) / GLOW_STEPS
const SRGB = new THREE.Color(), DONE = new THREE.Color()
/** worn out (item 1087, StaffFigure): what the head's shaded toward, linear, and how far at the most over the brow, a third of it at the chin */
export type Gloom = { c: THREE.Color; most: number; low: number }
/**
 * The wash of the feeling they're at over the head (`k` of it, 0..1), over the shade they've on worn out (`gloom` of it): their own colours
 * written, the program as ever; nothing written while nothing's changed. The feeling's mixed as it's painted (sRGB: linear, a little red went
 * pink over the whole head). (item 1951: `glow`: their phone's light on it)
 */
export function washHead(skins: readonly HeadSkin[], w: HeadWash, mood: ActMood | null, k: number, gloom = 0, g: Gloom | null = null, glow: THREE.Vector3 | null = null) {
  const to = mood ? ACT_TINTS[mood] : undefined, on = to ? k : 0, lr = glow ? step(glow.x) : 0, lg = glow ? step(glow.y) : 0, lb = glow ? step(glow.z) : 0
  if (!skins.length || (lr === w.r && lg === w.g && lb === w.b && Math.abs(on - w.k) < 0.02 && !((on === 0) !== (w.k === 0)) && (on === 0 || mood === w.mood) && (gloom === w.gloom || (Math.abs(gloom - w.gloom) < 0.02 && gloom !== 0 && gloom !== 1)))) return
  w.k = on
  w.mood = mood
  w.gloom = gloom
  w.r = lr; w.g = lg; w.b = lb
  const shone = lr + lg + lb > 0
  for (const s of skins) {
    const { col, start, count, base, h } = s
    for (let i = 0; i < count; i++) {
      DONE.copy(base)
      if (gloom && g) DONE.lerp(g.c, gloom * g.most * (g.low + (1 - g.low) * h[i]))
      if (on && to) {
        const m = on * to.k * (to.low + (1 - to.low) * h[i])
        DONE.getRGB(SRGB, THREE.SRGBColorSpace)
        DONE.setRGB(SRGB.r + (to.c[0] - SRGB.r) * m, SRGB.g + (to.c[1] - SRGB.g) * m, SRGB.b + (to.c[2] - SRGB.b) * m, THREE.SRGBColorSpace)
      }
      if (shone && s.lit) { const l = GLOW * s.lit[i]; DONE.r *= 1 + lr * l; DONE.g *= 1 + lg * l; DONE.b *= 1 + lb * l }
      col.setXYZ(start + i, DONE.r, DONE.g, DONE.b)
    }
    col.addUpdateRange(start * col.itemSize, count * col.itemSize)
    col.needsUpdate = true
  }
}
