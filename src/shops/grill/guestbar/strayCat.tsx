/**
 * Stray cats (item 1192, the owner's 「外面偶爾會有野貓經過」): game/world/strayCats' visits walked out on the street before the shop, in the
 * floor's frame (guestbar/floors mounts it with the street's lines). One cat at a time, now and then (catGap: a few times a game day, oftener
 * by night; the first within the game's first hour): in along a side of the building (faded in as a customer is shown in from the street),
 * round its corner and along the strip of earth past the curb, over the last stepping stone before the door, and round the other corner or
 * back the way it came; stopping to sniff at the dumpster, to sit by the door looking in (the fish on the grill), to groom, to look round;
 * giving way to the people out front (scene/people/FigureHit's boxes): waiting for one in its way, trotting off from one come close.
 * (Item 1204, the owner's 「然後新增觸發事件，會有貓咪在門口喵喵叫，老闆都會拿魚去餵食。」) While the owner's free (the shop shut, he at his
 * fire with nothing asked of him: CAT_FEED.free), half the visits are one come to be fed (game/world/catFeed): it walks to its spot by the
 * door's way on its own side, sits facing the shop and calls, every few seconds a meow (sounds/catSound), and gives up after a while if no
 * one comes. He comes out with a sardine (staff/Boss): it gets up to meet him, its tail up, turned to him; as he puts the fish down before
 * it, it steps up to it and eats it (bitten away from its head down: guestbar/catFish), licks itself clean and goes on its way.
 * (Item 1225, the owner's 「超怪，盤子都沒有」) The fish lies on a plate (guestbar/catPlate), put down before it and taken up again by him once
 * it's eaten it all; the plate and the fish on it drawn here from his letting go of it till he takes it up (left there, called in first, till
 * he comes back out for it: no cat comes by meanwhile, and one fed walks off the other way from it).
 * (Item 1222, the owner's 「可以的話把貓拿掉，用我給的"…\public\models\cat"」) Its model the owner's Bicolor Cat (kenchoo's, CC BY 4.0: data/credits),
 * made the game's by scripts/stray-cat.mjs: one skinned mesh, its weights on the parts it's posed by here (its body, its neck and head, its
 * tail's four, each leg's three or four) and one ink line round its body (scene/people/rigidSkin's hull, as the people are, drawn a little
 * further back: catHull; two draws while it's out, none while it isn't); its coat one of its picture's four (coatOn); its eyes drawn flat (they show in the dark); its lowest paw
 * always on the ground (posed); made as the shop loads (its program compiled then, not as the first comes), hidden while none's about.
 * Pointed at, it's named (nothing to do with it: no glow, the cursor as it is).
 * (Item 1281, the owner's 「下雨時，貓咪會快速跑到屋內或是掩體處」) In the rain (shopFront's RAIN_NOW; strayCats' catWet) it never strolls:
 * caught out in it, it's off at its trot (RAIN_TROT) to the nearest cover (strayCats' rainCover): under the eave over the door, on the
 * gravel before the steps (over the curb: its ground the bed's there), or round a corner and away. Under the eave it comes in along the
 * steps and sits along them (the eave's too narrow to sit facing out), turned out a little, its tail laid round on the street's side and
 * its head turned out to the rain; it shakes the wet off (shakeOver) and sits it out watching it come down (a while licking its fur); once
 * it's been over a while, up, a look round, and out slowly on the way it's facing. One coming by in the rain trots in straight to the
 * eave, and if it keeps on, after a while on through it. Someone close in the rain or under the eave sends it off out round the far corner
 * from them (from under the eave at its dash, quick enough to swing its rump clear of the steps as it turns out).
 */
import { memo, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { CAT_COATS, FIRST_CAT, OUT_PACE, SHAKE_S, SHELTER_NEAR, catGap, catWay, catWet, catYield, planCatVisit, planRainVisit, rainCover, shelterMost,
  shelterNext, shelterYaw, wayFromShelter, wayOut, type CatCoat, type CatPoint, type CatStop, type CatStreet, type CatVisit, type ShelterStage }
  from '@/game/world/strayCats'
import { BITE_REACH, BITE_TEAR, BITE_TUG, EAT_S, begNext, begs, besideCat, biteDrawn, bitePull, biteShown, biteSide, biteTear, biteU, meowGap, tugOf, tuftsClear,
  type BegStage } from '@/game/world/catFeed'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { paintable, thinWithFade } from '@/scene/people/rigidSkin'
import { gradientMap } from '@/scene/people/Person3D'
import { FIGURE_BOXES } from '@/scene/people/FigureHit'
import { BlobShadow } from '@/scene/effects/BlobShadow'
import { warmLater } from '@/scene/render/Prewarm'
import { tick } from '@/scene/kit/speed'
import { getClock } from '@/ui/kit/clockStore'
import { Html } from '@/scene/interact/Html'
import { NO_POINTER, zr } from '@/scene/interact/htmlProps'
import { Glyph } from '@/ui/art/GameIcons'
import { CAT_FEED, nameOver } from '@/shops/grill/bar'
import { chirpSound, meowSound } from '@/shops/grill/sounds/catSound'
import { FISH_HALF, FISH_K, FISH_URL, biteFish, makeCatFish } from './catFish'
import { MAX_BITES } from '@/shops/grill/roasting/pieceLook'
import { PLATE_FOOT_W, PLATE_R_W, PLATE_URL, fishOnPlate, makeCatPlate, placeIn, placePlate } from './catPlate'
import { TUFT_ROOTS, WATER_GROUND } from './ground'
import { begDry, dodgeWay, dryVisit } from '@/game/world/catPuddles'
import { RAIN_NOW } from './shopFront'

export const CAT_URL = import.meta.env.BASE_URL + 'models/strayCat.glb'
useGLTF.preload(CAT_URL)

/** a metre of the cat in the floor's units (the shop's people are drawn large: at the props' 0.56 a cat was a mouse at their feet); (item
 * 1222) the owner's model a tenth taller and longer than the one before (to its ears 0.371, its nose to its rump 0.504; that one's 0.339 and
 * 0.458 at 0.68): as big beside the people as that one was */
export const CAT_SCALE = 0.62
/** its pace (the floor's units a second): walking, trotting off, and the dash it's off at first, startled (DASH_S of it: a customer comes in
 * from the street straight at the strip, half a metre off it as they're first shown, and at a trot one came to 0.18 of it); how far a walk's
 * whole round of steps carries it, a trot's */
export const WALK = 0.32 * CAT_SCALE, TROT = 0.85 * CAT_SCALE, DASH = 1.8 * CAT_SCALE, DASH_S = 0.6
export const STRIDE = 0.19 * CAT_SCALE, TROT_STRIDE = 0.3 * CAT_SCALE
/** (item 1281) hurrying through the rain: its trot (item 1240's: its diagonal pairs of legs together, its body a little down in front, its
 * head out, its tail low), quicker than one trotting off from someone (its legs' round as long, more of them a second: 3.3 to its 2.8) */
export const RAIN_TROT = 1.0 * CAT_SCALE
/** how far along its way it fades in from where it comes in, and out to where it goes */
export const FADE_LEN = 0.35
/** the longest it waits for someone in its way before it turns back (s) */
const WAIT_MOST = 9
/** what it's called, by its coat */
export const COAT_NAME: Record<CatCoat, string> = { chatora: '茶虎', kijitora: '虎斑', mike: '三花', hachiware: '黑白賓士' }
export const CAT_TIP_TITLE = '野貓'
const catTipHint = (coat: CatCoat, beg = false) => (beg ? `附近的${COAT_NAME[coat]}貓，在門口討魚吃` : `附近的${COAT_NAME[coat]}貓，偶爾從店門口經過`)
/** (item 1281) under the eave, keeping out of the rain */
const catTipDry = (coat: CatCoat) => `附近的${COAT_NAME[coat]}貓，在屋簷下躲雨`
/** (item 1204) come to be fed: within this of him (the world's) as he comes out to it, it's up to meet him; how far from its spot to the fish
 * it steps once it's down (the street's units a second), and how far its mouth reaches before its feet as it eats (the fish's head end
 * there: measured, tests/e2e/_catfeed1204.mjs) */
const MEET_W = 2.6, STEP_V = 0.16, EAT_REACH = 0.16
/** how long its head's up for a meow (s) */
const MEOW_UP = 0.75
/** (items 1226, 1306) how long it pushes its head up into his stroking hand, rubbing it (s); how far over its crown its hearts start (the
 * world's); the hearts (their order, for their stagger) */
const BUNT_S = 1.5, LOVE_UP = 0.1, LOVE_BITS = [0, 1, 2, 3] as const
/** (item 1222) its parts, in the order its model's skin weighs them (scripts/stray-cat.mjs's PARTS): its body, its head, its tail's first
 * three, its legs' upper and lower parts; its neck (half its head's turn), its tail's tip, its forepaws, its hind legs' hocks and paws */
const BONES = ['Body', 'Head', 'Tail1', 'Tail2', 'Tail3', 'FL1', 'FL2', 'FR1', 'FR2', 'BL1', 'BL2', 'BR1', 'BR2', 'Neck', 'Tail4', 'FL3', 'FR3', 'BL3', 'BR3', 'BL4',
  'BR4'] as const
export type BoneName = (typeof BONES)[number]
const PARENT: Record<BoneName, BoneName | null> = { Body: null, Neck: 'Body', Head: 'Neck', Tail1: 'Body', Tail2: 'Tail1', Tail3: 'Tail2', Tail4: 'Tail3',
  FL1: 'Body', FL2: 'FL1', FL3: 'FL2', FR1: 'Body', FR2: 'FR1', FR3: 'FR2', BL1: 'Body', BL2: 'BL1', BL3: 'BL2', BL4: 'BL3', BR1: 'Body', BR2: 'BR1', BR3: 'BR2',
  BR4: 'BR3' }
/** its paws: each leg's last part, what it stands on */
const PAWS = ['FL3', 'FR3', 'BL4', 'BR4'] as const satisfies readonly BoneName[]
/** (item 1222) what else of it can come down to the ground, and at what pitches of that part (its own frame's turn about its side-to-side,
 * + its front down): its rump as it sits (its body pitched up) and its chest as it crouches (down), its hocks as it sits on them (its foot
 * from its hock laid along the ground) */
const LOWS: [BoneName, number[]][] = [['Body', [-0.75, -0.5, -0.25, 0.25, 0.5]], ['BL3', [-1.6, -1.2]], ['BR3', [-1.6, -1.2]]]

/** its pose: (no longer used: its lowest paw's always on the ground, posed) its hips' rise; its body's pitch (+ its front down) and roll,
 * its head's pitch (+ down) and turn (+ to its left), its tail's three (pitch + up, turn), its legs' upper and lower (+ back), (item 1222) its
 * hind legs' hocks (+ back: its metatarsus from its hock down to its paw); (item 1208) its fur on end (0..1: its body and its tail puffed up,
 * squaring up to another); (item 1222) its neck stretched down (+: its neck's own pitch, its head turned back up as much, so its face is
 * where `hx` says: its mouth down at what's on the ground; its model's neck is short, its head turned about the top of it); (item 1240) its
 * paws' own turn as it steps, on top of being laid flat (+: a forepaw curled back, a hind paw's toes hanging down), and how far its legs keep
 * to its round of steps (`gk`, 0..1: walking 1, else 0; eased, so its legs come onto their steps from whatever they were doing) */
export type Pose = { lift: number; bx: number; bz: number; hx: number; hy: number; t1x: number; t1y: number; t2x: number; t2y: number; t3x: number; t3y: number
  fl1: number; fl2: number; fr1: number; fr2: number; bl1: number; bl2: number; br1: number; br2: number; bl3: number; br3: number; puff: number; nx: number
  fl3: number; fr3: number; bl4: number; br4: number; gk: number }
export const KEYS = ['lift', 'bx', 'bz', 'hx', 'hy', 't1x', 't1y', 't2x', 't2y', 't3x', 't3y', 'fl1', 'fl2', 'fr1', 'fr2', 'bl1', 'bl2', 'br1', 'br2', 'bl3', 'br3',
  'puff', 'nx', 'fl3', 'fr3', 'bl4', 'br4', 'gk'] as const
/** the slow ones (sitting down and getting up: its hips, its body, its hind legs folding, its tail laid round): how fast each eases (/s) */
export const SLOW = new Set<keyof Pose>(['lift', 'bx', 'bl1', 'bl2', 'br1', 'br2', 'bl3', 'br3', 't1y', 't2y', 't3y', 'puff', 'gk'])
/** (item 1240) its legs' parts and its paws: walking, held to their round of steps (easePose) */
const LEG_KEYS = new Set<keyof Pose>(['fl1', 'fl2', 'fr1', 'fr2', 'bl1', 'bl2', 'br1', 'br2', 'bl3', 'br3', 'fl3', 'fr3', 'bl4', 'br4'])
export const zero = (): Pose => ({ lift: 0, bx: 0, bz: 0, hx: 0, hy: 0, t1x: 0, t1y: 0, t2x: 0, t2y: 0, t3x: 0, t3y: 0, fl1: 0, fl2: 0, fr1: 0, fr2: 0, bl1: 0, bl2: 0,
  br1: 0, br2: 0, bl3: 0, br3: 0, puff: 0, nx: 0, fl3: 0, fr3: 0, bl4: 0, br4: 0, gk: 0 })
/** (item 1240) how fast its legs keep to their round of steps once it's under way (/s): near at once (eased as the slow ones are, at 5, its
 * hind legs trailed a third of a round behind and swung less than half as far, its paws sliding along the ground, 150 mm a step; at 60, a
 * frame behind, trotting, each paw skidded 10 mm as it was put down; at 120, under 6) */
const STEP_RATE = 120
/** its pose eased toward what it's doing (/s: the slow ones at `slow`, the rest at 14); (item 1240) walking, its legs held to their steps
 * (as fast as STEP_RATE, as far as `gk` says: the one it's doing and the one it's come to) */
export function easePose(cur: Pose, p: Pose, dt: number, slow = 5) {
  const hold = p.gk * cur.gk
  for (const k of KEYS) {
    const base = SLOW.has(k) ? slow : 14
    cur[k] += (p[k] - cur[k]) * (1 - Math.exp(-dt * (LEG_KEYS.has(k) ? base + (STEP_RATE - base) * hold : base)))
  }
}
/** (item 1208) how much bigger its fur on end makes its body (all of it), and how much thicker its tail (a bottle-brush: no longer) */
const PUFF_BODY = 0.1, PUFF_TAIL = 0.8

/** (item 1240) its legs as its model has them, in its body's frame (y up, z ahead; the model's units; its legs turn about their side-to-side
 * alone, so these two are all of it; both sides alike): its hip, its thigh's, shin's and foot's (hock to paw) lengths and their rest turns
 * (radians from straight down, + ahead), its hind paw's base's height at rest; its shoulder, its upper and lower foreleg's lengths and rest
 * turns, its wrist's height at rest; its body's pivot. Its model's as it's loaded (shapeOf: measureLegs); till then, the model's of 12-06 */
const LEG = { hy: 0.2167, hz: -0.1362, ha: 0.0512, hb: 0.1093, hc: 0.0517, hra: 0.3718, hrb: -0.5464, hrc: -0.0697, hpy: 0.024,
  fy: 0.2142, fz: 0.1557, fa: 0.0635, fb: 0.107, fra: -0.4101, frb: -0.0037, fpy: 0.049, by: 0.2167, bz: -0.1362 }
function measureLegs(rest: Record<BoneName, THREE.Vector3>) {
  const len = (a: BoneName, b: BoneName) => Math.hypot(rest[b].y - rest[a].y, rest[b].z - rest[a].z)
  const turn = (a: BoneName, b: BoneName) => Math.atan2(rest[b].z - rest[a].z, rest[a].y - rest[b].y)
  Object.assign(LEG, { hy: rest.BL1.y, hz: rest.BL1.z, ha: len('BL1', 'BL2'), hb: len('BL2', 'BL3'), hc: len('BL3', 'BL4'), hra: turn('BL1', 'BL2'),
    hrb: turn('BL2', 'BL3'), hrc: turn('BL3', 'BL4'), hpy: rest.BL4.y, fy: rest.FL1.y, fz: rest.FL1.z, fa: len('FL1', 'FL2'), fb: len('FL2', 'FL3'),
    fra: turn('FL1', 'FL2'), frb: turn('FL2', 'FL3'), fpy: rest.FL3.y, by: rest.Body.y, bz: rest.Body.z })
}
/** (item 1240, the owner's 「野貓移動時，後腿感覺怪怪」) a round of steps, walking and trotting: how long each paw's down (of its round); how far
 * its legs are bent under it (it's that much lower, the model's units: its hind legs never straight as they reach back) and its body's
 * pitch (+ its front down: its forelegs, near straight at rest, bent a little more to reach fore and aft); how high a paw's lifted; its foot's lean (hock to paw, + ahead) as it's put down
 * and as it leaves the ground (its heel up behind it); how far its hind paws' toes hang and its forepaws curl back as they're carried
 * forward (radians); each paw's round's start (FL, FR, BL, BR): a cat's walk (left hind, left fore, right hind, right fore, a quarter of a
 * round apart: it had its right fore after its left hind), a trot's diagonal pairs together. Worked out (its knees 111-135° down and
 * 76-101° lifted walking, as a cat's are, its legs never straight; its paws down never sliding: tests/e2e/_catlab.html). (item 1322, the
 * owner's 「連走路也是」: its legs looked straight, it walked tall: walking it's lower on its legs, 12 mm of the model's, 5 it was, its legs
 * the more bent under it; and its body rocks (`rock`, radians), its front dipping as each forepaw takes its weight, its hips as each hind
 * one does, two to a round) */
const STEP = {
  walk: { st: 0.6, low: 0.012, bx: 0.04, rock: 0.014, lift: 0.03, on: 0.1, off: -0.45, droop: 0.35, curl: 0.9, o: [0.75, 0.25, 0, 0.5] },
  trot: { st: 0.45, low: 0.01, bx: 0.06, rock: 0, lift: 0.04, on: 0.1, off: -0.5, droop: 0.45, curl: 1.2, o: [0.5, 0, 0, 0.5] },
} as const
/** (item 1322) walking, its head carried low and forward (its head had been held up over its back, its neck upright): its neck stretched on
 * down from its shoulders (`nx`, its face kept as it was by its head), its face a little down (`hx`), nodding (`nod`) as each forepaw's put
 * down, a little after it takes its weight (at a quarter and three quarters of its round); its tail low, out behind it and dropping a
 * little, its tip turned up (it had been up and back, hooked over forward at its tip, a cat's greeting more than its walk), its tip
 * lifting and dropping a little through its round as it sways */
const WALK_LOOK = { nx: 0.26, hx: 0.12, nod: 0.06, at: 0.3, t1x: -0.12, t2x: -0.22, t3x: 0.45, t3w: 0.08 }
/** (item 1240) where a hind paw's base (a forepaw's wrist) is halfway through its time down: how far behind its hip (its shoulder) */
const HIND_MID = -0.02, FORE_MID = -0.005
/** (item 1240) a two-part leg reaching from its root (ry, rz) to (ty, tz), its parts `a` and `b` long, its joint ahead of the line between
 * (`bend` 1: a knee) or behind it (-1: an elbow), never quite straight nor folded flat: its parts' turns (radians from straight down, +
 * ahead), the upper and the lower, left in REACH */
const REACH = [0, 0]
function reach(ry: number, rz: number, ty: number, tz: number, a: number, b: number, bend: 1 | -1) {
  let dy = ty - ry, dz = tz - rz
  const d0 = Math.max(1e-6, Math.hypot(dy, dz)), d = Math.min((a + b) * 0.995, Math.max(Math.abs(a - b) * 1.05, d0))
  dy *= d / d0; dz *= d / d0
  const up = Math.atan2(dz, -dy) + bend * Math.acos(Math.min(1, Math.max(-1, (a * a + d * d - b * b) / (2 * a * d))))
  REACH[0] = up
  REACH[1] = Math.atan2(dz - a * Math.sin(up), -(dy + a * Math.cos(up)))
}
/** walking (a cat's walk) or trotting off (a trot): (item 1240) each paw where it's to be through its round of steps (down, it stays where it
 * was put as its body goes on over it, a round carrying it `stride` (the world's: STRIDE walking, TROT_STRIDE trotting); lifted, carried
 * forward low, a hind paw's heel up and its toes hanging, a forepaw curled back), its legs' turns found to put it there (reach); its body's
 * roll (and walking, its rock), its head (walking: low and nodding, item 1322's WALK_LOOK; trotting: level) and its tail (walking: low, its
 * tip up; trotting: out) swaying. Its fur on end (`puff`) set before, if it's to be */
export function gait(p: Pose, ph: number, trot: boolean, t: number, stride = trot ? TROT_STRIDE : STRIDE) {
  const g = trot ? STEP.trot : STEP.walk
  // (how far a paw down goes back under it, the model's units, in its body's own size (its fur on end, set before: its legs a size up with
  // its body); a little bob, two to a round)
  const E = (g.st * stride) / CAT_SCALE / (1 + PUFF_BODY * p.puff), bob = 0.0015 * Math.cos(4 * Math.PI * ph)
  // (its body's pitch, rocking (item 1322): its front down most a little after each forepaw's put down, at a quarter and three quarters)
  const bx = g.bx + g.rock * Math.cos(4 * Math.PI * (ph - WALK_LOOK.at))
  // (its shoulders where its body's pitch takes them, about its body's pivot)
  const c = Math.cos(bx), s = Math.sin(bx), sy = LEG.fy - LEG.by, sz = LEG.fz - LEG.bz
  const fy = LEG.by + sy * c - sz * s, fz = LEG.bz + sy * s + sz * c
  for (let k = 0; k < 4; k++) {
    const q = (ph + g.o[k]) % 1, hind = k >= 2
    const mid = hind ? LEG.hz + HIND_MID : fz + FORE_MID
    let y = (hind ? LEG.hpy : LEG.fpy) + g.low + bob, z: number, lean: number, hang = 0
    if (q < g.st) {
      const u = q / g.st
      z = mid + E * (0.5 - u)
      lean = g.on + (g.off - g.on) * u * u
    } else {
      // (carried forward, its way's middle the quickest; off the ground and onto it going back under it as fast as it went down (as still as
      // the ground: not slid at either end, its legs' easing smoothing a stop into a skid))
      const u = (q - g.st) / (1 - g.st), w = Math.min(1, u / 0.85), m = (-E * (1 - g.st)) / g.st
      z = mid - E / 2 + E * u * u * (3 - 2 * u) + m * u * (2 * u - 1) * (u - 1)
      y += g.lift * Math.sin(Math.PI * Math.pow(u, 0.8))
      lean = g.off + (g.on - g.off) * w * w * (3 - 2 * w)
      // (curled or hung once it's off the ground: at once, its toes dipped and scraped back along it)
      hang = Math.sin(Math.PI * Math.min(1, Math.max(0, (u - 0.1) / 0.6)))
    }
    if (hind) {
      // (its hock up from its paw by its foot's lean; its thigh and shin to it, its knee forward)
      reach(LEG.hy, LEG.hz, y + LEG.hc * Math.cos(lean), z - LEG.hc * Math.sin(lean), LEG.ha, LEG.hb, 1)
      const a = REACH[0], b = REACH[1]
      const t1 = LEG.hra - bx - a, t2 = LEG.hrb - LEG.hra - (b - a), t3 = LEG.hrc - LEG.hrb - (lean - b)
      if (k === 2) { p.bl1 = t1; p.bl2 = t2; p.bl3 = t3; p.bl4 = g.droop * hang } else { p.br1 = t1; p.br2 = t2; p.br3 = t3; p.br4 = g.droop * hang }
    } else {
      // (its elbow back)
      reach(fy, fz, y, z, LEG.fa, LEG.fb, -1)
      const a = REACH[0], b = REACH[1]
      const t1 = LEG.fra - bx - a, t2 = LEG.frb - LEG.fra - (b - a)
      if (k === 0) { p.fl1 = t1; p.fl2 = t2; p.fl3 = g.curl * hang } else { p.fr1 = t1; p.fr2 = t2; p.fr3 = g.curl * hang }
    }
  }
  p.gk = 1
  p.lift = 0
  p.bx = bx
  p.bz = 0.03 * Math.sin(2 * Math.PI * ph)
  // (trotting off, its head as level as it was, its tail out; walking (item 1322), as WALK_LOOK has them)
  const W = WALK_LOOK
  p.nx = trot ? 0 : W.nx
  p.hx = trot ? 0.04 + 0.02 * Math.sin(4 * Math.PI * ph + 1) : W.hx + W.nod * Math.cos(4 * Math.PI * (ph - W.at))
  p.hy = 0
  p.t1x = trot ? 0.3 : W.t1x; p.t2x = trot ? 0 : W.t2x; p.t3x = trot ? 0.1 : W.t3x + W.t3w * Math.sin(2 * Math.PI * ph - 2)
  p.t1y = 0.12 * Math.sin(2 * Math.PI * ph); p.t2y = 0.18 * Math.sin(2 * Math.PI * ph - 0.6); p.t3y = 0.25 * Math.sin(2 * Math.PI * ph - 1.2) + 0.05 * Math.sin(t * 3)
}
/** standing (a look round, waiting): its legs straight, its head turned to `look` (radians from ahead), its tail half up, its tip twitching */
export function stand(p: Pose, look: number, t: number) {
  Object.assign(p, zero())
  p.hy = look
  p.hx = -0.08
  p.t1x = 0.55; p.t2x = -0.1; p.t3x = -0.3
  p.t3y = 0.35 * Math.sin(t * 1.7) + 0.15 * Math.sin(t * 4.1)
  p.t2y = 0.12 * Math.sin(t * 1.7 - 0.5)
}
/** sniffing: its front a little down, its nose down at what it's after, a quick sniff now and then, its tail low */
export function sniff(p: Pose, t: number) {
  Object.assign(p, zero())
  p.bx = 0.1
  p.fl1 = p.fr1 = -0.12; p.fl2 = p.fr2 = 0.22
  const burst = Math.max(0, Math.sin(t * 1.3))
  // (item 1222: its neck stretched down a little too, its nose down near what it's after)
  p.nx = 0.35
  p.hx = 0.62 + 0.05 * Math.sin(t * 11) * burst
  p.hy = 0.12 * Math.sin(t * 0.7)
  p.t1x = 0.22; p.t3y = 0.2 * Math.sin(t * 2.3)
}
/** sitting: its hips down on the ground, its front up on its straight forelegs, its hind legs folded under it, its head level (looking where
 * `look` says), its tail laid round its side; (item 1222) its model's legs: its body pitched up as far as its forelegs, straight down, reach
 * the ground with its rump down on it; each hind leg folded at its three joints (its thigh forward, nearly level, its shin back down to its
 * hock on the ground, its foot along the ground: posed lays its paw flat on), its tail's turns worked out (tests/e2e/_catlab.html) from where
 * each of its parts should lie: down from its rump to the ground behind it, back along the ground and round to its left, its tip toward
 * its front */
export function sit(p: Pose, look: number, t: number) {
  Object.assign(p, zero())
  p.bx = -0.5
  p.fl1 = p.fr1 = 0.5
  p.bl1 = p.br1 = -0.29; p.bl2 = p.br2 = 1.49; p.bl3 = p.br3 = -2.25
  p.hx = 0.5 + 0.03 * Math.sin(t * 0.9)
  p.hy = look
  p.t1x = -0.146; p.t1y = -0.046; p.t2x = 0.804; p.t2y = -0.792; p.t3x = 1.328; p.t3y = -0.916 + 0.1 * Math.sin(t * 1.1)
}
/** grooming: sat, its right forepaw up at its mouth, licked, its head bent to it */
export function groom(p: Pose, t: number) {
  sit(p, 0, t)
  const lick = Math.sin(t * 8)
  // (its upper foreleg out level before it, the lower up to its chin)
  p.fr1 = 0.6 - 1.55 + 0.05 * Math.sin(t * 2)
  p.fr2 = -0.9
  p.hx = 1.0 + 0.1 * lick
  p.hy = -0.5
}

/** (item 1222) crouched: its front a little down, its hind legs folded under it at their three joints and its elbows bent up (its forelegs
 * are long: straighter, its hind feet came off the ground), all four paws on the ground (tests/e2e/_catlab.html); eating, and in a fight
 * (guestbar/catFight) waiting low for the other or backing down */
export function crouch(p: Pose) {
  p.bx = 0.15
  p.fl1 = p.fr1 = 0.75; p.fl2 = p.fr2 = -2.0
  p.bl1 = p.br1 = -0.791; p.bl2 = p.br2 = 1.101; p.bl3 = p.br3 = -0.837
}
/** (item 1204) eating what's before its feet: crouched, its front down, its head down at it, chewing (its head bobbing and turned a little to
 * the side as it works at it), its tail low and still but for its tip; (item 1222) crouched (crouch), its neck stretched down (nx) and its
 * face down to the ground before its forepaws, its mouth a few centimetres over it (tests/e2e/_catlab.html); (item 1292) its head up off
 * the fish between its bites (each laid over it: biteOver) */
export function eat(p: Pose, t: number) {
  Object.assign(p, zero())
  crouch(p)
  p.nx = EAT_UP.nx
  p.hx = EAT_UP.hx
  p.t1x = 0.12; p.t2x = 0.05; p.t3x = -0.1
  p.t3y = 0.25 * Math.sin(t * 2.1); p.t1y = 0.15
}
/** (item 1292) its neck and head as it eats (posed's nx, hx), each by where it has its chin and nose about the fish's front (where its next
 * bite is) in the floor's frame (tests/e2e/_neck1292.mjs): up off it chewing (its chin 2.4 cm over it, the whole head 1.1 cm clear of the
 * fish), down at it (its chin at its end, its nose 0.9 cm past it, in it), tucked back pulling (its chin 1.8 cm back and no higher: the fish
 * drawn after it, catFeed's BITE_MOUTH), and up tearing the bite off (its chin 2.7 cm straight up, still behind the fish's front). Up
 * straight from tucked and then turned up off it, its nose clears the fish by 0.4 cm or more; from tucked straight to up it went 1 cm in */
const EAT_UP = { nx: 0.3, hx: 0.7 }, EAT_DOWN = { nx: 0.8, hx: 1.0 }, EAT_TUCK = { nx: 0.8, hx: 1.4 }, EAT_RISE = { nx: 0.2, hx: 1.4 }
/** (item 1292) of a bite, how long its head takes turning from up off the torn bite to up chewing */
const UNTUCK = 0.1
const ease01 = (v: number) => { const c = Math.min(1, Math.max(0, v)); return c * c * (3 - 2 * c) }
/** (item 1292, the owner's 「魚好像被吸過去一樣」: the fish slid in to its mouth the whole time it ate, its head still) a bite, laid over its
 * eating pose as it's shown (`u` 0..1 through it, catFeed's biteU; `side` the way its head's turned this bite; `k` how much of it shows:
 * none while it pushes its head up into his hand): its head down to the fish's end and its teeth in it (BITE_REACH of it: down through
 * the first 60%, its jaw working in), tugged back with its chin tucked (BITE_TUG: catFeed's bitePull, the fish drawn after its mouth), its
 * head up as the bite tears off (biteTear), turned up off it (UNTUCK) and chewing (its jaw working: a quick nod), turned a little to the
 * side from its tearing to its next bite. Laid over, not eased into (eased, its head came up behind the fish it drew after it). (Tugged back
 * up toward chewing, its mouth came forward and up as the fish came back to it: the fish's end out past its chin, through its throat) */
function biteOver(p: Pose, u: number, t: number, side: number, k: number) {
  let n = 0, h = 0
  if (u < BITE_REACH) {
    const d = ease01(u / (0.6 * BITE_REACH))
    n = d * (EAT_DOWN.nx - EAT_UP.nx); h = d * (EAT_DOWN.hx - EAT_UP.hx)
  } else if (u < BITE_REACH + BITE_TUG) {
    const s = tugOf(u), pull = bitePull(s), tear = biteTear(s)
    n = EAT_DOWN.nx - EAT_UP.nx + pull * (EAT_TUCK.nx - EAT_DOWN.nx) + tear * (EAT_RISE.nx - EAT_TUCK.nx)
    h = EAT_DOWN.hx - EAT_UP.hx + pull * (EAT_TUCK.hx - EAT_DOWN.hx) + tear * (EAT_RISE.hx - EAT_TUCK.hx)
  } else {
    const b = 1 - ease01((u - BITE_REACH - BITE_TUG) / UNTUCK)
    n = b * (EAT_RISE.nx - EAT_UP.nx); h = b * (EAT_RISE.hx - EAT_UP.hx)
  }
  const grip = u > 0.6 * BITE_REACH && u < BITE_REACH ? Math.sin((Math.PI * (u - 0.6 * BITE_REACH)) / (0.4 * BITE_REACH)) : 0
  const after = BITE_REACH + BITE_TUG + UNTUCK, turn = BITE_REACH + BITE_TEAR * BITE_TUG
  const chew = u > after ? Math.sin((Math.PI * (u - after)) / (1 - after)) * Math.max(0, Math.sin(t * 28)) : 0
  p.nx += k * n
  p.hx += k * (h + 0.03 * grip * Math.sin(t * 15) + 0.07 * chew)
  p.hy += k * side * 0.16 * (u > turn ? Math.sin((Math.PI * (u - turn)) / (1 - turn)) : 0)
}
/** (item 1204) up to meet him: stood, its tail straight up and hooked over at its tip, its head up to him */
export function greet(p: Pose, look: number, t: number) {
  stand(p, look, t)
  p.hx = -0.2
  p.t1x = 1.3; p.t2x = 0.1; p.t3x = -0.7
  p.t1y = 0.05 * Math.sin(t * 2.3); p.t2y = 0.06 * Math.sin(t * 2.3 - 0.4); p.t3y = 0.3 * Math.sin(t * 3.1)
}
/** (items 1226, 1306) its head pushed up into his stroking hand and rubbed against it, over its pose (`k` 0..1 through it): up off the fish, its
 * neck up, turned side to side against his palm, its tail up */
export function buntUp(p: Pose, k: number, t: number) {
  const u = Math.sin(Math.PI * Math.min(1, Math.max(0, k)))
  p.hx -= 0.6 * u
  p.nx -= 0.25 * u
  p.hy += 0.35 * u * Math.sin(t * 7)
  p.t1x += 0.5 * u
}
/** (item 1204) a meow over its pose: its head up and its mouth's way open (`k` 0..1 through the call), its front a little up */
export function meowUp(p: Pose, k: number) {
  const u = Math.sin(Math.PI * Math.min(1, Math.max(0, k)))
  p.hx -= 0.55 * u
  p.bx -= 0.05 * u
  p.lift += 0.004 * u
}
/** (item 1281) shaking the wet off, over its pose (`k` 0..1 through it, `t` its clock, s): as a cat does it, its head first and the shake
 * running back down its body to its tail, each part turned quickly to and fro about its length (6 to 7 a second, each eased in and out),
 * its fur up as its body shakes. Laid over the pose as it's shown, not eased into it (eased at its 14 a second, a shake that quick came
 * out a third of itself, and late) */
export function shakeOver(p: Pose, k: number, t: number) {
  const env = (a: number, b: number) => { const u = (k - a) / (b - a); return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u) }
  const head = env(0, 0.45), body = env(0.15, 0.8), tail = env(0.4, 1)
  p.hy += 0.7 * head * Math.sin(2 * Math.PI * 7 * t)
  p.hx += 0.12 * head
  p.bz += 0.3 * body * Math.sin(2 * Math.PI * 6 * t + 1)
  p.puff = Math.max(p.puff, 0.5 * body)
  // (its tail held up, shaken to and fro less than the rest: kept in over it, in the narrow dry strip under the eave beside the door's steps)
  p.t1y += 0.22 * tail * Math.sin(2 * Math.PI * 6 * t + 2)
  p.t2y += 0.26 * tail * Math.sin(2 * Math.PI * 6 * t + 2.6)
  p.t3y += 0.3 * tail * Math.sin(2 * Math.PI * 6 * t + 3.2)
}

/** the cat's figure: its parts' bones under a root (its feet's middle at the origin, its nose along +z), one skinned mesh and its ink, its
 * own material (its coat's offset, its fade); (item 1222) what of it can touch the ground (its paws' soles, its rump, chest and hocks: each in
 * its part's frame; the lowest is grounded), the top of its head (in its head's frame) and of its back (its body's), where he strokes it */
export type Figure = { root: THREE.Group; bones: Record<BoneName, THREE.Object3D>; rest: Record<BoneName, THREE.Vector3>; mat: THREE.MeshToonMaterial
  ink: THREE.Mesh | null; hit: THREE.Mesh; blob: THREE.Group; soles: { bone: BoneName; at: THREE.Vector3 }[]; crown: THREE.Vector3; back: THREE.Vector3 }

/** its ink's width (its model's metres) */
const INK_W = 0.003
/** (item 1222) its ink: the people's hull (scene/people/rigidSkin's skinHull, its colour), drawn INK_PUSH (its model's metres) further from
 * the eye than it is, along the line of sight (where it was on the screen): where its skin folds as it sits or swings a leg (a fold's far
 * side close behind its near side), the hull of the far side would show through the near as black wedges; pushed back, it's hidden behind
 * it, and shows round its outline only, against what's behind the cat. One for every cat (thinWithFade thins it for each as it's drawn) */
const INK_PUSH = 0.01
let catInk: THREE.ShaderMaterial | null = null
function catHull() {
  catInk ??= new THREE.ShaderMaterial({
    name: 'StrayCatInk',
    uniforms: { uWidth: { value: INK_W }, uPush: { value: INK_PUSH }, uColor: { value: new THREE.Color('#3b2a20') } },
    vertexShader: /* glsl */ `
      #include <common>
      #include <skinning_pars_vertex>
      uniform float uWidth;
      uniform float uPush;
      void main() {
        #include <skinbase_vertex>
        #include <beginnormal_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        float nl = length(objectNormal);
        vec4 mv = modelViewMatrix * vec4(transformed + (nl > 1e-6 ? objectNormal / nl : vec3(0.0)) * uWidth, 1.0);
        float push = uPush * length(modelMatrix[0].xyz);
        if (isOrthographic) mv.z -= push; else mv.xyz *= 1.0 + push / max(length(mv.xyz), 1e-4);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      void main() { gl_FragColor = vec4(uColor, 1.0); }`,
    side: THREE.BackSide,
  })
  return catInk
}
/** (item 1222) its model made ready, once for every cat made from it (the drawn shape and its ink shared): its body, eyes and whiskers as one
 * (each vertex painted: its eyes flat), its body's ink (welded where its picture's seams part it, its normals for the line); its parts'
 * pivots; its paws' soles (the back and front of what's lowest of each paw, within a centimetre) and its LOWS (for each pitch, the vertex
 * of that part that's then lowest); its crown and back; its body's box (its tail left out) */
type Shape = { geo: THREE.BufferGeometry; ink: THREE.BufferGeometry; coat: THREE.Texture | null; rest: Record<BoneName, THREE.Vector3>
  soles: { bone: BoneName; at: THREE.Vector3 }[]; crown: THREE.Vector3; back: THREE.Vector3; box: THREE.Box3 }
const SHAPES = new WeakMap<THREE.Object3D, Shape>()
function shapeOf(src: THREE.Group): Shape {
  const had = SHAPES.get(src)
  if (had) return had
  src.updateMatrixWorld(true)
  const at = (n: string) => src.getObjectByName(n)?.getWorldPosition(new THREE.Vector3()) ?? new THREE.Vector3()
  const cat = src.getObjectByName('Cat') as THREE.SkinnedMesh
  const g = cat.geometry
  if (import.meta.env.DEV && String(cat.userData.parts) !== BONES.join(',')) console.warn('strayCat: its model\'s parts are not these', cat.userData.parts)
  const geo = new THREE.BufferGeometry()
  for (const k of ['position', 'normal', 'uv', 'skinIndex', 'skinWeight']) geo.setAttribute(k, g.getAttribute(k))
  geo.setAttribute('paint', g.getAttribute('_paint'))
  geo.setIndex(g.getIndex())
  // (its body's ink: its own vertices only (its eyes and whiskers after them), welded)
  const n = cat.userData.inkVerts as number, tris = cat.userData.inkTris as number
  const cut = (k: string) => { const a = g.getAttribute(k) as THREE.BufferAttribute; return new THREE.BufferAttribute(a.array.slice(0, n * a.itemSize), a.itemSize, a.normalized) }
  const body = new THREE.BufferGeometry()
  for (const k of ['position', 'skinIndex', 'skinWeight']) body.setAttribute(k, cut(k))
  body.setIndex(new THREE.BufferAttribute(g.getIndex()!.array.slice(0, tris * 3), 1))
  const ink = mergeVertices(body, 1e-5)
  ink.computeVertexNormals()
  body.dispose()
  const rest = {} as Record<BoneName, THREE.Vector3>
  for (const b of BONES) rest[b] = at(`Pivot${b}`)
  measureLegs(rest)
  const pos = g.getAttribute('position'), si = g.getAttribute('skinIndex'), sw = g.getAttribute('skinWeight')
  const soles: Shape['soles'] = []
  const weightOf = (i: number, bi: number) => { let w = 0; for (let k = 0; k < 4; k++) if (si.getComponent(i, k) === bi) w += sw.getComponent(i, k); return w }
  for (const paw of PAWS) {
    const bi = BONES.indexOf(paw), mine: number[] = []
    let lo = Infinity
    for (let i = 0; i < n; i++) if (weightOf(i, bi) > 0.5) { mine.push(i); lo = Math.min(lo, pos.getY(i)) }
    let heel = -1, toe = -1
    for (const i of mine) {
      if (pos.getY(i) > lo + 0.01) continue
      if (heel < 0 || pos.getZ(i) < pos.getZ(heel)) heel = i
      if (toe < 0 || pos.getZ(i) > pos.getZ(toe)) toe = i
    }
    for (const i of [heel, toe]) if (i >= 0) soles.push({ bone: paw, at: new THREE.Vector3().fromBufferAttribute(pos, i).sub(rest[paw]) })
  }
  for (const [part, pitches] of LOWS) {
    const bi = BONES.indexOf(part), o = rest[part]
    for (const th of pitches) {
      // (lowest once its part's turned by th: furthest along (0, -cos th, sin th) in its frame)
      let best = -1, far = -Infinity
      for (let i = 0; i < n; i++) {
        if (weightOf(i, bi) < 0.6) continue
        const d = -(pos.getY(i) - o.y) * Math.cos(th) + (pos.getZ(i) - o.z) * Math.sin(th)
        if (d > far) { far = d; best = i }
      }
      if (best >= 0) soles.push({ bone: part, at: new THREE.Vector3().fromBufferAttribute(pos, best).sub(o) })
    }
  }
  const box = new THREE.Box3(), v = new THREE.Vector3()
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(pos, i); if (v.z > -0.21) box.expandByPoint(v) }
  const coat = (cat.material as THREE.MeshStandardMaterial).map
  const shape = { geo, ink, coat, rest, soles, crown: at('CatCrown').sub(rest.Head), back: at('CatBack').sub(rest.Body), box }
  SHAPES.set(src, shape)
  return shape
}

export function makeFigure(gltf: { scene: THREE.Group }): Figure {
  const shape = shapeOf(gltf.scene)
  const root = new THREE.Group()
  root.name = 'stray-cat'
  const rest = {} as Record<BoneName, THREE.Vector3>
  const bones = {} as Record<BoneName, THREE.Object3D>
  for (const b of BONES) {
    rest[b] = shape.rest[b].clone()
    const o = new THREE.Object3D()
    o.name = `cat-${b}`
    bones[b] = o
  }
  for (const b of BONES) {
    const par = PARENT[b]
    ;(par ? bones[par] : root).add(bones[b])
    bones[b].position.copy(rest[b]).sub(par ? rest[par] : new THREE.Vector3())
  }
  // (its own coat's offset on the picture they share)
  const coat = shape.coat?.clone() ?? null
  if (coat) coat.needsUpdate = true
  // (dithered from the start (alphaHash), as the people are: a fade then only moves its opacity, no program made again)
  const mat = paintable(new THREE.MeshToonMaterial({ color: '#ffffff', map: coat, gradientMap, alphaHash: true }))
  mat.name = 'StrayCat'
  const mesh = new THREE.SkinnedMesh(shape.geo, mat)
  mesh.raycast = () => {}
  mesh.castShadow = false
  root.add(mesh)
  const ink = new THREE.SkinnedMesh(shape.ink, catHull())
  ink.raycast = () => {}
  ink.userData.inked = true
  root.add(ink)
  // (bound at rest: each part's inverse taken now, so a vertex goes where its parts go)
  root.updateMatrixWorld(true)
  const list = BONES.map((b) => bones[b])
  const skeleton = new THREE.Skeleton(list as THREE.Bone[], list.map((o) => o.matrixWorld.clone().invert()))
  for (const m of [mesh, ink]) {
    m.bind(skeleton, m.matrixWorld)
    m.computeBoundingSphere()
    m.boundingSphere!.radius *= 1.6
  }
  thinWithFade(ink)
  // (the pointer's way onto it: an unseen box round its body (its tail left out), never its skinned mesh (dear to test))
  const size = shape.box.getSize(new THREE.Vector3()), mid = shape.box.getCenter(new THREE.Vector3())
  const hit = new THREE.Mesh(new THREE.BoxGeometry(size.x, size.y, size.z), new THREE.MeshBasicMaterial())
  hit.visible = false
  // (no pointer on it till it's out: hidden at its parent's middle, it'd catch the pointer there; shown, it's given back its raycast)
  hit.raycast = () => {}
  hit.position.copy(mid)
  root.add(hit)
  const blob = new THREE.Group()
  root.add(blob)
  root.scale.setScalar(CAT_SCALE)
  root.visible = false
  return { root, bones, rest, mat, ink, hit, blob, soles: shape.soles, crown: shape.crown, back: shape.back }
}
/** (item 1222) its coat: its own part of the picture they share (scripts/stray-cat.mjs: four side by side, each COAT_PX of its COAT_CELL,
 * its edges carried out round it), in game/world/strayCats' order */
const COAT_CELL = 512, COAT_PX = 480, COAT_ALL = 1024
export function coatOn(fig: Figure, coat: CatCoat) {
  const map = fig.mat.map
  if (!map) return
  const k = Math.max(0, CAT_COATS.indexOf(coat)), edge = (COAT_CELL - COAT_PX) / 2
  map.repeat.setScalar(COAT_PX / COAT_ALL)
  map.offset.set(((k % 2) * COAT_CELL + edge) / COAT_ALL, (Math.floor(k / 2) * COAT_CELL + edge) / COAT_ALL)
}

/** a visit under way: its plan and its way (each point, the length to it), how far along it is and which way it's going, what it's doing,
 * for how long, the stop it's at, what's next; how faded in; its heading; its round of steps */
type Run = { v: CatVisit; pts: THREE.Vector2[]; cum: number[]; total: number; stopAt: number[]; next: number; s: number; dir: 1 | -1
  doing: 'walk' | 'stop' | 'wait' | 'trot' | 'shelter'; stop: CatStop | null; t: number; waited: number; trotT: number; yaw: number; ph: number
  lookAt: THREE.Vector2 | null
  /** (item 1204) come to be fed: how it's going (null till it's sat at the door, and after) */
  beg: Beg | null
  /** (item 1204) how far it is off its way (the street's units, along the front): stepped up to the fish, taken back as it walks on */
  off: number
  /** (item 1281) keeping out of the rain under the eave ('shelter' what it's doing once it's there): what it's at and how long it's been at
   * it (s), how long it'll sit it out at most while it keeps raining, which way along the front it faces (strayCats' wayToShelter: 1 toward
   * the door's end) and its yaw sat there (shelterYaw); null when it isn't */
  shelter: { stage: ShelterStage; t: number; most: number; face: 1 | -1; yaw: number } | null
  /** (item 1281) hurrying through the rain at its trot, all the way (never slowing to a walk; startled, its dash first all the same); how
   * long since someone close last turned it in the rain (s); its walk's pace (OUT_PACE coming out from under the eave, back up to its own);
   * whether its way's ends fade (made again from where it was, the end it starts at is where it is: shown; under the eave at its end, shown) */
  hurry: boolean; bolt: number; pace: number; fadeIn: boolean; fadeOut: boolean }
/** (item 1204) one come to be fed, sat at the door: what it's at (game/world/catFeed's stages) and that stage's clock; how long it's called;
 * when its next meow is and how far through the last one it is; how far it's stepped toward the fish and how far it steps (the street's
 * units, `k` the way: toward the door's way); its legs' round as it steps; how much of the fish is gone, how long it's licked itself; its
 * voice's pitch */
type Beg = { stage: BegStage; t: number; waited: number; nextMeow: number; meowT: number; step: number; stepTo: number; k: 1 | -1; ph: number
  eaten: number; licked: number; pitch: number
  /** (items 1226, 1306) his last fond word it's answered (CAT_FEED.petAt); how long since it pushed its head into his hand, and since it
   * meowed its thanks, fed (s) */
  petSeen: number; bunt: number; thank: number }
/** (item 1225) whether its plate's been put down on the street (by its last visit to be fed: drawn from then till the plate's taken up, after
 * its visit too; CAT_FEED.plateAt, plateQ where), and the way to the cat from it (along the street's x); (item 1292) how far the fish is
 * drawn in after the cat's mouth (catFeed's biteDrawn: as CAT_FEED.eaten but as it tugs) */
type Lay = { set: boolean; k: 1 | -1; drawn: number }

/** the last stepping stone before the door, on the earth past the curb (guestbar/ground's): its middle, half sizes, turn and top */
export type CatStone = { x: number; z: number; rx: number; rz: number; turn: number; top: number }
/** (item 1281) the gravel bed before the door, as a cat crosses it to keep under the eave (guestbar/ground's): its stretch along the front
 * (x), its outer edge (`z0`, the curb's inner side) and the curb's outer side (`z1`, the street's curbZ), the curb's top and the gravel's */
export type CatBed = { x: [number, number]; z0: number; z1: number; curb: number; gravel: number }
/** how far either side of the curb a cat's stepped up onto it, or down off it (the floor's units: eased over that, not a jump) */
const CURB_EASE = 0.04
/** the ground's height under a point (the floor's frame): the earth's (`ground`), or up on the stepping stone; (item 1281) in on the gravel
 * bed (`bed`), or over its curb */
export function groundUnder(stone: CatStone, ground: number, x: number, z: number, bed?: CatBed) {
  const c = Math.cos(stone.turn), s = Math.sin(stone.turn), dx = x - stone.x, dz = z - stone.z
  const u = (dx * c + dz * s) / stone.rx, w = (-dx * s + dz * c) / stone.rz
  const r = Math.hypot(u, w)
  const k = r >= 1.02 ? 0 : r <= 0.9 ? 1 : (1.02 - r) / 0.12
  const g = ground + (stone.top - ground) * k
  if (!bed || x < bed.x[0] || x > bed.x[1] || z >= bed.z1 + CURB_EASE) return g
  if (z >= bed.z1) return bed.curb + (g - bed.curb) * ((z - bed.z1) / CURB_EASE)
  if (z >= bed.z0) return bed.curb
  if (z >= bed.z0 - CURB_EASE) return bed.gravel + (bed.curb - bed.gravel) * ((z - (bed.z0 - CURB_EASE)) / CURB_EASE)
  return bed.gravel
}
/** (item 1222) how much of its head's turn its neck takes; its tail raised over its model's (its tail hangs; the poses were made for one held
 * out); how far a paw turns at its wrist (a hind one at its foot: further back, its foot laid flat along the ground as it sits) to lie flat,
 * either way, and how much a forepaw curls back as its leg's lifted (hanging from its wrist as it's swung forward) */
const NECK_SHARE = 0.45, TAIL_LIFT = 0.35, PAW_FLAT = [-0.9, 1.1] as const, FOOT_FLAT = [-0.9, 1.7] as const, PAW_CURL = 0.7
const flat = (a: number, [lo, hi]: readonly [number, number] = PAW_FLAT) => Math.min(hi, Math.max(lo, a))
const sole = new THREE.Vector3()
/** its pose put on its bones; (item 1208) its fur on end: its body a size up and its tail thicker; (item 1222) its paws flat on the ground
 * whatever its legs do, and its lowest paw on the ground: its body raised or lowered as much as that one is off it (its legs bent under it,
 * its front up off its forepaws, a paw up: whatever's lowest is on the ground; no paw in the earth, none of them all in the air) */
export function posed(fig: Figure, cur: Pose) {
  const B = fig.bones, sb = 1 + PUFF_BODY * cur.puff
  B.Body.position.y = fig.rest.Body.y * sb
  B.Body.scale.setScalar(sb)
  // (thicker, not longer: its length its own; the parts further on take it from it, a little more bent with it)
  const pt = 1 + PUFF_TAIL * cur.puff
  B.Tail1.scale.set(pt, pt, 1)
  B.Body.rotation.set(cur.bx, 0, cur.bz)
  // (item 1240: walking, its roll about the ground under it, not its hips: its body moved across as far as the roll takes its paws the other
  // way (its legs swing fore and aft only: its paws down slid across 8 mm a step as it swayed))
  B.Body.position.x = fig.rest.Body.x - cur.gk * B.Body.position.y * Math.sin(cur.bz)
  B.Neck.rotation.set(cur.hx * NECK_SHARE + cur.nx, cur.hy * NECK_SHARE, 0)
  B.Head.rotation.set(cur.hx * (1 - NECK_SHARE) - cur.nx, cur.hy * (1 - NECK_SHARE), 0)
  B.Tail1.rotation.set(cur.t1x + TAIL_LIFT, cur.t1y, 0)
  B.Tail2.rotation.set(cur.t2x, cur.t2y, 0)
  B.Tail3.rotation.set(cur.t3x, cur.t3y, 0)
  B.Tail4.rotation.set(cur.t3x * 0.6, cur.t3y * 0.6, 0)
  B.FL1.rotation.x = cur.fl1; B.FL2.rotation.x = cur.fl2
  B.FR1.rotation.x = cur.fr1; B.FR2.rotation.x = cur.fr2
  B.BL1.rotation.x = cur.bl1; B.BL2.rotation.x = cur.bl2; B.BL3.rotation.x = cur.bl3
  B.BR1.rotation.x = cur.br1; B.BR2.rotation.x = cur.br2; B.BR3.rotation.x = cur.br3
  // (item 1240: walking, a forepaw's curl its round of steps' own (fl3), not its elbow's bend's; each paw's own turn on top of its lying flat)
  const curl = PAW_CURL * (1 - cur.gk)
  B.FL3.rotation.x = flat(-(cur.bx + cur.fl1 + cur.fl2) + curl * Math.max(0, cur.fl2 - 0.08)) + cur.fl3
  B.FR3.rotation.x = flat(-(cur.bx + cur.fr1 + cur.fr2) + curl * Math.max(0, cur.fr2 - 0.08)) + cur.fr3
  B.BL4.rotation.x = flat(-(cur.bx + cur.bl1 + cur.bl2 + cur.bl3), FOOT_FLAT) + cur.bl4
  B.BR4.rotation.x = flat(-(cur.bx + cur.br1 + cur.br2 + cur.br3), FOOT_FLAT) + cur.br4
  let low = Infinity
  for (const b of BONES) B[b].updateMatrix()
  for (const s of fig.soles) {
    sole.copy(s.at)
    for (let b: BoneName | null = s.bone; b; b = PARENT[b]) sole.applyMatrix4(B[b].matrix)
    if (sole.y < low) low = sole.y
  }
  if (Number.isFinite(low)) { B.Body.position.y -= low; B.Body.updateMatrix() }
}
/** (item 1208) one thing at a time on the street: a cat passing or come to be fed (`visit`), or two fighting (`fight`: guestbar/catFight); none
 * come by till `quiet` (the game's minutes: a while after a fight) */
export const CATS_OUT = { visit: false, fight: false, quiet: 0 }

export const StrayCat = memo(function StrayCat({ street, ground, stone, bed }: { street: CatStreet; ground: number; stone: CatStone; bed?: CatBed }) {
  const gltf = useGLTF(CAT_URL) as unknown as { scene: THREE.Group }
  const fig = useMemo(() => makeFigure(gltf), [gltf])
  // (item 1204: the sardine it's given, on the street before it (the dish's model, shared with his copy in his hand: guestbar/catFish))
  const fishGltf = useGLTF(FISH_URL) as unknown as { scene: THREE.Group }
  const fish = useMemo(() => makeCatFish(fishGltf.scene), [fishGltf])
  // (item 1225: the plate it's on (one of the shop's round ones, shared with his copy in his hands: guestbar/catPlate))
  const plateGltf = useGLTF(PLATE_URL) as unknown as { scene: THREE.Group }
  const plate = useMemo(() => makeCatPlate(plateGltf.scene), [plateGltf])
  const lay = useRef<Lay>({ set: false, k: 1, drawn: 0 })
  // (how the fish lies on the plate as it's eaten, worked out now as the shop loads: catPlate's fishOnPlate)
  useMemo(() => fishOnPlate(fishGltf.scene, 0, new THREE.Vector3(), new THREE.Quaternion()), [fishGltf])
  // (made as the shop loads: its program then, not when the first one comes by)
  useEffect(() => { warmLater(fig.root) }, [fig])
  useEffect(() => () => { fig.mat.dispose(); fig.mat.map?.dispose(); fig.hit.geometry.dispose(); CATS_OUT.visit = false }, [fig])
  const run = useRef<Run | null>(null)
  const nextAt = useRef<number | null>(null)
  const pose = useRef<Pose>(zero())
  // (items 1226, 1306: its hearts, up as it's stroked and as it thanks him; where they're drawn)
  const [love, setLove] = useState(0)
  const loveAt = useRef<THREE.Group>(null)
  const want = useRef<Pose>(zero())
  // (item 1281: its pose as it's shown shaking the wet off: the shake laid over its eased pose)
  const shown = useRef<Pose>(zero())
  // (item 1281: raining, for a cat (strayCats' catWet), and how long it hasn't been (s))
  const wet = useRef({ on: false, dry: 99 })
  const people = useRef<{ x: number; z: number }[]>([])
  const looked = useRef(0)
  const tip = useRef(nameOver(CAT_TIP_TITLE, catTipHint('chatora')))
  const handlers = useMemo(() => ({
    onPointerOver: (e: Parameters<ReturnType<typeof nameOver>['onPointerOver']>[0]) => tip.current.onPointerOver(e),
    onPointerOut: () => tip.current.onPointerOut(),
  }), [])
  const tmp = useMemo(() => ({ v: new THREE.Vector3(), inv: new THREE.Matrix4(), a: new THREE.Vector2(), d: new THREE.Vector2(), w: new THREE.Vector3(),
    m: new THREE.Matrix4(), q: new THREE.Quaternion(), s: new THREE.Vector3(), x: new THREE.Vector3(), y: new THREE.Vector3(), z: new THREE.Vector3(),
    boss: new THREE.Vector3(), q2: new THREE.Quaternion(), up: new THREE.Vector3(0, 1, 0), fp: new THREE.Vector3(), fq: new THREE.Quaternion(), lw: new THREE.Vector3() }), [])
  // (item 1204: the earth's height under a point of the world's, for his way out over it (the stepping stone's where it's on it))
  useEffect(() => {
    const at = new THREE.Vector3()
    CAT_FEED.groundW = (w) => {
      const par = fig.root.parent
      if (!par) return w.y
      par.updateWorldMatrix(true, false)
      par.worldToLocal(at.copy(w))
      at.y = groundAt(at.x, at.z)
      return par.localToWorld(at).y
    }
    return () => { CAT_FEED.groundW = null; CAT_FEED.call = false }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fig])

  /** the ground's height under a point (the floor's frame): the earth's, or up on the stepping stone (for him going out over it too) */
  const groundAt = (x: number, z: number) => groundUnder(stone, ground, x, z)
  /** (item 1281) the ground under the cat itself: as groundAt, and in on the gravel bed before the door, over its curb */
  const catGround = (x: number, z: number) => groundUnder(stone, ground, x, z, bed)
  /** (item 1281) its way (made again): its points (the floor's frame) and the length to each, from its start (each stop at its length);
   * whether its ends fade (one made again from where it is starts there, shown) */
  const setWay = (r: Run, way: readonly CatPoint[], fadeIn: boolean, fadeOut: boolean, stops: number[] = []) => {
    // (item 1341: round the puddles on it where there's earth to walk on, its stops where they were on it: catPuddles' dodgeWay)
    const { pts, stopAt } = dodgeWay(way, stops, WATER_GROUND.water, WATER_GROUND.walkable ?? undefined)
    r.pts = pts.map((p) => new THREE.Vector2(p.x, p.z))
    r.cum = [0]
    for (let i = 1; i < r.pts.length; i++) r.cum.push(r.cum[i - 1] + r.pts[i].distanceTo(r.pts[i - 1]))
    r.total = r.cum[r.cum.length - 1]
    r.stopAt = stopAt; r.next = 0; r.s = 0; r.dir = 1; r.off = 0
    r.fadeIn = fadeIn; r.fadeOut = fadeOut
  }
  /** (item 1281) under the eave at the end of its way: its sitting out the rain there (how long at most, which way it sits: along the steps,
   * facing on the way it came in along them, turned out a little) */
  const shelterOf = (face: 1 | -1) => ({ stage: 'go' as ShelterStage, t: 0, most: shelterMost(Math.random), face, yaw: shelterYaw(face) })
  /** (item 1292) whether the plate could go down at x on the strip's line (the floor's frame) with its rim clear of the tufts there (none
   * known yet: anywhere) */
  const plateClear = () => {
    const par = fig.root.parent
    if (!par) return undefined
    const R = PLATE_R_W / (par.getWorldScale(tmp.s).x || 1)
    return (x: number) => tuftsClear(TUFT_ROOTS, x, street.laneZ, R)
  }
  /** a visit begun: which cat, its way (in development, any of its plan given) */
  const begin = (over?: Partial<CatVisit>) => {
    const raining = wet.current.on && !over?.beg
    // (item 1204: come to be fed only while he's free to come out to it, half of those (in development, asked for: `come({ beg: true })`,
    // from a side if asked); (item 1281) none in the rain
    const beg = over?.beg ?? (!raining && begs(CAT_FEED.free, Math.random()))
    // (item 1292, the owner's 「花草穿過盤子?」: sat to be fed where the plate's to go down on clear ground, its rim clear of the tufts' blades
    // out there (catFeed's begSpot: moved along from its usual spot, the plate nearer it or further, as little as will do))
    const clear = beg ? plateClear() : undefined
    // (item 1341: not sat by the door to be fed while the ground's wet there, his way out to it, where he'd crouch, the plate's and its
    // own (catPuddles' begDry): come by as one not fed, till it's dried (in development, asked for: fed as asked))
    const water = WATER_GROUND.water, wayX = (street.door[0] + street.door[1]) / 2
    const plan1 = () => {
      const p = planCatVisit(Math.random, street, beg, clear)
      return !p.beg || over?.beg || begDry(water, street.laneZ, p.stops[0].x, wayX) ? p : planCatVisit(Math.random, street, false)
    }
    let plan = plan1()
    // (item 1281: one coming by in the rain: no stops on the way, in at its trot straight to the eave)
    let wetWay = raining ? planRainVisit(Math.random, street) : null
    for (let i = 0; i < 40 && over?.from !== undefined && (wetWay ? wetWay.v.from : plan.from) !== over.from; i++) {
      if (wetWay) wetWay = planRainVisit(Math.random, street)
      else plan = plan1()
    }
    // (item 1341: its stops on dry ground, moved along to the nearest or left out: catPuddles' dryVisit)
    const v0 = { ...(wetWay ? wetWay.v : plan), ...over }
    const v = wetWay ? v0 : dryVisit(v0, street, water)
    const way = wetWay ? { pts: wetWay.pts, stopAt: [] } : catWay(v, street)
    coatOn(fig, v.coat)
    tip.current = nameOver(CAT_TIP_TITLE, catTipHint(v.coat, !!v.beg))
    CATS_OUT.visit = true
    // (item 1354: this visit's number, for the owner's word seeing it sat by the door)
    CAT_FEED.visits += 1
    const r: Run = { v, pts: [], cum: [], total: 0, stopAt: [], next: 0, s: 0, dir: 1, doing: wetWay ? 'trot' : 'walk', stop: null, t: 0, waited: 0, trotT: 0,
      yaw: 0, ph: 0, lookAt: null, beg: null, off: 0, shelter: wetWay?.under ? shelterOf(wetWay.face) : null, hurry: !!wetWay, bolt: 9, pace: 1, fadeIn: true,
      fadeOut: true }
    setWay(r, way.pts, true, !wetWay?.under, way.stopAt)
    r.yaw = Math.atan2(r.pts[1].x - r.pts[0].x, r.pts[1].y - r.pts[0].y)
    run.current = r
    Object.assign(pose.current, zero())
  }
  /** (item 1281) where it is now (the floor's frame): along its way, and off it as far as it's stepped up to the fish */
  const whereNow = (r: Run): CatPoint => {
    pointAt(r, Math.min(r.total, Math.max(0, r.s)), tmp.a, tmp.d)
    return { x: tmp.a.x + (r.doing === 'stop' && r.beg ? r.beg.k * r.beg.step : r.off), z: tmp.a.y }
  }
  /** (item 1281) caught out in the rain: off at its trot to the nearest cover (strayCats' rainCover: under the eave, or round a corner and
   * away); being fed, called off (it's still calling: he's not out yet) */
  const takeCover = (r: Run) => {
    const at = whereNow(r)
    if (r.beg) begOver(r)
    const c = rainCover(street, at)
    setWay(r, c.pts, false, !c.under)
    r.hurry = true; r.doing = 'trot'; r.stop = null; r.pace = 1
    r.shelter = c.under ? shelterOf(c.face) : null
  }
  /** (item 1281) someone close as it's out in the rain, under the eave, or on its way out from under it: off the other way from them and
   * round that corner, at its dash and its trot (in the rain, its trot all the way after; else its walk) */
  const boltFrom = (r: Run, near: CatPoint) => {
    const at = whereNow(r)
    if (r.beg) begOver(r)
    setWay(r, wayOut(street, at, near.x > at.x ? 0 : 1), false, true)
    r.hurry = wet.current.on; r.doing = 'trot'; r.trotT = 2.0; r.stop = null; r.shelter = null; r.bolt = 0; r.pace = 1
    tip.current = nameOver(CAT_TIP_TITLE, catTipHint(r.v.coat))
  }
  // (item 1257: in development a hot update makes it again (its useMemo run again) while its visit goes on (a ref, kept, and what it's
  // called by): its new picture the whole of it, all four coats' pieces at once, till its coat's put on again, here)
  useEffect(() => { if (run.current) coatOn(fig, run.current.v.coat) }, [fig])
  const end = (now: number, minute: number) => {
    if (run.current?.beg) begOver(run.current)
    run.current = null
    CATS_OUT.visit = false
    CAT_FEED.sat = 0
    fig.root.visible = false
    fig.hit.raycast = () => {}
    nextAt.current = now + catGap(minute, Math.random)
  }
  // (in development: one called now, and how it's going, for the probes)
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const w = window as unknown as { __cats?: unknown }
    w.__cats = { come: (over?: Partial<CatVisit>) => begin(over), get run() { return run.current }, get nextAt() { return nextAt.current }, root: fig.root,
      street, stone, fish, plate, bones: fig.bones, get wet() { return wet.current }, get people() { return people.current }, tufts: TUFT_ROOTS,
      ground: WATER_GROUND }
    return () => { delete w.__cats }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fig])
  /** (item 1204) sat down at the door to be fed: where it sits, where he's to crouch and the fish to go (the world's, CAT_FEED), the fish as it's
   * to lie there (its head toward the cat, on its side), how it's to call; (item 1225) the plate under it, level on the ground (on the highest
   * of it under its foot ring), turned with the fish (its +z toward the cat), the fish on its floor; (item 1292) the plate's middle `gap` from
   * it (where its ground's clear: strayCats' planCatVisit) */
  const begStart = (r: Run, x: number, gap?: number) => {
    const par = fig.root.parent
    if (!par) return
    par.updateWorldMatrix(true, false)
    const side = r.v.from, k: 1 | -1 = side === 0 ? 1 : -1
    const { stand, fish: f } = besideCat(x, street.laneZ, side, gap)
    const W = (px: number, pz: number, out: THREE.Vector3) => par.localToWorld(out.set(px, groundAt(px, pz), pz))
    W(x, street.laneZ, CAT_FEED.at); W(stand.x, stand.z, CAT_FEED.stand); W(f.x, f.z, CAT_FEED.fish)
    CAT_FEED.toCat.copy(CAT_FEED.at).sub(CAT_FEED.stand).setY(0).normalize()
    // (the plate level on the ground (on the highest of it under its foot ring), its +z toward the cat; the fish on it as it lies whole (its
    // head toward the cat, on its side: catPlate's fishOnPlate), at the street's scale)
    const fs = FISH_K / (par.getWorldScale(tmp.s).x || 1)
    const ps = par.getWorldScale(tmp.s).x || 1, foot = PLATE_FOOT_W / ps
    let gy = groundAt(f.x, f.z)
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) gy = Math.max(gy, groundAt(f.x + dx * foot, f.z + dz * foot))
    par.localToWorld(CAT_FEED.plateAt.set(f.x, gy, f.z))
    par.getWorldQuaternion(CAT_FEED.plateQ).multiply(tmp.q2.setFromAxisAngle(tmp.up, Math.atan2(-k, 0)))
    const ly = lay.current
    ly.set = true; ly.k = k; ly.drawn = 0
    if (fishOnPlate(fishGltf.scene, 0, tmp.fp, tmp.fq)) {
      tmp.fp.applyQuaternion(CAT_FEED.plateQ).add(CAT_FEED.plateAt)
      CAT_FEED.fishAt.compose(tmp.fp, tmp.fq.premultiply(CAT_FEED.plateQ), tmp.s.setScalar(FISH_K))
    }
    CAT_FEED.call = true; CAT_FEED.since = performance.now(); CAT_FEED.gone = false; CAT_FEED.eaten = 0
    biteFish(fishGltf.scene, 0)
    // (stepped up to the fish once it's down: its mouth (EAT_REACH before its feet) to the fish's head end)
    const stepTo = Math.max(0, Math.abs(f.x - x) - FISH_HALF * fs - EAT_REACH)
    r.beg = { stage: 'call', t: 0, waited: 0, nextMeow: 0.6 + Math.random() * 0.8, meowT: 9, step: 0, stepTo, k, ph: 0, eaten: 0, licked: 0,
      pitch: 0.9 + Math.random() * 0.22, petSeen: CAT_FEED.petAt, bunt: 9, thank: 9 }
  }
  /** (item 1204) its being fed over (fed, given up, gone off): he's free of it; (item 1225) the plate where it is (taken up by him, or left
   * there with what's left of the fish on it till he comes out for it) */
  const begOver = (r: Run) => {
    // (item 1292: the fish as it's left, drawn in no further than what's gone of it: a tug it was in let go of)
    lay.current.drawn = CAT_FEED.eaten
    CAT_FEED.call = false
    CAT_FEED.gone = true
    r.beg = null
  }
  /** a point along the way and its heading there */
  const pointAt = (r: Run, s: number, out: THREE.Vector2, dir: THREE.Vector2) => {
    const { pts, cum } = r
    let i = 1
    while (i < pts.length - 1 && cum[i] < s) i++
    const len = cum[i] - cum[i - 1] || 1e-6
    const k = Math.min(1, Math.max(0, (s - cum[i - 1]) / len))
    out.copy(pts[i - 1]).lerp(pts[i], k)
    dir.copy(pts[i]).sub(pts[i - 1]).normalize()
  }

  useFrame((_, dt0) => {
    const dt = tick(Math.min(dt0, 0.1))
    const ck = getClock(), now = ck.day * 1440 + ck.minute
    // (item 1225: the plate on the street from his letting go of it till he takes it up again, the fish on it till it's eaten (drawn in to the
    // cat's mouth as it goes: bitten away from its head end, catFish); its visit over and the plate left there, both still there)
    const ly = lay.current, down = CAT_FEED.down && ly.set
    if (plate) {
      if (down && !plate.visible && plate.parent) placePlate(plate, plate.parent, CAT_FEED.plateAt, CAT_FEED.plateQ)
      plate.visible = down
    }
    if (fish) {
      // (item 1292: drawn in after the cat's mouth as it tugs, ahead of what of the bite's gone)
      const show = down && CAT_FEED.eaten < 0.999 && !!fish.parent && fishOnPlate(fishGltf.scene, ly.drawn, tmp.fp, tmp.fq)
      if (show) {
        tmp.fp.applyQuaternion(CAT_FEED.plateQ).add(CAT_FEED.plateAt)
        placeIn(fish, fish.parent!, tmp.fp, tmp.fq.premultiply(CAT_FEED.plateQ), FISH_K, FISH_K, FISH_K)
      }
      fish.visible = show
    }
    // (item 1281: raining, for a cat: on once it's as hard as the customers have their umbrellas up, off only once it's eased well off; how
    // long it hasn't been)
    const wt = wet.current
    wt.on = catWet(RAIN_NOW.k, wt.on)
    wt.dry = wt.on ? 0 : wt.dry + dt
    if (nextAt.current === null) nextAt.current = now + FIRST_CAT[0] + Math.random() * (FIRST_CAT[1] - FIRST_CAT[0])
    if (!run.current) {
      // (item 1208: none while two are fighting out there, nor for a while after; item 1225: none while the plate's left out there for him
      // to fetch)
      if (now < nextAt.current || CATS_OUT.fight || now < CATS_OUT.quiet || CAT_FEED.down) return
      begin()
    }
    const r = run.current!
    const root = fig.root
    if (!root.parent) return
    r.t += dt
    r.bolt += dt
    // (where the people out front are (every few frames): their boxes' middles in the floor's frame)
    looked.current -= dt0
    if (looked.current <= 0) {
      looked.current = 0.12
      tmp.inv.copy(root.parent.matrixWorld).invert()
      people.current.length = 0
      // (item 1204: not the owner out to feed it: it waits for him, and he comes right up to it)
      const him = r.beg && CAT_FEED.coming ? tmp.boss.copy(CAT_FEED.boss).applyMatrix4(tmp.inv) : null
      for (const b of FIGURE_BOXES) {
        if (!b.userData.on) continue
        b.getWorldPosition(tmp.v).applyMatrix4(tmp.inv)
        if (him && Math.hypot(tmp.v.x - him.x, tmp.v.z - him.z) < 0.35) continue
        people.current.push({ x: tmp.v.x, z: tmp.v.z })
      }
    }
    // (item 1281: caught out in the rain: off at its trot to the nearest cover; not while it's being fed (through that first, once begun))
    if (wt.on && !r.hurry && !r.shelter && !(r.beg && r.beg.stage !== 'call')) takeCover(r)
    pointAt(r, r.s, tmp.a, tmp.d)
    const heading = { x: tmp.d.x * r.dir, z: tmp.d.y * r.dir }
    // (item 1281: sat out of the rain under the eave, it lets them come nearer before it runs out into it)
    const yieldTo0 = catYield({ x: tmp.a.x, z: tmp.a.y }, heading, people.current, r.doing === 'shelter' ? SHELTER_NEAR : undefined)
    // (item 1204: up to him and at the fish, it minds no one else)
    const yieldTo = r.beg && r.beg.stage !== 'call' ? 'go' : yieldTo0
    // (someone close: off with a dash, on its way, or back the way it came if they're ahead of it (or level with it, crossing the strip);
    // trotting, someone close again turns it again (a second at least between))
    // (item 1281: in the rain, under the eave, or on a way made again from where it was (no way back off the street from there): off the
    // other way from them, round that corner)
    if (yieldTo === 'run' && (r.hurry || r.shelter || !r.fadeIn)) {
      if (r.bolt > 1.0) boltFrom(r, people.current.reduce((b, p) => (Math.hypot(p.x - tmp.a.x, p.z - tmp.a.y) < Math.hypot(b.x - tmp.a.x, b.z - tmp.a.y) ? p : b)))
    } else if (yieldTo === 'run' && (r.doing !== 'trot' || r.trotT < 1.0)) {
      const near = people.current.reduce((b, p) => (Math.hypot(p.x - tmp.a.x, p.z - tmp.a.y) < Math.hypot(b.x - tmp.a.x, b.z - tmp.a.y) ? p : b))
      if ((near.x - tmp.a.x) * heading.x + (near.z - tmp.a.y) * heading.z > -0.05) r.dir = r.dir === 1 ? -1 : 1
      if (r.doing === 'stop') r.next++
      if (r.beg) begOver(r)
      r.doing = 'trot'; r.trotT = 2.0; r.stop = null
    }
    if (r.doing === 'trot') {
      // (item 1281: hurrying through the rain, trotting all the way (startled, its dash first all the same))
      r.trotT -= dt
      if (r.trotT <= 0 && !r.hurry) r.doing = 'walk'
    } else if (r.doing === 'walk' || r.doing === 'wait') {
      // (waiting for one in its way; walking on once they're past)
      if (yieldTo === 'wait') {
        if (r.doing !== 'wait') { r.doing = 'wait'; r.waited = 0 }
        r.waited += dt
        const p = people.current.find((q) => Math.hypot(q.x - tmp.a.x, q.z - tmp.a.y) < 1.2)
        r.lookAt = p ? new THREE.Vector2(p.x, p.z) : null
        // (waited long enough: back the way it came; (item 1281) on a way made again from where it was, out by the other side)
        if (r.waited > WAIT_MOST && !r.fadeIn) { setWay(r, wayOut(street, whereNow(r), heading.x > 0 ? 0 : 1), false, true); r.doing = 'walk' }
        else if (r.waited > WAIT_MOST) { r.dir = r.dir === 1 ? -1 : 1; r.doing = 'walk' }
      } else if (r.doing === 'wait') r.doing = 'walk'
    }
    if (r.doing === 'stop' && r.beg) {
      // (item 1204: called to be fed: calling till he's near, up to meet him, stepped up to the fish once it's down, eating, licking itself;
      // done, or given up, on its way (from where it's stepped to))
      const b = r.beg
      b.t += dt
      b.meowT += dt
      const near = CAT_FEED.coming && CAT_FEED.boss.distanceTo(CAT_FEED.at) < MEET_W
      if (b.stage === 'call' || b.stage === 'greet') b.waited += dt
      if (b.stage === 'step') { const was = b.step; b.step = Math.min(b.stepTo, b.step + STEP_V * dt); b.ph = (b.ph + (b.step - was) / STRIDE) % 1 }
      // (item 1292: held while it pushes its head up into his hand)
      if (b.stage === 'eat' && !(b.bunt >= 0 && b.bunt < BUNT_S)) b.eaten = Math.min(1, b.eaten + dt / EAT_S)
      if (b.stage === 'lick') b.licked += dt
      // (items 1226, 1306, the owner's 「貓也回應」「冒愛心」: stroked as he says his fond word, it pushes its head up into his hand and rubs it,
      // a little chirp, its hearts up; fed, it looks up at him and meows its thanks, its hearts up again)
      b.bunt += dt; b.thank += dt
      if (CAT_FEED.petAt !== b.petSeen) {
        b.petSeen = CAT_FEED.petAt
        if (b.stage === 'step' || b.stage === 'eat') {
          // (item 1292: a tug it's in finished first, its head up into his hand after it)
          const u = biteU(b.eaten, MAX_BITES), tug = b.stage === 'eat' && u > BITE_REACH && u < BITE_REACH + BITE_TUG
          b.bunt = tug ? -(1 - tugOf(u)) * BITE_TUG * (EAT_S / MAX_BITES) : 0
          chirpSound(CAT_FEED.head, b.pitch); setLove((v) => v + 1)
        }
      }
      const next = begNext(b.stage, { waited: b.waited, near, coming: CAT_FEED.coming, down: CAT_FEED.down, stepped: b.step >= b.stepTo - 1e-4 && b.t > 0.35,
        eaten: b.eaten, licked: b.licked })
      if (next !== b.stage) {
        if (next === 'greet') { chirpSound(CAT_FEED.at, b.pitch); b.nextMeow = 1.2 + Math.random() * 0.6 }
        if (next === 'eat') { b.eaten = 0 }
        if (next === 'lick' && CAT_FEED.coming) { b.thank = 0; meowSound(CAT_FEED.head, b.pitch, 0.35, false); setLove((v) => v + 1) }
        b.stage = next; b.t = 0
      }
      // (item 1292: a bite at a time: the fish drawn after its mouth through its tug, the bite gone into its mouth as it comes, torn off)
      const gone = biteShown(b.eaten, MAX_BITES)
      CAT_FEED.eaten = gone
      ly.drawn = Math.max(gone, biteDrawn(b.eaten, MAX_BITES))
      biteFish(fishGltf.scene, gone)
      // (a meow every few seconds sat calling; quicker once it sees him coming (catFeed's meowGap))
      if (b.stage === 'call' || b.stage === 'greet') {
        b.nextMeow -= dt
        if (b.nextMeow <= 0) {
          meowSound(CAT_FEED.head, b.pitch, Math.random(), CAT_FEED.coming)
          b.meowT = 0
          b.nextMeow = meowGap(CAT_FEED.coming, Math.random())
        }
      }
      if (b.stage === 'done') {
        // (on its way from where it's stepped to: along it, if its way goes on that way (on past the door's way); else back onto it first, at
        // its pace (turning back the way it came))
        r.off = b.k * b.step
        begOver(r)
        r.doing = 'walk'; r.stop = null; r.next++
        pointAt(r, Math.min(r.total, r.s + 0.01), tmp.a, tmp.d)
        // (item 1225: the plate still there before it (he was called in before he could take it up): back the way it came, not over it)
        if (CAT_FEED.down) r.dir = -1
        else if (tmp.d.x * Math.sign(r.off) > 0.95) { r.s = Math.min(r.total, r.s + Math.abs(r.off)); r.off = 0 }
      }
    } else if (r.doing === 'stop') {
      if (r.t >= (r.stop?.secs ?? 0)) { r.doing = 'walk'; r.stop = null; r.next++ }
    } else if (r.doing === 'shelter' && r.shelter) {
      // (item 1281: under the eave: turned to sit along the steps (stepping round), the wet shaken off, sat watching it come down; a while
      // after it's stopped, up and a look round, and out slowly on the way it's facing; had enough of it and it's still coming down, on through
      // it at its trot)
      const sh = r.shelter
      sh.t += dt
      if (sh.stage === 'turn') r.ph = (r.ph + dt * 1.6) % 1
      const next = shelterNext(sh.stage, { t: sh.t, there: true, wet: wt.on, dryFor: wt.dry, most: sh.most })
      if (next === 'out' || next === 'leave') {
        setWay(r, wayFromShelter(street, sh.face), false, true)
        r.shelter = null; r.hurry = next === 'leave'; r.doing = r.hurry ? 'trot' : 'walk'; r.pace = r.hurry ? 1 : OUT_PACE
        tip.current = nameOver(CAT_TIP_TITLE, catTipHint(r.v.coat))
      } else if (next !== sh.stage) { sh.stage = next; sh.t = 0 }
    }
    // (on along its way, at its pace; at a stop (going its first way), stopped there)
    if ((r.doing === 'walk' || r.doing === 'trot') && Math.abs(r.off) > 1e-5) {
      // (item 1204: stepped off its way up to the fish, turning back: back onto its way first, at its pace)
      const v = r.doing === 'trot' ? TROT : WALK, back = Math.min(Math.abs(r.off), v * dt)
      r.off -= Math.sign(r.off) * back
      r.ph = (r.ph + back / (r.doing === 'trot' ? TROT_STRIDE : STRIDE)) % 1
    } else if (r.doing === 'walk' || r.doing === 'trot') {
      // (item 1281: hurrying through the rain at its own trot; coming out from under the eave slowly, back up to its walk's pace)
      const trot = r.doing === 'trot'
      const dash = TROT + (DASH - TROT) * Math.min(1, Math.max(0, (r.trotT - (2.0 - DASH_S)) / 0.25))
      const v = trot ? (r.hurry ? Math.max(RAIN_TROT, dash) : dash) : WALK * r.pace
      if (!trot && r.pace < 1) r.pace = Math.min(1, r.pace + dt * 0.15)
      let s = r.s + v * dt * r.dir
      if (r.doing === 'walk' && r.dir === 1 && r.next < r.stopAt.length && s >= r.stopAt[r.next]) {
        s = r.stopAt[r.next]
        r.doing = 'stop'; r.stop = r.v.stops[r.next]; r.t = 0
        if (r.stop?.kind === 'beg') begStart(r, r.stop.x, r.stop.gap)
      }
      // (item 1281: there, under the eave: stopped, to turn round and sit it out)
      if (r.shelter?.stage === 'go' && s >= r.total) {
        s = r.total
        r.doing = 'shelter'; r.shelter.stage = 'turn'; r.shelter.t = 0
        tip.current = nameOver(CAT_TIP_TITLE, catTipDry(r.v.coat))
      }
      r.s = s
      r.ph = (r.ph + (v * dt) / (trot ? TROT_STRIDE : STRIDE)) % 1
    }
    if (r.doing !== 'shelter' && ((r.dir === 1 && r.s >= r.total) || (r.dir === -1 && r.s <= 0))) { end(now, ck.minute); return }
    pointAt(r, Math.min(r.total, Math.max(0, r.s)), tmp.a, tmp.d)
    // (item 1354: sat by the door looking in (not one come to be fed: he goes out to that one): which visit, how far from the door's middle,
    // for the owner at his place to say something seeing it)
    const looksIn = r.doing === 'stop' && r.stop?.kind === 'sit' && !r.v.beg
    CAT_FEED.sat = looksIn ? CAT_FEED.visits : 0
    if (looksIn) CAT_FEED.satFrom = Math.abs(r.stop!.x - (street.door[0] + street.door[1]) / 2)
    // (its heading: along its way (the way it's going), or at a stop: sat by the door facing the shop, sniffing facing what it sniffs)
    let yawTo = Math.atan2(tmp.d.x * r.dir, tmp.d.y * r.dir)
    if (r.doing === 'stop' && r.stop?.kind === 'sit') yawTo = Math.PI
    // (item 1281: under the eave, along the steps, turned out a little)
    if (r.doing === 'shelter' && r.shelter) yawTo = r.shelter.yaw
    // (item 1204: called to be fed: facing the shop as it calls; turned along the strip to him once he's out, and to the fish; walked back
    // onto its way, facing the way it's going)
    const bg = r.doing === 'stop' ? r.beg : null
    if (bg) yawTo = bg.stage === 'call' ? Math.PI : Math.atan2(bg.k, 0)
    else if (Math.abs(r.off) > 1e-5) yawTo = Math.atan2(-Math.sign(r.off), 0)
    let dy = yawTo - r.yaw
    while (dy > Math.PI) dy -= 2 * Math.PI
    while (dy < -Math.PI) dy += 2 * Math.PI
    r.yaw += dy * (1 - Math.exp(-dt * (r.doing === 'trot' ? 10 : 5)))
    const offX = bg ? bg.k * bg.step : r.off
    root.position.set(tmp.a.x + offX, catGround(tmp.a.x + offX, tmp.a.y), tmp.a.y)
    root.rotation.y = r.yaw
    // (faded in from where it comes in, out to where it goes)
    // (item 1281: a way made again from where it was not faded in at its start; one to the eave not faded out at its end)
    const f = Math.min(1, Math.max(0, Math.min(r.fadeIn ? r.s : FADE_LEN, r.fadeOut ? r.total - r.s : FADE_LEN) / FADE_LEN))
    fig.mat.opacity = f
    if (fig.ink) { fig.ink.userData.fade = f; fig.ink.visible = f > 0.04 }
    fig.blob.scale.setScalar(f)
    if (!root.visible) { root.visible = true; fig.hit.raycast = THREE.Mesh.prototype.raycast }
    // (its pose: what it's doing, eased into)
    const p = want.current
    const lookYaw = (to: THREE.Vector2 | null) => {
      if (!to) return 0.6 * Math.sin(r.t * 0.6)
      let a = Math.atan2(to.x - tmp.a.x, to.y - tmp.a.y) - r.yaw
      while (a > Math.PI) a -= 2 * Math.PI
      while (a < -Math.PI) a += 2 * Math.PI
      return Math.max(-1.1, Math.min(1.1, a))
    }
    if (bg) {
      // (item 1204: sat calling, a meow now and then (its head up); up to meet him, its tail up; stepping up to the fish; eating; licking itself)
      if (bg.stage === 'call') sit(p, 0.15 * Math.sin(r.t * 0.5), r.t)
      else if (bg.stage === 'greet') greet(p, 0, r.t)
      else if (bg.stage === 'step') gait(p, bg.ph, false, r.t)
      else if (bg.stage === 'eat') eat(p, r.t)
      else groom(p, r.t)
      if (bg.stage === 'call' || bg.stage === 'greet') meowUp(p, bg.meowT / MEOW_UP)
      if (bg.bunt < BUNT_S) buntUp(p, bg.bunt / BUNT_S, r.t)
      if (bg.thank < MEOW_UP) meowUp(p, bg.thank / MEOW_UP)
    } else if (r.doing === 'shelter' && r.shelter) {
      // (item 1281: under the eave: stepping round to sit along the steps; standing, shaking the wet off (laid over it below); sat watching
      // the rain, its head turned out to it and turning slowly, a while licking the wet off its fur, its tail laid round on the street's side
      // (sit's lies round to its left: facing the door's end, the steps are on its left, its tail laid round its right); the rain over, stood
      // looking round, its nose up, out more than in)
      const sh = r.shelter
      if (sh.stage === 'turn') gait(p, r.ph, false, r.t)
      else if (sh.stage === 'sit') {
        if (sh.t > 6 && sh.t < 11) groom(p, r.t)
        else sit(p, -sh.face * (0.6 + 0.35 * Math.sin(r.t * 0.35)), r.t)
        if (sh.face === 1) { p.t1y = -p.t1y; p.t2y = -p.t2y; p.t3y = -p.t3y }
      } else {
        // (stood shaking or looking round, its tail up, hooked over at its tip: kept in over it, in the narrow dry strip under the eave
        // beside the door's steps)
        stand(p, sh.stage === 'peek' ? -sh.face * 0.45 + 0.65 * Math.sin(sh.t * 2.2) : 0, r.t)
        p.t1x = 1.25; p.t2x = 0.15; p.t3x = -0.25
      }
      if (sh.stage === 'peek') p.hx = -0.18
    } else if (r.doing === 'walk' || r.doing === 'trot') gait(p, r.ph, r.doing === 'trot', r.t)
    else if (r.doing === 'wait') stand(p, lookYaw(r.lookAt), r.t)
    else if (r.stop?.kind === 'sniff') sniff(p, r.t)
    else if (r.stop?.kind === 'groom') groom(p, r.t)
    else if (r.stop?.kind === 'sit') sit(p, 0.25 * Math.sin(r.t * 0.5), r.t)
    else stand(p, lookYaw(null), r.t)
    const cur = pose.current
    easePose(cur, p, dt)
    // (item 1281: shaking the wet off: the shake laid over the pose it's eased to)
    if (r.doing === 'shelter' && r.shelter?.stage === 'shake') {
      const sp = Object.assign(shown.current, cur)
      shakeOver(sp, r.shelter.t / SHAKE_S, r.shelter.t)
      posed(fig, sp)
    } else if (bg?.stage === 'eat') {
      // (item 1292: eating, each bite laid over the pose it's eased to; none of it as it pushes its head up into his hand)
      const sp = Object.assign(shown.current, cur)
      const bunt = bg.bunt >= 0 && bg.bunt < BUNT_S ? Math.sin((Math.PI * bg.bunt) / BUNT_S) : 0
      biteOver(sp, biteU(bg.eaten, MAX_BITES), r.t, biteSide(bg.eaten, MAX_BITES), 1 - bunt)
      posed(fig, sp)
    } else posed(fig, cur)
    const B = fig.bones
    // (item 1204: the top of its head and of its back, the world's, for his hand stroking it (staff/Boss): its crown as it moves its head over
    // the fish, its back between its shoulders)
    if (r.beg) {
      root.updateMatrixWorld(true)
      B.Head.localToWorld(CAT_FEED.head.copy(fig.crown))
      B.Body.localToWorld(CAT_FEED.back.copy(fig.back))
      // (its hearts over its crown, where it is)
      const la = loveAt.current
      if (la?.parent) la.position.copy(la.parent.worldToLocal(tmp.lw.copy(CAT_FEED.head).setY(CAT_FEED.head.y + LOVE_UP)))
    }
  })
  return (
    <>
      <primitive object={fig.root}>
        <primitive object={fig.hit} {...handlers} />
        <primitive object={fig.blob}><BlobShadow r={0.17} /></primitive>
      </primitive>
      {fish && <primitive object={fish} />}
      {plate && <primitive object={plate} />}
      {/* (items 1226, 1306: its hearts up as he strokes it and as it thanks him) */}
      <group ref={loveAt}>
        {love > 0 && (
          <Html center zIndexRange={zr(20, 10)} style={NO_POINTER}>
            <span key={love} className="boss-joy guest-joy" aria-hidden="true">
              {LOVE_BITS.map((i) => <i key={i} className="is-heart" style={{ '--i': i } as CSSProperties}><Glyph id="heart" size={14} /></i>)}
            </span>
          </Html>
        )}
      </group>
    </>
  )
})
