// (item 1744, the owner's 「其他客人看到看到貓咪有機率會去嚕貓」) A customer passing a stray cat out on the street's strip of earth on their way in
// or out (GuestBar3D's walk in from the street and out to it): game/guests/catPet says whether they go over to it; then off their way to
// beside it (on the side toward their way: CAT_PET.stand's, the owner's), turned to it, bent down to it, their right hand to its head and
// along its back a few times (game/world/catPet's beats, the owner's), up again and back to where they left their way, on along it. The cat
// is told through CAT_PET as for the owner (CAT_PET.guest theirs): it waits for them, turned to them, pushes its head up into the hand, chirps.
// Their walk's time is held meanwhile (while `s.cat` is on, GuestBar3D adds the frame's time to what they've stood), so their way goes on from where
// they left it. Nothing's made each frame: the vectors are the module's, and their run's few points made once as they set off to it.
import * as THREE from 'three'
import { CAT_FEED, CAT_PET } from '@/shops/grill/bar'
import { SHOP } from '@/game/world/shopState'
import { GUEST_PET_P, GUEST_PET_STAND, guestMayPet, type GuestPetAsk } from '@/game/guests/catPet'
import { PET_STROKES, petBeat, petCrouch, petLen, strokeHand } from '@/game/world/catPet'
import { turnToward } from '@/shops/grill/staff/commuteWalk'
import type { Shown } from './seats'
import type { Lang } from '@/data/i18n'
import { GUEST_CAT_PET_SAY } from '@/data/catPetLines'

/** their run to it: walking to beside it (`to`), crouched by it (`pet`), back to their way (`back`); that stage's clock (s); where they left
 * their way, where their way crosses the cat's strip (`via`: there first, then along it, not across the gravel's curb and the steps' corner),
 * and where they crouch (their group's parent's frame), where the stage's walk began; which way they face crouched (toward its
 * middle), the stroke they're in (-1 none yet); how far they're shown by the earth's own edge rather than the walkers' fade in from it (`lit`
 * 0..1: the cat's strip lies a hand or two in from the earth's edge, where those walking in and out are still fading (GROUND_FADE.walk); by
 * it, they're as whole as it is: GuestBar3D's onGround) */
export type GuestCatRun = { stage: 'to' | 'pet' | 'back'; t: number; from: THREE.Vector3; via: THREE.Vector3; at: THREE.Vector3; start: THREE.Vector3; yaw: number; stroke: number; lit: number }

/** how far forward they bend from their feet crouched to it (radians, their figure's stoop: a round body with no knees to bend, so bowed low
 * over it; their hand goes the rest of the way) */
export const GUEST_PET_STOOP = 0.5
/** their mitten's middle this far over its head and its back (the world's units: on its fur, not in it; tests/e2e/_catpet1744.mjs outside git) */
const HAND_UP_HEAD = 0.065, HAND_UP_BACK = 0.055, HAND_LIFT = 0.05
/** how likely a word as they begin (now and then, not every time) */
const SAY_P = 0.5

const V = new THREE.Vector3(), W = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0)
/** (the question put to game/guests/catPet, one for all: filled in afresh each time) */
const MAY: Omit<GuestPetAsk, 'roll'> = { way: 'enter', angry: false, hurry: false, queue: false, catOk: false, inWay: false, taken: false, dist: 0, night: 0, visit: 0, since: 0 }

/** (once a frame, before the customers) nobody's to it whose run's gone (they've left the shop, the shop's shut): it's free again; the
 * night's count back to none while the shop's shut */
export function catFrame(shown: readonly Shown[]) {
  if (!SHOP.open) CAT_PET.guests = 0
  if (CAT_PET.guest < 0) return
  for (const s of shown) if (s.id === CAT_PET.guest && s.cat && s.cat.stage !== 'back') return
  if (CAT_PET.coming) CAT_PET.coming = false
  CAT_PET.guest = -1
}

const ease = (k: number) => k * k * (3 - 2 * k)

/** what's asked of guestCat for one customer this frame (filled in afresh for each: one, not one a customer a frame): whether they're
 * out on the earth before the shop (`out`: coming into sight on it or going out of it, clear of the door's steps), in a huff, hurried (closing, or rain things in hand),
 * held to the queue (called off the bench, others waiting there, another coming in behind them); their pace (their frame's units a second),
 * the frame's time (the game's), the bar's clock (s) */
export const CAT_ASK = { out: false, angry: false, hurry: false, queue: false, v: 0, dt: 0, now: 0 }
export type CatAsk = typeof CAT_ASK

/** whether there's anyone else on their way in from the street just now, not yet up at the door (`waitD` along their way): one going to the cat
 * would keep them out there (the next one in isn't shown till the one before's in) */
export function othersComing(shown: readonly Shown[], s: Shown, waitD: number) {
  for (const o of shown) if (o !== s && o.phase === 'enter' && !o.from && (o.lastD ?? 0) < waitD) return true
  return false
}

/** whether anyone's sat on the waiting bench for a seat (not on their way off it) */
export function benchBusy(sitters: ReadonlyMap<number, { phase: string }>) {
  for (const x of sitters.values()) if (x.phase !== 'out') return true
  return false
}

/** a word to it, crouched by it (data/catPetLines' GUEST_CAT_PET_SAY: a passer-by's) */
export function catWord(lang: Lang) {
  const l = GUEST_CAT_PET_SAY[lang]
  return l[Math.floor(Math.random() * l.length) % l.length]
}

/**
 * One customer on their way in from the street or out to it, this frame, once their place on their way's been drawn (`g` there): whether
 * they go over to the cat, and their run to it if they do (`o`: CAT_ASK). True the frame they'd say something to it (the caller says it).
 */
export function guestCat(s: Shown, g: THREE.Object3D | undefined, way: 'enter' | 'leave', o: CatAsk): boolean {
  const par = g?.parent
  if (!g || !par) return false
  let say = false
  if (!s.cat) {
    if (!o.out || s.catRolled === way) return false
    g.getWorldPosition(V)
    const visit = CAT_PET.guestVisit === CAT_FEED.visits ? CAT_PET.visitGuests : 0
    const m = MAY
    m.way = way; m.angry = o.angry; m.hurry = o.hurry; m.queue = o.queue; m.catOk = CAT_PET.ok || CAT_PET.guestOk; m.inWay = !CAT_PET.ok; m.taken = CAT_PET.coming
    m.dist = Math.hypot(CAT_PET.at.x - V.x, CAT_PET.at.z - V.z); m.night = CAT_PET.guests; m.visit = visit; m.since = o.now - CAT_PET.guestDone
    if (!guestMayPet(m)) return false
    // (their draw, once each way: seen it and not minded to, they walk on by)
    s.catRolled = way
    if (Math.random() >= GUEST_PET_P[way]) return false
    // (beside it on the side the owner'd crouch (toward the door's lane, out of the door's way: strayCat's), nearer it (their arm's short))
    W.copy(CAT_PET.stand).sub(CAT_PET.at).setY(0)
    if (W.lengthSq() < 1e-8) return false
    W.normalize().multiplyScalar(GUEST_PET_STAND).add(CAT_PET.at)
    W.y = CAT_PET.stand.y
    CAT_PET.stand.copy(W)
    const at = par.worldToLocal(W.clone())
    at.y = g.position.y
    // (where their way crosses the strip: the strip's line (the cat's middle to where they crouch) at its nearest to them)
    W.sub(CAT_PET.at).setY(0).normalize()
    const via = par.worldToLocal(V.sub(CAT_PET.at).setY(0).projectOnVector(W).add(CAT_PET.at).clone())
    via.y = g.position.y
    s.cat = { stage: 'to', t: 0, from: g.position.clone(), via, at, start: g.position.clone(), yaw: g.rotation.y, stroke: -1, lit: 0 }
    CAT_PET.coming = true; CAT_PET.gone = false; CAT_PET.visit = CAT_FEED.visits; CAT_PET.guest = s.id
    g.getWorldPosition(CAT_PET.boss)
  }
  const c = s.cat
  c.t += o.dt
  // (it's gone off (waited too long, taken up, frightened), or someone else has it: back to their way from where they are)
  const mine = CAT_PET.guest === s.id && CAT_PET.coming && !CAT_PET.gone
  if (!mine && c.stage !== 'back') { c.stage = 'back'; c.t = 0; c.start.copy(g.position); if (CAT_PET.guest === s.id) { CAT_PET.coming = false; CAT_PET.guest = -1 } }
  let yaw = c.yaw
  s.petK = 0
  s.stoop = 0
  if (c.stage === 'to' || c.stage === 'back') {
    // (by where their way crosses the strip, there and back)
    const a = c.start, b = c.via, e = c.stage === 'to' ? c.at : c.from
    const l1 = Math.hypot(b.x - a.x, b.z - a.z), l2 = Math.hypot(e.x - b.x, e.z - b.z), len = l1 + l2, d = Math.min(len, c.t * o.v), k = len > 1e-4 ? d / len : 1
    if (d < l1) { g.position.lerpVectors(a, b, d / l1); yaw = Math.atan2(b.x - a.x, b.z - a.z) }
    else { g.position.lerpVectors(b, e, l2 > 1e-4 ? (d - l1) / l2 : 1); if (l2 > 1e-4) yaw = Math.atan2(e.x - b.x, e.z - b.z) }
    c.lit = c.stage === 'to' ? Math.max(c.lit, ease(k)) : Math.min(c.lit, 1 - ease(k))
    s.still = false
    if (k >= 1) {
      if (c.stage === 'back') { s.cat = undefined; g.rotation.y = turnToward(g.rotation.y, yaw, o.dt * 1.5); return false }
      c.stage = 'pet'; c.t = 0
      par.worldToLocal(V.copy(CAT_PET.at))
      c.yaw = Math.atan2(V.x - c.at.x, V.z - c.at.z)
    }
  }
  if (c.stage === 'pet') {
    // (a look at it, bent down to it, the right hand out to its head, PET_STROKES strokes from its head along its back (lifted back over it to
    // its head), the hand back, a moment, up again)
    const t = c.t, b = petBeat(t)
    g.position.copy(c.at)
    yaw = c.yaw
    c.lit = 1
    s.still = true
    s.stoop = GUEST_PET_STOOP * ease(petCrouch(t))
    const head = V.copy(CAT_PET.head).addScaledVector(UP, HAND_UP_HEAD), back = W.copy(CAT_PET.back).addScaledVector(UP, HAND_UP_BACK)
    s.petHand ??= new THREE.Vector3()
    if (b.beat === 'reach') { s.petK = ease(b.k); s.petHand.copy(head) }
    else if (b.beat === 'stroke') {
      const n = b.k * PET_STROKES, i = Math.min(PET_STROKES - 1, Math.floor(n)), h = strokeHand(n - i)
      s.petK = 1
      s.petHand.copy(head).lerp(back, h.along).addScaledVector(UP, HAND_LIFT * h.lift)
      if (i !== c.stroke) {
        c.stroke = i
        // (it pushes its head up into the hand at the first and the last (a chirp, its hearts); now and then a word at the first)
        if (i === 0 || i === PET_STROKES - 1) CAT_PET.petAt = performance.now()
        if (i === 0 && Math.random() < SAY_P) say = true
      }
    } else if (b.beat === 'back') { s.petK = 1 - ease(b.k); s.petHand.copy(head) }
    if (t >= petLen()) {
      // (done: it's free again; counted)
      c.stage = 'back'; c.t = 0; c.start.copy(c.at)
      CAT_PET.coming = false; CAT_PET.guest = -1
      if (CAT_PET.guestVisit !== CAT_FEED.visits) { CAT_PET.guestVisit = CAT_FEED.visits; CAT_PET.visitGuests = 0 }
      CAT_PET.visitGuests++
      CAT_PET.guests++
      CAT_PET.guestDone = o.now
    }
  }
  g.rotation.y = turnToward(g.rotation.y, yaw, o.dt * 1.5)
  if (CAT_PET.guest === s.id) g.getWorldPosition(CAT_PET.boss)
  return say
}
