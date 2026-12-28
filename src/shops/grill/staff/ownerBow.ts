// The owner and a customer kept waiting, from where he stands at his fire (item 2023, the owner's 「這邊給個回饋感不夠」): guestbar/calmRun's OWNER_CALM says whom, since when, and which: a word
// to them, his free hand up and his head round to them with a nod, whatever the other hand's at; or an apology, turned to them, half a step back from his fire, bowed from the waist, his hands by
// his sides (game/staff/bow), and in to it again.
// Moved here in his own frame; staff/Boss, whose body it is, asks it as it poses him, and guestbar/ownerWalker's figure of him out on the floor is stooped by `floorBow`.
import * as THREE from 'three'
import { BOW, BOW_LEN, BOW_OVER, BOW_TAKEN, bowAt, bowFace } from '@/game/staff/bow'
import { OWNER_CALM, OWNER_GREET_S, OWNER_TURN_S, ownerCalmT } from '@/shops/grill/guestbar/calmRun'

const V = new THREE.Vector3()
/** the way he turns to the one it's for (his parent's yaw), from where he stands in it (`sx`, `sz`) */
export function toThem(m: THREE.Object3D, sx: number, sz: number) {
  if (!m.parent) return 0
  m.parent.worldToLocal(V.set(OWNER_CALM.x, 0, OWNER_CALM.z))
  return Math.atan2(V.x - sx, V.z - sz)
}

/** half a step back to bow, out of the notch as far as his wooden step goes (his frame's: its end's 0.336 behind his place): the seasonings' ledge is 0.26 before his middle there and as high as
 * his shoulder, and bowed to thirty degrees where he stands his face was a head's half down among its pots. From when, till he's as good as up again (s of ownerCalmT's); how fast, how high it hops;
 * and how far his hips go back under him as he bends */
const STEP = { back: 0.33, from: 0.05, till: OWNER_TURN_S + BOW_TAKEN + BOW.up * 0.55, most: 1.4, hop: 0.03, hips: 0.06 }
/** where he stands for it (`s`, his parent's frame), a frame on: `mouth`, the way out of the notch */
export function bowStep(s: { x: number; z: number }, mouth: readonly [number, number], t: number, dt: number) {
  const far = t > STEP.from && t < STEP.till ? STEP.back / (Math.hypot(mouth[0], mouth[1]) || 1) : 0
  const dx = mouth[0] * far - s.x, dz = mouth[1] * far - s.z, d = Math.hypot(dx, dz)
  if (d < 1e-4) return
  const go = Math.min(d, d * Math.min(1, dt * 8), dt * STEP.most)
  s.x += (dx / d) * go; s.z += (dz / d) * go
}

/** how much further than his body his head goes down as he bows; and how far up his hands come, hung from his shoulders, before him as he does (his frame's: as at the shrine) */
const HEAD = 0.3, HANG = 0.3
/** his body bent at the waist for the bow, `t` into it (ownerCalmT's): his hips' part kept upright, the joint between (`J`, his own frame) held where it is, as he bows at the shrine; and up off
 * the floor a little half way through his step (`off`, how far from his place he is). What his head has of it over that (radians) */
export function bowBody(b: THREE.Object3D, hips: THREE.Object3D | null | undefined, J: THREE.Vector3, t: number, off: number) {
  const k = bowAt(t - OWNER_TURN_S), th = Math.max(BOW_OVER * k, b.rotation.x), c = Math.cos(th), s = Math.sin(th), p = Math.min(1, off / STEP.back)
  b.rotation.x = th
  if (hips) hips.rotation.x = -th
  b.position.y += J.y * (1 - c) + J.z * s + STEP.hop * 4 * p * (1 - p)
  b.position.z = J.z * (1 - c) - J.y * s - STEP.hips * k
  return HEAD * BOW_OVER * k
}
/** and his hands by his sides, straight down from his shoulders however he's bent (from as they hang: Boss's REST) */
export function bowHands(R: THREE.Vector3, L: THREE.Vector3, t: number) {
  const th = BOW_OVER * bowAt(t - OWNER_TURN_S)
  L.copy(R.set(0, HANG * (1 - Math.cos(th)), HANG * Math.sin(th)))
}
export const bowsFace = (t: number) => bowFace(t - OWNER_TURN_S)

/** a word to them: his left hand up by his cheek (from as it hangs, his right's the tongs'), how long it's there (s), his head round to them so far at the most (radians) and its nod */
const HAIL = { hand: [-0.04, 0.34, 0.07] as const, from: 0.06, till: 1.05, turn: 0.75, nod: 0.22, nodAt: 0.3, nodS: 0.55 }
const rise = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c) }
/** his head as he says it: `round`, how far they are off the way he faces */
export function hailHead(t: number, round: number) {
  const k = Math.min(rise(t / 0.25), rise((OWNER_GREET_S - t) / 0.35)), to = Math.atan2(Math.sin(round), Math.cos(round)), n = (t - HAIL.nodAt) / HAIL.nodS
  return { turn: THREE.MathUtils.clamp(to, -HAIL.turn, HAIL.turn) * k, nod: n > 0 && n < 1 ? HAIL.nod * Math.sin(n * Math.PI) ** 2 : 0 }
}
/** whether his hand's to be up to them now; then where, into `L` */
export function hailHand(t: number, L: THREE.Vector3) {
  if (t < HAIL.from || t > HAIL.till) return false
  L.set(HAIL.hand[0] - 0.02 * Math.sin((t - HAIL.from) * 11), HAIL.hand[1], HAIL.hand[2])
  return true
}

/** he's bowing to somebody from his place: nothing taken up at his fire meanwhile (Roasting's) */
export const ownerBows = () => ownerCalmT('sorry') >= 0

const FLOOR = { bend: 0, squat: 0, back: 0, nod: 0 }
/** the figure of him out on the floor serving, bowing before them himself (ownerWalker's StoopShape), `t` into it */
export function floorBow(t: number) {
  if (t >= BOW_LEN) return undefined
  const k = bowAt(t)
  FLOOR.bend = BOW_OVER * k; FLOOR.nod = HEAD * BOW_OVER * k
  return FLOOR
}
