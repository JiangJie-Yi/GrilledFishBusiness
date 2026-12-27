/**
 * (item 1208, the owner's 「貓咪偶爾會在外面打架」) Two of the neighbourhood's cats fighting over the street before the shop, now and then by
 * night (game/world/catFight's plan and beats), drawn as guestbar/strayCat's cat is: two more of its figure, each its own coat, each walking
 * its way along the strip of earth past the curb as any cat does (game/world/strayCats' catWay; waiting for anyone in its way): in from
 * either end, slowing to a stalk once they see each other, the first there waiting for the other low and still; face to face on the bins' side
 * of the door's way, turned side-on, up on stiff legs with their fur on end (body and tail puffed), yowling at each other turn about; a swat
 * or two (a forepaw up and lashed at the other with a spit, the other flinching back with a hiss); up on their hind legs at each other,
 * forepaws batting, a scream; then the loser off at a dash back the way it came, the winner after it a way, stood glaring after it, and back
 * the way it came (some never come to blows: after the stare one backs off and slinks away). Anyone coming near either of them and it's off:
 * each bolts away from them, out round the nearer corner that way; (item 1281) none in the rain, and the rain coming on breaks one off as
 * someone near would (each away at its trot, out of it). Never into the shop, never onto its gravel, never into each other.
 * (Item 2010) They live behind the shop, as the one that comes by does: out of the big carton in the yard one after the other, each round its own side of the house to the front (its way
 * there before its visit's: `pre`) and home again round it and in (`post`), never faded in or out: out of sight only in the carton (game/world/catHome).
 * One thing at a time on the street (strayCat's CATS_OUT): never while a cat's passing or come to be fed, and none of those till a while after.
 * Their voices sounds/catSound's (a growl as they see each other, the yowls, the spits and hisses, the scream), heard from where they are; the
 * owner hears them if he's at his fire (CAT_FIGHT: staff/Boss says something). Made as the shop loads (their program the stray's), hidden
 * while there's no fight.
 * (item 1532, the owner's 「貓咪打架有點生硬」, a shot of the two squaring up: one stood stiff as a post, the other low before it backing off
 * with its tail up) Each part on a spring of its own (game/world/catFightMotion), never set going or stopped all at once: the body first, the
 * head after it a touch past its mark, the tail last, its tip over and back; a held pose alive, each cat to its own beat (its weight
 * shifting, its head's quick looks, its tail lashing in bursts, a forepaw now and then lifted); the one there first, waiting low, up a moment
 * after the other. Nothing slid along the ground: the stare's inching in walked on the way in, a turn on the spot made about its hind paws
 * (its forepaws stepping round), a swat's reach its front thrown in after it (wound up, struck quick, followed through) not a lunge, up into
 * the scuffle with a pounce off the ground, its blows each cat's own; backing down stepped backward low with its tail down and its eyes off
 * the other, slinking away; the winner's head shaken before it goes; each turned round before it goes off its place.
 */
import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { catWay, catWet, catYield, sideWay, type CatCoat, type CatPoint, type CatStreet, type CatVisit } from '@/game/world/strayCats'
import { brawlCloud, newCloud, planBrawl, pokeAt, CLOUD_R, type BrawlPlan, type PokeKind, type PokeNow } from '@/game/world/catBrawl'
import { CREEP, FIRST_FIGHT, SEE, SWAT_S, fightBeat, fightBroken, fightGap, fightsNow, planCatFight, striker, type FightBeat, type FightPlan } from '@/game/world/catFight'
import { LEG_SPRING, PART_SPRING, POUNCE, POUNCE_S, SHAKE_S, STRIKE_SPRING, SWAT_HIT, SWAT_KEYS, blowAt, blowReach, glance, hash01, headShake, keyed, lash,
  newPawOut, newSteps, pawLift, pounceAt, restPaws, riseAfter, ROUND_LEAD, springStep, stepPaws, sway, YAW_SPRING, type PawStepOut, type PawSteps,
  type Spring }
  from '@/game/world/catFightMotion'
import { FIGURE_BOXES } from '@/scene/people/FigureHit'
import { BlobShadow } from '@/scene/effects/BlobShadow'
import { warmLater } from '@/scene/render/Prewarm'
import { tick } from '@/scene/kit/speed'
import { getClock } from '@/ui/kit/clockStore'
import { CAT_FIGHT, nameOver } from '@/shops/grill/bar'
import { growlSound, hissSound, poofSound, screechSound, thwackSound, yowlSound } from '@/shops/grill/sounds/catSound'
import { drawBrawl, hideBrawl, inBrawl, makeBrawlDraw, placeInBrawl, type Basis } from './catBrawl'
import { CATS_OUT, CAT_SCALE, CAT_TIP_TITLE, CAT_URL, COAT_NAME, CREEP_STRIDE, DASH, DASH_S, DEN_DUCK, KEYS, STRIDE, TROT, TROT_STRIDE, WALK, coatOn, gait,
  groundUnder, crouch, dropFace, faceOn, inView, makeFigure, posed, zero, type CatStone, type Figure, type Pose } from './strayCat'
import { RAIN_NOW } from './shopFront'
import { THUNDER_JOLT } from '@/scene/effects/lightning'
import { frightAt } from '@/game/world/catFright'
import { alongScooter } from './scooterNow'
import { denFlap, errandTo, homeWay, homeYield, inTheYard, type HomeMap, type HomeYield } from '@/game/world/catHome'
import { wayLen } from '@/game/world/strayCats'
import type { YardStreet } from '@/game/world/yardCats'
import { CAT_DEN } from './paperArea'
import { VAN_NOW, alongVan } from './vanNow'

/** its pace stalking the other (the street's units a second), and how far a stalk's whole round of steps carries it */
const STALK = WALK * 0.55, STALK_STRIDE = STRIDE * 0.8
/** how far side-on it turns from the other as they square up (radians: its nose round toward the street, its flank to the other) */
const SIDE_ON = 0.7
/** how near they come up on their hind legs (their middles: their forepaws all but meeting; measured, tests/e2e/_catfight1208.mjs) */
const SCUFFLE_GAP = 0.24
/** (item 1532) the stare's inching in (game/world/catFight's CREEP) walked on its way in: over this much of it before its place (the street's
 * units), its steps carrying it (it stood and slid in through the stare) */
const CREEP_IN = 0.45
/** how far it backs off before it turns to go, backing down (the street's units, over BACK_S s: item 1532, stepped backward, slower) */
const BACK_OFF = 0.12, BACK_S = 1.5
/** (item 1532) the one that backed down: how long it slinks off low before it walks (s), at how much of its walk */
const SLINK_S = 1.6, SLINK = 0.6
/** how long the winner waits before it's off after the loser (s) */
const CHASE_AFTER = 0.3
/** the longest either waits for someone in its way on its way in before it gives it up (s) */
const WAIT_MOST = 9
/** game minutes after a fight before the cat that comes by is out again */
const QUIET = 10
/** (item 2010) one out of the carton this much after the other at the least (s); going in, one waits till the other's this much nearer in (the street's units); how fast one that's not
 * run off goes home along the house's sides; how long one's kept from getting home by someone in its way before it's in there anyway, once no one's looking (s) */
const OUT_GAP = 3, IN_GAP = 0.55, HOMEWARD = 0.42, KEPT_MOST = 20
/** how long before the other the first comes to its place (s of walking: the one with the shorter way in sets off that much later than
 * their ways' lengths would have it; the last stretch stalked at about half the pace, it's there 2 to 4.5 s before the other, waiting low) */
const LEAD: [number, number] = [1, 2.5]
/** (item 1532) turning on the spot: about its hind paws (how far behind its middle they are, the street's units: squared up, its fur on end,
 * 0.115; measured, tests/e2e/_pivot1532.mjs), its forepaws stepping round (catFightMotion's stepPaws): each kept where it was set down, its
 * leg turned out at its shoulder as far as that takes (the forepaws' reach from the hind paws (0.13 before its middle) and its shoulders'
 * height over them, the street's units, measured the same way), and how far a forepaw's lifted in its step (at its shoulder, its elbow) */
const PIVOT_BACK = 0.11, PAW_REACH = 0.245, SHOULDER = 0.145, STEP_UP = [0.3, 0.55] as const
/** (item 1532) a forepaw's leg turned out at its shoulder (+: toward its left) for the paw to stay where it was set down, the body turned
 * `dev` from it about its hind paws */
const splayFor = (dev: number) => Math.atan2(-PAW_REACH * Math.sin(dev), SHOULDER)
/** (item 1532) walking off (not bolting), turned round on the spot first (as a turn on the spot: about its hind paws, its forepaws stepping
 * round), till it's turned to within ROUND_GO (the cosine) of its way; its heading led on at most catFightMotion's ROUND_LEAD at a time */
const ROUND_GO = 0.7
/** (item 1532) how long the one there first takes to get up off its crouch (s: its front first, then its hind legs) */
const RISE_S = 0.35
/** (item 1532) its legs' parts and its paws (strayCat's LEG_KEYS: walking, held to their round of steps); how stiff their spring is held to
 * them (/s: a frame behind, as strayCat's STEP_RATE has it) */
const LEGS = new Set<keyof Pose>(['fl1', 'fl2', 'fr1', 'fr2', 'bl1', 'bl2', 'br1', 'br2', 'bl3', 'br3', 'fl3', 'fr3', 'bl4', 'br4', 'fsp', 'bsp', 'frz'])
const STEP_W = 240
/** (item 1532) a striking forepaw's parts (its left, its right) */
const STRIKE_L = ['fl1', 'fl2'] as const, STRIKE_R = ['fr1', 'fr2'] as const
type Strike = readonly (keyof Pose)[] | null
const fightHint = (coat: CatCoat) => `後院的${COAT_NAME[coat]}貓，正在跟別的貓搶地盤`
const smooth01 = (v: number) => { const x = Math.min(1, Math.max(0, v)); return x * x * (3 - 2 * x) }
const wrap = (a: number) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a }

// (item 1532: scratch, kept from frame to frame: nothing new made each frame)
const SPR: Spring = { x: 0, v: 0 }
const GL = { y: 0, x: 0 }, LS: [number, number, number] = [0, 0, 0], PO = { gather: 0, fwd: 0, up: 0, rear: 0 }
const BM = { i: -1, paw: 0, k: 0 }, BT = { i: -1, paw: 0, k: 0 }
const P_LOW = zero(), P_OUT = zero(), P_UP = zero(), SPLAY = zero()
/** (item 1705) the brawl's scratch: its cloud, what's sticking out, its middle, its axes, the view's turn in the floor's frame */
const CLOUD = newCloud(), PK: PokeNow = { i: -1, k: 0 }, CLOUD_AT = new THREE.Vector3(), CAM_AT = new THREE.Vector3(), FACE = new THREE.Quaternion()
const BASIS: Basis = { right: new THREE.Vector3(1, 0, 0), up: new THREE.Vector3(0, 1, 0), fwd: new THREE.Vector3(0, 0, 1) }
const PAR_Q = new THREE.Quaternion()
/** (item 1532) its paws (each its lowest sole) as kept on the ground standing: which bones, how near the ground one's on it (the street's
 * units), where each is this frame (x, y, z: the floor's frame), and the scratch to find them */
const FEET: readonly string[] = ['FL3', 'FR3', 'BL4', 'BR4'], PLANTED = 0.004
const FEET_NOW = new Float64Array(12), FT = new THREE.Vector3(), FINV = new THREE.Matrix4()
/** where its paws are now (the floor's frame) */
function feetNow(c: Cat, out: Float64Array) {
  const root = c.fig.root
  root.updateMatrixWorld(true)
  FINV.copy(root.parent!.matrixWorld).invert()
  for (let k = 0; k < 4; k++) out[k * 3 + 1] = Infinity
  for (const s of c.fig.soles) {
    const k = FEET.indexOf(s.bone)
    if (k < 0) continue
    FT.copy(s.at).applyMatrix4(c.fig.bones[s.bone].matrixWorld).applyMatrix4(FINV)
    if (FT.y < out[k * 3 + 1]) { out[k * 3] = FT.x; out[k * 3 + 1] = FT.y; out[k * 3 + 2] = FT.z }
  }
}
/** (item 1532) standing (not walking), its paws on the ground kept where they are as its pose changes (getting up, squaring up, a swat's
 * throw, a flinch, a paw lifted): the whole of it moved back by as far as those on the ground both frames have slid, on the whole (a turn
 * is the pivot's and the steps'); its ground's height `ground` */
function holdFeet(c: Cat, ground: number) {
  feetNow(c, FEET_NOW)
  const F = FEET_NOW, P = c.feet
  let dx = 0, dz = 0, n = 0
  if (c.feetOn) for (let k = 0; k < 4; k++) {
    if (F[k * 3 + 1] - ground < PLANTED && P[k * 3 + 1] - ground < PLANTED) { dx += F[k * 3] - P[k * 3]; dz += F[k * 3 + 2] - P[k * 3 + 2]; n++ }
  }
  if (n > 0) {
    dx /= n; dz /= n
    c.px -= dx; c.pz -= dz
    c.fig.root.position.x -= dx; c.fig.root.position.z -= dz
  }
  for (let k = 0; k < 4; k++) { P[k * 3] = F[k * 3] - dx; P[k * 3 + 1] = F[k * 3 + 1]; P[k * 3 + 2] = F[k * 3 + 2] - dz }
  c.feetOn = true
}
const clear = (p: Pose) => { for (const k of KEYS) p[k] = 0 }
const lerpPose = (p: Pose, q: Pose, w: number) => { if (w > 0) for (const k of KEYS) p[k] += (q[k] - p[k]) * Math.min(1, w) }

/** (item 1532) its pose sprung toward `p`, each part on its own spring (game/world/catFightMotion's PART_SPRING), its speed kept in `vel`: its
 * legs quick and never past their mark, held to their round of steps walking (as `gk` says); the striking forepaw's parts (`strike`) the
 * quickest; all of it the quicker by `quick` (bolting) */
function springPose(cur: Pose, vel: Pose, p: Pose, dt: number, strike: Strike, quick: number) {
  const hold = p.gk * cur.gk
  for (const k of KEYS) {
    let w: number, z: number
    if (strike && strike.includes(k)) { w = STRIKE_SPRING[0]; z = STRIKE_SPRING[1] }
    else if (LEGS.has(k)) { w = LEG_SPRING[0] + (STEP_W - LEG_SPRING[0]) * hold; z = LEG_SPRING[1] }
    else { w = PART_SPRING[k][0]; z = PART_SPRING[k][1] }
    springStep(SPR, cur[k], vel[k], p[k], w * quick, z, dt)
    cur[k] = SPR.x; vel[k] = SPR.v
  }
}

/** squaring up: up on its straight legs, its fur on end (bigger all over, its tail a bottle-brush), its head low and turned to the other
 * (`look`), its tail up and stiff (its lash: alive) */
export function threat(p: Pose, look: number) {
  clear(p)
  p.bl1 = p.br1 = 0.05; p.bl2 = p.br2 = -0.05
  p.hx = 0.3; p.hy = look
  p.t1x = 1.25; p.t2x = -0.1; p.t3x = -0.2
  p.puff = 1
}
/** yowling: its head up and its mouth's way open (`k` 0..1 through the yowl) */
export function yowling(p: Pose, k: number) {
  const u = Math.sin(Math.PI * Math.min(1, Math.max(0, k)))
  p.hx -= 0.4 * u
}
/** (item 1532) a held pose alive, to its own beat (its seed): its weight shifting from foot to foot and its head's quick small looks about
 * the other (`body`, how much), its tail lashing side to side (`tail`, how far: in a wave from its root to its tip, in bursts, wider and
 * quicker as it's wound up, `tension` 0..1; on its own clock, `lt`) */
function alive(p: Pose, c: Cat, t: number, tension: number, body: number, tail: number) {
  if (body > 0) {
    p.bz += 0.035 * body * sway(c.seed, t)
    const g = glance(c.seed, t, 0.9, GL)
    p.hy += 0.12 * body * g.y; p.hx += 0.05 * body * g.x
  }
  lash(c.seed, c.lt, tension, LS)
  p.t1y = LS[0] * tail; p.t2y = LS[1] * tail; p.t3y = LS[2] * tail
}
/** (item 1532) a swat (`k` 0..1 through it, game/world/catFightMotion's SWAT_KEYS): its forepaw (`left`, its left) cocked high and back, its
 * weight back on its hind legs and its head drawn back; lashed out quick, its front thrown in after it and its neck stretched out; on down
 * past where it struck, and home */
export function swat(p: Pose, k: number, left: boolean) {
  const a = keyed(k, SWAT_KEYS.paw1), b = keyed(k, SWAT_KEYS.paw2)
  if (left) { p.fl1 = a; p.fl2 = b } else { p.fr1 = a; p.fr2 = b }
  p.bx += keyed(k, SWAT_KEYS.lean)
  p.hx += keyed(k, SWAT_KEYS.head)
  p.nx += keyed(k, SWAT_KEYS.reach)
  // (its weight over the other forepaw: rolled a little off the one it strikes with)
  p.bz += (left ? 1 : -1) * 0.05 * Math.min(1, -a / 1.95)
}
/** flinching from the other's swat (`k` 0..1 through it): (item 1532) from the moment it lands, quick in and slow out, its head and front
 * pulled back and up, its weight back on its hind legs */
export function flinch(p: Pose, k: number) {
  const u = keyed(k, SWAT_KEYS.flinch)
  p.bx -= 0.24 * u
  p.hx -= 0.3 * u
  p.bl1 -= 0.2 * u; p.bl2 += 0.35 * u; p.br1 -= 0.2 * u; p.br2 += 0.35 * u
}
/** up on its hind legs at the other: its body reared up, its hind legs straight under it, its forepaws up before it; (item 1532) its own
 * blows (`mine` 0..1, how far out, with its `paw`: 0 its left), the other's landing knocking it back up (`theirs`); its head forward at it,
 * (item 1222) its tail out level behind it */
export function box(p: Pose, mine: number, paw: number, theirs: number) {
  clear(p)
  p.bx = -1.0 - 0.12 * theirs
  p.bl1 = p.br1 = 1.0; p.bl2 = p.br2 = 0.05
  p.fl1 = p.fr1 = -1.05; p.fl2 = p.fr2 = 0.85
  if (paw === 0) { p.fl1 -= 0.55 * mine; p.fl2 -= 0.7 * mine; p.fr1 += 0.2 * mine } else { p.fr1 -= 0.55 * mine; p.fr2 -= 0.7 * mine; p.fl1 += 0.2 * mine }
  p.bz = (paw === 0 ? 1 : -1) * 0.05 * mine
  p.hx = 0.85 + 0.1 * mine - 0.25 * theirs
  p.t1x = 1.4; p.t2x = 0; p.t3x = -0.1
  p.puff = 1
}
/** (item 1705) in the brawl's cloud: curled small (crouched, its head tucked, its tail round it), its fur on end; or what of it sticks out
 * of the cloud: its head yowling, its tail out straight behind it (a bottle-brush), its legs lashing (`u` s in: a quick round of steps) */
function brawlPose(p: Pose, kind: PokeKind | null, u: number) {
  if (kind === 'head') { threat(p, 0); p.hx = -0.15; yowling(p, 0.5) }
  else if (kind === 'tail') { stretched(p); p.t1x = 0.2; p.t2x = 0; p.t3x = 0 }
  else if (kind === 'paw') { clear(p); gait(p, (u * 4.5) % 1, true, u); p.fl1 -= 0.4; p.fr1 -= 0.4 }
  else { clear(p); crouch(p); p.hx = 0.6 }
  // (its tail curled in round its side but for its own turn out: out behind, it came out the cloud's far side, 0.2 long on a 0.38 cloud)
  if (kind !== 'tail') { p.t1x = -0.2; p.t2x = 0.1; p.t3x = 0.1; p.t1y = 1.1; p.t2y = 1.0; p.t3y = 0.9 }
  p.puff = 1
}
/** (item 1532) gathered to pounce: low on its bent legs (crouch), its head down at the other, its fur on end */
function gathered(p: Pose, look: number) {
  threat(p, look)
  crouch(p)
  p.hx = 0.35; p.nx = 0.1
}
/** (item 1532) stretched out over the gap: its forelegs reaching for the other, its hind legs pushed off out behind (as strayCat's
 * pouncePose has it), its head up at it, its tail out behind */
function stretched(p: Pose) {
  clear(p)
  p.bx = -0.12
  p.fl1 = p.fr1 = -0.95; p.fl2 = p.fr2 = 0.25
  p.bl1 = p.br1 = 0.75; p.bl2 = p.br2 = -0.25; p.bl3 = p.br3 = 0.45
  p.hx = 0.1; p.nx = 0.2
  p.t1x = 0.6; p.t3x = 0.2
  p.puff = 1
}
/** stalking the other: the slow stiff-legged walk of one cat up to another, its head low and forward, its tail low and stiff, its fur half up */
export function stalk(p: Pose, ph: number, t: number) {
  // (item 1240: its fur half up first, its steps worked out in its body's size; its round of steps the stalk's own, shorter: its paws down
  // kept where they're put)
  p.puff = 0.4
  gait(p, ph, false, t, STALK_STRIDE)
  p.hx = 0.25
  p.t1x = 0.15; p.t2x = 0.05; p.t3x = 0.3
}
/** waiting for the other at its place: low (its legs bent under it: crouch), its head on the other (`look`), its tail low (its tip:
 * alive) */
export function crouchWait(p: Pose, look: number) {
  clear(p)
  crouch(p)
  p.hy = look
  p.t1x = 0.1; p.t2x = 0.05; p.t3x = 0.25
  p.puff = 0.5
}
/** (item 1532) stood waiting for someone in its way: its legs straight, its head a little up, its tail half up */
function standBy(p: Pose) {
  clear(p)
  p.hx = -0.08
  p.t1x = 0.55; p.t2x = -0.1; p.t3x = -0.3
}
/** (item 1532) backing down: stepped backward low (gait's creep, its round run backward), its head low and turned off the other (`away`,
 * +1 its left), its tail low, its fur going down (`puff`) */
function backing(p: Pose, ph: number, t: number, away: number, puff: number) {
  p.puff = puff
  gait(p, ph, 'creep', t)
  slunk(p, away)
}
/** (item 1532) its head low and turned off the other (`away`, +1 its left), its tail low: backing down, and turning round low to go after
 * (its legs under it bent, crouch: not the creep's steps where it stands, its paws slid round with them) */
function slunk(p: Pose, away: number) {
  p.nx = 0.15; p.hx = 0.45; p.hy = 0.4 * away
  p.t1x = -0.15; p.t2x = 0.05; p.t3x = 0.1
}

/** one of the two: its figure and its pose; its way (each point, the length to it, its stops' lengths) and how far along it is, which way; what
 * it's doing and for how long; its heading, its round of steps; how far it's stepped off its place toward the other (the street's units:
 * the stare's creep, the scuffle's pounce, backing down); (item 2010) how much of its way's from the carton round to the front, before it, and home again after it;
 * its voice; how long it's waited for someone; out of sight. (Item 1532) Its pose's springs' speeds, its heading's; its seed (its own beat);
 * its lash's clock; how high it's off the ground (a pounce, a hop: the street's units); how far a turn on the spot has shifted it (about its
 * hind paws); its forepaws' steps round as it turns; whether it's turning round to go; where its paws were last frame (standing) and
 * whether that's kept; where it was as it began to back down; how long it's still to slink; (item 2010) on its way home, whether it's stood for someone in its way there or run back
 * from them, and how long since it last got on */
type Doing = 'walk' | 'stalk' | 'wait' | 'hold' | 'fight' | 'back' | 'flee' | 'chase' | 'glare' | 'leave'
type Cat = { fig: Figure; pose: Pose; want: Pose; pts: THREE.Vector2[]; cum: number[]; total: number; stopAt: number[]; s: number; dir: 1 | -1
  doing: Doing; t: number; trotT: number; yaw: number; ph: number; off: number; pre: number; post: number; pitch: number; waited: number; gone: boolean; seen: boolean
  late: number; tip: ReturnType<typeof nameOver>
  vel: Pose; yv: number; seed: number; lt: number; hop: number; px: number; pz: number; steps: PawSteps; paws: PawStepOut; round: boolean; feet: Float64Array; feetOn: boolean; off0: number
  slink: number; shy: HomeYield; held: number }
/** a fight under way: its plan, the two, how long since both came to their places (-1 till then); whose yowl's next and when, how far through
 * the yowling one is; the last swat's sounds made; the scream made; whether they've parted, it's off; (item 1532) when each gets up to square
 * up (s into it) */
type Fight = { plan: FightPlan; cats: [Cat, Cat]; t: number; yowl: { who: 0 | 1; at: number; len: number; on: number }; swatHeard: number
  screamed: boolean; parted: number; broken: boolean; rise: [number, number]
  /** (item 1705) its scuffle a cartoon's brawl (none if it never comes to blows): its plan, where its cloud is (along the front, out; null
   * till it bursts), how far through it its sounds are (the burst's bang, its marks', its breaking up) */
  brawl: BrawlPlan | null; cloud: { x: number; z: number } | null; heard: { burst: boolean; marks: number; gone: boolean } }
/** (item 1532) one kept through a hot update (a ref: made by the code before) given what this code keeps on it */
function ready(c: Cat, i: number) {
  if (!(c as Partial<Cat>).shy) { c.shy = 'go'; c.held = 0 }
  if (!(c as Partial<Cat>).feet) { c.steps = newSteps(); c.paws = newPawOut(); c.round = false; c.feet = new Float64Array(12); c.feetOn = false }
  if ((c as Partial<Cat>).vel) return
  c.vel = zero(); c.yv = 0; c.seed = c.pitch + i; c.lt = 0; c.hop = 0; c.px = 0; c.pz = 0; c.off0 = c.off; c.slink = 0
}

export const CatFight = memo(function CatFight({ street, yard, home, ground, stone }: { street: CatStreet; yard?: YardStreet | null; home?: HomeMap | null; ground: number; stone: CatStone }) {
  const gltf = useGLTF(CAT_URL) as unknown as { scene: THREE.Group }
  const figs = useMemo(() => [makeFigure(gltf), makeFigure(gltf)] as const, [gltf])
  useEffect(() => { for (const f of figs) warmLater(f.root) }, [figs])
  useEffect(() => () => { for (const f of figs) { f.mat.dispose(); f.mat.map?.dispose(); f.hit.geometry.dispose(); dropFace(f) } CATS_OUT.fight = CATS_OUT.wanted = false; CAT_FIGHT.on = false; CAT_DEN.push[1] = CAT_DEN.push[2] = 0 }, [figs])
  // (item 1705: the brawl's cloud and marks, made as the shop loads and kept in the scene (none drawn till one bursts))
  const brawl = useMemo(makeBrawlDraw, [])
  useEffect(() => { warmLater(brawl.group) }, [brawl])
  useEffect(() => () => brawl.dispose(), [brawl])
  const fight = useRef<Fight | null>(null)
  const nextAt = useRef<number | null>(null)
  const wet = useRef(false)
  // (item 1720: the last near clap of thunder heard (scene/effects/lightning's THUNDER_JOLT.n), and when the two jumped at it (performance.now(),
  // ms; none yet: -1e9): it breaks them up, each off at its dash, its ears back; their fright then)
  const joltSeen = useRef(THUNDER_JOLT.n)
  const joltAt = useRef(-1e9)
  const fr = useRef(frightAt(-1))
  const people = useRef<CatPoint[]>([])
  const looked = useRef(0)
  const tips = useRef([nameOver(CAT_TIP_TITLE, fightHint('chatora')), nameOver(CAT_TIP_TITLE, fightHint('kijitora'))])
  const handlers = useMemo(() => [0, 1].map((i) => ({
    onPointerOver: (e: Parameters<ReturnType<typeof nameOver>['onPointerOver']>[0]) => tips.current[i].onPointerOver(e),
    onPointerOut: () => tips.current[i].onPointerOut(),
  })), [])
  // (kept from frame to frame: nothing new made each frame)
  const tmp = useMemo(() => ({ a: new THREE.Vector2(), d: new THREE.Vector2(), b: new THREE.Vector2(), o: new THREE.Vector2(), v: new THREE.Vector3(),
    inv: new THREE.Matrix4(), h: new THREE.Vector3(), mid: new THREE.Vector3(), at: [{ x: 0, z: 0 }, { x: 0, z: 0 }] as CatPoint[], live: [] as CatPoint[],
    beat: { stage: 'stare', k: 0, swat: -1 } as FightBeat, p: { x: 0, z: 0 } as CatPoint, q: { x: 0, z: 0 } as CatPoint, pool: [] as CatPoint[] }), [])
  // (item 2010: behind the house, the yard's)
  const groundAt = (x: number, z: number) => (yard?.front !== undefined && z < -yard.front ? yard.ground(-x, -z) : groundUnder(stone, ground, x, z))
  /** (item 2010) the way out of the carton and round the house to the front's `side` (the yard's frame turned back to the floor's), or home from there and in */
  const roundHouse = (side: 0 | 1, back: boolean): CatPoint[] => {
    const m = home!, k: 0 | 1 = side === 0 ? 1 : 0
    const w = back ? homeWay(m, { x: m.sides[k], z: m.front, on: 'ground' }, errandTo(Math.random, m, 'den'))
      : homeWay(m, { x: m.den.x, z: m.den.deep, on: 'den' }, errandTo(Math.random, m, 'front', k))
    return w.pts.map((p) => ({ x: -p.x, z: -p.z }))
  }

  /** its way set: its points, the lengths to them, its stops' lengths; how much of it's before the front's and after */
  const setWay = (c: Cat, pts: CatPoint[], stopAt: number[], pre: number, post: number) => {
    c.pts = pts.map((p) => new THREE.Vector2(p.x, p.z))
    c.cum = [0]
    for (let i = 1; i < c.pts.length; i++) c.cum.push(c.cum[i - 1] + c.pts[i].distanceTo(c.pts[i - 1]))
    c.total = c.cum[c.cum.length - 1]
    c.stopAt = stopAt
    c.s = 0; c.dir = 1; c.pre = pre; c.post = post
  }
  /** a point along its way and its heading there */
  const pointAt = (c: Cat, s: number, out: THREE.Vector2, dir: THREE.Vector2) => {
    let i = 1
    while (i < c.pts.length - 1 && c.cum[i] < s) i++
    const len = c.cum[i] - c.cum[i - 1] || 1e-6
    out.copy(c.pts[i - 1]).lerp(c.pts[i], Math.min(1, Math.max(0, (s - c.cum[i - 1]) / len)))
    dir.copy(c.pts[i]).sub(c.pts[i - 1]).normalize()
  }
  /** where it stands: along its way, stepped off it toward the other (cat 0 toward the door's end, 1 toward the bins'), (item 1532) shifted as
   * far as its turns on the spot about its hind paws have taken it */
  const where = (c: Cat, i: number, out: THREE.Vector2) => {
    pointAt(c, Math.min(c.total, Math.max(0, c.s)), out, tmp.d)
    out.x += c.off * (i === 0 ? 1 : -1) + c.px
    out.y += c.pz
    return out
  }
  /** (item 1532) its way from where it stands on (its step in toward the other, its turns' shift folded into it: walked off from there, not
   * slid back to its way first), its stops still to come kept */
  const rebase = (c: Cat, i: number) => {
    where(c, i, tmp.a)
    let j = 1
    while (j < c.pts.length - 1 && c.cum[j] <= c.s + 1e-6) j++
    // (past the next of its way's points already (its step in, its pounce, past where its way stops or turns): on from the one after, a stop
    // passed come to at once)
    let passed = c.s
    while (j < c.pts.length - 1 && (c.pts[j].x - tmp.a.x) * (c.pts[j].x - c.pts[j - 1].x) + (c.pts[j].y - tmp.a.y) * (c.pts[j].y - c.pts[j - 1].y) < 0) {
      passed = c.cum[j]; j++
    }
    const first = Math.hypot(c.pts[j].x - tmp.a.x, c.pts[j].y - tmp.a.y) - (c.cum[j] - c.s)
    const pts: CatPoint[] = [{ x: tmp.a.x, z: tmp.a.y }]
    for (let k = j; k < c.pts.length; k++) pts.push({ x: c.pts[k].x, z: c.pts[k].y })
    const stops: number[] = []
    for (const at of c.stopAt) if (at > c.s + 1e-6) stops.push(at <= passed + 1e-6 ? 0 : at - c.s + first)
    setWay(c, pts, stops, 0, c.post)
    c.off = 0; c.px = 0; c.pz = 0
  }
  /** which way along its way it's going: turned back from someone in its way home, the other */
  const going = (c: Cat) => (c.shy === 'back' ? -c.dir : c.dir)
  /** (item 1532) how much of its pace it goes at: turned away from its way (turning round to go), the less (it turns first, then goes) */
  const alignOf = (c: Cat) => {
    pointAt(c, Math.min(c.total, Math.max(0, c.s)), tmp.b, tmp.d)
    return Math.max(0.15, Math.cos(wrap(Math.atan2(tmp.d.x * going(c), tmp.d.y * going(c)) - c.yaw)))
  }
  /** a fight begun: its plan, the two set on their ways in, their coats */
  const start = () => {
    const plan = planCatFight(Math.random, street)
    const cats = [0, 1].map((i) => {
      const fig = figs[i], v: CatVisit = plan.visits[i]
      // (item 2010: out of the carton, round its side of the house to where its visit's way begins; home again from where that ends)
      const way = catWay(v, street), out = roundHouse(v.from, false), back = roundHouse(v.to, true)
      const pts = [...out, ...way.pts, ...back].filter((p, j, all) => j === 0 || Math.hypot(p.x - all[j - 1].x, p.z - all[j - 1].z) > 1e-4)
      const on = Math.hypot(way.pts[0].x - out[out.length - 1].x, way.pts[0].z - out[out.length - 1].z), pre = wayLen(out) + on
      coatOn(fig, v.coat)
      fig.mat.opacity = 1
      if (fig.ink) { fig.ink.userData.fade = 1; fig.ink.visible = true }
      fig.blob.scale.setScalar(1)
      tips.current[i] = nameOver(CAT_TIP_TITLE, fightHint(v.coat))
      // (its round of steps, its voice: drawn in that order, as ever; (item 1532) its seed from its voice, its lash's clock from its seed)
      const ph = Math.random(), pitch = 0.85 + Math.random() * 0.25
      const c: Cat = { fig, pose: zero(), want: zero(), pts: [], cum: [], total: 0, stopAt: [], s: 0, dir: 1, doing: 'walk', t: 0, trotT: 0, yaw: 0, ph,
        off: 0, pre: 0, post: 0, pitch, waited: 0, gone: false, seen: false, late: 0, tip: tips.current[i],
        vel: zero(), yv: 0, seed: pitch + i, lt: 10 * hash01(pitch + i, 40), hop: 0, px: 0, pz: 0, steps: newSteps(), paws: newPawOut(), round: false, feet: new Float64Array(12), feetOn: false,
        off0: 0, slink: 0, shy: 'go', held: 0 }
      setWay(c, pts, way.stopAt.map((s) => s + pre), pre, wayLen(back))
      c.yaw = Math.atan2(c.pts[1].x - c.pts[0].x, c.pts[1].y - c.pts[0].y)
      return c
    }) as [Cat, Cat]
    // (the one with the shorter way in there a few seconds before the other (`LEAD`), waiting low, never stood waiting half a minute: it sets
    // off later by as much as its way's the shorter, less that; their ways all but as long, it's the other that sets off a moment after it)
    // (item 2010: the ways round to the front counted at their trot; the first out a moment after the one that was in went in, and neither right on the other's tail)
    const need = cats.map((c) => c.pre / TROT + (c.stopAt[0] - c.pre) / WALK)
    const near = need[0] <= need[1] ? 0 : 1
    const ahead = need[1 - near] - need[near] - (LEAD[0] + Math.random() * (LEAD[1] - LEAD[0]))
    if (ahead >= 0) cats[near].late = Math.max(OUT_GAP, ahead)
    else cats[1 - near].late = Math.max(OUT_GAP, -ahead)
    for (const c of cats) c.late += 2
    fight.current = { plan, cats, t: -1, yowl: { who: plan.first, at: 0.25, len: 1.6, on: -1 }, swatHeard: -1, screamed: false, parted: -1, broken: false,
      rise: [0, 0], brawl: plan.scuffle > 0 ? planBrawl(Math.random, plan.scuffle) : null, cloud: null, heard: { burst: false, marks: 0, gone: false } }
    CATS_OUT.fight = true
    CATS_OUT.wanted = false
    return fight.current
  }
  const end = (now: number) => {
    fight.current = null
    joltAt.current = -1e9
    hideBrawl(brawl)
    CAT_FIGHT.on = false
    for (const f of figs) { f.root.visible = false; f.hit.raycast = () => {} }
    CAT_DEN.push[1] = CAT_DEN.push[2] = 0
    CATS_OUT.fight = false
    CATS_OUT.quiet = now + QUIET
    nextAt.current = now + fightGap(Math.random)
  }
  // (item 2010: the carton moved in the shop's editor with the two of them out: over, their ways home gone from under them)
  const wasHome = useRef(home)
  useLayoutEffect(() => {
    const a = wasHome.current, b = home
    wasHome.current = home
    if (!fight.current || (a && b && b.there.den && Math.hypot(a.den.x - b.den.x, a.den.mouth - b.den.mouth) < 1e-3)) return
    const ck = getClock()
    end(ck.day * 1440 + ck.minute)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [home])
  // (item 1257: in development a hot update makes the two again (their useMemo run again) while a fight goes on (a ref, kept): the old ones
  // no longer drawn, the new ones never shown till it's over; its cats given the new ones, their coats put on)
  useEffect(() => {
    const f = fight.current
    if (f) f.cats.forEach((c, i) => { c.fig = figs[i]; coatOn(c.fig, f.plan.visits[i].coat) })
  }, [figs])
  // (in development: one begun now (by day too), and how it's going, for the probes)
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const w = window as unknown as { __catFight?: unknown }
    w.__catFight = { start: () => { if (fight.current || !home?.there.den) return null; return start() }, soon: () => { nextAt.current = -1e9 }, get fight() { return fight.current }, get nextAt() { return nextAt.current },
      figs, street, people }
    return () => { delete w.__catFight }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [figs, home])

  /** it's off (someone near, or one gave up waiting for them): each bolts at a dash: out on the front, away from the nearest of them (or out
   * its own end if there's no one) straight along it and round that corner; off it (coming in round its corner or along its side, or going
   * out), back the way it came, or on out */
  const breakUp = (f: Fight) => {
    f.broken = true
    for (let i = 0; i < 2; i++) {
      const c = f.cats[i]
      if (c.gone) continue
      // (not set off yet: it never comes)
      if (c.s <= 0) { c.gone = true; c.fig.root.visible = false; c.fig.hit.raycast = () => {}; continue }
      where(c, i, tmp.o)
      const x = tmp.o.x, z = tmp.o.y
      pointAt(c, Math.min(c.total, Math.max(0, c.s)), tmp.a, tmp.d)
      // (item 2010: still on its way round to the front: back to the carton)
      if (Math.abs(tmp.a.y - street.laneZ) > 1e-3 || c.s < c.pre) {
        if (c.doing !== 'flee' && c.doing !== 'leave') c.dir = -1
      } else {
        let near: CatPoint | null = null
        for (const q of people.current) if (!near || Math.hypot(q.x - x, q.z - z) < Math.hypot(near.x - x, near.z - z)) near = q
        const to: 0 | 1 = near ? (near.x > x ? 0 : 1) : (i as 0 | 1)
        // (from where it stands: (item 1532) its step in and its turns' shift taken into it)
        // (item 2010: and home round that side)
        const back = roundHouse(to, true), pts: CatPoint[] = [{ x, z }, ...sideWay(street, to, true), ...back]
        setWay(c, pts.filter((p, j) => j === 0 || Math.hypot(p.x - pts[j - 1].x, p.z - pts[j - 1].z) > 1e-4), [], 0, wayLen(back))
        c.off = 0; c.px = 0; c.pz = 0
      }
      c.doing = 'flee'; c.trotT = 2.0; c.t = 0
      c.fig.bones.Head.getWorldPosition(tmp.h)
      hissSound(tmp.h, true, i)
    }
  }

  useFrame((state, dt0) => {
    const dt = tick(Math.min(dt0, 0.1))
    const ck = getClock(), now = ck.day * 1440 + ck.minute
    if (nextAt.current === null) nextAt.current = now + FIRST_FIGHT[0] + Math.random() * (FIRST_FIGHT[1] - FIRST_FIGHT[0])
    // (item 1281: raining, for the cats (strayCats' catWet): none fight in it)
    wet.current = catWet(RAIN_NOW.k, wet.current)
    let f = fight.current
    if (!f) {
      // (item 1977: nor with a delivery's truck stood where they'd be at it)
      // (item 2010: nor with no carton to come out of, or it moved in the shop's editor to where they can't get to it; the one that lives there in it first: called home for it)
      const due = now >= nextAt.current && fightsNow(ck.minute, wet.current) && !VAN_NOW.on && !!yard && !!home?.there.den
      CATS_OUT.wanted = due
      if (!due || CATS_OUT.visit) return
      f = start()
    }
    const par = figs[0].root.parent
    if (!par) return
    // (item 1532: one begun by the code before a hot update given what this code keeps)
    ready(f.cats[0], 0); ready(f.cats[1], 1)
    if (!(f as Partial<Fight>).rise) f.rise = [0, 0]
    if (!(f as Partial<Fight>).heard) { f.brawl = f.plan.scuffle > 0 ? planBrawl(Math.random, f.plan.scuffle) : null; f.cloud = null; f.heard = { burst: false, marks: 0, gone: false } }
    // (where the people out front are (every few frames): their boxes' middles in the floor's frame)
    looked.current -= dt0
    if (looked.current <= 0) {
      looked.current = 0.12
      tmp.inv.copy(par.matrixWorld).invert()
      people.current.length = 0
      for (const b of FIGURE_BOXES) {
        if (!b.userData.on) continue
        b.getWorldPosition(tmp.v).applyMatrix4(tmp.inv)
        const q = (tmp.pool[people.current.length] ??= { x: 0, z: 0 })
        q.x = tmp.v.x; q.z = tmp.v.z
        people.current.push(q)
      }
      const seen = (x: number, z: number) => { const q = (tmp.pool[people.current.length] ??= { x: 0, z: 0 }); q.x = x; q.z = z; people.current.push(q) }
      alongVan(seen)
      alongScooter(seen)
    }
    const c0 = f.cats[0], c1 = f.cats[1]
    // (item 1720: a near clap of thunder while they're out: both jump at it, a moment after the crack)
    const nowMs = performance.now()
    if (THUNDER_JOLT.n !== joltSeen.current) {
      joltSeen.current = THUNDER_JOLT.n
      if (nowMs < THUNDER_JOLT.at + 500) joltAt.current = THUNDER_JOLT.at + 60 + Math.random() * 120
    }
    const jf = frightAt((nowMs - joltAt.current) / 1000, fr.current)
    for (const fg of figs) faceOn(fg, jf.ears, jf.blink)
    // (someone near either of them, out on the street: it's off)
    if (!f.broken) {
      tmp.live.length = 0
      for (let i = 0; i < 2; i++) if (!f.cats[i].gone && f.cats[i].s > 0) { where(f.cats[i], i, tmp.a); tmp.at[i].x = tmp.a.x; tmp.at[i].z = tmp.a.y; tmp.live.push(tmp.at[i]) }
      // (item 1281: or the rain comes on: each off out of it as from someone near; item 1720: or a near clap of thunder, a moment after it)
      if (fightBroken(tmp.live, people.current) || wet.current || (joltAt.current > 0 && performance.now() >= joltAt.current)) breakUp(f)
    }
    // ---- their stand-off and fight, once both are at their places
    if (!f.broken && f.t < 0 && c0.doing === 'hold' && c1.doing === 'hold') {
      f.t = 0
      // (item 1532: the one there first, waiting low, gets up a moment after the other: it sees it rise first)
      const first = c0.t >= c1.t ? 0 : 1
      f.rise[first] = riseAfter(f.cats[first].seed); f.rise[1 - first] = 0
      c0.doing = c1.doing = 'fight'
      // (the owner hears it from his fire)
      CAT_FIGHT.loudAt = performance.now(); CAT_FIGHT.on = true
    }
    const beat = f.t >= 0 ? fightBeat(f.plan, f.t, tmp.beat) : null
    if (f.t >= 0 && !f.broken) {
      f.t += dt
      // (yowling at each other turn about through the stare and the swats, a moment between)
      if (beat && (beat.stage === 'stare' || beat.stage === 'swat')) {
        const y = f.yowl
        if (y.on < 0 && f.t >= y.at) {
          y.on = 0
          y.len = 1.1 + Math.random() * 0.9
          const c = f.cats[y.who]
          c.fig.bones.Head.getWorldPosition(tmp.h)
          yowlSound(tmp.h, c.pitch, y.len, y.who)
        } else if (y.on >= 0) {
          y.on += dt
          if (y.on >= y.len) { y.on = -1; y.who = (1 - y.who) as 0 | 1; y.at = f.t + 0.15 + Math.random() * 0.55 }
        }
      }
      // (a swat: the striker's spit, the other's hiss, as it lands)
      if (beat?.stage === 'swat' && beat.swat !== f.swatHeard && beat.k >= SWAT_HIT - 0.02) {
        f.swatHeard = beat.swat
        const s = striker(f.plan, beat.swat), o = (1 - s) as 0 | 1
        f.cats[s].fig.bones.Head.getWorldPosition(tmp.h); hissSound(tmp.h, true, s)
        f.cats[o].fig.bones.Head.getWorldPosition(tmp.h); hissSound(tmp.h, false, o)
      }
      // (the scuffle's scream, both at once)
      if (beat?.stage === 'scuffle' && !f.screamed) {
        f.screamed = true
        c0.fig.root.getWorldPosition(tmp.mid).add(c1.fig.root.getWorldPosition(tmp.v)).multiplyScalar(0.5)
        screechSound(tmp.mid, f.plan.scuffle + 0.25)
      }
      // (parted: the loser off (backing off first if it never came to blows), the winner after it or stood glaring)
      if (beat?.stage === 'part' && f.parted < 0) {
        f.parted = f.t
        const lo = f.cats[f.plan.loser], wi = f.cats[1 - f.plan.loser]
        lo.t = 0; wi.t = 0
        if (f.plan.scuffle > 0) {
          // (item 1705: out of the brawl's cloud as it breaks up, each bolting its own way, back the way it came)
          for (const k of [0, 1] as const) {
            const c = f.cats[k]
            c.t = 0; c.doing = 'flee'; c.trotT = 2.0
            c.fig.bones.Head.getWorldPosition(tmp.h); hissSound(tmp.h, k === f.plan.loser, k)
          }
        } else {
          lo.doing = 'back'; lo.off0 = lo.off
          wi.doing = f.plan.chase > 0 ? 'chase' : 'glare'
          wi.fig.bones.Head.getWorldPosition(tmp.h)
          growlSound(tmp.h, wi.pitch, 1.1, 1 - f.plan.loser)
        }
      }
    }
    const scuffleAt = f.plan.stare + f.plan.swats * SWAT_S
    // ---- (item 1705) the brawl's cloud: where it is (from where the two met, rolled along the front), its axes (the view's), what's sticking
    // out; its sounds (its bang as it bursts, a thwack as a star comes, a puff as it breaks up)
    const bp = f.brawl, bu = f.t - scuffleAt
    let brawling = false
    if (bp && f.t >= 0 && !f.broken) {
      brawlCloud(bp, bu, CLOUD)
      if (CLOUD.on) {
        if (!f.cloud) {
          where(c0, 0, tmp.a); where(c1, 1, tmp.b)
          f.cloud = { x: (tmp.a.x + tmp.b.x) / 2, z: (tmp.a.y + tmp.b.y) / 2 }
        }
        const x = f.cloud.x + CLOUD.dx, z = f.cloud.z
        CLOUD_AT.set(x, groundAt(x, z) + CLOUD_R * CLOUD.size * CLOUD.squash + CLOUD.up, z)
        CAM_AT.copy(state.camera.position)
        par.worldToLocal(CAM_AT)
        BASIS.fwd.set(CAM_AT.x - x, 0, CAM_AT.z - z)
        if (BASIS.fwd.lengthSq() < 1e-8) BASIS.fwd.set(0, 0, 1)
        BASIS.fwd.normalize()
        BASIS.right.crossVectors(BASIS.up, BASIS.fwd).normalize()
        par.getWorldQuaternion(PAR_Q)
        FACE.copy(PAR_Q).invert().multiply(state.camera.quaternion)
        drawBrawl(brawl, bp, bu, CLOUD, CLOUD_AT, BASIS, FACE, groundAt(x, z))
        brawling = inBrawl(bp, bu)
        pokeAt(bp, bu, PK)
        par.localToWorld(tmp.h.copy(CLOUD_AT))
        if (!f.heard.burst) { f.heard.burst = true; poofSound(tmp.h) }
        while (f.heard.marks < bp.marks.length && bp.marks[f.heard.marks].at <= bu) {
          const m = bp.marks[f.heard.marks++]
          if (m.kind === 'star') thwackSound(tmp.h, 0.85 + Math.random() * 0.3)
        }
        if (!f.heard.gone && bu >= bp.len) { f.heard.gone = true; poofSound(tmp.h, true) }
      } else hideBrawl(brawl)
    } else if (bp) {
      // (broken off by someone coming near: it's gone at once, with a puff)
      if (f.cloud && !f.heard.gone) { f.heard.gone = true; par.localToWorld(tmp.h.copy(CLOUD_AT)); poofSound(tmp.h, true) }
      hideBrawl(brawl)
    }
    // ---- each of them
    for (let i = 0; i < 2; i++) {
      const c = f.cats[i], o = f.cats[1 - i], root = c.fig.root
      if (c.gone) continue
      c.t += dt
      const toward = i === 0 ? 1 : -1
      let stood = false
      where(c, i, tmp.a)
      where(o, 1 - i, tmp.b)
      // (item 2010: not on their ways round the house: they see each other out on the front)
      const apart = o.gone || o.s <= o.pre || c.s <= c.pre ? 99 : tmp.a.distanceTo(tmp.b)
      // (on its way in: waiting for anyone in its way, stalking once it's seen the other, stopped at its place)
      if (c.late > 0 && c.doing === 'walk' && !f.broken) { c.late -= dt; if (c.late > 0) continue }
      if (!f.broken && (c.doing === 'walk' || c.doing === 'stalk' || c.doing === 'wait')) {
        pointAt(c, c.s, tmp.a, tmp.d)
        tmp.p.x = tmp.a.x; tmp.p.z = tmp.a.y; tmp.q.x = tmp.d.x; tmp.q.z = tmp.d.y
        const y = catYield(tmp.p, tmp.q, people.current)
        if (y === 'wait') {
          if (c.doing !== 'wait') { c.doing = 'wait'; c.waited = 0 }
          c.waited += dt
          if (c.waited > WAIT_MOST) { breakUp(f); continue }
        } else {
          if (c.doing === 'wait') c.doing = c.seen ? 'stalk' : 'walk'
          if (!c.seen && apart < SEE) {
            c.seen = true; c.doing = 'stalk'
            c.fig.bones.Head.getWorldPosition(tmp.h)
            growlSound(tmp.h, c.pitch, 0.9 + Math.random() * 0.5, i)
          }
          const stalking = c.doing === 'stalk', round = c.s < c.pre
          const align = Math.max(0.15, Math.cos(wrap(Math.atan2(tmp.d.x, tmp.d.y) - c.yaw)))
          let s = c.s + (stalking ? STALK : round ? TROT : WALK) * align * dt
          if (s >= c.stopAt[0]) { s = c.stopAt[0]; c.doing = 'hold'; c.t = 0 }
          // (item 1532: the stare's inching in walked on the way in, CREEP nearer by its place: its steps carrying it there too)
          const off = Math.max(c.off, CREEP * smooth01(1 - (c.stopAt[0] - s) / CREEP_IN))
          c.ph = (c.ph + (s - c.s + off - c.off) / (stalking ? STALK_STRIDE : round ? TROT_STRIDE : STRIDE)) % 1
          c.s = s; c.off = off
        }
      }
      // (item 1532: the scuffle opened with a pounce, off the ground over the gap, the other up to meet it with a hop of its own)
      if (c.doing === 'fight' && beat?.stage === 'scuffle') {
        pounceAt(f.t - scuffleAt, i === f.plan.first, PO)
        const D = Math.max(0, f.plan.gap - 2 * CREEP - SCUFFLE_GAP)
        c.off = CREEP + (i === f.plan.first ? POUNCE.share : 1 - POUNCE.share) * D * PO.fwd
        c.hop = PO.up
      } else c.hop = Math.max(0, c.hop - 0.6 * dt)
      // (backing down: stepped backward low a little, still facing the other (its round of steps run backward), then turned and away,
      // slinking)
      if (c.doing === 'back') {
        const want = c.off0 - BACK_OFF * smooth01(c.t / BACK_S)
        c.ph = (((c.ph - (c.off - want) / CREEP_STRIDE) % 1) + 1) % 1
        c.off = want
        if (c.t >= BACK_S) { c.doing = 'leave'; c.t = 0; c.slink = SLINK_S }
      }
      // (the winner after the loser a moment later, to its glaring place; stood glaring there; then back the way it came)
      if (c.doing === 'chase' && c.t >= CHASE_AFTER) {
        if (c.off || c.px || c.pz) rebase(c, i)
        const stop = c.stopAt.length ? c.stopAt[c.stopAt.length - 1] : c.total
        const s = Math.min(stop, c.s + TROT * alignOf(c) * dt)
        c.ph = (c.ph + (s - c.s) / TROT_STRIDE) % 1
        c.s = s
        if (c.s >= stop - 1e-6) { c.doing = 'glare'; c.t = 0 }
      }
      if (c.doing === 'glare' && c.t >= f.plan.glare) { c.doing = 'leave'; c.t = 0 }
      // (away: off at a dash and on at a trot (bolted, or the loser), or walking (the winner, one that backed down: slinking first), along its
      // way out; (item 1532) from where it stands, turned round first: walking off, round on the spot (ROUND_GO), its way then taken up from
      // where that's left it)
      if (c.doing === 'flee' || c.doing === 'leave') {
        // (item 2010: home round the house at a trot, whoever it is; in at the carton one after the other)
        const homeward = c.dir === 1 ? c.s > c.total - c.post : c.s < c.pre
        const trot = c.doing === 'flee' || (f.broken && c.doing === 'leave') || homeward, slink = !trot && c.slink > 0
        const left = (q: Cat) => (q.dir === 1 ? q.total - q.s : q.s), behind = left(c) < 1.5 && !o.gone && (o.doing === 'flee' || o.doing === 'leave') && left(o) < left(c) && left(c) - left(o) < IN_GAP
        // (someone in its way home: stood till they've gone by, run back from them as they come on (no further than out on the front), never by them where there's no room; the one behind it
        // the same; in at the carton already: on in. Kept from it for good: in, once no one's looking)
        if (homeward && left(c) > 0.48) {
          where(c, i, tmp.a); pointAt(c, Math.min(c.total, Math.max(0, c.s)), tmp.b, tmp.d)
          tmp.p.x = tmp.a.x; tmp.p.z = tmp.a.y; tmp.q.x = tmp.d.x * c.dir; tmp.q.z = tmp.d.y * c.dir
          c.shy = homeYield(tmp.p, tmp.q, people.current, c.shy)
          if (!o.gone && o.shy !== 'go' && c.shy !== 'back' && left(o) < left(c) && tmp.a.distanceTo(where(o, 1 - i, tmp.b)) < (o.shy === 'back' ? 0.9 : IN_GAP)) c.shy = o.shy
          c.held = c.shy === 'go' ? 0 : c.held + dt
          if (c.held > KEPT_MOST && !inView(state.camera, root.getWorldPosition(tmp.v))) { c.gone = true; root.visible = false; c.fig.hit.raycast = () => {}; CAT_DEN.push[1 + i] = 0; continue }
        } else c.shy = 'go'
        c.round = !trot && alignOf(c) < ROUND_GO
        if ((c.off || c.px || c.pz) && !c.round) rebase(c, i)
        const align = alignOf(c)
        // (its dash once it's turned to go)
        if (align > 0.7) c.trotT -= dt
        if (slink && !c.round) c.slink -= dt
        const back = c.dir === 1 ? c.total - c.post + 1e-3 : c.pre - 1e-3
        stood = c.shy === 'wait' || (c.shy === 'back' && (c.dir === 1 ? c.s <= back : c.s >= back))
        const v = c.round || stood ? 0 : c.shy === 'back' ? TROT * align : (behind ? 0.4 : 1) * (homeward && c.doing === 'leave' ? HOMEWARD : trot ? TROT + (DASH - TROT) * Math.min(1, Math.max(0, (c.trotT - (2.0 - DASH_S)) / 0.25)) : slink ? WALK * SLINK : WALK) * align
        c.s += v * dt * going(c)
        if (c.shy === 'back') c.s = c.dir === 1 ? Math.max(back, c.s) : Math.min(back, c.s)
        c.ph = (c.ph + (v * dt) / (trot ? TROT_STRIDE : slink ? CREEP_STRIDE : STRIDE)) % 1
        if ((c.dir === 1 && c.s >= c.total) || (c.dir === -1 && c.s <= 0)) { c.gone = true; root.visible = false; c.fig.hit.raycast = () => {}; CAT_DEN.push[1 + i] = 0; continue }
      }
      // ---- where it is, its heading
      where(c, i, tmp.a)
      pointAt(c, Math.min(c.total, Math.max(0, c.s)), tmp.b, tmp.d)
      let yawTo = Math.atan2(tmp.d.x * going(c), tmp.d.y * going(c))
      const other = o.gone ? null : where(o, 1 - i, tmp.o)
      const face = other ? Math.atan2(other.x - tmp.a.x, other.y - tmp.a.y) : yawTo
      const fighting = c.doing === 'fight' && beat !== null
      const strikes = fighting && beat.stage === 'swat' && striker(f.plan, beat.swat) === i
      if (c.doing === 'hold' || c.doing === 'back') yawTo = face
      // (side-on to the other through the stare and as it's swatted at (turned a little further off it as it lands); (item 1532) squaring
      // up to it as it winds up a swat, side-on again after; square to it up on their hind legs; the one there first still low, still
      // square to it till it's up)
      else if (fighting) {
        yawTo = f.t < f.rise[i] || beat.stage === 'scuffle' ? face
          : strikes ? face - toward * SIDE_ON * (1 - 0.65 * keyed(beat.k, SWAT_KEYS.square))
          : face - toward * SIDE_ON * (1 + (beat.stage === 'swat' ? 0.18 * keyed(beat.k, SWAT_KEYS.flinch) : 0))
      } else if (c.doing === 'glare' || (c.doing === 'chase' && c.t < CHASE_AFTER)) yawTo = Math.atan2(toward, 0)
      else if (c.round) {
        // (item 1532: turning round to go, by way of facing the street (its front swung out over the road, not over the curb), led on a
        // little at a time)
        let d = wrap(yawTo - c.yaw)
        if (Math.abs(d) > 2.4 && Math.cos(c.yaw + d / 2) < 0) d -= Math.sign(d) * 2 * Math.PI
        yawTo = c.yaw + Math.max(-ROUND_LEAD, Math.min(ROUND_LEAD, d))
      }
      // (item 1532: its heading on a spring; turned on the spot about its hind paws, its forepaws stepping round)
      const Y = YAW_SPRING
      const ys = c.doing === 'flee' ? Y.flee : strikes ? Y.strike : fighting ? Y.fight
        : c.doing === 'hold' || c.doing === 'glare' || c.doing === 'back' || c.round ? Y.stand : Y.go
      const y0 = c.yaw
      springStep(SPR, c.yaw, c.yv, c.yaw + wrap(yawTo - c.yaw), ys[0], ys[1], dt)
      c.yaw = SPR.x; c.yv = SPR.v
      const onSpot = c.doing === 'hold' || c.doing === 'glare' || fighting || (c.doing === 'chase' && c.t < CHASE_AFTER) || c.round
      if (onSpot && c.yaw !== y0) {
        c.px += PIVOT_BACK * (Math.sin(c.yaw) - Math.sin(y0))
        c.pz += PIVOT_BACK * (Math.cos(c.yaw) - Math.cos(y0))
        where(c, i, tmp.a)
      }
      root.position.set(tmp.a.x, groundAt(tmp.a.x, tmp.a.y) + c.hop, tmp.a.y)
      // (item 1705: upright and its own size again, out of the brawl's cloud)
      root.rotation.set(0, c.yaw, 0)
      root.scale.setScalar(CAT_SCALE)
      // (its shadow kept on the ground as it's off it)
      c.fig.blob.position.y = -c.hop / CAT_SCALE
      // (item 2010: in at the carton's mouth or out of it: low under its lid, the lid pushed up before it)
      const ducks = !!home && !!yard && inTheYard(yard, -tmp.a.y) && Math.abs(-tmp.a.x - home.den.x) < 0.1 && -tmp.a.y < home.den.mouth + DEN_DUCK
      CAT_DEN.push[1 + i] = ducks ? denFlap(home!.den.mouth + tmp.a.y, Math.cos(c.yaw) > 0 ? 1 : -1) : 0
      if (!root.visible) { root.visible = true; c.fig.hit.raycast = THREE.Mesh.prototype.raycast }
      // ---- its pose
      const p = c.want
      // (item 2010: trotting: off, or on its way round the house, there or home)
      const trots = c.doing === 'flee' || f.broken || (c.doing === 'leave' && (c.dir === 1 ? c.s > c.total - c.post : c.s < c.pre))
      // (its head's turn to the other, from its heading)
      const look = Math.max(-1.0, Math.min(1.0, wrap((other ? face : c.yaw) - c.yaw)))
      // (item 1532: how wound up it is (its tail's lash the wider and the quicker for it, on its own clock))
      const tension = fighting ? (beat.stage === 'stare' ? 0.25 + 0.75 * beat.k : 1)
        : c.doing === 'hold' ? 0.15 : c.doing === 'glare' || c.doing === 'chase' ? Math.max(0.2, 1 - c.t / 3) : 0.3
      c.lt += dt * (0.75 + 0.6 * tension)
      let strike: Strike = null
      // (its fur settling as it goes: before its steps are worked out (item 1240: in its body's size, gait))
      if (c.doing === 'flee' || c.doing === 'leave' || (c.doing === 'chase' && c.t >= CHASE_AFTER)) p.puff = Math.max(0, 0.8 - c.t / 4)
      // (item 1720: its fur on end at the crack)
      p.puff = Math.max(p.puff, jf.puff)
      if (ducks) gait(p, c.ph, 'creep', c.t)
      else if (c.doing === 'walk' || (c.doing === 'chase' && c.t >= CHASE_AFTER)) gait(p, c.ph, c.doing === 'chase' || c.s < c.pre, c.t)
      else if (c.doing === 'stalk') stalk(p, c.ph, c.t)
      else if (c.doing === 'wait') { standBy(p); alive(p, c, c.t, 0.15, 0, 0.5) }
      else if (c.doing === 'hold') { crouchWait(p, look); alive(p, c, c.t, tension, 0.4, 0.5) }
      else if (fighting) {
        const left = i === 1
        if (beat.stage === 'scuffle') {
          // (item 1532: gathered low, stretched out over the gap (the one pouncing), up on its hind legs as it comes down; then its blows its own,
          // the other's knocking it back)
          const u = f.t - scuffleAt
          threat(p, look)
          gathered(P_LOW, look); lerpPose(p, P_LOW, PO.gather)
          if (i === f.plan.first) { stretched(P_OUT); lerpPose(p, P_OUT, PO.up / POUNCE.high) }
          const b = blowAt(c.seed, u - POUNCE_S, BM), ob = blowAt(o.seed, u - POUNCE_S, BT)
          const mine = u > POUNCE_S && b.i >= 0 ? blowReach(b.k) : 0, theirs = u > POUNCE_S && ob.i >= 0 && !o.gone ? blowReach(ob.k) : 0
          box(P_UP, mine, b.paw, theirs)
          lerpPose(p, P_UP, PO.rear)
          alive(p, c, f.t, 1, 0, 0.8 * PO.rear)
          if (mine > 0) strike = b.paw === 0 ? STRIKE_L : STRIKE_R
          // (item 1705: in the brawl's cloud: curled small, or what of it is sticking out of it)
          if (brawling && bp) {
            const q = PK.i >= 0 && bp.pokes[PK.i].who === i ? bp.pokes[PK.i] : null
            brawlPose(p, q ? q.kind : null, bu)
            strike = null
          }
        } else {
          // (the forepaw on its street side, the one seen from before the shop: 0 faces the door's end, its right that side; 1 the bins', its left)
          threat(p, look)
          if (strikes) { swat(p, beat.k, left); strike = left ? STRIKE_L : STRIKE_R; alive(p, c, f.t, 1, 0.3, 0.8) }
          else {
            if (beat.stage === 'swat') flinch(p, beat.k)
            alive(p, c, f.t, tension, beat.stage === 'stare' ? 1 : 0.5, 0.7)
            // (item 1532: through the stare that forepaw now and then slowly lifted, held up and put down again)
            if (beat.stage === 'stare') {
              const u = pawLift(c.seed, f.plan.stare, f.t)
              if (left) { p.fl1 -= 0.5 * u; p.fl2 += 0.9 * u } else { p.fr1 -= 0.5 * u; p.fr2 += 0.9 * u }
              p.bz += (left ? 1 : -1) * 0.03 * u
            }
          }
          // (item 1532: the one there first still low till it gets up: its head up first, then up off its legs (all four together: its front
          // up first, its hind paws were left in the air, 4.8 cm), its fur and its tail last)
          if (f.rise[i] > 0 && f.t < f.rise[i] + RISE_S) {
            const k = Math.max(0, (f.t - f.rise[i]) / RISE_S), wf = 1 - smooth01(k / 0.6), w = 1 - smooth01(k), wh = 1 - smooth01((k - 0.3) / 0.7)
            crouchWait(P_LOW, look)
            p.hx += (P_LOW.hx - p.hx) * wf; p.bx += (P_LOW.bx - p.bx) * w
            p.fl1 += (P_LOW.fl1 - p.fl1) * w; p.fl2 += (P_LOW.fl2 - p.fl2) * w; p.fr1 += (P_LOW.fr1 - p.fr1) * w; p.fr2 += (P_LOW.fr2 - p.fr2) * w
            p.bl1 += (P_LOW.bl1 - p.bl1) * w; p.bl2 += (P_LOW.bl2 - p.bl2) * w; p.bl3 += (P_LOW.bl3 - p.bl3) * w
            p.br1 += (P_LOW.br1 - p.br1) * w; p.br2 += (P_LOW.br2 - p.br2) * w; p.br3 += (P_LOW.br3 - p.br3) * w
            p.puff += (P_LOW.puff - p.puff) * wh
            p.t1x += (P_LOW.t1x - p.t1x) * wh; p.t2x += (P_LOW.t2x - p.t2x) * wh; p.t3x += (P_LOW.t3x - p.t3x) * wh
          }
          if (f.yowl.who === i && f.yowl.on >= 0) yowling(p, f.yowl.on / f.yowl.len)
        }
      } else if (c.doing === 'back') {
        backing(p, c.ph, c.t, i === 0 ? -1 : 1, Math.max(0.3, 0.7 - c.t / 3))
        alive(p, c, c.t, 0.3, 0, 0.35)
      } else if (c.doing === 'glare' || c.doing === 'chase') {
        threat(p, look * 0.8); p.hx = 0.05; p.puff = 0.6 + 0.4 * Math.max(0, 1 - c.t / 3)
        alive(p, c, c.t, tension, 0.6, 0.6)
        // (item 1532: its head shaken before it goes)
        if (c.doing === 'glare') p.hy += headShake(c.t - (f.plan.glare - SHAKE_S - 0.1))
      } else if (c.round) {
        // (item 1532: turning round where it stands to go: low, its tail down, not looking back if it backed down; else stood easy)
        if (c.slink > 0) { clear(p); crouch(p); slunk(p, i === 0 ? -1 : 1); p.puff = 0.2 }
        else { standBy(p); alive(p, c, c.t, 0.2, 0, 0.5) }
      } else if (c.slink > 0 && c.doing === 'leave' && !f.broken) {
        // (item 1532: slinking off low, its head low and level before it, its tail low)
        gait(p, c.ph, 'creep', c.t)
        p.hx = -0.05; p.t1x = -0.2; p.t3x = 0.1
      } else if (stood) { standBy(p); alive(p, c, c.t, 0.15, 0, 0.5) }
      else gait(p, c.ph, trots, c.t)
      // (item 1532: turning on the spot, each forepaw kept where it was set down till it's picked up and set down again under its shoulder
      // (catFightMotion's stepPaws; none up on its hind legs, nor the one it's striking with); off the spot, back under its shoulders)
      if (onSpot && !(fighting && beat.stage === 'scuffle')) {
        stepPaws(c.steps, c.yaw, dt, strike === STRIKE_L ? 0 : strike === STRIKE_R ? 1 : -1, c.paws)
      } else restPaws(c.steps, dt, c.paws)
      // (item 1532: each part on its own spring; bolting, down off its hind legs at once as it turns to run, not swinging its rump round low
      // over the curb, still reared up)
      springPose(c.pose, c.vel, p, dt, strike, brawling && fighting ? 2.5 : c.doing === 'flee' && c.t < 0.6 ? 1.8 : 1)
      // (its forepaws where they were set down as it turns: each leg turned out at its shoulder as far as the body's turned from it, the
      // one stepping lifted (neither sprung: a paw's on the ground, or up before it moves across); its lowest paw on the ground, whatever
      // it's doing: posed)
      let drawn = c.pose
      const pw = c.paws
      if (pw.dev[0] !== 0 || pw.dev[1] !== 0 || pw.lift[0] !== 0 || pw.lift[1] !== 0) {
        Object.assign(SPLAY, c.pose)
        const l = splayFor(pw.dev[0]), r = splayFor(pw.dev[1])
        SPLAY.fsp += l; SPLAY.frz += l + r
        SPLAY.fl1 -= STEP_UP[0] * pw.lift[0]; SPLAY.fl2 += STEP_UP[1] * pw.lift[0]
        SPLAY.fr1 -= STEP_UP[0] * pw.lift[1]; SPLAY.fr2 += STEP_UP[1] * pw.lift[1]
        drawn = SPLAY
      }
      posed(c.fig, drawn)
      // (item 1532: its weight shifted over its paws, its body leant across them, not its paws swung across under it (posed does so walking:
      // its roll about the ground under it); its height over them the lever)
      const B = c.fig.bones.Body
      B.position.x -= (1 - c.pose.gk) * B.position.y * Math.sin(c.pose.bz)
      B.updateMatrix()
      // (item 1705: in the brawl's cloud, put where it's hidden or where its part sticks out)
      if (brawling && fighting && bp) placeInBrawl(c.fig, i, PK.i >= 0 ? bp.pokes[PK.i] : null, PK.k, bu, CLOUD, CLOUD_AT, BASIS)
      // (item 1532: standing, its paws on the ground kept where they are (holdFeet); none up on its hind legs or off the ground)
      if (onSpot && !(fighting && beat.stage === 'scuffle') && c.hop === 0) holdFeet(c, root.position.y)
      else c.feetOn = false
    }
    if (c0.gone && c1.gone) end(now)
  })
  return (
    <>
      <primitive object={brawl.group} />
      <primitive object={brawl.shadow}><BlobShadow r={0.27} /></primitive>
      {figs.map((fig, i) => (
        <primitive key={i} object={fig.root}>
          <primitive object={fig.hit} {...handlers[i]} />
          <primitive object={fig.blob}><BlobShadow r={0.17} /></primitive>
        </primitive>
      ))}
    </>
  )
})
