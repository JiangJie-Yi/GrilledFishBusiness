import { memo, Suspense, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { CREW_NOD, TIES_NOW } from '@/game/world/dormNow'
import { mayTalkOver } from '@/game/staff/friction'
import { nodDip, waveOf, WAVE_S } from '@/game/staff/romance'
import { HAND_UP, handFor, handUpOf, patOf, patOrWave, patSide, patTarget } from '@/game/staff/greetMoves'
import { onBreak } from '@/game/staff/mealBreak'
import { HANG_AGAIN, HANG_AT, HANG_BOW, HANG_HANDS, hangOf, SCOLD_NOW } from '@/game/staff/scold'
import { BOW_HANDS } from '@/game/staff/bow'
import { rimmedOblong } from './trayGeometry'
import { featuresOf, variantOf, type CrewVariant } from '@/data/crewLook'
import type { Acting } from '@/game/staff/acting'
import type { HomePose } from '@/game/staff/dormPoses'
import { PREP_PIECES, type Lies } from '@/game/staff/prepWork'
import { greetsSo, type Said } from '@/game/staff/crewActs'
import { backFrom, clearOf, handOn, HEAD_MID, newHandWay, roundHim } from '@/game/staff/handWay'
import { footLift } from '@/game/staff/bossGait'
import { layHandActing, layHeadActing, layTrunkActing, layWaistActing, motionOf } from './crewMotionStore'
import { MOP_STROKE, SWEEP_STROKE } from '@/game/service/floorCare'
import { crewActs, crewFollows, crewGives, crewLooks, crewStill, fromChest, newCrewActing, toShare, type CrewActing } from './crewActing'
import { boardFood } from './boardFood'
import { badgeAt, badgeOn, wearBadge, type Badge } from './capBadge'
import { cookingSticks } from './cookingSticks'
import { cooksKnife, KNIFE_PITCH } from './cooksKnife'
import { pinHand, type Pin } from './pinnedHand'
import { footDust, newSteps } from '@/scene/effects/DustPuffs'
import { goneOver, OnTread } from './tread'
import type { Look as StaffLook, Role } from '@/data/staff'
import { atlasModel, FIGURE_SHEET, repaintPatch } from '@/scene/render/atlasMerge'
import { airbrush, gradientMap } from './Person3D'
import { cloneFigure, growParts, HAND_BIG, moreParts, paintable, releaseFigure, rigidFigure, thinWithFade, type SkinPiece } from './rigidSkin'
import { addSleeves, bodyRound, reachArm, sleeveCuff, sleeveShare } from './sleeves'
import { applyReach, newFigureReach, undoReach } from './bodyReach'
import { AT_HOME, AT_THE_DOOR, AT_THE_BINS, AT_WORK, byTheBar, CARRYING, inBelly, LEAN, LIFTING, POSED, type Room, SAT, trayPast, WORKING } from '@/game/staff/shortArm'
import { bakeable, colourVertices } from '@/scene/render/StaticBatch'
import { warmLater } from '@/scene/render/Prewarm'
import { holdVeil } from '@/scene/render/Later'
import { crewFaceSheet, crewFrame, faceRange, markFace, ON_STAND, ownShape, setFace, squash as jelly, usesSheet, type CrewFace, type FaceKind } from './faceSheet'
import { act as actOut, BESIDE, FaceOnly, HELD_DIP, heightsOn, litFrom, layBody, layHand, layHead, newActor, newRoom, newWash, pressed, sight, tinted, upright, washHead, type Actor, type Gloom, type HeadSkin } from './moodPose'
import { ACT_OF_FACE, crewCue, noCue, sizeOfFace } from '@/game/staff/moodCues'
import { faceNow, gladShows, holdFace, newFaceLife, type FaceLife } from '@/game/staff/faceLife'
import { actSize, mannerBy, natureBy, PLAIN_MANNER, restFace, shortWith } from '@/game/staff/nature'
import { BLESS_AIR, blessBuffs } from '@/game/play/blessing'
import { ATMOS, BLESS, CREW_BONDS, CREW_LOAD, CREW_MOOD, CREW_SPOTS, LATE, ON_DUTY, OWNER_AT, RUSH, SHOP, SPEAKERS, STAFF_GAZE, STAFF_IDLE, STAFF_SAY, STAFF_TALK, STAFF_TIRED, URGED } from '@/game/world/shopState'
import { CALL_MS, crashNear, dozeStep, dozing, freshDoze, nodDroop, STAFF_DOZE, tillCalls, wakeOf, type DozeIn, type DozePhase, type DozeState, type Watch } from '@/game/staff/doze'
import { BOSS_CATCH, STAFF_NUDGE, STAFF_SORRY, STAFF_WOKE } from '@/data/dozeLines'
import { facing, NEAR, nerveBy, NERVE_TELL, rushOn, STRAIN, steadyNow, strainOf, strainStep } from '@/game/staff/nerve'
import { DOZE_SEEN, NUDGE_CLOCK, NUDGES, SHAKE_S, nodBack, nudgeBy, shakeAt, sorryBow } from '@/game/staff/dozeNudge'
import { crewMood, heardAt, loadFor, newCrewMood, URGE_MS, type CrewEmote, type CrewMoodState } from '@/game/staff/crewMood'
import { CREW_BUSY, CREW_TIRED } from '@/data/crewMoodLines'
import { EMOTE_VIEW, makeEmote, type Emote } from './crewEmote'
import { OVERHEAD_MARKS } from './overheadMarks'
import { SHOWN_WALKERS } from './staffWalkers'
import { applyPassPose, loaded, newPassHold, PASS_HOLD, passHoldOf, passPoseOf } from './passPose'
import { activityOf } from '@/data/staff'
import { TO_SIGHT } from '@/data/moodActs'
import { CLEAN_URL, SWEEP_STOOP, levelIn, mopPose, ownerSweepPose, poseMop, poseSweepSet, toolMesh, type MopJob, type SweepJob } from './cleanTools'
export { ownerSweepPose, SWEEP_TIP } from './cleanTools'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { FigureHit } from './FigureHit'
import { carryHand } from './cleanTools'
import { HeldUmbrella, type Carrier } from './heldUmbrella'
import { joinFigures } from './figureCarry'
import { TALK_CURSOR } from '@/scene/interact/pointerArt'
import { FAN_FLICK, FAN_TILT, UCHIWA_URL, fanStroke, uchiwaInHand } from './uchiwa'
import { newCrewPhoneAt, phoneAway, phoneHands, phoneHead, phoneStep, PHONE_STEP } from './crewPhone'
import { phoneFinger, PHONE_IN_HAND } from './phoneHold'
import { PHONE_CASES, phonePieces } from './phoneLook'
import { IDLE_NOW } from '@/game/staff/idleActs'
import { WAIST_BEAT } from '@/game/service/barCloth'
import { OBON_FIG } from '@/game/service/obon'
import { CLOTH_SHAPE, FLAT_UNDER, WAIST, makeCloth, setCloth, type ClothMesh, type HeldCloth, type WaistPlace } from '@/scene/props/clothShapes'
import { GAME_SPEED, faceTime, tick } from '@/scene/kit/speed'
import { mouthAt, VOICES } from '@/game/world/speechPace'
import type { DormDoing } from '@/game/staff/dormTv'
import { THUNDER_JOLT } from '@/scene/effects/lightning'

/*
 * The staff, made as the boss is (blender/boss.py with CREW=<variant>): an Overcooked cook's big round head on a short plump body rounding
 * off underneath, floating mitten hands, the boss's height. Dressed for the job: the cooks in the white kappōgi and cap, the men out front
 * in an indigo samue under a white hachimaki, the women in a plum kimono and gold obi with their hair up, the stock keeper in khaki work
 * clothes (a woman too, item 1924: she was drawn as a man). Skin and hair as their pictures in the office have them (ui/Avatar.tsx, the same hash of their id), glasses on the same ones.
 *
 * Each figure is drawn in two draws (the owner's: a person in one or two; they were 17 to 22, then 9 to 11): all of it one material per
 * variant (scene/atlasMerge: the pictures on the clothes packed into one atlas, every plain colour carried by the vertices; the eyes flat,
 * unlit, by their vertices' paint), all of it one mesh, each part (the body, the eyes, the glasses, each hand, the fan, a server's tray, the
 * stock keeper's clipboard) moved by its own group as a bone (scene/rigidSkin), what comes and goes scaled to nothing; its ink one line
 * round its inked pieces, bending with it. Built once per variant, then copied. The skin and the hair, each person's own, are colours in
 * their vertices too: each figure has its own colours over the variant's shared shape (its positions, normals and UVs shared, its colours its own).
 */
// (which model a job and a sex is dressed as, and each person's own skin, hair and glasses: data/crewLook, the list their picture in the
// office draws from too (item 321))
// (item 1244, the owner's 「老闆跟員工下班時候也會利用時間去洗澡」: and out of the bath upstairs, a yukata (blender/boss.py's CREW=yukata, a
// man's indigo with pale pinstripes and a narrow obi; yukataF, a woman's with white 麻の葉 and a wide coral obi): loaded with the room
// upstairs, not with the shop)
// (item 1977: and none of the staff, the man who brings what's ordered: work clothes and a cap painted a pale grey, to be coloured as his firm's (blender/boss.py's CREW=courier))
type Variant = CrewVariant | 'yukata' | 'yukataF' | 'courier'
const url = (v: Variant) => import.meta.env.BASE_URL + `models/crew${v[0].toUpperCase()}${v.slice(1)}.glb`
/** (item 1977) the deliveries' man's model, and the parts of it that are his firm's colour */
export const COURIER_URL = url('courier')
const FIRMS_CLOTH = /^Boss(Body|Arm[LR]|Tenugui|TenuguiBand|CapPeak)$/
/** (item 1977) one of the suppliers' drivers (guestbar/delivery moves him): his firm's colour, what's said over him as the pointer's on him, and what a click on him does */
export type Courier = { cloth: string; /** which firm's badge is on his cap (./capBadge) */ mark: number; tag: () => string; hint: () => string; onHit: () => void }
const VARIANTS: CrewVariant[] = ['chef', 'chefF', 'server', 'serverF', 'stock', 'stockF', 'manager', 'managerF', 'part', 'partF']
/** the yukatas' models (a man's, a woman's), for the room upstairs to load with itself */
export const YUKATA_URLS = [url('yukata'), url('yukataF')] as const
/** which face each place wears (item 466): its kind and its design's number on scene/faceSheet's LOOKS (in a yukata, their own job's) */
// (item 1549: the manager the steady face (the male cook's: the customers' kinds have three designs each, a fourth would change theirs), a
// woman manager the third of theirs, the one the staff hadn't)
const CREW_LOOK: Record<CrewVariant, [FaceKind, number]> = { chef: ['male', 0], server: ['male', 1], stock: ['male', 2], chefF: ['female', 0], serverF: ['female', 1],
  stockF: ['female', 2], manager: ['male', 0], managerF: ['female', 2],
  // (item 2029: a part-timer's the server's beans and freckles, the youngest of the men's; a woman's the third of theirs)
  part: ['male', 1], partF: ['female', 2] }

/** the small parts: no ink line round them */
/** the head and what's on it, which take no shadow (as the customers' don't): the face's and the glasses' patches are see-through
 * rectangles off the face, and the shadow pass (no alphaTest: they're hashed) cast them whole, black blocks over the eyes (the owner saw) */
const HEAD = /^Boss(Head|Face|Glass|Nose|Moustache|Ear|Hair|Tenugui|Knot|Sideburn|Comb|Cap|Pencil)/
const ROLE_TAG: Record<Role, string> = { chef: '二廚', sous: '三廚', server: '外場', cashier: '收銀', stock: '倉儲', manager: '掌櫃', part: '工讀生' }
const UNINKED = /(Eye|Shine|Brow|Cheek|Mouth|Tongue|Print|Collar|Knot|Cord|Nose|Thumb|Glass|Hem|Fan|Comb|Towel|Sideburn)/
/**
 * The owner sweeps stooped over a hand broom and a dustpan (the owner's, 2026-11-12: bent over, with a little broom; then "change the broom, and
 * his hands don't move": the long broom made smaller was a thin stick, and his hands, set by their bones' origins, stood out wide or inside
 * his belly), as the staff do; a short hand broom (a straw fan bound on a bamboo handle, 手箒) in his right hand, swept across toward the
 * dustpan held flat on the floor in his left. Bent at the waist (item 1129, the owner's 「再打掃的時候應該要彎喲?」: his whole figure was
 * tipped forward about his feet, like a tumbler going over; the staff's STAFF_STOOP, his ownerWalker's OWNER_STOOP), the frame they stand
 * in upright: all of it worked out in it (the floor at y 0, forward +z; the right hand at +x). OWNER_BEND: what the stoop was, about the
 * feet; a share of it the lean he puts into washing up (ownerWalker's)
 */
export const OWNER_BEND = 0.5
/**
 * Wiping a spill off the floor after sweeping its glass up (item 164, the owner's, 2026-11-15: "the cloth and the little broom out together?":
 * the stoop was the sweep's, and with it the broom and the dustpan): stooped the same, the broom and the pan put by; the right hand flat on
 * the cloth where it goes round on the floor (`at`: the cloth, in the figure's upright frame), the left on the knee. Upright, as the sweep's
 */
const WIPE_POSE = { right: new THREE.Vector3(), left: new THREE.Vector3() }
const WIPE_AT = new THREE.Vector3()
/** (item 1407) `fetch`: the right hand's that far over to the dustpan put down beside them, for the floor's cloth over its back (taken off it before the
 * wiping, laid back over it after) */
export function floorWipePose(at: THREE.Vector3, fetch = 0) {
  // (the palm a hand's thickness over the cloth (item 1328: 0.03, a server's palm 0.4 cm into the boards under it))
  WIPE_POSE.right.set(at.x, at.y + 0.036, at.z)
  WIPE_POSE.left.set(-0.13, 0.3, 0.36)
  if (fetch > 0) {
    WIPE_POSE.right.lerp(PAN_CLOTH, fetch)
    WIPE_POSE.right.y += 0.05 * Math.sin(Math.PI * Math.min(1, fetch))
  }
  return WIPE_POSE
}
const UP_Y = new THREE.Vector3(0, 1, 0), X_AXIS = new THREE.Vector3(1, 0, 0), SET_LEVEL = new THREE.Quaternion()
/** (item 1304) where the pan and the broom are put down while whoever swept wipes the floor after (their upright frame): on the floor at
 * their left, a little before them, clear of their knee and their left hand on it */
const SET_DOWN = new THREE.Vector3(-0.3, 0.003, 0.3)
/** (item 1407) and the hand on the cloth over its back there */
const PAN_CLOTH = new THREE.Vector3(SET_DOWN.x - 0.033, 0.1, SET_DOWN.z - 0.05)
/** (item 1718) how far the hand goes in a frame (their own units) for the cloth under it to be bunched up all it is, and how much that is; how quickly
 * it goes over to how bunched it is for that, each frame */
const RUB_MOVE = 0.006, RUB_MOST = 0.85, RUB_EASE = 0.2
const HOME_P = new THREE.Vector3(), HOME_Q = new THREE.Quaternion(), HELD_P = new THREE.Vector3(), HELD_Q = new THREE.Quaternion(), HELD_SWAY = new THREE.Quaternion()
/**
 * (item 1407, the owner's 「這裡放掛勾，掛幾條抹布，都從這拿…」) a cloth of theirs (scene/props/clothShapes) where their hands are drawn this frame: `k` of the way
 * from where it's kept (HOME_P, HOME_Q, as the shape `home`) to the right hand's middle, level there however they lean, its front to them; soaked
 * or wrung, half way between the two hands; swinging `sway` as it hangs
 */
function poseHeld(c: ClothMesh, held: HeldCloth, k: number, home: number, hand: THREE.Vector3, other: THREE.Vector3, sway: number) {
  const both = Math.min(1, held.soak + held.roll), hang = Math.max(0, 1 - held.flat - both), m = c.mix
  m.fill(0)
  m[home] = 1 - k
  m[CLOTH_SHAPE.hung] = k * hang
  // (item 1718, the owner's 「抹布樣式要升級」: flat under the palm, bunched up as the hand pushes it along and smoothed out again as it stops)
  // (not a hair moved: the game's held still, and it's held as it is with the rest)
  const moved = c.last.distanceTo(hand)
  c.last.copy(hand)
  if (moved > 0) {
    c.rub += ((held.flat > 0.5 && moved < 0.05 ? Math.min(1, moved / RUB_MOVE) : 0) - c.rub) * RUB_EASE
    if (c.rub < 0.01) c.rub = 0
    c.mesh.userData.rub = c.rub
  }
  m[CLOTH_SHAPE.flat] = k * held.flat * (1 - RUB_MOST * c.rub)
  m[CLOTH_SHAPE.rub] = k * held.flat * RUB_MOST * c.rub
  m[CLOTH_SHAPE.soak] = k * held.soak
  m[CLOTH_SHAPE.roll] = k * held.roll
  setCloth(c, held.used, held.wet)
  c.mesh.position.copy(HOME_P)
  c.mesh.quaternion.copy(HOME_Q)
  if (k <= 0) return
  HELD_Q.setFromAxisAngle(UP_Y, Math.PI + held.turn).premultiply(HELD_SWAY.setFromAxisAngle(X_AXIS, sway * hang)).premultiply(levelIn(c.mesh.parent, SET_LEVEL))
  c.mesh.position.lerp(HELD_P.copy(hand).lerp(other, both / 2), k)
  c.mesh.quaternion.slerp(HELD_Q, k)
}
/** (item 1407) the floor's cloth lying flat on it: its middle this far over where they wipe (the hand's shape's own middle is its palm's) */
const FLOOR_CLOTH = FLAT_UNDER + 0.003
const FLOOR_P = new THREE.Vector3(), FLOOR_AT = new THREE.Vector3()
/** (item 1407) the floor's cloth: over the back of their dustpan, in their right hand (`hand`), flat on the floor under it as they wipe (`wipeAt`) */
function poseFloorCloth(c: ClothMesh, held: HeldCloth, pan: THREE.Object3D, wipeAt: [number, number, number] | undefined, hand: THREE.Vector3) {
  HOME_P.copy(pan.position)
  HOME_Q.copy(pan.quaternion)
  FLOOR_P.copy(hand)
  if (wipeAt && held.flat > 0) FLOOR_P.lerp(FLOOR_AT.set(wipeAt[0], wipeAt[1] + FLOOR_CLOTH, wipeAt[2]), held.flat)
  poseHeld(c, held, pan.visible ? smooth01(held.k) : 1, CLOTH_SHAPE.pan, FLOOR_P, FLOOR_P, 0)
}
/** (item 1407) the right hand `k` of the way to the cloth at their waist: in to their side first, round them, and down to it last, so it goes neither through
 * the bar's edge before them nor through them */
function toWaist(hand: THREE.Object3D, w: WaistPlace, k: number) {
  const p = hand.position, a0 = Math.atan2(p.x, p.z), r0 = Math.hypot(p.x, p.z), e = smooth01(k)
  const a = a0 + (w.round - a0) * e, r = r0 + (w.out - r0) * smooth01(k / 0.6)
  p.set(Math.sin(a) * r, p.y + (w.up - p.y) * smooth01((k - 0.45) / 0.55), Math.cos(a) * r)
  hand.rotation.x *= 1 - e
}
/** (item 1407) and wherever it's got to on the way (limitHand keeps it back, still up by their head with the rest of it behind them already): no nearer them than
 * at their waist, that much further out by their head. `y`, the height it's really at: where it's going too, before limitHand (pushed out only after, it used up what
 * it may go in a short frame going in again, and stayed up there) */
const HEAD_CLEAR = 0.065
function offHead(p: THREE.Vector3, w: WaistPlace, k: number, y: number) {
  const r = Math.hypot(p.x, p.z), least = w.out + HEAD_CLEAR * smooth01((y - 0.42) / 0.14)
  if (r >= least || r < 1e-6) return
  const by = 1 + (least / r - 1) * smooth01(k / 0.2)
  p.x *= by
  p.z *= by
}
/** where a hand was before it reached out this frame */
const REACH_FROM = new THREE.Vector3(), HEAD_AT = new THREE.Vector3()
/** (item 1407) the hand this near the cloth at their waist, it's at it; not there this long after it should be (s of the game's), the cloth's gone over anyway */
const CLOTH_NEAR = 0.15, CLOTH_LATE = 0.5
/** (item 1407) wringing a cloth out over the sink: each hand at its end of it, up out of the water */
const WRING_AT = new THREE.Vector3(0.095, 0.73, 0.57), WRING_V = new THREE.Vector3()
/**
 * The long broom, the dustpan and the mop in the owner's hands (item 1710; the staff's own are their figure's, StaffFigure): his job's as his
 * userData has it (ownerWalker puts his hands where these are: SweepBroom's frame is his, a server's size), the floor's cloth over the pan
 * as the staff's is (item 1407)
 */
export function SweepBroom() {
  const gltf = useGLTF(CLEAN_URL) as unknown as { scene: THREE.Group }
  const broom = useMemo(() => toolMesh(gltf.scene, 'LongBroom'), [gltf])
  const pan = useMemo(() => toolMesh(gltf.scene, 'LongPan'), [gltf])
  const mop = useMemo(() => toolMesh(gltf.scene, 'Mop'), [gltf])
  // (item 1407: and the floor's cloth over its back)
  const cloth = useMemo(() => makeCloth('floor'), [])
  useEffect(() => () => cloth.mesh.geometry.dispose(), [cloth])
  const g = useRef<THREE.Group>(null)
  useFrame(() => {
    let job: (SweepJob & MopJob & { handsAt?: { left: THREE.Vector3; right: THREE.Vector3 }; floorCloth?: HeldCloth; floorWipe?: number; wipeAt?: [number, number, number] }) | undefined
    for (let q = g.current?.parent ?? null, k = 0; q && k < 4; q = q.parent, k++) if ('broom' in q.userData) { job = q.userData; break }
    // (his hands where his job puts them (ownerWalker: at once, his palms on its places), or up at his belly carrying the long things, or where
    // they rest; the pan in his left, the broom (or the mop) in his right, as the staff's are)
    const at = job?.handsAt, me = g.current
    if (at && me) { me.updateWorldMatrix(true, false); me.worldToLocal(OWNER_HAND_L.copy(at.left)); me.worldToLocal(OWNER_HAND_R.copy(at.right)) }
    else if (job?.broom || job?.mop) { carryHand(OWNER_HAND_L, false, job); carryHand(OWNER_HAND_R, true, job) }
    else { OWNER_HAND_L.copy(REST.L); OWNER_HAND_R.copy(REST.R) }
    poseSweepSet(broom, pan, job, OWNER_HAND_L, OWNER_HAND_R)
    poseMop(mop, job, OWNER_HAND_R, OWNER_WET)
    const held = job?.floorCloth, wipe = job?.floorWipe !== undefined ? job.wipeAt : undefined
    cloth.mesh.visible = !!held
    if (held) poseFloorCloth(cloth, held, pan, wipe, wipe ? floorWipePose(WIPE_AT.set(...wipe), held.at).right : OWNER_HAND_R)
  })
  return <group ref={g}><primitive object={broom} /><primitive object={pan} /><primitive object={mop} /><primitive object={cloth.mesh} /></group>
}
/** (item 1710) how much bigger the owner's mop leaves its wet patches than a server's (he's drawn bigger: ownerWalker's OWNER_IN_STAFF) */
const OWNER_WET = 1.15
/** how far forward of the figure its body's front is at the height things are carried before it (the figure's frame; item 628: measured
 * off the crew's figures at work, the fullest (a server's samue, the stock keeper's jacket) 0.28): what's carried is kept out past it by its
 * own size and a little air (HOLD_AIR) */
export const CARRY_FRONT = 0.285
export const HOLD_AIR = 0.015
/** the round tray a server carried (till item 1420): its rim's radius (the figure's frame), still where the stock keeper's clipboard, the owner's
 * own tray and the plater's hands are held from (TRAY_AT) */
const TRAY_R = 0.1
/** where a server's tray is held, and the stock keeper's clipboard: on the hands, out in front of the belly (the figure's frame), the tray's
 * back rim clear of it (item 628: at 0.36 the back of a server's tray was 2 cm into the samue) */
export const TRAY_AT: [number, number, number] = [0, 0.4, CARRY_FRONT + TRAY_R + HOLD_AIR]
/** (item 1392) the tray as it's made (rimmedTray): its underside TRAY_SINK under TRAY_AT, its rim TRAY_H tall and its floor TRAY_T thick;
 * so, in the figure's frame, the top of its floor inside the rim (what's carried on it stands there: GuestBar3D's trayAt) */
// (item 1831: its rim lower, OBON_FIG's `h`: the ends of the plates longer than it hang over it)
const TRAY_SINK = 0.007, TRAY_H = OBON_FIG.h, TRAY_T = OBON_FIG.t
export const TRAY_FLOOR = TRAY_AT[1] - TRAY_SINK + TRAY_T
/** (item 1406) and its underside: put down on the bar beside a place as it's cleared */
export const TRAY_FOOT = TRAY_AT[1] - TRAY_SINK
/** (item 1420) a server's tray now: an oblong lacquered お盆 (game/service/obon's OBON_FIG, 38 by 28 cm at the shop's scale; the round one, 16.5
 * across, had a meal's bowls 11 cm either side of its middle in the air and a 30 cm plate over it), its long side across them, held the same
 * way at the same height, its back rim as clear of the belly as the round one's was; its floor at the same height (TRAY_FLOOR) */
export const OBON_AT: [number, number, number] = [0, TRAY_AT[1], CARRY_FRONT + OBON_FIG.d / 2 + HOLD_AIR]
/** the hands under its two short ends, their middles a little out past them (across the figure) */
export const OBON_HAND_X = OBON_FIG.w / 2 + 0.02
/** (item 1846) and how high their middles are: each hand's top (0.063 over it) just under the tray's rim, clear of the underside of a plate longer than
 * the tray, whose ends hang out over that rim (item 1831's: 39 and 41 cm on 38). 0.04 under the tray, as they were for its high rim, both hands
 * stood 0.9 cm up through such a plate at either end */
export const OBON_HAND_Y = TRAY_AT[1] - 0.062
/** (item 1211, the owner's 「三不五時拿個盤子+杯子也很怪」: a server stood about holding their tray out flat before them, nothing on it but a
 * cup of tea that never went anywhere, read as a plate and a cup held for no reason) an empty tray turned up on its edge against the belly,
 * its face out and both hands on its rim either side, as servers stand and walk with one; out flat again for what's put on it. Its middle
 * (the figure's frame): its underside 7 mm behind that, as clear of the samue as the flat tray's back rim (the server's front is 0.26 at
 * most from 0.3 up to 0.5) */
// (item 1420: the oblong tray turned up, its middle higher than the round one's: its foot no lower than 0.22, its top under the chin (item 1831:
// 34 tall, 32 it was, its middle 1 lower))
const HUG_AT = new THREE.Vector3(0, 0.39, CARRY_FRONT + HOLD_AIR + 0.007)
const HUG_TURN = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2)
const FLAT_TURN = new THREE.Quaternion()
/** the hands on its rim either side, a little out from its middle (across the figure) */
const HUG_HAND_X = OBON_FIG.w / 2 + 0.008
/** (item 1858) how far a hugged tray's side reaches from their middle, across and ahead (their hand on its rim with it), and how far it's carried over to the other side
 * (`trayAside`) going by something that stands nearer than that: the freezer's corner on the way in from the gate, their hand 13.6 cm into it */
export const HUG_SIDE = { x: HUG_HAND_X + 0.03, z: HUG_AT.z + 0.03, by: 0.14 }
/** how quickly it's turned up or down: of what's left, this much a second (eased, as the hold is) */
const HUG_RATE = 9
/** (item 1951) under their right arm while they're at their phone, upright along their side with its face out: where its middle is then, how it's turned, how quickly it goes there and back; the
 * hand on its front edge with nothing else to be at. And the stock keeper's list there the same */
const UNDER_AT = new THREE.Vector3(-0.295, 0.33, 0.0), UNDER_TURN = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2).multiply(HUG_TURN), PHONE_TUCK = 9
const UNDER_HAND = new THREE.Vector3(-0.315, 0.27, 0.2)
const CLIP_MID = new THREE.Vector3(TRAY_AT[0], TRAY_AT[1] + 0.04, TRAY_AT[2] - 0.02), UNDER_CLIP_AT = new THREE.Vector3(-0.292, 0.36, 0.06)
const UNDER_CLIP = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2 + 0.6))
/** (item 1829, scratch) how a cook's knife's tipped; which way the long chopsticks point as they're made, and from the hand to where their tips are */
const KNIFE_Q = new THREE.Quaternion(), KNIFE_E = new THREE.Euler(0, 0, 0, 'YXZ'), AHEAD = new THREE.Vector3(0, 0, 1), STICKS_TO = new THREE.Vector3()
/** (item 1829) one of the things on the board: where it is as he stands, how it lies, how large (scratch) */
const BIT_P = new THREE.Vector3(), BIT_Q = new THREE.Quaternion(), BIT_E = new THREE.Euler(0, 0, 0, 'YXZ'), BIT_S = new THREE.Vector3(), BIT_UNDO = new THREE.Matrix4()
const HUG_C = new THREE.Vector3(), HUG_P = new THREE.Vector3(), HUG_HAND = new THREE.Vector3(), HUG_Q = new THREE.Quaternion()
/** (item 1392, scratch) the body's placing undone (its turn, its bob and lean, its stretch), for a tray held out flat kept steady in their
 * upright frame; the hands' hold under it there */
const STEADY_M = new THREE.Matrix4(), STEADY_L = new THREE.Matrix4(), STEADY_P = new THREE.Vector3(), STEADY_S = new THREE.Vector3(), TURN_M = new THREE.Matrix4()
const HUG_ONE = new THREE.Vector3(1, 1, 1)
const REST = { L: new THREE.Vector3(-0.31, 0.26, 0.05), R: new THREE.Vector3(0.31, 0.26, 0.05) }
/** (item 1546) where their hands are as they get up onto a seat at the till and down off it (their frame, the +x hand's; the other's mirrored): low before
 * them, as a cashier carries them walking (HAND_OUT's), not out at their sides */
const CLIMB_HAND = [0.12, 0.22, 0.26] as const, CLIMB_AT = new THREE.Vector3()
/** (item 1304) the owner's hands for his broom and pan (SweepBroom), in its frame */
const OWNER_HAND_L = new THREE.Vector3(), OWNER_HAND_R = new THREE.Vector3()
/** (item 676) a hand drawn in to their side as they squeeze past something: across from their middle, and before them (their own frame);
 * (item 687) before their belly to that side, just clear of it (its front 0.21 out at 0.15 across): at 0.19, 0.12 it was in their belly */
const TUCK_X = 0.15, TUCK_Z = 0.28
/** (item 693) how long a hand takes to be drawn in, or let out (seconds of the game's) */
const TUCK_EASE_S = 0.2
const REACH_A = new THREE.Vector3(), REACH_B = new THREE.Vector3()
/** (item 1133) with the right hand alone out at something (job's reachR), the left under the tray's middle, holding it alone (own frame) */
const ONE_HOLD_X = -0.03
/** (item 1420) the right hand out alone kept this far before them at the least, while it's across their front (|x| under ONE_BODY_X) at the belly's
 * height: the belly's front where things are carried (CARRY_FRONT) and the hand's own half */
const ONE_FRONT = CARRY_FRONT + 0.035, ONE_BODY_X = 0.17, ONE_BODY_Y = [0.22, 0.62] as const
/** (item 689) the fastest a hand goes (their own frame, a second of the game's), and a hand's move this frame kept to it: up, the height
 * first and then out; down, out first and then the height (as a reach goes: straight across, a hand kept back cut through a counter's front
 * edge on its way down into the sink, 7 cm) */
const HAND_SPEED = 6
const HAND_D = new THREE.Vector3()
/** (item 689) how long a reach out to a job's places takes (and back), seconds of the game's */
const REACH_S = 0.3
/** (item 1829) and a cook's way back from further out than REACH_NEAR (their own frame) up to REACH_LONG times as long: from the far side of the board and the
 * fire his hands were at his sides again in 0.3 s, 10 m a second */
const REACH_NEAR = 0.5, REACH_LONG = 1.6
/** (item 1409) how much of their nod and squash is left with something close before them */
const TIGHT_GIVE = 0.12
function limitHand(hand: THREE.Object3D, was: THREE.Vector3, ready: boolean, dt: number) {
  if (ready) {
    HAND_D.subVectors(hand.position, was)
    const d = HAND_D.length(), most = HAND_SPEED * dt
    if (d > most && d > 1e-6) {
      const h = Math.hypot(HAND_D.x, HAND_D.z)
      let sy: number, sh: number
      if (HAND_D.y > 0) { sy = Math.min(HAND_D.y, most); sh = Math.min(h, Math.sqrt(Math.max(0, most * most - sy * sy))) }
      else { sh = Math.min(h, most); sy = -Math.min(-HAND_D.y, Math.sqrt(Math.max(0, most * most - sh * sh))) }
      const k = h > 1e-6 ? sh / h : 0
      hand.position.set(was.x + HAND_D.x * k, was.y + sy, was.z + HAND_D.z * k)
    }
  }
  was.copy(hand.position)
}
const HAND_FROM = new THREE.Vector3(), HAND_TO = new THREE.Vector3()
/** (item 1829) and on its way from one thing to another round their own head (its middle HEAD_AT) and body: from over the rice tub to the bowl it went through their face, 20 cm in.
 * `told`: a job has it, and where that is it may be as near them as it's told */
function limitRound(hand: THREE.Object3D, was: THREE.Vector3, ready: boolean, dt: number, told: boolean) {
  HAND_FROM.copy(was); HAND_TO.copy(hand.position)
  limitHand(hand, was, ready, dt)
  if (!ready) return
  if (told) roundHim(hand.position, HAND_FROM, HAND_TO, HEAD_AT); else clearOf(hand.position, HEAD_AT)
  was.copy(hand.position)
}
/** (item 1960) a hand put where what they're doing upstairs has it (`h`; as much of it as `h.k`); `undo` out of the frame they stand in into their body's */
function homeHand(h: HomePose['l'], hand: THREE.Object3D, undo: THREE.Matrix4) {
  if (h.k <= 0) return
  UPST_P.set(h.x, h.y, h.z)
  if (h.on > 0) UPST_P.lerp(UPST_ON.set(h.x, h.y, h.z).applyMatrix4(undo), h.on)
  hand.position.lerp(UPST_P, h.k)
  hand.rotation.x += (h.rx - hand.rotation.x) * h.k
  hand.rotation.y += (h.ry - hand.rotation.y) * h.k
  hand.rotation.z += (h.rz - hand.rotation.z) * h.k
}
const UPST_P = new THREE.Vector3(), UPST_ON = new THREE.Vector3()
/** where a lean to their work bends them, a share of their height up from their feet (a counter's top on them) (item 387) */
export const LEAN_WAIST = 0.55
/** (a scratch vector: the figure's scale, for its emotes' height in its own frame, item 381) */
const EMOTE_SCALE = new THREE.Vector3()
/** (item 1829) scratch: what they look at; the frame their work's lean alone leaves them in, and what takes a hand from their own as they're posed into it */
const LOOK_AT = new THREE.Vector3(), CHIN_L = new THREE.Vector3(), CHIN_R = new THREE.Vector3(), KEPT = new THREE.Matrix4(), UNDO = new THREE.Matrix4(), KEPT_P = new THREE.Vector3()
/** (item 1829) ... and out of the frame they stand in into their body's, for a hand on its way back from a reach */
const LET_GO = new THREE.Matrix4()
/** the furthest they lean back from their tray held up before their chin (radians) */
const TRAY_BACK = 0.24
/** a handheld game (the owner's: what one of the staff slacking has out, their thumbs at it): a dark body with its screen lit, a red grip on its
 * left and a blue one on its right, made once (its colours in its points, one draw), in the figure's frame where it's held up before the
 * chest, its screen tipped up toward the face (the owner's, 2026-11-10: it was held down at the belly, its screen to the ceiling, and they
 * looked straight ahead over it); `HANDHELD_TIP` how far its top's tipped away from them, its screen up to their face.
 * (item 1054, the owner's 「switch 太小台、且反面了」 over one playing upstairs: it was made with its screen to +z, the way they face, so
 * whoever stood before them saw the game and they looked at its back; and at a real one's 25 cm it was a sliver between their round
 * hands: now turned round, its screen and its buttons to them and its plain back to the room, and HANDHELD_SIZE as big (40 cm in their
 * frame: as wide as their two hands and the screen between them, as a toy-like figure's things are drawn), held a little further out
 * for it, their hands on its grips (HANDHELD_GRIP out from its middle); tipped 29 degrees back from upright: their eyes are right over it
 * (the head's that big), so its screen's turned up to them, and the room looking on from before them and above sees its back and its
 * coloured grips (at 34 degrees, from above, a dark edge)) */
const HANDHELD_AT = new THREE.Vector3(0, 0.57, 0.33)
const HANDHELD_TIP = 0.5
const HANDHELD_SIZE = 1.6
// (item 1060: the hands a third bigger, on its ends' outer halves: its screen and its grips' colours still showing between them)
const HANDHELD_GRIP = 0.13
/** (item 1060) how much further down a hand reaches made HAND_BIG as big about its middle (its half height as made, 5 cm in the figure's
 * units): what's rested on a counter raised by it */
const HAND_LIFT = (HAND_BIG - 1) * 0.05
// (item 797, the owner's 「遊戲機不像」: four boxes, the screen a pale blue slab as big as its face and a grip each side, read as a blue
// lump in her hands; now a console as one is drawn: its screen in a black bezel and a game on it (sky, a sun, the grass, a red hero, a
// block), its grips rounder at their outer sides, a stick and a cross on the left, four buttons and a stick on the right; still one draw;
// each layer a hair over the one under it, no two faces in one plane. Item 1054: a vent along the top of its back (what the room sees of
// it now), 100 triangles; made facing +z as before, then turned round to face whoever holds it and made HANDHELD_SIZE as big)
const HANDHELD_GEO = (() => {
  const parts: THREE.BufferGeometry[] = []
  const put = (g: THREE.BufferGeometry, x: number, y: number, z: number, colour: string) => {
    const n = g.toNonIndexed()
    g.dispose()
    n.translate(x, y, z)
    colourVertices(n, new THREE.Color(colour))
    parts.push(n)
  }
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, colour: string) => put(new THREE.BoxGeometry(w, h, d), x, y, z, colour)
  /** a flat patch on its face, facing out from it */
  const patch = (w: number, h: number, x: number, y: number, z: number, colour: string) => put(new THREE.PlaneGeometry(w, h), x, y, z, colour)
  // (the body, and the screen's black bezel a little proud of it)
  box(0.1, 0.062, 0.011, 0, 0, 0, '#2a2c31')
  box(0.092, 0.054, 0.0016, 0, 0, 0.0062, '#0c0d10')
  // (the game on the screen)
  const zs = 0.0073
  patch(0.084, 0.03, 0, 0.0085, zs, '#9ad8ff')
  patch(0.084, 0.016, 0, -0.0145, zs, '#5fc86c')
  patch(0.009, 0.009, 0.026, 0.016, zs + 0.0004, '#fff1a6')
  patch(0.007, 0.01, -0.012, -0.002, zs + 0.0004, '#ff5a4a')
  patch(0.009, 0.009, 0.014, -0.002, zs + 0.0004, '#c88a3a')
  // (its grips, red on the left and blue on the right, a step rounder at the outer side)
  for (const [sd, colour] of [[-1, '#ff4554'], [1, '#00b3e3']] as const) {
    box(0.021, 0.062, 0.014, sd * 0.0605, 0, 0, colour)
    box(0.005, 0.054, 0.01, sd * 0.0733, 0, 0, colour)
  }
  // (on the left grip a stick over a cross; on the right four buttons in a diamond over a stick)
  const zb = 0.0072, dark = '#1d1e22'
  patch(0.008, 0.008, -0.0605, 0.014, zb, dark)
  patch(0.011, 0.0035, -0.0605, -0.012, zb, dark)
  patch(0.0035, 0.011, -0.0605, -0.012, zb + 0.0003, dark)
  for (const [bx, by] of [[0, 0.0048], [0.0048, 0], [0, -0.0048], [-0.0048, 0]]) patch(0.0034, 0.0034, 0.0605 + bx, 0.012 + by, zb, '#e9eef2')
  patch(0.008, 0.008, 0.0605, -0.014, zb, dark)
  // (on its back, along the top, a vent a shade lighter than the body: facing the other way)
  const vent = new THREE.PlaneGeometry(0.06, 0.006)
  vent.rotateY(Math.PI)
  put(vent, 0, 0.021, -0.0059, '#3d4047')
  const g = mergeGeometries(parts)!
  for (const x of parts) x.dispose()
  g.rotateY(Math.PI)
  g.scale(HANDHELD_SIZE, HANDHELD_SIZE, HANDHELD_SIZE)
  return g
})()
const HANDHELD_MAT = new THREE.MeshToonMaterial({ vertexColors: true })


type Built = { root: THREE.Group }
/** the parts that move (the figure's bones), in the order the mesh's vertices name them */
// (item 1602: the stock keeper's new toilet roll and box of tissues last, carried to the washroom and the bar: parts of his one mesh as his
// clipboard is; they were meshes of their own beside him in guestbar/stocker, a draw and a material each)
// (item 1729: their sleeves, on the waist (scene/people/sleeves), as the owner's; item 1827: and their head, on the waist; item 1829: a cook's knife, his long chopsticks;
// item 1951: their own phone, in the +x hand, and the other's finger for its screen)
const BONES = ['body', 'eyes', 'glasses', 'handL', 'handR', 'fan', 'tray', 'clip', 'waist', 'roll', 'tissue', 'armL', 'armR', 'head', 'knife', 'sticks', 'armLCuff', 'armRCuff', 'phone', 'point'] as const
/** (item 1827, the owner's 「表情變化不太明顯，請做得活潑一點」) how far up the figure the head turns about: the lower third of its ball, so thrown back
 * or bowed its round foot stays in the collar (it had no neck: their heads went with the whole of them) */
const HEAD_PIVOT = 0.64
/** (item 1951) where their eyes are, from there: up, and ahead (their face sheet's, a little over the ball's middle) */
const CREW_EYE = { y: 0.175, z: 0.262 }
/** (item 1868) the head `head` back with a drink, its cheeks out with a mouthful (`puff`), and as it was after */
function sipOn(head: THREE.Object3D, back: number | undefined, puff = 0) {
  if (back === undefined) { if (head.userData.puffed) { head.userData.puffed = false; head.scale.set(1, 1, 1) } return }
  head.rotation.x -= back
  head.scale.set(1 + 0.045 * puff, 1 - 0.022 * puff, 1 + 0.018 * puff)
  head.userData.puffed = true
}
/** (item 1129, the owner's 「再打掃的時候應該要彎喲?」, a shot of one of the staff sweeping, the whole of them tipped forward about their
 * feet like a tumbler going over) where they bend to stoop: STOOP_AT of their body's height up from its foot, its upper part on the waist's
 * bone, blended into the lower over STOOP_BAND of their height either side; how far they bend over a hand broom or a cloth on the floor (no
 * further forward than their head went tipped OWNER_BEND about their feet: their sweeping's places by the bar, GuestBar3D's STOOP_CLEAR, hold) */
const STOOP_AT = 0.32, STOOP_BAND = 0.07
/** (item 1924) how high up the figure hair hanging from the head starts to lie on the shoulders, and how far under that it's all theirs */
const HAIR_LIES = 0.62, HAIR_LONG = 0.2
/** (item 1924) the light on their hair, as on their picture's: down the middle of each lock (their picture has HAIR_LOCKS of them side by side,
 * a groove between each two: blender/crewhair.py), in a band round the crown and a fainter one at the cheek, each by its height up that
 * picture and how far it reaches; SHEEN: how far toward white at its brightest (a dark one's shows it most: dark hair was one black shape in the
 * evening's light, none of its locks to be seen) */
const HAIR_LOCKS = 11, SHEEN_CROWN = [0.77, 0.11], SHEEN_CHEEK = [0.42, 0.13], SHEEN = 0.16
export const STAFF_STOOP = 0.7
const smooth01 = (u: number) => { const c = Math.min(1, Math.max(0, u)); return c * c * (3 - 2 * c) }
/** how much of that light each point of a piece of hair has, kept in its colours till they're made each person's own (ownShape's, below) */
function hairSheen(m: THREE.Mesh) {
  const uv = m.geometry.attributes.uv, w = new Float32Array(uv.count * 3)
  const band = (v: number, [at, reach]: number[]) => Math.max(0, 1 - Math.abs(v - at) / reach)
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i) * HAIR_LOCKS, v = 1 - uv.getY(i)
    w.fill((1 - Math.abs(2 * (u - Math.floor(u)) - 1)) * Math.max(band(v, SHEEN_CROWN), 0.7 * band(v, SHEEN_CHEEK)), i * 3, i * 3 + 3)
  }
  m.geometry = m.geometry.clone()
  m.geometry.setAttribute('color', new THREE.BufferAttribute(w, 3))
}
/** a hair colour's light: that far toward white, by eye (its sRGB), as their picture mixes it */
const lit = (hex: string, k: number) => { const c = new THREE.Color(hex), s = c.getRGB({ r: 0, g: 0, b: 0 }, THREE.SRGBColorSpace)
  return c.setRGB(s.r + (1 - s.r) * k, s.g + (1 - s.g) * k, s.b + (1 - s.b) * k, THREE.SRGBColorSpace) }
type Part = (typeof BONES)[number]
/** where in a part's mesh the skin or the hair is (its vertices from `start`, `count` of them), coloured for each person; `head`: the head's
 * (its skin, face and nose shaded as they're worn out, item 1087) */
// (item 1951: and their phone's case, one of a dozen)
type Tint = { start: number; count: number; tint: 'skin' | 'hair' | 'nose' | 'case' | 'cloth'; head?: boolean }
const made = new Map<string, Built>()
/** (item 1829) what the third cook makes at the board before the fryer (boardFood), a part each of his own mesh: his variant's figure with them put to it, one more in `made` */
const ON_BOARD = '|board', boardPart = (i: number) => `board${i}`
/** a material's twin of their own, for fading someone out of (or into) a doorway: hashed from the start (as the customers' and the
 * owner's are: alphaHash at full opacity drops nothing), so only its opacity moves and no other program is ever wanted for it */
function fadeOf(m: THREE.Material) {
  const c = m.clone()
  c.onBeforeCompile = m.onBeforeCompile
  c.customProgramCacheKey = m.customProgramCacheKey
  return c
}

/** which part of the figure a mesh belongs to, by its node's name (or an ancestor's) */
function partOf(o: THREE.Object3D): Part | 'drop' {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) {
    const n = p.name
    if (n === 'BossArmL') return 'armL'
    if (n === 'BossArmR') return 'armR'
    if (/^BossHandL/.test(n)) return 'handL'
    if (/^BossHandR/.test(n)) return 'handR'
    if (/^BossFan/.test(n)) return 'fan'
    if (/^BossTongs|^BossMouthOpen|^BossMouthTongue/.test(n)) return 'drop'
    if (/^BossGlass/.test(n)) return 'glasses'
    if (/^BossEye/.test(n)) return 'eyes'
  }
  return 'body'
}

/** (item 1602) the stock keeper's toilet roll, as guestbar/stocker made it (5 cm round, 10 long, 14 round, upright: it's laid across where
 * it's held): its round side smooth, its two ends flat, each closed with a ladder of rungs straight across (they were fans of triangles
 * into their middles: the low-poly rule); 52 triangles */
function heldRoll() {
  const n = 14, r = 0.05, h = 0.1, m = n / 2
  const side = new THREE.CylinderGeometry(r, r, h, n, 1, true)
  const ends: number[] = [], up: number[] = []
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3()
  for (const y of [h / 2, -h / 2]) {
    // (its points round as the side's are: x by the sine, z by the cosine)
    const at = (i: number, v: THREE.Vector3) => v.set(Math.sin((i / n) * Math.PI * 2) * r, y, Math.cos((i / n) * Math.PI * 2) * r)
    const tri = (i: number, j: number, k: number) => {
      at(i, a); at(j, b); at(k, c)
      const flip = e1.subVectors(b, a).cross(e2.subVectors(c, a)).y * y < 0
      for (const q of flip ? [a, c, b] : [a, b, c]) { ends.push(q.x, q.y, q.z); up.push(0, Math.sign(y), 0) }
    }
    tri(0, 1, n - 1)
    tri(m - 1, m, m + 1)
    for (let i = 1; i < m - 1; i++) { tri(i, i + 1, n - i - 1); tri(i, n - i - 1, n - i) }
  }
  const cap = new THREE.BufferGeometry()
  cap.setAttribute('position', new THREE.Float32BufferAttribute(ends, 3))
  cap.setAttribute('normal', new THREE.Float32BufferAttribute(up, 3))
  cap.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((ends.length / 3) * 2), 2))
  const round = side.toNonIndexed()
  side.dispose()
  const g = mergeGeometries([round, cap])!
  round.dispose()
  cap.dispose()
  return g
}
/** a server's round lacquered tray, and the stock keeper's clipboard with its list, in the figure's frame at rest where they're held (they
 * were meshes of their own, two draws each), their colours in their vertices. (item 1211: the tray held empty, no cup of tea on it: it
 * went everywhere with them and never anywhere, the owner's 「三不五時拿個盤子+杯子也很怪」) */
function heldPieces(): { geo: THREE.BufferGeometry; part: Part; inked?: boolean }[] {
  const piece = (g: THREE.BufferGeometry, colour: string, m: THREE.Matrix4) => {
    const out = bakeable(g, m)
    colourVertices(out, new THREE.Color(colour))
    g.dispose()
    return out
  }
  const at = new THREE.Matrix4().makeTranslation(OBON_AT[0], OBON_AT[1], OBON_AT[2])
  const clip = new THREE.Matrix4().makeTranslation(TRAY_AT[0], TRAY_AT[1] + 0.04, TRAY_AT[2] - 0.02).multiply(new THREE.Matrix4().makeRotationX(-0.6))
  return [
    // (a tray with a rim standing round it (scene/trayGeometry, item 248): a flat disc it was, read as a plate; its underside where the
    // disc's was)
    // (item 1420: an oblong one, OBON_AT)
    { part: 'tray', geo: piece(rimmedOblong(OBON_FIG.w, OBON_FIG.d, TRAY_H, OBON_FIG.t, OBON_FIG.corner), '#3a1a14', at.clone().multiply(new THREE.Matrix4().makeTranslation(0, -TRAY_SINK, 0))) },
    { part: 'clip', geo: piece(new THREE.BoxGeometry(0.12, 0.008, 0.16), '#c9a66b', clip) },
    { part: 'clip', geo: piece(new THREE.PlaneGeometry(0.1, 0.12), '#f7f3ea', clip.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.005, 0.01)).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2))) },
    // (its steel clip across the top, holding the list's top edge; the list's lines, written in pencil)
    { part: 'clip', geo: piece(new THREE.BoxGeometry(0.056, 0.01, 0.022), '#5b6168', clip.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.0105, 0.066))) },
    ...[[0.035, 0.07], [0.017, 0.058], [-0.001, 0.07], [-0.019, 0.05], [-0.037, 0.064]].map(([z, len]) => ({ part: 'clip' as Part,
      geo: piece(new THREE.PlaneGeometry(len, 0.0035), '#8a96a3', clip.clone().multiply(new THREE.Matrix4().makeTranslation(0.006 - (0.07 - len) / 2, 0.0058, z)).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2))) })),
    // (item 1602: the stock keeper's toilet roll, laid across, and his box of tissues, where guestbar/stocker had them in his arms (his group's
    // frame is the figure's), their colours as they were)
    { part: 'roll', geo: piece(heldRoll(), '#f4f2ec', new THREE.Matrix4().makeTranslation(0, TRAY_AT[1] + 0.05, TRAY_AT[2]).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2))) },
    { part: 'tissue', geo: piece(new THREE.BoxGeometry(0.2, 0.06, 0.11), '#e9e3d4', new THREE.Matrix4().makeTranslation(0, TRAY_AT[1] + 0.04, TRAY_AT[2])) },
    // (item 1829: a cook's knife, put in the hand each frame; with a line round it, thin as it is and seen from across the kitchen)
    { part: 'knife', geo: cooksKnife(), inked: true },
    // (and his long chopsticks at the stove)
    { part: 'sticks', geo: cookingSticks(), inked: true },
  ]
}

/** the variant's figure, built once: one material, one mesh moved in parts by its groups, one ink line round its inked pieces; only what
 * the variant ever holds in it (a cook's fan, a server's tray, the stock keeper's clipboard: hidden, they'd still be drawn, as nothing) */
// (a yukata built once for each face it's worn with (their job's: `look`), nothing in its hands)
function build(scene: THREE.Group, v: Variant, fan: THREE.Object3D, look: CrewVariant = v as CrewVariant): Built {
  // (item 1842: a cook's tray too, the third cook lending the floor a hand: what he carried out, and what he cleared, was drawn on nothing before his hands)
  const holds: Part[] = v === 'yukata' || v === 'yukataF' ? [] : v === 'courier' ? ['clip'] : v === 'chef' || v === 'chefF' ? ['fan', 'knife', 'tray', 'sticks'] : v === 'stock' || v === 'stockF' ? ['clip', 'roll', 'tissue'] : v === 'part' || v === 'partF' ? ['tray', 'roll', 'tissue'] : v === 'manager' || v === 'managerF' ? ['tray', 'clip'] : ['tray']
  const s = scene.clone(true)
  // (a cook's uchiwa the shop's own (item 511): the fan from its holder by the seasonings (scene/uchiwa), its size there, for the little
  // round of plain paper on a stick boss.py made: that one out of their one mesh, the shop's put on the fan's node once it's made (below);
  // the rest hold none)
  for (const c of [...(s.getObjectByName('BossFan')?.children ?? [])]) c.removeFromParent()
  s.updateWorldMatrix(true, true)
  const inv = new THREE.Matrix4().copy(s.matrixWorld).invert()
  if (v === 'courier') badgeOn(s.getObjectByName('BossCapPatch'), inv)
  // (the eyes' whites and darks flat, unlit; the skin and hair marked, to be each person's own)
  s.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh || Array.isArray(m.material)) return
    const n = (m.material as THREE.Material).name
    m.userData.flat = /White|Dark/.test(n)
    m.userData.tint = /CrewSkin|CrewFace/.test(n) ? 'skin' : /CrewHair/.test(n) ? 'hair' : /CrewNose/.test(n) ? 'nose' : v === 'courier' && FIRMS_CLOTH.test(m.name) ? 'cloth' : undefined
    if (m.userData.tint === 'hair') hairSheen(m)
    // (the face's sheet of expressions and the glasses' frames painted, for the atlas to take in)
    // (the face is the head's own front: its sheet over each person's skin (their tint), where nothing's drawn the skin)
    // (each place's face its own design (item 466, the owner's 「你的臉都豆子臉??」): scene/faceSheet's LOOKS)
    if (n === 'CrewFace') (m.material as THREE.MeshStandardMaterial).map = crewFaceSheet(...CREW_LOOK[look])
  })
  // (their clothes' folds and weave in the light (item 375), as the owner's: blender/boss.py's _body_normals, packed beside their picture)
  const mat = atlasModel(s, (m) => partOf(m) !== 'drop', (atlas, normals) => paintable(airbrush(new THREE.MeshToonMaterial({ color: '#ffffff', map: atlas, vertexColors: true, gradientMap,
    alphaHash: true, ...(normals ? { normalMap: normals } : {}) })), { decal: true }), 16, FIGURE_SHEET)!
  // (item 1918: their faces painted again as an expression's shown more or less strongly: that patch of the atlas drawn over)
  const sheet = crewFaceSheet(...CREW_LOOK[look]).image as HTMLCanvasElement
  usesSheet(sheet, () => { repaintPatch(mat, sheet, sheet) })
  // (every piece of it in the figure's frame, its part, inked or not, flat or not, skin or hair)
  const pieces: (SkinPiece & { tint?: Tint['tint']; head?: boolean; hair?: boolean; badge?: boolean })[] = []
  let face = -1
  // (item 1729: their body's and head's shapes, for their sleeves to keep out of)
  const shapes: THREE.BufferGeometry[] = []
  s.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh || Array.isArray(m.material)) return
    const part = partOf(m)
    if (part === 'drop' || (part === 'fan' && !holds.includes('fan'))) return
    if (m.name === 'BossFace') face = pieces.length
    pieces.push({ geo: bakeable(m.geometry, new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)), bone: BONES.indexOf(part),
      inked: !UNINKED.test(m.name), flat: !!m.userData.flat, shadowless: HEAD.test(m.name), decal: m.name === 'BossFace', tint: m.userData.tint, head: HEAD.test(m.name), hair: /^BossHair/.test(m.name), sleeve: /^BossArm[LR]$/.test(m.name), badge: v === 'courier' && m.name === 'BossCapPatch' })
    if (m.name === 'BossBody' || m.name === 'BossHead') shapes.push(pieces[pieces.length - 1].geo)
  })
  // (the hands a cartoon's, item 1060)
  growParts(pieces, [BONES.indexOf('handL'), BONES.indexOf('handR')], HAND_BIG)
  // (what's held is plain colours: its UVs on the atlas's white patch (they ran over the whole atlas, a little picture of it on the clipboard's
  // list: the owner's, 2026-11-10, a strange pattern on it))
  const [wu, wv] = (mat.userData.whiteUv as [number, number] | undefined) ?? [0, 0]
  for (const h of heldPieces()) {
    if (!holds.includes(h.part)) { h.geo.dispose(); continue }
    const uv = h.geo.attributes.uv as THREE.BufferAttribute | undefined
    if (uv) { for (let i = 0; i < uv.count; i++) uv.setXY(i, wu, wv); uv.needsUpdate = true }
    pieces.push({ geo: h.geo, bone: BONES.indexOf(h.part), inked: h.inked })
  }
  // (item 1951, the owner's 「客人、老闆、員工，都會有傳訊息、打電話的時候」: their phone, everybody's (./phoneLook), held as everybody holds it (./phoneHold), and the finger for its screen; the
  // glass itself, lit of itself, is each one's own (./crewPhone))
  const mine = (geo: THREE.BufferGeometry, colour: string, m: THREE.Matrix4, part: Part, inked?: boolean, tint?: Tint['tint']) => {
    const out = bakeable(geo, m)
    geo.dispose()
    colourVertices(out, new THREE.Color(colour))
    const uv = out.attributes.uv as THREE.BufferAttribute
    for (let i = 0; i < uv.count; i++) uv.setXY(i, wu, wv)
    pieces.push({ geo: out, bone: BONES.indexOf(part), inked, tint })
  }
  for (const p of phonePieces()) {
    if (p.pic === 4) p.geo.dispose()
    else mine(p.geo, p.colour, new THREE.Matrix4().makeTranslation(REST.R).multiply(PHONE_IN_HAND), 'phone', p.inked, p.pic === 5 ? 'case' : undefined)
  }
  mine(phoneFinger(), '#ffffff', new THREE.Matrix4().makeTranslation(REST.L), 'point', true, 'skin')
  // (the parts' groups, each at the place it's moved about: a hand at where it hangs, the eyes at their middle (to close), the rest at the
  // figure's)
  const root = new THREE.Group()
  root.name = 'body'
  const bones: THREE.Object3D[] = [root]
  for (const name of BONES.slice(1)) {
    // (the sleeves' parts made on the waist once it's placed, below)
    if (name === 'armL' || name === 'armR' || name === 'head' || name === 'armLCuff' || name === 'armRCuff') { bones.push(root); continue }
    const g = new THREE.Group()
    g.name = name
    if (name === 'handL') g.position.copy(REST.L)
    else if (name === 'handR') g.position.copy(REST.R)
    else if (name === 'eyes') {
      const bb = new THREE.Box3()
      for (const p of pieces) if (p.bone === BONES.indexOf('eyes')) { p.geo.computeBoundingBox(); bb.union(p.geo.boundingBox!) }
      if (!bb.isEmpty()) bb.getCenter(g.position)
    }
    ;(name === 'phone' ? bones[BONES.indexOf('handR')] : name === 'point' ? bones[BONES.indexOf('handL')] : root).add(g)
    bones.push(g)
  }
  // (where the skin and hair fall in the one mesh, by the order its pieces go in)
  const tints: Tint[] = []
  let start = 0, badge: Badge | null = null
  for (const p of pieces) {
    const n = p.geo.attributes.position.count
    if (p.badge) badge = badgeAt(p.geo, start)
    if (p.tint) tints.push({ start, count: n, tint: p.tint, ...(p.head ? { head: true } : {}) })
    start += n
  }
  // (item 1129: the waist's bone where they bend, the eyes and the glasses on it with the head; the body's pieces from below the band the
  // body's, above it the waist's, between the two blended (at rest the same place: nothing moves till they stoop))
  {
    const waist = bones[BONES.indexOf('waist')]
    let lo = Infinity, hi = -Infinity
    for (const p of pieces) if (p.bone === 0) { p.geo.computeBoundingBox(); lo = Math.min(lo, p.geo.boundingBox!.min.y); hi = Math.max(hi, p.geo.boundingBox!.max.y) }
    const wy = lo + STOOP_AT * (hi - lo), band = STOOP_BAND * (hi - lo)
    waist.position.set(0, wy, 0)
    // (item 1407: for the cloth tucked in there, to go with it as they stoop)
    waist.userData.band = band
    // (item 1827: the head on it, turned, nodded and tipped about its own place, the eyes and the glasses with it)
    const head = new THREE.Group(), wb = BONES.indexOf('waist'), hb = BONES.indexOf('head')
    head.name = 'head'
    head.position.set(0, HEAD_PIVOT - wy, 0)
    head.userData.at = head.position.y
    head.rotation.order = 'YXZ'
    waist.add(head)
    bones[hb] = head
    for (const n of ['eyes', 'glasses'] as const) { const g = bones[BONES.indexOf(n)]; g.position.y -= HEAD_PIVOT; head.add(g) }
    for (const p of pieces) if (p.bone === 0) { if (p.head) p.bone = hb; else p.blend = { bone: wb, w: (_x, y) => smooth01((y - (wy - band)) / (2 * band)) } }
    // (item 1924: a woman's long hair, from her chin down, more and more her chest's: her head turned or nodded, it's drawn over her shoulder, not
    // swung round through it)
    for (const p of pieces) if (p.hair && p.bone === hb) p.blend = { bone: wb, w: (_x, y) => smooth01((HAIR_LIES - y) / HAIR_LONG) }
    // (item 1729, the owner's 「其他角色也跟老闆一樣長出肩膀」: their sleeves, the owner's (scene/people/sleeves), on the waist (stooping, they
    // go over with it), turned toward their hands (on the body, resting where they hang); each one's top ring the waist's, as the body's
    // there, so the shoulder's line stays whole)
    const arms = addSleeves(waist, bodyRound(shapes.map((g) => g.attributes.position), 0.02, -wy), { name: (k) => `arm${k}`, hand: (k) => `hand${k}`,
      rest: (k) => (k === 'L' ? REST.L : REST.R).toArray(), from: [0, wy, 0] })
    bones[BONES.indexOf('armL')] = arms[0]
    bones[BONES.indexOf('armR')] = arms[1]
    bones[BONES.indexOf('armLCuff')] = arms[0].children[0]
    bones[BONES.indexOf('armRCuff')] = arms[1].children[0]
    for (const p of pieces) for (const [n, s] of [['armL', -1], ['armR', 1]] as const) if (p.bone === BONES.indexOf(n)) {
      p.arm = s
      p.blend = { bone: wb, w: sleeveShare(s) }
      p.cuff = { bone: BONES.indexOf(`${n}Cuff`), w: sleeveCuff(p.geo.attributes.position, s) }
    }
  }
  const { mesh } = rigidFigure(root, pieces, mat, bones, 0.006)
  markFace(mesh, faceRange(pieces, face))
  for (const p of pieces) p.geo.dispose()
  mesh.castShadow = true
  mesh.receiveShadow = true
  if (tints.length) mesh.userData.tints = tints
  if (badge) mesh.userData.badge = badge
  // (the shop's uchiwa on the fan's node: its own mesh, drawn only while it's in hand)
  if (holds.includes('fan')) { const f = bones[BONES.indexOf('fan')]; f.add(uchiwaInHand(fan)); f.visible = false }
  return { root }
}

/**
 * Someone working in the shop at their place: a cook at the fire (fanning the coals now and then), a server holding a tray out on both
 * hands, the cashier with their hands together, the stock keeper with his clipboard; `moving` (or `walking` on their parent's userData,
 * set as it goes, item 374): walking somewhere (a server carrying a
 * plate, the stock keeper a case). Faces +z, stands on y 0.
 */
// (drawn again only when its own props change: the staff stand in parents that redraw several times a second, and they move by their own frames)
/** when one of the staff last said they were swamped, or worn out (performance.now): one at a time, not a chorus as the shop gets busy (item
 * 381); and each one's own last word of it */
const MOOD_SAID = { busy: -1e9, tired: -1e9, by: new Map<string, number>() }
/** (ms) how long one of the staff not drawn is still where they were last (game/world/shopState's CREW_SPOTS) */
const SPOT_STALE = 500
/** (item 1691) how one's holding themselves squeezing past, this frame (passHoldOf: one figure at a time) */
const PASS_HOLD_NOW = newPassHold()
// (item 1551) who's watching one of the staff and what they're at, as game/staff/doze weighs it: one of each, filled in for each figure in turn
const WATCH: Watch = { boss: Infinity, mate: Infinity, cam: Infinity }
const DOZE_IN: DozeIn = { now: 0, dt: 0, tired: false, can: false, still: false, late: false, watch: WATCH, wake: null }
/** (item 1551) how far a nap bends them at the waist (radians, the head at its lowest), and back as they start awake: the figure has no neck
 * of its own, the big head goes down with the shoulders */
const DOZE_BEND = 0.2, STARTLE_BACK = -0.12
/** (item 1613) a colleague's hand shaking them by the shoulder (game/staff/dozeNudge's shakeAt): how far it's pushed to and fro (m, the
 * world's) and how far that rocks the one shaken (radians to the side); their start awake, a little hop (their frame); the shoulder's
 * height on them (of how tall they are) and how far in from their middle toward the one at it (m) */
const SHAKE_PUSH = 0.045, SHAKE_ROCK = 0.14, STARTLE_HOP = 0.03, SHOULDER = { up: 0.5, in: 0.16 }
/** (item 1707) a clap of thunder right over the shop (scene/effects/lightning's THUNDER_JOLT): each of the staff a moment after it's heard
 * (their own start, s; item 1827: another's first at each clap, as only the first few have the whole of it, moodStage), a hop (JOLT_HOP up,
 * over JOLT_S), jolted back, the face wide a while (JOLT_FACE s) */
const JOLT_REACT = [0.08, 0.24] as const, JOLT_HOP = 0.035, JOLT_S = 0.32, JOLT_BACK = 0.09, JOLT_FACE = 0.9
const SHOULDER_AT = new THREE.Vector3()
/** (item 1613) where the hand of one shaking a colleague awake goes (the world's): on the near shoulder of them, pushed across them and
 * back (a little in and out with it); none when they aren't shaking anyone, nor in the shake's last moment (the hand back as the reach
 * eases off) */
function shakeHand(id: string): THREE.Vector3 | undefined {
  const n = nudgeBy(id)
  if (!n || n.phase !== 'shake') return undefined
  const ts = NUDGE_CLOCK.t - n.at
  const to = DOZE_SEEN.get(n.to), me = DOZE_SEEN.get(id)
  if (ts > SHAKE_S - 0.2 || !to || !me) return undefined
  const dx = me.x - to.x, dz = me.z - to.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d
  const push = shakeAt(ts).push * SHAKE_PUSH, inK = SHOULDER.in - Math.abs(push) * 0.4
  return SHOULDER_AT.set(to.x + ux * inK - uz * push, to.y + to.tall * SHOULDER.up, to.z + uz * inK + ux * push)
}
/** (item 1613, in development: `__dozeNow(id)` nods one of the staff off at once (worn out, on duty and in the room: else they come to
 * the next moment), for the checks) */
const DOZE_NOW = new Set<string>()
if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __dozeNow: (id: string) => { DOZE_NOW.add(id) } })
/** (item 1551) drawn in the room: it and every group it's in shown. The third cook and the second have a second figure each (GuestBar3D's
 * plater-walker and helper), kept hidden at a stand while the one at their board is drawn and the other way round: the hidden one, stood
 * still, would nod off unseen and stop the work of the one seen (their pace is by id), under its gloom (_doze1550d: the third cook frozen at
 * his bay, the Zz on the copy behind the wall) */
function shownInRoom(o: THREE.Object3D) {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return false
  return true
}
/** (item 1914) how long a complaint heard, or a telling-off, weighs on them (ms) */
const NERVE_HEARD_MS = 9000
/** (in development, `__crewFeel`: each one's mood as last reckoned, for the checks) */
const CREW_FEEL = new Map<string, unknown>()
/** (item 1087, the owner's 「臉要有點黑」) what a worn-out head's skin is mixed toward, and how far at most (over the brow, about a third of
 * that at the chin): a cool dark blue-violet, a manga's shadow over the face (taken down by a share, warm skin only went a tan) */
const GLOOM: Gloom = { c: new THREE.Color(0.1, 0.1, 0.22), most: 0.7, low: 0.35 }
/** (item 1827) what's come over one of them this frame, what they've free to act it out with, and what it's reckoned from (scratch: one figure at a
 * time); how tall they stand in their own frame, for its hops */
const CUE = noCue(), ACT_ROOM = newRoom(), CUE_IN: Parameters<typeof crewCue>[0] = { emote: 'none', feel: null, jolted: false, told: -1, kind: undefined, flurry: 1e9, raged: 1e9 }, ACT_TALL = 0.97
/** (scratch for each frame: where a figure is, its hand held out, the fan off its hand; none made anew each frame, item 374) */
const AT_NOW = new THREE.Vector3(), HAND_OUT = new THREE.Vector3(), FAN_OFF = new THREE.Vector3(0, 0.03, 0.02)
/** (item 1133) turned round to what they look at (STAFF_GAZE): as far as LOOK_MOST either way of how they stand, eased at LOOK_RATE (a
 * second's share); where it is, in their own frame */
const LOOK_MOST = 0.9, LOOK_RATE = 5, LOOK_V = new THREE.Vector3()
/** (item 1654) as far round as one sat at the till turns to look, their hands left resting on its counter (round in the seat, not as far as stood) */
const LOOK_SAT = 0.45
/** (item 1800) up at something high (the TV over the way in): leant back at the waist to it, they've no neck, this far at most; the turn round to
 * it and the lean eased at this (a second's share), slower than round to someone who's come in: nothing's calling them. Work come, they're back
 * at LOOK_RATE */
const LOOK_BACK = 0.24, TV_RATE = 2.6
/** (item 1959) stood with nothing to do, round to something behind them no quicker than this (radians a second), a few small steps of it on the spot while there's more than `far` of the way to go:
 * spun on their heels at the rate above */
const ROUND = { most: 3.4, far: 0.35, over: 0.5, rise: 0.02, rock: 0.05 }
/** (item 1701) the busy one's hand lifted, a pat's hand and where it goes, scratch */
const HAND_UP_V = new THREE.Vector3(), PAT_V = new THREE.Vector3(), PAT_T = { x: 0, y: 0, z: 0 }
/** (item 2026) bowing at the door, over their boxes' note: `t` through it */
const BOWS: Said = { id: 'bow', t: 0 }
/** (item 1694) a hand drawn in before them, told off (game/staff/scold's HANG_HANDS) */
const HANG_AT_V = new THREE.Vector3()
if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __crewFeel: CREW_FEEL })
export const StaffFigure = memo(StaffFigureImpl)
/** (item 804) a fading figure's mesh given its own look back (StaffFigureImpl's fade: the map's forEach, made once) */
const putBackLook = (mat: THREE.Material | THREE.Material[], m: THREE.Mesh) => { m.material = mat }
/** (item 804) the word of theirs that's up (STAFF_TALK's first for them), by index: a test made for it every frame for each of them before */
function talkOf(id: string) {
  for (let i = 0; i < STAFF_TALK.length; i++) if (STAFF_TALK[i].id === id) return STAFF_TALK[i]
  return undefined
}
/** (item 1245) what one of those upstairs is doing (DormRoom's residents), said by the hint over them, [zh, ja, en]; item 1960: each thing they do there, over the hired as
 * well (what a click opens after it) */
export const HOME_HINT: Record<DormDoing, readonly [string, string, string]> = {
  watch: ['在看電視', 'テレビを見ている', 'Watching TV'],
  handheld: ['在玩掌機', '携帯ゲーム中', 'On their handheld'],
  table: ['在喝茶', 'お茶を飲んでいる', 'Having tea'],
  tea: ['在喝茶', 'お茶を飲んでいる', 'Having tea'],
  book: ['在看書', '読書中', 'Reading'],
  manga: ['在看漫畫', '漫画を読んでいる', 'Reading a comic'],
  phone: ['在滑手機', 'スマホを見ている', 'On their phone'],
  call: ['在講電話', '電話中', 'On a call'],
  diary: ['在寫日記', '日記を書いている', 'Writing their diary'],
  stretch: ['在做伸展', 'ストレッチ中', 'Stretching'],
  vacuum: ['在吸地板', '掃除機をかけている', 'Vacuuming'],
  wipe: ['在擦桌子', 'ちゃぶ台を拭いている', 'Wiping the table'],
  fold: ['在摺衣服', '洗濯物をたたんでいる', 'Folding the washing'],
  towels: ['在晾毛巾', 'タオルを干している', 'Hanging up towels'],
  // (item 2015: out on the balcony)
  air: ['在曬衣服', '洗濯物を干している', 'Hanging out the washing'],
  bringIn: ['在收衣服', '洗濯物を取り込んでいる', 'Taking in the washing'],
  breeze: ['在陽台吹風', 'ベランダで涼んでいる', 'Out for some air'],
  // (item 2031: at the room's own things)
  boil: ['在燒開水', 'お湯を沸かしている', 'Putting the kettle on'],
  lampOn: ['去開燈', '電気をつける', 'Getting the light'],
  lampLow: ['去拉小夜燈', '豆電球にする', 'Turning the light down'],
  shut: ['在關窗', '窓を閉めている', 'Shutting the window'],
  openUp: ['在開窗透氣', '窓を開けて換気中', 'Letting some air in'],
  mop: ['在擦榻榻米', '畳を拭いている', 'Drying the mat'],
  brew: ['在泡茶', 'お茶をいれている', 'Making tea'],
  refill: ['在補零食', 'お菓子を足している', 'Filling the snack basket'],
  missed: ['在找自己的布丁', '自分のプリンを探している', 'Looking for their pudding'],
  water: ['在澆花', '水やり中', 'Watering the plant'],
  rubbish: ['在倒垃圾', 'ごみを出している', 'Taking out the rubbish'],
  radio: ['在轉收音機', 'ラジオをつけている', 'At the radio'],
  rinse: ['在洗杯子', '湯のみを洗っている', 'Washing the cups'],
  tapOff: ['去關水龍頭', '蛇口を閉めに行く', 'Turning off the tap'],
  unload: ['在拿洗好的衣服', '洗濯物を出している', 'Emptying the washer'],
  load: ['在放要洗的衣服', '洗濯物を入れている', 'Loading the washer'],
  runBath: ['去放洗澡水', 'お風呂をためる', 'Running the bath'],
  leaf: ['在看月曆', 'カレンダーを見ている', 'Checking the calendar'],
  snack: ['在吃零食', 'おやつ中', 'Having a snack'],
  pudding: ['在吃布丁', 'プリンを食べている', 'Having a pudding'],
  cup: ['在吃泡麵', 'カップ麺を食べている', 'Having cup noodles'],
  warm: ['在烤火取暖', '火にあたっている', 'Warming their hands'],
  own: ['在整理自己的架子', '自分の棚を見ている', 'At their own shelf'],
  hum: ['在聽收音機', 'ラジオを聴いている', 'Listening to the radio'],
  nap: ['在打盹', 'うたた寝中', 'Having a nap'],
  chat: ['在聊天', 'おしゃべり中', 'Chatting'],
  supper: ['在吃宵夜', '夜食中', 'Having a late bite'],
  game: ['在打電動', 'ゲーム中', 'At the game console'],
  practice: ['一個人在練電動', '一人でゲームの特訓中', 'Practising at the console'],
  // (item 1960: what they're seen at by how it stands between them)
  flirt: ['在打情罵俏', 'じゃれ合い中', 'Teasing each other'],
  near: ['兩個人坐得好近', 'いい雰囲気', 'Sitting rather close'],
  sweet: ['正甜蜜', 'いちゃいちゃ中', 'Sweet on each other'],
  row: ['在吵架', '口げんか中', 'Having words'],
  huff: ['在冷戰', '口をきいていない', 'Not speaking'],
  amends: ['在和好', '仲直り中', 'Making it up'],
  vie: ['在搶著獻殷勤', '取り合い中', 'Vying for attention'],
  showdown: ['在攤牌', '修羅場', 'Having it out'],
  mediate: ['老闆在勸架', '店長が仲裁中', 'Being talked round by the boss'],
  idle: ['在休息', 'ひと休み中', 'Taking it easy'],
  up: ['上樓休息', '二階で休む', 'Going up to rest'],
  down: ['下樓準備上班', '出勤の支度', 'Going down to work'],
  bed: ['準備睡覺', 'もう寝る', 'Off to bed'],
  woke: ['剛起床', '起きたところ', 'Just up'],
  // (item 1244: their turn in the bath upstairs)
  bath: ['去洗澡', 'お風呂へ', 'Off to the bath'],
  soak: ['泡澡中', '湯船につかっている', 'Soaking in the bath'],
}
/** one of the shop's own off duty (not of the hired: nothing for a click to open): just that, and what they're doing if they're up there */
const OFF_WORD = ['下班了', '退勤後', 'Off duty'] as const
const offHint = (doing: DormDoing | null, k: 0 | 1 | 2) => (!doing ? OFF_WORD[k] : doing === 'down' || doing === 'woke' ? HOME_HINT[doing][k] : `${OFF_WORD[k]}${k === 2 ? ' · ' : '・'}${HOME_HINT[doing][k]}`)
function StaffFigureImpl({ id, role, look: who, moving = false, seated = false, face: faceAsked, playing = false, offDuty = false, tray = false, lent = false, asleep = false, upstairs = null, yukata = false, acting, board = false, swaps = false, courier }: { id: string; role: Role; look: StaffLook; moving?: boolean
  /** (item 1977) none of the shop's: a supplier's driver, in his firm's colour. Nothing of the staff's comes over him (their moods, their naps, their phone): whoever moves him says what he's at */
  courier?: Courier
  /** (item 1828) the acting over their pose, frame by frame, in place of their job's (the motion editor's, on its stage) */
  acting?: () => Acting | null
  /** (item 1829) the third cook's out from his place: what he cuts at the board before the fryer is of his own mesh (boardFood; where: their parent's `board`) */
  board?: boolean
  /** (item 1843) one of several they're drawn by in the shop, one of them shown at a time (a cook's own at his place, the ones he goes out on a round as): what's
   * drawn goes from one to the next with nothing jumping (figureCarry) */
  swaps?: boolean
  /** (item 1244) out of the bath upstairs, in a yukata (their own face; the room upstairs loads the models: YUKATA_URLS) */
  yukata?: boolean
  /** a face to make, whatever they're doing (the character viewer's buttons) */
  face?: CrewFace
  /** sat (the cashier on the till's chair): leaning in a little, the hands up on the counter in front, now and then tapping at the keys;
   * a number, sat at a counter that far up (their frame: item 696, the owner's companion on a bar stool, her hands round a cup of tea on
   * the low bar), no keys tapped */
  seated?: boolean | number
  /** at their handheld game whatever their idle says (upstairs on their cushion, items 612, 613: shops/grill/DormRoom), as one slacking is */
  playing?: boolean
  /** off duty (upstairs in the dorm, sat with the owner after hours): nothing of the shop's in their hands, no tray, no clipboard, no fan
   * (item 797, the owner's 「下班身上還有餐盤」: a server upstairs at the table still held the shop's round tray out before her) */
  offDuty?: boolean
  /** (item 845) the floor's round tray in their hands as a server's is, whatever their role: the second cook out carrying for the floor */
  tray?: boolean
  /** (item 2029) a part-timer on the stock keeper's round (guestbar/partStock): their hands as his are, no tray in them, what he carries carried so */
  lent?: boolean
  /** (item 1043, the owner's 「睡覺時不該這樣顯示」 over one asleep in the dorm named 「下班了・點一下：慰勞或陪伴」) asleep (DormRoom, under their
   * quilt): named asleep as the pointer's over them, nothing to be done with them (a click opens no popover: they're not woken for it) */
  asleep?: boolean
  /** (item 1245) what they're doing upstairs (DormRoom), said by the hint over one of the shop's own */
  upstairs?: DormDoing | null }) {
  const own = featuresOf(id, who)
  /** (a server's, a part-timer's (item 2029), or one carrying for the floor) the round tray before them */
  const onFloor = role === 'server' || role === 'part', trays = (onFloor && !lent) || tray, stocks = role === 'stock' || lent
  const h = own.h
  const seed = h % 997
  // (sat at all: the till's chair (true) or a counter that far up (a number))
  const sat = seated === true || typeof seated === 'number'
  const cook = role === 'chef' || role === 'sous'
  const isCourier = !!courier, courierCloth = courier?.cloth, courierMark = courier?.mark ?? 0
  const work = isCourier ? 'server' : variantOf(role, who.female)
  const v: Variant = isCourier ? 'courier' : yukata ? (who.female ? 'yukataF' : 'yukata') : work
  const builtAs = yukata ? `${v}:${work}` : v
  const gltf = useGLTF(url(v)) as unknown as { scene: THREE.Group }
  const fan = useGLTF(UCHIWA_URL) as unknown as { scene: THREE.Group }
  const fig = useMemo(() => {
    if (!made.has(builtAs)) made.set(builtAs, build(gltf.scene, v, fan.scene, work))
    if (board && !made.has(builtAs + ON_BOARD)) made.set(builtAs + ON_BOARD, { root: moreParts(made.get(builtAs)!.root, boardFood(), boardPart, 0.3) as THREE.Group })
    const base = made.get(board ? builtAs + ON_BOARD : builtAs)!
    // (a copy whose one mesh is bound to the copy's own parts)
    const root = cloneFigure(base.root) as THREE.Group
    const glasses = own.glasses
    const get = (n: string) => root.getObjectByName(n) ?? null
    // (what they don't have scaled to nothing: their part of the one mesh drawn as nothing)
    get('glasses')?.scale.setScalar(glasses ? 1 : 0)
    get('tray')?.scale.setScalar(trays ? 1 : 0)
    get('clip')?.scale.setScalar(0)
    get('roll')?.scale.setScalar(0)
    get('tissue')?.scale.setScalar(0)
    get('knife')?.scale.setScalar(0)
    get('sticks')?.scale.setScalar(0)
    get('phone')?.scale.setScalar(0)
    get('point')?.scale.setScalar(0)
    // (what's on the board: each put where it is by its matrix, whatever the body does over it (as the round tray is))
    const bits = board ? Array.from({ length: PREP_PIECES }, (_, i) => get(boardPart(i))!) : null
    bits?.forEach((b) => { b.scale.setScalar(0); b.updateMatrix(); b.matrixAutoUpdate = false })
    return { root, bits, body: root, handL: get('handL'), handR: get('handR'), fan: get('fan'), eyes: get('eyes'), clip: get('clip'), tray: get('tray'), waist: get('waist'), head: get('head'),
      roll: get('roll'), tissue: get('tissue'), knife: get('knife'), sticks: get('sticks'), phone: get('phone'), point: get('point') }
  }, [gltf, fan, v, builtAs, work, own.glasses, trays, board])
  // (their skeleton's picture let go as they go)
  useEffect(() => () => releaseFigure(fig.root), [fig])
  // (their own skin and hair: colours over the variant's shape, in a colour attribute of their own, the shape's other attributes shared.
  // Made as they're shown and undone as they go: the shared shape put back on their meshes, only their own colours let go. They were made
  // with the figure and let go in an effect, and the effect's let-go ran once before they were ever drawn (React's strict checks unmount
  // and mount again): it took the shared shape off the meshes still drawn, and they drew nothing but their ink, black (the owner saw it))
  useLayoutEffect(() => {
    // (their own, as their picture has them: data/crewLook (a hash past 2^31 once picked no hair colour, the model's own brown kept))
    const skin = new THREE.Color(own.skin)
    const hair = new THREE.Color(own.hair), light = lit(own.hair, SHEEN), lock = new THREE.Color()
    // (the nose their skin, a little rosy)
    const nose = skin.clone().multiply(new THREE.Color('#ffd2c4'))
    // (item 1951: their phone's case)
    const shell = new THREE.Color(PHONE_CASES[(h >> 4) % PHONE_CASES.length])
    // (item 1977: a driver's clothes, his firm's colour over the pale cloth they're painted)
    const cloth = courierCloth ? new THREE.Color(courierCloth) : null
    // (their face their own too: its UVs, slid from one expression to the next (scene/faceSheet))
    faceTint.current = []
    wash.current = newWash()
    const undo = ownShape(fig.root, (m, col) => {
      const tints = m.userData.tints as Tint[] | undefined
      if (!tints) return false
      for (const t of tints) {
        // (their hair's by how much of its light is there: hairSheen's share, what the shape's own colours are)
        if (t.tint === 'hair') for (let i = t.start; i < t.start + t.count; i++) { lock.lerpColors(hair, light, col.getX(i)); col.setXYZ(i, lock.r, lock.g, lock.b) }
        const c = t.tint === 'skin' ? skin : t.tint === 'nose' ? nose : t.tint === 'case' ? shell : t.tint === 'cloth' ? cloth : null
        if (c) for (let i = t.start; i < t.start + t.count; i++) col.setXYZ(i, c.r, c.g, c.b)
      }
      // (the head's skin and nose kept with their colours, to shade as they're worn out (item 1087): all of it, the face patch being the
      // head's front (alone, its edge would show), each point's share by its height, most from the brow up, a third at the chin, a manga's
      // どよーん coming down from the top)
      const head = tints.filter((t) => t.head && t.tint !== 'hair')
      const pos = m.geometry.attributes.position as THREE.BufferAttribute
      let lo = Infinity, hi = -Infinity
      for (const t of head) for (let i = t.start; i < t.start + t.count; i++) { const y = pos.getY(i); lo = Math.min(lo, y); hi = Math.max(hi, y) }
      for (const t of head) faceTint.current.push({ col, start: t.start, count: t.count, base: t.tint === 'nose' ? nose : skin, h: heightsOn(pos, t.start, t.count, lo, hi), lit: litFrom(pos, t.start, t.count, lo, hi) })
      return true
    })
    wearBadge(fig.root, courierMark)
    return undo
  }, [fig, own.skin, own.hair, h, courierCloth, courierMark])
  // (their name tag's words (App keeps who's who); their role alone before it's known)
  const nameTag = useMemo(() => () => SPEAKERS.get(id) ?? ROLE_TAG[role], [id, role])
  /** (what a click on them does, in the page's language (item 348); one of the hired off duty (out of the door, up the stair, or not on
   * today: App's popover gives after work's things then, items 770, 796), not praise or a push (item 1015, the owner's 「下班時間，hover
   * 移過去不該出現這個」)) */
  const staffHint = useMemo(() => () => {
    const l = document.documentElement.lang
    if (asleep) return l.startsWith('ja') ? 'ぐっすり眠っている' : l.startsWith('en') ? 'Fast asleep' : '睡著了'
    // (item 1551: nodding off at their post: a click wakes them)
    if (dozing(id)) return l.startsWith('ja') ? 'うとうと中・クリック：起こす' : l.startsWith('en') ? 'Dozing · Click: wake them' : '打瞌睡中・點一下：叫醒'
    // (item 1026: those walking in to work not taken as off, their hint the working one from the door)
    const off = offDuty || (CREW_BONDS.has(id) && ((!ON_DUTY.in.has(id) && !ON_DUTY.coming.has(id)) || ON_DUTY.out.has(id)))
    // (item 1164: one not of the hired (the shop's own second cook upstairs when nobody lives in, its own server when none's hired): nothing
    // for a click to open (App's popover is the hired's), so nothing promised; off, said so)
    const hired = CREW_BONDS.has(id)
    // (item 1245, the owner's 「這樣顯示很怪」 over the second cook upstairs, 二廚／下班了: what they're doing said, the television, their game,
    // their tea, on the stair)
    const k = l.startsWith('ja') ? 1 : l.startsWith('en') ? 2 : 0
    if (off && !hired) return offHint(upstairs, k)
    if (!hired) return ''
    // (item 1975: out on their break in the middle of the shift, not done for the day)
    if (off && onBreak(id)) return l.startsWith('ja') ? '休憩中' : l.startsWith('en') ? 'On their break' : '休息中'
    // (item 1960: upstairs, what they're at said in place of just off duty)
    // (item 1960: at odds with somebody up there: the owner's to sit them down)
    if ((upstairs === 'row' || upstairs === 'huff') && mayTalkOver(TIES_NOW.ties, id, SHOP.day)) { const w = HOME_HINT[upstairs][k]; return k === 1 ? `${w}・クリック：仲裁する` : k === 2 ? `${w} · Click: talk them round` : `${w}・點一下：勸架` }
    if (off) { const w = upstairs ? HOME_HINT[upstairs][k] : OFF_WORD[k]; return k === 1 ? `${w}・クリック：ねぎらう・付き合う` : k === 2 ? `${w} · Click: thank them or keep them company` : `${w}・點一下：慰勞或陪伴` }
    return l.startsWith('ja') ? 'クリック：褒める・急かす' : l.startsWith('en') ? 'Click: praise or hurry them' : '點一下：稱讚或催促'
  }, [id, offDuty, asleep, upstairs])
  // (their face (setExpression): what they're doing says it; a squash and stretch as it changes, or as they start to say something)
  const faceWas = useRef<{ face: CrewFace; at: number; said: number; saidAt: number; carry: boolean; wipe: boolean; hop?: number; rest?: boolean }>({ face: 'idle', at: -1e9, said: 0, saidAt: -1e9, carry: false, wipe: false })
  // (a cook fans the fire only now and then: a spell of it, the fan in hand, then put down; each to their own times. Kept by the frame,
  // not in their state (item 374: the figure was drawn again each time a cook took the fan up or put it down))
  const fanning = useRef(false)
  const clock = useRef(0)
  const outer = useRef<THREE.Group>(null)
  useEffect(() => (swaps ? joinFigures(id, fig.root, () => outer.current?.parent ?? null) : undefined), [swaps, id, fig])
  /** (item 1764, the owner's 「下雨天人在外面應該要撐傘」) the stock keeper out to the bins at the front in the rain: the shop's umbrella over his
   * shoulder from the door out and back (scene/people/heldUmbrella, by where he is and the rain), on his waist (it goes over with him as he
   * stoops), the waist's own place in his figure as it rests; his hands to see whether one's up over his head; faded with him (his walk home along the front at closing) */
  const brolly = useMemo<Carrier | null>(() => {
    if (role !== 'stock' || isCourier) return null
    const hands = [fig.handL, fig.handR] as const, at = fig.waist?.position
    // (his fade: on the group round his outer one (fig.root's in that, drawn as its child))
    return { on: () => fig.waist, base: [at?.x ?? 0, at?.y ?? 0, at?.z ?? 0], hands: () => hands,
      fade: () => (fig.root.parent?.parent?.userData as { fade?: number } | undefined)?.fade ?? 1 }
  }, [role, fig, isCourier])
  /** (item 1555) how much of squeezing past they can take now, eased: turned and the hands in, leant, drawn in */
  const passGate = useRef(new Float32Array(4))
  const last = useRef<THREE.Vector3 | null>(null)
  const pace = useRef(0)
  /** (item 1133) how far they're turned round to what they look at (STAFF_GAZE), eased; (item 1800) and leant back up at it */
  const lookK = useRef(0), lookBack = useRef(0)
  /** (item 1829) how far their hands are free (0..1), eased: their slow turn from side to side as they stand */
  const freeK = useRef(0)
  /** (item 1701) the head and shoulders turned (at the waist) to whoever they lift a hand to, busy */
  const headLook = useRef(0)
  // (their footfalls' puffs of dust (scene/DustPuffs), and how tall they stand in the world, measured once)
  const steps = useRef(newSteps())
  const tall = useRef(0)
  const faded = useRef<{ was: Map<THREE.Mesh, THREE.Material | THREE.Material[]>; mats: THREE.Material[] } | null>(null)
  const inks = useRef<THREE.Mesh[]>([])
  useEffect(() => () => { if (faded.current) { for (const [m, mat] of faded.current.was) m.material = mat; for (const c of faded.current.mats) c.dispose(); faded.current = null } }, [fig])
  useEffect(() => { fig.fan?.scale.setScalar(0) }, [fig])
  // (their handheld game, put away till they slack (in the scene from the first, hidden: its program made with the rest at loading))
  const handheld = useMemo(() => {
    const m = new THREE.Mesh(HANDHELD_GEO, HANDHELD_MAT)
    m.name = 'handheld'
    m.position.copy(HANDHELD_AT)
    m.rotation.x = HANDHELD_TIP
    m.visible = false
    m.castShadow = false
    m.raycast = () => {}
    return m
  }, [])
  useEffect(() => { fig.root.add(handheld); return () => { fig.root.remove(handheld) } }, [fig, handheld])
  /** (item 1951) their phone, away till they've nothing to do (./crewPhone): its glass on it in their hand, in the scene from the first as the game is */
  const cell = useMemo(newCrewPhoneAt, [])
  useEffect(() => { fig.phone?.add(cell.glass); return () => { cell.glass.removeFromParent() } }, [fig, cell])
  useEffect(() => () => { (cell.glass.material as THREE.Material).dispose() }, [cell])
  // (and a broom, put away till they sweep up broken glass (in the scene from the first, hidden, as the game is))
  // (a hand broom and a dustpan (the owner's, 2026-11-12: whoever sweeps stoops over a little broom; the long one put their hands, on its
  // handle near the body, inside the round belly, and they looked to hang still at their sides))
  const bend = useRef(0)
  /** how far their hands are at a job's places (handsAt: eased there and back), and those places in their own frame, each to the hand on its side */
  const reachK = useRef(0)
  /** (item 689) how far through reaching out (or back) they are, in time: reachK is it eased */
  const reachLin = useRef(0)
  /** (item 1409) how much of their nod and their squash is left as they speak (the job's `tight`), eased */
  const giveK = useRef(1)
  /** (item 1392) their tray kept in the left hand at a job (the job's trayHeld), and on till the hands are back from it */
  const trayKept = useRef(false)
  /** (item 1133) the right hand alone out to something (job's reachR): how far through it in time, eased, and where it is in their own frame */
  const oneLin = useRef(0)
  const oneK = useRef(0)
  const oneAt = useRef(new THREE.Vector3())
  /** (item 676) how far each hand's drawn in (left, right), eased to what whoever moves them asks (job's tuckL / tuckR) */
  const tuckK = useRef([0, 0])
  /** (item 693) how far through drawing each hand in (or letting it out) they are, in time: tuckK is it eased */
  const tuckLin = useRef([0, 0])
  /** (item 675) how far their hands are out to hold what they carry (a tray, the clipboard, the cashier's together): eased (-1: not yet set) */
  const holdK = useRef(-1)
  /** (item 1211) how far their empty tray's turned up against them (0 flat, 1 hugged) */
  const hugK = useRef(0)
  const asideK = useRef(0)
  /** whether what they last held out was carried (a tray, the clipboard, what the chef brings back) or their hands just together (the cashier) */
  const heldAs = useRef(false)
  /** (item 689) where each hand was drawn last frame (their own frame), for how far it may go in this one */
  const handWas = useRef({ L: new THREE.Vector3(), R: new THREE.Vector3(), set: false })
  /** (item 1829) and a cook's two on their way from one thing to the next (game/staff/handWay) */
  const handWays = useRef({ L: newHandWay(), R: newHandWay() })
  /** (item 1407) how far their bar cloth's gone over from their waist to their hand as it's drawn (under 0: not drawn), and how long it's waited there for the hand */
  const clothAt = useRef({ k: -1, late: 0 })
  /** their face's life (game/faceLife, item 368), and which way they faced last frame (for the eyes to go first where they're turning) */
  const life = useRef<FaceLife | null>(null), faceT = useRef(0), gladAt = useRef(-1)
  const yawWas = useRef(0)
  const reachAt = useRef({ L: new THREE.Vector3(), R: new THREE.Vector3() })
  /** (item 1829) the same from where they stand, for the way back from there; how long that takes a cook (REACH_S, or longer from further out) */
  const reachFrom = useRef({ L: new THREE.Vector3(), R: new THREE.Vector3(), s: REACH_S })
  // (item 381, game/crewMood: how they feel, over their head (scene/crewEmote, made once their height's known), in their bearing (shoulders
  // down worn out, a spring in the step glad, leaning in pressed: eased in and out) and their step's own beat)
  const moodS = useRef<CrewMoodState | null>(null)
  // (item 1118: the last customer's complaint they've weighed (RUSH.at), and when they heard it (long ago: they didn't); their place among the
  // staff's let go as they go)
  const heard = useRef({ at: -1, t: -1e9 })
  // (item 1551: their nap at their post (game/staff/doze), its phase last frame (what they say as it changes), a click on them since the last
  // frame (it wakes them), how far their head's down (eased))
  const dozeS = useRef<DozeState | null>(null)
  const dozeWas = useRef<DozePhase>('awake')
  const clicked = useRef(false)
  const droopK = useRef(0)
  useEffect(() => () => { CREW_SPOTS.delete(id); STAFF_DOZE.delete(id); DOZE_SEEN.delete(id) }, [id])
  const emoteRef = useRef<Emote | null>(null)
  /** (item 1087, the owner's 「臉要有點黑」 for the worn out) their head's own colours (its skin's and nose's runs in their colour attribute,
   * each one's colour, and how high up the face each point is): shaded toward GLOOM as they're worn out, how far now; and what's on it as last
   * written (item 1827: the red, the blue of what they're acting out too) */
  const faceTint = useRef<HeadSkin[]>([])
  const gloomFace = useRef({ now: 0 })
  const wash = useRef(newWash())
  /** (item 1827) what they feel, acted out (scene/people/moodPose); or its face and its colour alone, sat for a picture of it */
  const actor = useRef<Actor | null>(null), faceOnly = useContext(FaceOnly)
  /** (item 1963) the floor going by under them where they stand, on the character viewer's stand */
  const tread = useContext(OnTread)
  const bearing = useRef({ slump: 0, bounce: 0, hurry: 0 })
  const stepPh = useRef(0)
  const emoteWas = useRef<CrewEmote>('none')
  const pressedWas = useRef(false)
  useEffect(() => () => {
    const e = emoteRef.current
    if (e) { e.g.removeFromParent(); OVERHEAD_MARKS.delete(e.main) }
    emoteRef.current = null
  }, [fig])
  // (item 1710: the long broom, the dustpan and the mop, in the scene from the first, hidden till they're used)
  const tools = useGLTF(CLEAN_URL) as unknown as { scene: THREE.Group }
  const broom = useMemo(() => toolMesh(tools.scene, 'LongBroom'), [tools])
  const pan = useMemo(() => toolMesh(tools.scene, 'LongPan'), [tools])
  const mop = useMemo(() => toolMesh(tools.scene, 'Mop'), [tools])
  useEffect(() => { fig.root.add(broom, pan, mop); return () => { fig.root.remove(broom, pan, mop) } }, [fig, broom, pan, mop])
  // (item 1407: a server's cloths, the bar's and the floor's, put away till they have one (in the scene from the first, hidden, as the broom is))
  const cloths = useMemo(() => (onFloor ? { table: makeCloth('table'), floor: makeCloth('floor') } : null), [onFloor])
  useEffect(() => {
    if (!cloths) return
    const { table, floor } = cloths
    fig.root.add(table.mesh, floor.mesh)
    return () => { fig.root.remove(table.mesh, floor.mesh); table.mesh.geometry.dispose(); floor.mesh.geometry.dispose() }
  }, [fig, cloths])
  /** (item 1829) what their motion comes to this frame */
  const actS = useRef<CrewActing | null>(null)
  // (item 2012: their arms short, the body after their hands (./bodyReach); what they have that hangs on them, and the hand that has it (0 handL, 1 handR, 2 both, -1 neither: on the
  // floor, on the board, the tray with what's on it, which GuestBar3D has where it is))
  const asPosed = useMemo(() => new THREE.Object3D(), [])
  const reaching = useMemo(() => newFigureReach(fig.body, [fig.handL, fig.handR], [fig.root.getObjectByName('armL'), fig.root.getObjectByName('armR')], [[() => fig.fan, 1], [() => fig.tray, -1], [() => fig.clip, 2],
    [() => fig.roll, 2], [() => fig.tissue, 2], [() => fig.knife, 0], [() => fig.sticks, 0], [() => broom, -1], [() => pan, -1], [() => mop, -1], [() => handheld, 2], [() => cloths?.floor.mesh, -1],
    [() => (clothAt.current.k > 0.5 ? cloths?.table.mesh : null), 1], ...(fig.bits ?? []).map((b) => [() => b, -1] as const)], [fig.head]), [fig, broom, pan, mop, handheld, cloths])
  useFrame((st, delta) => {
    // (item 1963: walking on the viewer's stand by the stand's own time: the game's stands still in developer mode with the shop open)
    const dt = tread?.dt || tick(delta)
    const t = (clock.current += dt)
    const o = outer.current
    if (!o) return
    undoReach(reaching)
    // (walking or not: by how far they've gone since the last frame. Item 1963: or the floor under them: on the stand they went nowhere, and stood there
    // with the walk on)
    const at = goneOver(o.getWorldPosition(AT_NOW), tread)
    // (item 1977: nor at the wheel of a truck, carried along by it)
    const step = last.current && !o.parent?.userData.riding ? Math.hypot(at.x - last.current.x, at.z - last.current.z) / Math.max(dt, 1e-3) : 0
    ;(last.current ??= new THREE.Vector3()).copy(at)
    pace.current += (Math.min(1, step / 0.6) - pace.current) * Math.min(1, dt * 8)
    const walk = pace.current
    // (how tall they stand: their body's own shape at rest, at the size they're drawn (item 596, the owner's 「符號變好大」: measured as the
    // scene's box round them, it took their skinned mesh's own box, worked out once from its first pose and gone stale, 2.9 to 4.4 for a
    // body 1.8 tall, and the emote over their head and the dust at their feet were sized by it, half again to twice too big))
    if (!tall.current) {
      const body = fig.root.children.find((c) => (c as THREE.SkinnedMesh).isSkinnedMesh) as THREE.SkinnedMesh | undefined
      const geo = body?.geometry
      if (geo) {
        if (!geo.boundingBox) geo.computeBoundingBox()
        tall.current = (geo.boundingBox!.max.y - geo.boundingBox!.min.y) * (fig.root.getWorldScale(EMOTE_SCALE).y || 1)
      }
    }
    // (on the character viewer's turntable off its own floor (item 1963), in its own little canvas: the room's puffs are the room's)
    // (item 1391: not up the stair behind the staff's door or down it, those who live upstairs: the room's floor's dust, not the stair's)
    const job0 = o.parent?.userData as { onStair?: boolean; stairDeep?: boolean; fade?: number; home?: { mark: CrewEmote; level: number } | null } | undefined
    if (tall.current && o.visible && (tread || !id.startsWith('viewer-')) && !job0?.onStair) footDust(steps.current, at, walk, tall.current, dt, 'staff', Math.floor(stepPh.current / Math.PI), job0?.fade ?? 1, tread?.dust)
    // (how they feel (item 381): not the character viewer's turntable, nor while they come and go through the door (faded))
    const nowMs = performance.now()
    // (item 1977: nor a supplier's driver, none of the staff)
    const viewer = isCourier || id.startsWith('viewer-')
    // (item 1612: the room's camera, for the Zz to rise in its picture's plane (crewEmote); not the character viewer's own)
    if (!viewer) EMOTE_VIEW.cam = st.camera
    // (item 1551: the figure seen, not the copy kept hidden at its stand meanwhile: only it nods off, only it is where the others see it)
    const inRoom = !viewer && o.visible && shownInRoom(o.parent ?? o)
    // (item 1118: the shop's load on those the customers wait on, at their work, no more than two of them in a burst of its sweat at once;
    // a customer's complaint heard by those near it)
    let crowd = 0
    if (!viewer) {
      for (const [k, c] of CREW_SPOTS) if (k !== id && c.sweat && nowMs - c.seen < SPOT_STALE) crowd++
      // (a complaint new to them: heard or not, decided once, by how near they are and how many of the others are nearer)
      if (heard.current.at !== RUSH.at) {
        const d = Math.hypot(at.x - RUSH.x, at.z - RUSH.z)
        let closer = 0
        for (const [k, c] of CREW_SPOTS) if (k !== id && nowMs - c.seen < SPOT_STALE && Math.hypot(c.x - RUSH.x, c.z - RUSH.z) < d) closer++
        heard.current = { at: RUSH.at, t: heardAt(RUSH, at.x, at.z, closer) }
      }
    }
    // (item 1551: worn out and left to themselves, they may nod off where they stand (game/staff/doze): their work waits (shopState's
    // paceOfStaff), their head drops and jerks up, the Zz over it; woken by the boss come near, a click, a customer wanting them, a crash
    // near, a colleague coming by)
    let nap: DozePhase = 'awake'
    if (!viewer) {
      const ds = (dozeS.current ??= freshDoze())
      WATCH.boss = nowMs - OWNER_AT.hereAt < 1500 ? Math.hypot(at.x - OWNER_AT.x, at.z - OWNER_AT.z) : Infinity
      WATCH.mate = Infinity
      let mateId = ''
      // (item 1613: not the colleague come over to wake them among those who'd nudge them by being near: their hand does it, at its moment)
      const nudge = NUDGES.size ? NUDGES.get(id) : undefined
      for (const [k, c] of CREW_SPOTS) {
        if (k === id || nowMs - c.seen >= SPOT_STALE || dozing(k) || nudge?.by === k) continue
        const d = Math.hypot(c.x - at.x, c.z - at.z)
        if (d < WATCH.mate) { WATCH.mate = d; mateId = k }
      }
      WATCH.cam = st.camera.position.distanceTo(at)
      const jb = o.parent?.userData as { carry?: boolean; prep?: boolean; fanNow?: boolean; wipe?: number; sweep?: number; floorWipe?: number; broom?: boolean; mop?: boolean; mopping?: number
        stoop?: boolean; handsAt?: unknown; rest?: boolean; reachR?: unknown; stretch?: boolean; walking?: boolean; trayEmpty?: boolean; trayDown?: boolean; home?: unknown } | undefined
      DOZE_IN.now = t
      DOZE_IN.dt = dt
      DOZE_IN.tired = STAFF_TIRED.has(id)
      DOZE_IN.can = SHOP.open && !offDuty && !asleep && !upstairs && !playing && ON_DUTY.in.has(id) && !ON_DUTY.out.has(id) && !job0?.onStair && inRoom
      // (at their post with nothing in hand, stood or sat (the cashier on the till's chair: the likeliest of them all to nod off over a quiet
      // till, and _doze1551h found none of them could while sat): not walking, carrying, or at a job with their hands)
      // (item 1613: at a job of theirs, walking or not, kept for a colleague's eyes too: one taken up by theirs doesn't go over to wake anyone)
      const busy = moving || !!jb?.walking || !!jb?.carry || !!jb?.prep || !!jb?.fanNow || jb?.wipe !== undefined || jb?.sweep !== undefined
        || jb?.floorWipe !== undefined || !!jb?.broom || !!jb?.mop || jb?.mopping !== undefined || !!jb?.stoop || (!!jb?.handsAt && !jb?.rest) || !!jb?.reachR || !!jb?.stretch || !!jb?.home
      DOZE_IN.still = walk < 0.12 && !busy
      DOZE_IN.late = LATE.on
      const heardAgo = nowMs - heard.current.t
      // (looked at awake too: a customer stood at the till for them keeps the cashier from nodding off, not woken the next moment)
      DOZE_IN.wake = wakeOf(WATCH, clicked.current, tillCalls(role, nowMs) || (heardAgo >= 0 && heardAgo < CALL_MS), crashNear(at.x, at.z, nowMs))
      clicked.current = false
      // (item 1613: shaken awake by a colleague's hand, or a call reached them, a colleague's or the owner's)
      DOZE_IN.nudged = nudge?.woke && nudge.phase !== 'done' ? (nudge.boss ? 'boss' : 'mate') : null
      // (in development: nodded off at once, for the checks (__dozeNow))
      if (import.meta.env.DEV && DOZE_NOW.has(id)) {
        DOZE_NOW.delete(id)
        if (ds.phase === 'awake') Object.assign(ds, { phase: 'doze', at: t, until: t + 40, by: null, n: ds.n + 1, mateFor: 0 })
      }
      dozeStep(ds, DOZE_IN, seed)
      nap = ds.phase
      if (nap !== dozeWas.current) {
        const was = dozeWas.current, by = ds.by
        dozeWas.current = nap
        const kept = STAFF_DOZE.get(id)
        if (nap === 'awake') STAFF_DOZE.delete(id)
        else if (kept) { kept.phase = nap; kept.by = by } else STAFF_DOZE.set(id, { phase: nap, by })
        // (a word as they come to: caught by the boss or the player, a customer wanting them, the crash, a colleague's nudge (theirs first),
        // of themselves now and then)
        if (was === 'doze' && by) {
          // (item 1613: shaken or called awake by a colleague, or called by the owner: they've had their word; a look round at whoever it was
          // and, as the start's over, a sorry to them with a bob of the head (sorryBow, below))
          const nb = nudge?.woke ? nudge : undefined
          if (nb) {
            const w = nb.boss ? null : DOZE_SEEN.get(nb.by), wx = nb.boss ? OWNER_AT.x : w?.x, wz = nb.boss ? OWNER_AT.z : w?.z
            if (wx !== undefined && wz !== undefined) STAFF_GAZE.set(id, { x: wx, z: wz, from: nowMs + 150, until: nowMs + 3600 })
            window.setTimeout(() => STAFF_SAY.say(id, nb.boss ? STAFF_WOKE.boss : STAFF_SORRY), 1000)
          } else {
            if (by === 'mate' && mateId) STAFF_SAY.say(mateId, STAFF_NUDGE)
            // (item 1613: the owner come by them has his word first)
            if (by === 'boss') STAFF_SAY.say('owner', BOSS_CATCH)
            if (by !== 'self' || Math.random() < 0.5) window.setTimeout(() => STAFF_SAY.say(id, STAFF_WOKE[by]), by === 'mate' || by === 'boss' ? 900 : 250)
          }
        }
      }
      // (item 1613: where they are and what they're at, for a colleague to see them asleep and come over (shops/grill/staff/dozeVisit), or to
      // be the one who goes: the figure shown only; free, stood or sat still at their post with nothing in hand)
      if (inRoom && tall.current) {
        const s = DOZE_SEEN.get(id), free = DOZE_IN.can && DOZE_IN.still, stays = DOZE_IN.can && walk < 0.12 && !moving && !jb?.walking && !jb?.carry
        // (item 1959: going by with nothing in their hands: a word can be had with them)
        const passing = DOZE_IN.can && !stays && !jb?.carry && !jb?.prep && (!jb?.handsAt || !!jb.rest) && !jb?.reachR && !jb?.stretch && jb?.wipe === undefined && jb?.sweep === undefined && jb?.floorWipe === undefined && !jb?.broom && !jb?.mop && (!trays || !!jb?.trayEmpty || !!jb?.trayDown)
        const napFor = nap === 'doze' ? t - ds.at : -1
        if (s) { s.x = at.x; s.y = at.y; s.z = at.z; s.tall = tall.current; s.seen = nowMs; s.awake = nap === 'awake'; s.free = free; s.busy = busy; s.stays = stays; s.passing = passing; s.standing = !sat; s.napFor = napFor; s.seed = seed; s.naps = ds.n }
        else DOZE_SEEN.set(id, { x: at.x, y: at.y, z: at.z, tall: tall.current, seen: nowMs, awake: nap === 'awake', free, busy, stays, passing, standing: !sat, napFor, seed, naps: ds.n, facing: 0 })
        // (item 1800: which way they're faced, for what of the room they see (staff/tvIdle))
        const oe = o.matrixWorld.elements
        DOZE_SEEN.get(id)!.facing = Math.atan2(oe[8], oe[10])
        if (o.parent && SHOWN_WALKERS.get(id) !== o.parent) SHOWN_WALKERS.set(id, o.parent)
      }
    }
    // (item 1914: what's on them just now, by their nerve; rattled by it, or come round, the app told, with who's steady by them)
    if (!viewer && SHOP.open && !offDuty && ON_DUTY.in.has(id)) {
      const me = DOZE_SEEN.get(id), scolded = SCOLD_NOW.size ? SCOLD_NOW.get(id) : undefined
      let by: string | null = null
      if (me) for (const [k, o] of DOZE_SEEN) if (k !== id && nowMs - o.seen < 500 && Math.hypot(o.x - me.x, o.z - me.z) < NEAR && steadyNow(nerveBy(k), STRAIN.of.get(k))) { by = k; break }
      const turned = strainStep(strainOf(id), { load: rushOn(role, STAFF_IDLE.has(id), CREW_LOAD.value), faced: facing(id, nowMs, GAME_SPEED.value), tired: STAFF_TIRED.has(id), urged: nowMs - (URGED.get(id) ?? -1e9) < URGE_MS,
        heard: nowMs - heard.current.t < NERVE_HEARD_MS && nowMs >= heard.current.t, told: !!scolded && nowMs - scolded.at < NERVE_HEARD_MS, mate: !!by }, nerveBy(id), Math.min(dt, 0.1) * GAME_SPEED.value)
      if (turned) NERVE_TELL.tell({ id, kind: turned, by })
    }
    // (item 1969: as one of their nature takes it: how much of a rush it is to them, how often they hum, short of temper or not)
    const manner = viewer ? PLAIN_MANNER : mannerBy(id)
    const feeling = viewer ? null : crewMood((moodS.current ??= newCrewMood(nowMs, seed)), { now: nowMs, tired: STAFF_TIRED.has(id), hums: manner.hums * blessBuffs(BLESS.on).hums, short: shortWith(natureBy(id), nerveBy(id)),
      load: loadFor(role, offDuty || STAFF_IDLE.has(id), CREW_LOAD.value) * manner.press, bond: (CREW_BONDS.get(id) ?? 50) + (BLESS.on ? BLESS_AIR : 0), atmos: ATMOS.value,
      rushAt: heard.current.t, urgedAt: URGED.get(id), feel: CREW_MOOD.get(id), crowd,
      doze: nap === 'awake' || (nap === 'sheepish' && dozeS.current?.by === 'self') ? undefined : nap }, seed)
    const B = bearing.current, ease = Math.min(1, dt * 4)
    B.slump += ((feeling?.slump ?? 0) - B.slump) * ease
    B.bounce += ((feeling?.bounce ?? 0) - B.bounce) * ease
    B.hurry += ((feeling?.hurry ?? 0) - B.hurry) * ease
    if (!emoteRef.current && tall.current && !viewer) {
      // (their head's top in their own frame: their height over the scale they're drawn at)
      const sy = fig.root.getWorldScale(EMOTE_SCALE).y || 1
      const top = tall.current / sy
      emoteRef.current = makeEmote(top, top * 0.36)
      fig.root.add(emoteRef.current.g)
      // (item 1221: among the marks the page's bubbles and badges keep clear of; theirs, a bubble of theirs ends its tail on it)
      emoteRef.current.main.userData.who = id
      OVERHEAD_MARKS.add(emoteRef.current.main)
    }
    // (item 1391: nor wholly through the staff's door on the stair behind it: up behind the wall over the door, mostly)
    // (item 1960: upstairs, what's over their head is what they're at there (game/staff/heartPoses))
    const theirs = job0?.home && job0.home.mark !== 'none' ? job0.home : null
    const shows: CrewEmote = (feeling || theirs) && ((o.parent?.userData as { fade?: number } | undefined)?.fade ?? 1) > 0.5 && o.visible && !job0?.stairDeep ? theirs?.mark ?? feeling!.emote : 'none'
    if (inRoom) {
      const c = CREW_SPOTS.get(id)
      if (c) { c.x = at.x; c.z = at.z; c.sweat = shows === 'sweat'; c.seen = nowMs } else CREW_SPOTS.set(id, { x: at.x, z: at.z, sweat: shows === 'sweat', seen: nowMs })
    }
    if (import.meta.env.DEV && feeling && inRoom) CREW_FEEL.set(id, { ...feeling, shows, state: moodS.current })
    emoteRef.current?.update(t, shows, theirs ? theirs.level : feeling?.level ?? 0)
    // (and now and then a word of it: swamped as the shop gets on top of them, worn out as it comes over them; one of the staff at a time, each
    // not again for a good while)
    if (feeling && moodS.current) {
      const said = MOOD_SAID.by.get(id) ?? -1e9
      if (moodS.current.pressed && !pressedWas.current && nowMs - MOOD_SAID.busy > 30000 && nowMs - said > 90000 && Math.random() < 0.35) {
        MOOD_SAID.busy = nowMs
        MOOD_SAID.by.set(id, nowMs)
        STAFF_SAY.say(id, CREW_BUSY)
      }
      if (shows === 'gloom' && feeling.level >= 1 && emoteWas.current !== 'gloom' && nowMs - MOOD_SAID.tired > 45000 && nowMs - said > 120000 && Math.random() < 0.4) {
        MOOD_SAID.tired = nowMs
        MOOD_SAID.by.set(id, nowMs)
        STAFF_SAY.say(id, CREW_TIRED)
      }
      pressedWas.current = moodS.current.pressed
      emoteWas.current = shows
    }
    // (what their walk says they're doing just now: the chef carrying food back in both hands, preparing it on the board, fanning the coals
    // for something on the fire (Roasting's CrewWalk); anyone finishing up for the day with a stretch, nodding back in at the door, fading
    // through it (commuteWalk))
    const job = o.parent?.userData as { carry?: boolean; prep?: boolean; fanNow?: boolean; fetcher?: boolean; stretch?: boolean; nod?: number; bow?: number; fade?: number; lean?: number; leanBack?: number; wipe?: number
      /** where they bend, of their height, if not at the waist (LEAN_WAIST): at a counter as high as their chin, its top (item 509) */
      leanAt?: number
      /** (item 1381) their step's phase and how much they're walking (0 .. 1), as their hands swing by them: set here every frame, for whoever
       * moves something in their hands to swing it with their step (the stock keeper's bin bag) */
      stepPh?: number
      walkK?: number
      /** (item 1431) how far they're leant forward, all of them, about their feet (radians): set here every frame, for how high they stand on the
       * door's steps (guestbar/doorStand) */
      tilt?: number
      /** (item 1457) and rocked to a side (radians, about their feet): for how high they stand by the kitchen's dais's edge (guestbar/doorStand) */
      rock?: number
      sweep?: number; broom?: boolean; scrub?: number; shape?: number
      /** (item 1829) how high the worktop they're getting ready at stands (`prep`), and the rice ball in their hands (`shape`), up them (their own frame) */
      prepTop?: number; shapeAt?: number
      /** (item 1304) the broom laid over the pan as it's taken up off the stand or put back (0 hanging from the hand .. 1); the pan tipped
       * over the can (0 level .. 1); the two put down beside them while they wipe the floor after sweeping. `narrow`: where there's only
       * room to stand (the stock room's lane: 0 .. 1, how much of it's beside them): the long things before them (item 1820; `toolsUp`: and
       * held up), what they act out kept to their own place (item 1827) */
      broomLay?: number; panTip?: number; broomDown?: boolean; narrow?: number; toolsUp?: number; mop?: boolean; mopping?: number; mopAt?: THREE.Vector3
      /** wiping the floor (item 164): how long at it, and where the cloth is in their own upright frame */
      floorWipe?: number; wipeAt?: [number, number, number]
      /** (item 1407) the cloths they have: the bar's, tucked in at their waist or in their right hand; the floor's, over the back of their dustpan or in it; how
       * far what they wash is being wrung out between their hands (0 .. 1) */
      cloth?: HeldCloth; floorCloth?: HeldCloth; wring?: number
      /** (item 1602) the stock keeper's toilet roll or box of tissues in his arms (guestbar/stocker): drawn as part of his figure */
      holds?: 'roll' | 'tissue' | null
      /** both hands where a job wants them, in the world (item 177: on the open sake bottle as it's poured, a tokkuri, a cup) */
      /** (item 1954: `arm`, how far their sleeves are drawn out to them (0 to 1)) */
      /** (item 2012: `room`, how far their body may go for them there: game/staff/shortArm's) */
      handsAt?: { left: THREE.Vector3; right: THREE.Vector3; arm?: number; room?: Room }
      /** (item 1654) sat at the till (roasting/crewWalk), and there with nothing to do just now: their hands where they rest on its counter
       * (handsAt), held there as they look about; nothing they're at */
      counter?: boolean
      rest?: boolean
      /** (item 1827) and someone sat in the other seat there, right beside them */
      beside?: boolean
      /** (item 1212) `left` to the -x hand and `right` to the +x one whatever their places, not each to the hand on its side: the second
       * cook at the freezer, one hand holding its lid up by the edge and the other reaching in under it, their places near one line from him */
      handsKeep?: boolean
      /** (item 2012) stood by the bar, facing it: how far its near edge is before them (their own measure): what they lean over for what's on it (shortArm's byTheBar) */
      byBar?: number
      /** (item 1931) how far their sleeves are drawn out to their hands (sleeves' reachArm, 0 to 1): at a drinks fridge's door and in to its shelves */
      armL?: number; armR?: number
      /** (item 1409) something close before them (the till's drawer out): hardly a nod or a squash as they speak */
      tight?: boolean
      /** (item 1409) how far up on their seat they are, 0 stood by it or walking .. 1 sat, said by whoever gets them onto it and off it; `seated` alone, sat */
      sat?: number
      /** (item 1546) when they last sprang up onto a seat or came down onto it, pushed off it or landed on their feet (performance.now(), roasting/crewWalk):
       * a squash and stretch set off then, as a new face sets one off */
      hopAt?: number
      /** (item 1133) the right hand alone out to this (the world), the tray held on the left under its middle: a plate taken up off the
       * plating place onto it */
      reachR?: THREE.Vector3
      /** (items 1299, 1303) bent at the waist as for the sweep, nothing in their hands but what a job puts there (a drink taken up off the
       * floor, put back on a fridge's bottom shelf) */
      stoop?: boolean
      /** (item 1145) squeezing through a stretch narrower than them (0 to 1): no sway side to side as they walk */
      squeeze?: number
      /** (a server on an errand: their tray put down, item 249) */
      trayDown?: boolean
      /** (item 1381) their tray kept in the left hand while both hands are at a job (handsAt: the left on its edge, the right at the bins) */
      trayHeld?: boolean
      /** (item 1211) nothing on their tray, nothing about to go on it: hugged upright against them (HUG_AT), not held out flat */
      trayEmpty?: boolean
      /** (item 1831) how far it's hugged just now (1) or out flat (0), as whoever moves them has it, raised with `trayLift` either way: slipped in under a
       * plate they've lifted off the plating place; else eased there by itself */
      trayHug?: number
      /** (item 1858) how far across them it's carried, hugged, off its middle (their own frame): clear of what's by them on the other side */
      trayAside?: number
      /** (item 675) their tray lifted (their own frame) over the sink's top as they come up to it and go from it, the hands under it */
      trayLift?: number
      /** (item 1406) and out from where it's held (their own frame: across to their +x, on out before them): put down on the bar beside a place
       * as they clear it, and taken up again */
      trayOff?: [number, number]
      /** (item 2012) how far out to a side of them it's held on the one hand (0 to 1) */ trayByHand?: number
      /** (item 2012) and how much further out from them than that it is, as they're bent in over the bar; and how much it's to be, clear of their belly (told back to who has it there: GuestBar3D) */
      trayPush?: number; trayPast?: number
      /** (item 1420) and turned about its middle as it's put down there (radians, about their up): square to the counter whichever way they
       * came up to it */
      trayTurn?: number
      /** (item 675) with their tray put by, something held before them all the same (a takeaway's bag, the skewers): their hands out for it */
      holding?: boolean
      /** (on their way somewhere, as whoever moves them has it (the stock keeper's chores, item 374): their clipboard put by) */
      walking?: boolean
      /** (item 854) the stock keeper's hands down at his sides, holding nothing, not held out before him */
      handsDown?: boolean
      /** (item 1977) a supplier's driver's delivery note on its board in his hands, to be signed */
      note?: boolean
      /** (item 1977) the manager's board, out in his hands as he goes round the stock (0 .. 1: roasting/stockRound) */
      clip?: number
      /** (item 676) the hand on that side up against something as they go by it: drawn in to their side (0 .. 1) */
      tuckL?: number; tuckR?: number
      /** (items 1828, 1829) the motion they're in, if their job has one for it (game/staff/crewActs' Said): how far on, how big, how free their hands are
       * (0 while one's touching something: it's exactly where the job has it then). Left out, the one for how they are (crewGo) */
      act?: Said
      /** (item 1829) what they look at as they work, in the world (left out: what their hands are at); and how far round they turn to it at the waist up,
       * their feet where they are (radians, to their +x side) */
      look?: THREE.Vector3; turnTo?: number
      /** (item 1829) a knife in a cook's right hand: how much of it's to be seen, how far it points straight down (0 as it cuts .. 1); how far round to their left it points and
       * over on its side (radians), how far under the hand's middle it is */
      knife?: { k: number; down: number; yaw?: number; roll?: number; low?: number }
      /** (item 1829) the long chopsticks in a cook's right hand: how much of them's to be seen, and where their tips are, in the world */
      sticks?: { k: number; tip: THREE.Vector3 }
      /** (item 1829) what's on the board before them (`board`: boardFood's, each by prepWork's Lies, in this parent's frame), while there's anything on it */
      board?: readonly Lies[]
      /** (item 1832) a hand held to where something the shop moves is (the fire irons), whatever else it's at */
      pin?: Pin
      /** (item 1868) drinking: how far back their head goes with it (radians), how full their cheeks are (0..1) */
      sipHead?: number; sipPuff?: number
      /** (item 1300) their face as their errand has it (GuestBar3D's: drinking a drink of their own), over their own as the `face` asked is */
      face?: CrewFace
      /** (item 2023) bowing to a customer kept waiting (game/staff/bow): how far over they are at the waist (radians), how far their hands are together before them (0..1) */
      bowed?: number; clasp?: number
      /** (item 1960, the owner's 「看看書、看看漫畫或電視、幫忙打掃…整體很生活化」) upstairs, off duty: how they hold themselves at what they're doing there
       * (game/staff/dormPoses, worked out by rooms/dorm), over their own standing and breathing; and their body, set here, for what's in their hands to go
       * with it */
      home?: HomePose | null; homeBody?: THREE.Object3D; homeRoom?: Room } | undefined
    const home = job?.home ?? null
    const going = moving || !!job?.walking
    // (items 1951, 1958, 1959: at their phone with nothing to do, the figure that's drawn; anything come up for them (a job, a customer, the owner by, a click, told off) and it's dropped
    // this very frame, their hands gone to it (./crewPhone))
    // (item 1959: a colleague going by nodded to: up from it a moment, still in their hand)
    const nodTo = viewer ? undefined : STAFF_GAZE.get(id)
    const phoning = !viewer && phoneStep(cell, id, dt, inRoom, { idle: STAFF_IDLE.has(id), free: DOZE_IN.can && DOZE_IN.still, owner: WATCH.boss, awake: nap === 'awake' && !asleep,
      wanted: NUDGES.has(id) || SCOLD_NOW.has(id) || DOZE_IN.wake === 'click' || DOZE_IN.wake === 'call' || DOZE_IN.wake === 'noise', nods: !!nodTo?.crew && performance.now() >= nodTo.from && performance.now() < nodTo.until })
    const phoneK = phoning ? cell.k : 0, idleAt = viewer ? undefined : IDLE_NOW.get(id)
    // (how much of them shows: their own copies of the materials while they're fading, the shared ones back after; their ink line thinned
    // with them to nothing (as the customers' is: put away at once, it went in a blink before the rest of them))
    const fade = job?.fade ?? 1
    if (fade < 0.999 && !faded.current) {
      const was = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>(), mats: THREE.Material[] = []
      fig.root.traverse((q) => {
        const m = q as THREE.Mesh
        if (!m.isMesh) return
        // (item 1764: the shop's umbrella on the stock keeper's shoulder, its materials everyone's: faded through its own copies instead (heldUmbrella))
        if (m.userData.rainGear) return
        if ((m.material as THREE.Material).type === 'ShaderMaterial') { thinWithFade(m); inks.current.push(m); return }
        was.set(m, m.material)
        const one = (x: THREE.Material) => { const c = fadeOf(x); mats.push(c); return c }
        m.material = Array.isArray(m.material) ? m.material.map(one) : one(m.material)
      })
      faded.current = { was, mats }
    }
    if (faded.current) {
      // (item 804: each by its own forEach or by index, nothing made for it: every frame of a fade)
      if (fade >= 0.999) {
        faded.current.was.forEach(putBackLook)
        const ink = inks.current
        for (let i = 0; i < ink.length; i++) { ink[i].userData.fade = 1; ink[i].visible = true }
        inks.current = []
        const mats = faded.current.mats
        for (let i = 0; i < mats.length; i++) mats[i].dispose()
        faded.current = null
      } else {
        const mats = faded.current.mats, ink = inks.current
        for (let i = 0; i < mats.length; i++) mats[i].opacity = fade
        for (let i = 0; i < ink.length; i++) { ink[i].userData.fade = fade; ink[i].visible = fade > 0.04 }
      }
    }
    if (cook) {
      // (item 1135: only when they're asked to, at the fire (job.fanNow); a cook not the fetcher fanned six seconds in seventeen wherever they
      // stood, at the board, by the till or the door, fanning the air: the fire is the owner's to fan now)
      fanning.current = !offDuty && !!job?.fanNow
    }
    // (a waddle as they walk, as Overcooked's cooks do: bobbing at each step, rocking side to side; standing, breathing)
    // (their step's beat: quicker pressed, slower worn out (its own phase, so a change of pace never jumps it))
    stepPh.current += dt * 9 * (1 + 0.25 * B.hurry - 0.22 * B.slump)
    const ph = stepPh.current
    // (the bob of each step bigger glad, flatter worn out; and glad standing, a little bounce on their toes)
    fig.body.position.y = walk * Math.abs(Math.sin(ph)) * 0.035 * (1 + 0.9 * B.bounce - 0.45 * B.slump) + (1 - walk) * B.bounce * Math.max(0, Math.sin(t * 7.5)) * 0.016
    // (and standing, never quite still (item 183, the owner's: "the staff are far too stiff"): their weight shifted from foot to foot, slowly)
    // (item 1145: none of the walk's sway side to side squeezing through a stretch narrower than them: by the door cats' shelf it took their
    // belly 1.7 cm further into it, the shelf's front and seat 1's stool 0.413 apart, they 0.43 across there)
    fig.body.rotation.z = (walk * Math.sin(ph) * 0.07 + (1 - walk) * Math.sin(t * 0.8 + seed * 2.1) * 0.022) * (1 - Math.min(1, Math.max(0, job?.squeeze ?? 0)))
    // (item 1381: their step, for what's swung in their hands by whoever moves them)
    if (job) { job.stepPh = ph; job.walkK = walk }
    // (a bow of the head and shoulders at the door)
    // (item 2012: nor does a job of theirs lean them any further than anybody leans)
    const workLean = Math.min(LEAN.most, job?.lean ?? 0)
    const satK = sat ? job?.sat ?? 1 : 0
    fig.body.rotation.x = walk * 0.08 + satK * 0.07 + (job?.bow === undefined ? (job?.nod ?? 0) * 0.28 : 0) + workLean + (playing || (!id.startsWith('viewer-') && walk < 0.2 && !job?.walking && activityOf(STAFF_IDLE.get(id)) === 'slack' && !phoning && idleAt !== 'talk' && idleAt !== 'tv') ? 0.1 : 0)
      // (worn out, their head and shoulders down; pressed, leaning into their stride)
      + 0.13 * B.slump + 0.07 * B.hurry * walk
    // (a lean to their work bent at the waist, about where a counter's top comes on them, not from their feet: what's under it drawn back as
    // what's over it goes forward, so they bend over the counter and not into it (item 387, the owner's 「有個致命的問題動作都會深陷進模型去」:
    // tipped from their feet, the belly went into the counter's front))
    // (at a counter whose top comes up to their chin (the work counter's, the third cook's (item 509)), bent where its top is: bent at the
    // waist, their chin and glasses went forward under it, into its top's slab 3.5 cm)
    let own = 1
    if (tall.current) {
      own = tall.current / (fig.root.getWorldScale(EMOTE_SCALE).y || 1)
      fig.body.position.z = -(job?.leanAt ?? LEAN_WAIST) * own * Math.sin(workLean)
      // (for whoever puts things in their hands as they lean (GuestBar3D's plater): how far back they've been drawn, in their own measure)
      if (job) job.leanBack = fig.body.position.z
    }
    // ---- their face: focused at the board, the fan or the till's keys; glad carrying a dish out; alarmed as a customer complains of the
    // wait (RUSH); talking while a word of theirs is up (STAFF_TALK); a blink every few seconds; the viewer's face over all of it
    const now = performance.now()
    // (slacking, a good while with nothing to do (data/staff's activityOf): their handheld game out before their chest, head down over it,
    // thumbs going, the face of one deep in a game; not as they walk)
    // (item 1551: not nodding off: the game put away)
    // (item 1820: nor turning where they stand or stepped aside (`walking`, the stock keeper's), as his clipboard is: out as soon as he'd stopped,
    // it went 7 cm into the water bottles beside him as he turned round, and into whoever he'd stepped aside for)
    const slack = (playing || (!id.startsWith('viewer-') && walk < 0.2 && !job?.walking && activityOf(STAFF_IDLE.get(id)) === 'slack' && idleAt !== 'talk' && idleAt !== 'tv')) && !phoning && job?.sweep === undefined && !job?.broom && !job?.mop && job?.mopping === undefined && nap !== 'doze'
    const word = talkOf(id)
    // (item 1551: not asleep over the keys, nor as they start awake)
    // (item 1654, the owner's 「測到這邊明明沒有客人，有點像在瞎忙，不像真人」: nor at the till, sat over its keys with nobody to ring up: tapped
    // at them two seconds in every seven the whole of a dead hour; its own work, a payment or a takeaway's bag, puts their hands to it)
    const tapping = seated === true && satK >= 1 && (t + seed) % 7 < 2.2 && nap !== 'doze' && nap !== 'startle' && !job?.counter
    // (item 1960: upstairs, their own face for what they're at, but while a word of theirs is up, or something's come over them)
    const asked = faceAsked ?? (home && (word || (CREW_MOOD.get(id)?.until ?? 0) > performance.now()) ? undefined : job?.face)
    let face: CrewFace = asked ?? (now - RUSH.at < 2500 ? 'panic' : job?.prep || job?.fanNow || (cook && fanning.current) || tapping || job?.wipe !== undefined || job?.sweep !== undefined || job?.floorWipe !== undefined || slack ? 'focused'
      : job?.carry || job?.stretch || (job?.nod ?? 0) > 0.2 ? 'happy' : 'idle')
    // (item 368: the shop's mood on them a while (praise, a raise, a cut, a word with a colleague: CREW_MOOD) over their idle or their work's
    // face but a fright; worn out, a tired face for their idle one)
    // (item 1855: a dish carried the length of the shop: the smile comes and goes)
    if (asked || face !== 'happy') gladAt.current = -1
    else {
      if (gladAt.current < 0) gladAt.current = now
      if (!gladShows(seed, (now - gladAt.current) / 1000, manner.serve)) face = 'idle'
    }
    const mood = CREW_MOOD.get(id)
    if (!asked && mood && mood.until > now && face !== 'panic') face = mood.face
    // (item 1960: a word upstairs said with the face they have on for what they're at: cross, cross)
    else if (!asked && home && job?.face) face = job.face
    else if (!asked && face === 'idle' && STAFF_TIRED.has(id)) face = 'tired'
    // (and their mood's face over their idle one (item 381): set to it pressed, glad humming, a sigh, cross with it)
    else if (!asked && face === 'idle' && feeling) face = feeling.emote === 'sweat' ? 'panic' : feeling.emote === 'note' ? 'happy' : feeling.emote === 'gloom' ? 'tired' : feeling.emote === 'anger' ? 'mad' : face
    // (a burst of cold sweat at their work too: the panic's face, its beads on the brow, for the burst's few seconds (item 510))
    else if (!asked && face === 'focused' && feeling?.emote === 'sweat') face = 'panic'
    // (item 1551: asleep on their feet, the eyes shut (half open at the top of a jerk); starting awake, wide; caught at it, a blush)
    if (!asked && nap === 'doze') face = droopK.current < 0.35 ? 'half' : 'blink'
    else if (!asked && nap === 'startle') face = 'surprised'
    // (item 1707: a clap of thunder overhead: wide-eyed a moment)
    const jolted = (now - THUNDER_JOLT.at) / 1000 - (JOLT_REACT[0] + (JOLT_REACT[1] - JOLT_REACT[0]) * ((seed * 37 + THUNDER_JOLT.n * 61) % 100) / 100)
    if (!asked && jolted >= 0 && jolted < JOLT_FACE) face = 'surprised'
    else if (!asked && nap === 'sheepish' && dozeS.current?.by !== 'self') face = 'shy'
    // (item 1951: at what's on their phone: a laugh, a smile)
    if (!asked && phoneK > 0.5 && face === 'idle') face = cell.span.beat === 'laugh' && cell.span.k < 0.8 ? 'laugh' : cell.does.smile > 0.5 ? 'happy' : 'idle'
    // (item 1969: with nothing on it, what one of their nature has on theirs now and then: a smile, a knitted brow, a flush, half-shut eyes)
    const rests = !asked && !viewer && face === 'idle' ? restFace(manner, seed, now / 1000) : null
    // (item 1827, the owner's 「3D 人物，表情變化不太明顯，請做得活潑一點」: what's come over them acted out (game/staff/moodCues; data/moodActs), the
    // head, the body and the arms with the face, as far as what they're at leaves them room: a tray with something on it, the board, the
    // till's keys, their hands stay at it; bent to the floor, on the stair, only the head. How they're drawn alone: their work goes on)
    // (a cook who helps out on the floor has a figure there too, one of the two hidden: that one at whatever the one that's seen is at (moodPose's `as`))
    const A = (actor.current ??= newActor(seed, viewer ? null : id))
    if (isCourier) CUE.mood = null
    else if (viewer) { CUE.mood = faceAsked && !acting ? ACT_OF_FACE[faceAsked] ?? null : null; CUE.size = sizeOfFace(faceAsked); if (!faceOnly) { pressed(A, faceAsked ?? null, now / 1000); ON_STAND.c = crewFaceSheet(...CREW_LOOK[work]).image as HTMLCanvasElement } }
    else if (asked || !inRoom || asleep || nap === 'doze' || home) CUE.mood = null
    else {
      const told = SCOLD_NOW.size ? SCOLD_NOW.get(id) : undefined
      CUE_IN.emote = shows; CUE_IN.feel = mood && mood.until > now ? mood : null; CUE_IN.jolted = jolted >= 0 && jolted < JOLT_FACE
      CUE_IN.told = told ? (now - told.at) / 1000 : -1; CUE_IN.kind = told?.kind; CUE_IN.flurry = now / 1000 - (A.s.last.panic ?? -1e9); CUE_IN.raged = now / 1000 - (A.s.last.anger ?? -1e9)
      crewCue(CUE_IN, CUE)
      CUE.size = actSize(manner, nerveBy(id), CUE.mood, CUE.size)
    }
    {
      const bent = job?.sweep !== undefined || job?.floorWipe !== undefined || job?.mopping !== undefined || !!job?.stoop, mid = satK > 0 && satK < 1
      const atIt = !!job?.act || (!!job?.handsAt && !job?.rest) || !!job?.reachR || !!job?.prep || !!job?.fanNow || !!job?.broom || !!job?.mop || job?.wipe !== undefined || job?.scrub !== undefined || job?.shape !== undefined || !!job?.stretch || slack || phoning || !!home
      const held = heldAs.current && holdK.current > 0.05, load = !!job?.carry || !!job?.holds || !!job?.holding || (held && trays && hugK.current < 0.9)
      const free = !held && !load && !atIt && !bent && !mid && (satK <= 0 || !!job?.rest)
      ACT_ROOM.head = bent ? 0.5 : 1
      ACT_ROOM.dip = held || load || !!job?.handsAt || job?.narrow ? HELD_DIP : 1
      ACT_ROOM.near = job?.narrow || (job?.counter && job.beside) ? BESIDE : 1
      // (walking, their arms up rather than out: the aisle's narrow, those sat along it right by them)
      ACT_ROOM.wide = walk > 0.3 || job?.narrow ? 0 : 1
      ACT_ROOM.body = bent || mid || !!job0?.onStair ? 0 : load || atIt || satK > 0 || job?.tight || job?.narrow ? 0.35 : walk > 0.3 ? 0.7 : 1
      ACT_ROOM.up = ACT_ROOM.body < 0.7 || (job?.squeeze ?? 0) > 0.1 ? 0 : ACT_ROOM.body
      ACT_ROOM.spin = ACT_ROOM.body === 1 ? TO_SIGHT.stand : 0
      ACT_ROOM.r = free && tuckK.current[1] < 0.1 ? 1 : 0
      ACT_ROOM.l = free && tuckK.current[0] < 0.1 ? 1 : 0
    }
    if (!viewer && fig.body.parent) sight(A, fig.body.parent, st.camera)
    // (in the viewer each expression as it's pressed, every time)
    const showing = faceOnly ? tinted(A, CUE.mood, CUE.size) : actOut(A, id, CUE.mood, ACT_ROOM, now / 1000, dt, CUE.size, viewer ? 0 : undefined, viewer, viewer ? null : CUE.weight)
    // (and the face's life over it (game/faceLife): a blink at no fixed beat that closes and opens, a new face through a blink, the mouth in
    // syllables while a word's up, a glance aside now and then while they're free, the eyes first where the head's turning)
    // (item 1855: by the faces' own clock, not the shop's: at x2 a blink was gone in two frames. The character viewer's own)
    const ft = viewer ? (faceT.current += Math.min(0.1, delta)) : faceTime(), voice = VOICES.get(id)
    const fl = (life.current ??= newFaceLife(seed * 7.31 + 1, face, ft, voice?.blink))
    const yawNow = Math.atan2(fig.root.matrixWorld.elements[8], fig.root.matrixWorld.elements[10])
    const turn = dt > 0 ? Math.atan2(Math.sin(yawNow - yawWas.current), Math.cos(yawNow - yawWas.current)) / dt : 0
    yawWas.current = yawNow
    // (the mouth going only while their word's coming out, a character at a time (item 1088), its syllables at their pace (item 1099))
    // (item 1827: what's acted out has its own face, at once; sat for a picture of one (FaceOnly), the eyes open on it, no blink or glance due)
    if (faceOnly) holdFace(fl, ft, face)
    fl.glance = manner.glance; fl.gaze = manner.gaze
    if (showing && A.face && (!asked || viewer)) { holdFace(fl, ft, A.face); face = A.face } else {
      const talk = !asked && !!word && now < word.out, work = face === 'focused'
      if (rests && !(talk && rests === 'half')) face = rests
      // (item 1885: a mutter to themselves, hardly opened)
      const mouth = talk ? mouthAt(word.mouth, now - word.at) : 0
      const lifeNow = faceNow(fl, ft, face, { free: !asked && walk < 0.2 && !slack && (work || face === 'idle' || rests === 'focused'), work, turn: work ? 0 : turn, talk, mouth: word?.soft && mouth ? 1 : mouth })
      face = crewFrame(lifeNow.face as CrewFace, lifeNow)
    }
    const fw = faceWas.current
    // (item 1827: laughing and shouting as they talk are their glad and their cross face)
    const settled = (f: CrewFace) => (f === 'blink' || f === 'half' || f === 'talk' || f === 'talkWide' || f === 'lookL' || f === 'lookR' ? 'idle' : f === 'laugh' ? 'happy' : f === 'rage' ? 'mad' : f)
    // (not as they set to wiping the bar down or leave off it: the squash took their head a fifth of a metre down, and the bar's top is
    // at their shoulders, their face went under it (the owner saw a server's face in the bar))
    const wiping = job?.wipe !== undefined
    // (item 1827: nor while they're acting something out: its own squash and stretch; nor sat for a picture (FaceOnly), taken there and then)
    // (item 1969: nor for the look their nature has them wear between: it's on their face, no more)
    // (item 1951: nor for a smile at their phone)
    const restOn = !showing && (!!rests || phoning || (fw.rest && face === fw.face))
    if (!showing && !faceOnly && (((restOn ? 'idle' : settled(face)) !== (fw.rest ? 'idle' : settled(fw.face)) && wiping === fw.wipe) || (word && word.key !== fw.said) || (!!job?.carry && !fw.carry) || (job?.hopAt !== undefined && job.hopAt !== fw.hop && now - job.hopAt < 250))
      // (item 1829: nor twice in the one breath: their face at it and the thing in their hands a frame after, down, straight up again and down)
      && Math.abs(t - fw.at) > 0.12) fw.at = t
    fw.hop = job?.hopAt
    if (word && word.key !== fw.said) fw.saidAt = t
    if (wiping) fw.at = Math.min(fw.at, t - 1)
    fw.wipe = wiping
    fw.face = face
    fw.rest = restOn
    fw.said = word?.key ?? fw.said
    fw.carry = !!job?.carry
    setFace(fig.root, face)
    // (item 1087, the owner's 「臉要有點黑」: worn out, their head shaded over (a manga's どよーん, the gloom lines over it), coming on over a
    // second or so and going as it went; their own colours, the head's points written only as it moves, the program as ever)
    const gf = gloomFace.current, gTo = STAFF_TIRED.has(id) ? 1 : 0
    gf.now += (gTo - gf.now) * Math.min(1, dt * 1.6)
    if (Math.abs(gf.now - gTo) < 0.01) gf.now = gTo
    // (item 1827: and over that, red with rage, blue with fright or crying, as they act it out; item 1951: their phone's light on it)
    washHead(faceTint.current, wash.current, showing ? A.s.mood : null, showing ? A.p.tint : 0, gf.now, GLOOM, phoneK > 0 ? cell.glow : null)
    // (a little nod of the head and shoulders as they start to say something, as one does greeting or serving (item 183))
    // (item 1409: saying what she'd been given as the till's drawer came out before her, a cashier's belly went 4 cm through its front)
    giveK.current += ((job?.tight ? TIGHT_GIVE : 1) - giveK.current) * Math.min(1, dt * 14)
    // (item 1960: hardly any of it upstairs: what they're at there has its own way of saying things, and brow to brow it put the one's face through the other's)
    if (word) fig.body.rotation.x += Math.max(0, Math.sin(Math.min(1, (t - fw.saidAt) / 0.55) * Math.PI)) * (home ? 0.02 : 0.16) * giveK.current
    // (item 1613: woken by someone (a colleague's hand or call, the owner, the player's click), a bob of the head in sorry as the start's
    // over; and the one who woke them nodding back before they go (game/staff/dozeNudge))
    const dzb = dozeS.current, mine = nudgeBy(id)
    const sorry = dzb?.phase === 'sheepish' && (dzb.by === 'mate' || dzb.by === 'boss' || dzb.by === 'click') ? sorryBow(t - dzb.at) : 0
    if (mine?.phase === 'after' && mine.how !== 'call') fig.body.rotation.x += nodBack(NUDGE_CLOCK.t - mine.at)
    // (item 1684: a nod to a colleague they get on with, near them at work (shops/grill/staff/CrewGreet); over once it's done)
    const greet = CREW_NOD.get(id), greetS = greet ? (now - greet.at) / 1000 : -1
    if (greet && greetS > WAVE_S + 0.3) CREW_NOD.delete(id)
    // (item 1701: busy, only a hand lifted (game/staff/greetMoves), no nod; a pat on the shoulder for one too far off to reach's a wave)
    // (item 1829: a nod with all of them (crewMotions' greet) if they're stood or sat with nothing of their work's own over them as it begins; else the dip of it, tipped about their feet)
    const K = (actS.current ??= newCrewActing(seed)), N = K.now
    if (greet && greetS >= 0 && greet.at !== K.greetAt) { K.greetAt = greet.at; K.greets = !acting && greetsSo(N, K.walking) }
    if (greet && !greet.hand && !K.greets) fig.body.rotation.x += nodDip(greetS)
    const gw = o.matrixWorld.elements
    const patFar = !!greet?.pat && !greet.hand && patOrWave(greet.pat.x - gw[12], greet.pat.z - gw[14]) === 'wave'
    // (item 1694: told off by the owner, their head goes down as they answer him and stays a moment (game/staff/scold's hangOf); still sore,
    // down a little again as he comes by them (HANG_AGAIN). Bent at the waist's bone (below, once its own bend's set), their feet left on
    // the floor (the 1691 window's advice); a figure without one, from their feet. Woken by him, the sorry's bob of the head goes into it,
    // not on top of it)
    const scN = SCOLD_NOW.size ? SCOLD_NOW.get(id) : undefined, haN = HANG_AGAIN.size ? HANG_AGAIN.get(id) : undefined
    let hang = scN ? hangOf((now - scN.at) / 1000 - HANG_AT) : 0
    if (haN !== undefined) {
      const u = (now - haN) / 1000
      if (u > 1.6) HANG_AGAIN.delete(id)
      else hang = Math.max(hang, 0.6 * hangOf(u, 1.6))
    }
    fig.body.rotation.x += fig.waist ? sorry * (1 - hang) : Math.max(sorry, HANG_BOW * hang) + (job?.bowed ?? 0)
    // (item 2023: their hands together, bowing to a customer: straight to them, nothing of their own going on)
    const clasp = job?.clasp ?? 0
    // (and, standing free (not at a task that holds them: the till, a wipe, a sweep, a reach, the handheld), looking about now and then)
    const free = satK < 1 && !slack && !phoning && !home && !job?.handsAt && !job?.reachR && job?.wipe === undefined && job?.sweep === undefined && job?.floorWipe === undefined && job?.mopping === undefined && !job?.broom && !job?.mop && !id.startsWith('viewer-')
    // (item 1654: and sat at the till with nothing to do, their hands resting where they are on its counter: round in the seat to the door, the
    // clock, the room (roasting/crewWalk's look about, game/staff/quietTill), or whoever's come in, not as far as stood (LOOK_SAT); not dozing)
    const sitLook = satK >= 1 && !!job?.counter && !!job?.rest && !slack && !phoning && nap === 'awake'
    // (item 1133: and turned round to whoever they're looking at (STAFF_GAZE: the one come in at the door, as they call the welcome), free and
    // stood, as far as LOOK_MOST either way, eased there and back; they called it to the wall)
    const gz = STAFF_GAZE.get(id), gzNow = performance.now()
    let lookWant = 0, backWant = 0, lookRate = LOOK_RATE
    // (item 1959: something in hand, up from it a moment to a colleague they're having a word with, or the TV: their head, and round a little at the waist (below); their hands go on with it)
    const glance = !!gz?.works && !free && !sitLook && !phoning && walk < 0.3 && !greet?.hand && gzNow >= gz.from && gzNow < gz.until
    if (gz && gzNow >= gz.until) STAFF_GAZE.delete(id)
    // (item 1959: at their phone, up from it to a colleague going by, as far as one sat turns, and back to it)
    else if (gz && (free || sitLook || (phoning && gz.crew)) && walk < 0.5 && gzNow >= gz.from && !greet?.hand) {
      const v = o.worldToLocal(LOOK_V.set(gz.x, o.matrixWorld.elements[13], gz.z)), most = free ? gz.turn ?? LOOK_MOST : LOOK_SAT
      lookWant = THREE.MathUtils.clamp(Math.atan2(v.x, v.z), -most, most) * (1 - walk)
      // (item 1800: with nothing to do, up at the TV over the way in (shops/grill/staff/tvIdle): round to it easily, leant back a little)
      if (gz.y !== undefined) {
        backWant = THREE.MathUtils.clamp(Math.atan2(gz.y - at.y - tall.current * 0.8, Math.hypot(gz.x - at.x, gz.z - at.z)), 0, LOOK_BACK) * (1 - walk)
        lookRate = TV_RATE
      }
    }
    // (item 1701: and to the one they pat on the shoulder, stood and free)
    if (greet?.pat && !greet.hand && !patFar && free && walk < 0.5) {
      const v = o.worldToLocal(LOOK_V.set(greet.pat.x, o.matrixWorld.elements[13], greet.pat.z))
      lookWant = THREE.MathUtils.clamp(Math.atan2(v.x, v.z), -LOOK_MOST, LOOK_MOST) * (1 - walk)
    }
    // (item 1829: round to where on the board they're at)
    if (job?.turnTo !== undefined) lookWant = job.turnTo
    {
      const left = lookWant - lookK.current, still = free && walk < 0.12, by = left * Math.min(1, dt * lookRate), steps = still ? Math.min(1, Math.max(0, Math.abs(left) - ROUND.far) / ROUND.over) : 0
      lookK.current += still ? THREE.MathUtils.clamp(by, -dt * ROUND.most, dt * ROUND.most) : by
      if (steps > 0) { fig.body.position.y += steps * Math.abs(Math.sin(ph)) * ROUND.rise; fig.body.rotation.z += steps * Math.sin(ph) * ROUND.rock }
    }
    lookBack.current += (backWant - lookBack.current) * Math.min(1, dt * lookRate)
    // (item 1829: into their sway round as they're free of what they had, and out of it as they take something up: they were turned to it in a frame)
    freeK.current += ((free ? 1 : 0) - freeK.current) * Math.min(1, dt * 6)
    fig.body.rotation.y = freeK.current * (1 - walk) * (1 - satK) * (1 - clasp) * (Math.sin(t * 0.31 + seed * 1.7) * 0.13 + Math.sin(t * 0.73 + seed) * 0.04) + lookK.current
    // (no squash and stretch while they sweep, stooped: it pushed the broom's straw and the dustpan into the floor and lifted them off it)
    const stooped = job?.sweep !== undefined || job?.floorWipe !== undefined || job?.mopping !== undefined || !!job?.stoop
    // (item 1710: a little bent over the long broom and the mop, stood; bent double to the floor itself)
    const bendTo = job?.sweep !== undefined || job?.mopping !== undefined ? SWEEP_STOOP : STAFF_STOOP
    const [sw, sh] = stooped ? [1, 1] : jelly(t - fw.at), jw = 1 + (sw - 1) * giveK.current, jh = 1 + (sh - 1) * giveK.current
    fig.body.scale.set(jw, (1 + (1 - walk) * Math.sin(t * 2 + seed) * 0.008) * jh, jw)
    // (item 1346: and so before the hands are put where a job wants them in the world (handsAt, reachR, below): those are taken into their
    // own frame as it stands once the stoop's taken the tip into the waist; taken in before (the tip still on them), a server stooped to a
    // drink on the floor as they muttered over it had the hand 5 to 9 cm off it as they took it up)
    // (stooped over it while they sweep, upright after: bent at the waist (item 1129: the whole figure was tipped about its feet, like a
    // tumbler going over), their feet where they stand; the broom and the pan on the floor in their upright frame)
    bend.current += ((stooped ? bendTo : 0) - bend.current) * Math.min(1, dt * 8)
    // (item 1328: down at the floor, whatever else tips them forward (worn out, a shuffle, the nod as they say they'll see to it) bent at the
    // waist with the stoop, as far as they're down, and not tipped about their feet: their hands, the broom and the pan are on the floor in
    // their upright frame, and a server's nod as they started took the dustpan hand 6 cm into the boards (the pan and the broom's straw
    // with it, 10); a glad one's bounce on their toes lifted them all off it, and their sway from foot to foot as they stand rocked the pan
    // put down at their side (wiping) in and out of the boards, 0.7 cm)
    const down = Math.min(1, bend.current / (stooped ? bendTo : STAFF_STOOP)), tip = fig.body.rotation.x
    fig.body.rotation.x = tip * (1 - down)
    if (job) job.tilt = fig.body.rotation.x
    fig.body.rotation.z *= 1 - down
    if (job) job.rock = fig.body.rotation.z
    fig.body.position.y *= 1 - down
    // (item 1551: their head down as they nod off, up with a jerk and down again (game/staff/doze's nodDroop), bent at the waist; jolted
    // back a moment as they start awake)
    const dz = dozeS.current
    const droopTo = !dz ? 0 : dz.phase === 'doze' ? nodDroop(t - dz.at, seed) : dz.phase === 'startle' && t - dz.at < 0.35 ? STARTLE_BACK / DOZE_BEND : 0
    droopK.current += (droopTo - droopK.current) * Math.min(1, dt * (dz?.phase === 'doze' ? 9 : 14))
    if (fig.waist) fig.waist.rotation.x = bend.current + tip * down + DOZE_BEND * droopK.current + HANG_BOW * hang + (job?.bowed ?? 0) - lookBack.current
    // (item 1951: over their phone a little; their shoulders going as it makes them laugh; round to one side and the other, their weight with it, as they talk into it)
    if (phoneK > 0) {
      const d = cell.does
      if (fig.waist) fig.waist.rotation.x += cell.pose.lean * phoneK
      fig.body.position.y += 0.006 * (1 + d.shake) * Math.min(1, Math.abs(d.shake) * 4) * phoneK
      // (on their feet: a step or two of it)
      if (satK <= 0 && !cell.laid && (cell.e?.stance ?? 'stand') === 'stand') {
        fig.body.position.x = PHONE_STEP * d.pace * phoneK
        fig.body.position.y += 0.022 * d.step * phoneK
        fig.body.rotation.y += 0.22 * d.pace * phoneK
        fig.body.rotation.z += 0.02 * d.pace * phoneK
      }
    } else if (fig.body.position.x !== 0) fig.body.position.x = 0
    // (item 1613: a colleague's hand shaking their shoulder rocks them with it; starting awake, a little hop, the whole of them jolted)
    const shaken = NUDGES.size ? NUDGES.get(id) : undefined
    if (shaken?.phase === 'shake' && dz?.phase === 'doze') fig.body.rotation.z += SHAKE_ROCK * shakeAt(NUDGE_CLOCK.t - shaken.at).push
    if (dz?.phase === 'startle' && t - dz.at < 0.3) fig.body.position.y += STARTLE_HOP * Math.sin(((t - dz.at) / 0.3) * Math.PI)
    // (item 1707: and at a clap of thunder overhead, a hop, the body jolted back)
    if (jolted >= 0 && jolted < JOLT_S && !showing) { const j = Math.sin((jolted / JOLT_S) * Math.PI); fig.body.position.y += JOLT_HOP * j; fig.body.rotation.x -= JOLT_BACK * j }
    // (item 1827: what they're acting out, laid over all of that; before the hands' places in the world are taken into their own frame, below)
    if (showing) { fig.body.rotation.y *= 1 - A.round; layBody(A.p, fig.body, ACT_TALL) } else upright(fig.body)
    if (fig.head) { fig.head.rotation.set(0, 0, 0); fig.head.position.set(0, fig.head.userData.at as number, 0); if (showing) layHead(A.p, fig.head, HEAD_PIVOT) }
    // (items 1828, 1829, the owner's 「優化現有的角色動作。目前的動作太過拘束、死板」: what their work has of their body, laid over all of that: the editor's, else the
    // motion for what they're at (crewActing). Here, before a place in the world is taken into their own frame for a hand: laid on after, it took the
    // hands off what they're at. Nodded about where their work's lean bends them; their round foot kept out of the floor as they go over)
    // (where the rest of them stays as it is under their hands: sat, down at the floor, something long carried upright: what they have there's drawn from where they stand)
    const rooted = satK > 0 || stooped || down > 0.02 || !!job0?.onStair || !!job?.stretch || !!job?.broom || !!job?.mop, dead = (viewer && !isCourier && !(tread && walk > 0.02)) || faceOnly || asleep || nap !== 'awake' || slack
    // (item 2026: bowing, as crewMotions' `bow` has it, `job.bow` through it: it was so many degrees tipped about their feet)
    if (job?.bow !== undefined) { BOWS.t = job.bow; BOWS.free = job.note || N.hands || N.holds ? 0 : 1 }
    N.said = job?.act ?? (job?.bow === undefined ? null : BOWS)
    N.sweeps = job?.sweep === undefined ? undefined : job.sweep / SWEEP_STROKE.period; N.mops = job?.mopping === undefined ? undefined : job.mopping / MOP_STROKE.period
    N.phone = !phoning || cell.k < 0.5 || cell.does.hand < 0.5 ? null : cell.does.ear > 0.5 ? 'call' : cell.does.up > 0.5 ? 'swipe' : null
    N.off = dead || offDuty || (rooted && satK < 1); N.rooted = rooted; N.sat = satK >= 1
    N.walk = walk; N.step = ph / (Math.PI * 2)
    N.prep = !!job?.prep; N.shape = job?.shape; N.scrub = job?.scrub
    N.hands = (!!job?.handsAt && !job.rest) || !!job?.reachR; N.holds = !!job?.carry || (heldAs.current && holdK.current > 0.05)
    N.taken = !!showing || !!word || !!greet || hang > 0.01 || (!!gz && !glance) || phoning; N.greet = greet && !greet.hand && K.greets ? greetS : -1; N.waves = !!greet && (greet.wave || !!greet.pat); N.wave = !!greet && (!!greet.wave || patFar); N.cook = cook; N.hurry = B.hurry
    N.room = (1 - Math.min(1, Math.max(0, job?.squeeze ?? 0))) * (1 - (job?.narrow ?? 0))
    if (clasp > 0.01) N.taken = true
    if (!dead && !acting) {
      // (their body with their hands and their feet (game/staff/bodyFollow): the floor's staff's hands, a cook's have motions of their own; at the broom and the mop where they are on it)
      fig.root.updateWorldMatrix(true, false)
      const has = cook || job?.rest ? undefined : job?.handsAt, long = !cook && (job?.sweep !== undefined || job?.mopping !== undefined || job?.floorWipe !== undefined), alone = has || cook ? undefined : job?.reachR
      const a = has ? fig.root.worldToLocal(CHIN_L.copy(has.left)) : long && fig.handL ? fig.handL.position : null
      const b = has ? fig.root.worldToLocal(CHIN_R.copy(has.right)) : alone ? fig.root.worldToLocal(CHIN_R.copy(alone)) : long && fig.handR ? fig.handR.position : null
      crewFollows(K, a, b, long && !has ? 1 : has ? reachK.current : oneK.current, fig.root.matrixWorld.elements, rooted ? 0 : N.room, showing ? 0.35 : 1, dt, tread)
    }
    const act: Acting | null = acting ? acting() : N.off && !N.said && N.sweeps === undefined && N.mops === undefined && crewStill(K) ? null : crewActs(K, dt)
    if (act) {
      const b = fig.body, was = footLift(b.rotation.x, b.rotation.z, b.scale.x, b.scale.y)
      layTrunkActing(act, b)
      b.position.z -= (job?.leanAt ?? LEAN_WAIST) * own * Math.sin(Math.max(0, act.nod))
      b.position.y += Math.max(0, footLift(b.rotation.x, b.rotation.z, b.scale.x, b.scale.y) - was)
      if (job) { job.tilt = (job.tilt ?? 0) + act.nod; job.rock = (job.rock ?? 0) - act.sway }
      if (!acting) {
        // (their eyes on what they're at: what their job says, else their hands)
        const hands = job?.look || walk > 0.3 || job?.rest ? undefined : job?.handsAt
        const seen = glance ? LOOK_AT.set(gz!.x, gz!.y ?? at.y + tall.current * 0.8, gz!.z) : job?.look ? LOOK_AT.copy(job.look) : hands ? LOOK_AT.copy(hands.left).add(hands.right).multiplyScalar(0.5) : job?.reachR ? LOOK_AT.copy(job.reachR) : null
        const near = job?.rest ? undefined : job?.handsAt
        if (seen || near) fig.root.updateWorldMatrix(true, false)
        // (from their chest as it's to be, bent and turned at the waist)
        const up = fig.waist?.position.y ?? 0, over = (fig.waist?.rotation.x ?? 0) + act.bend, round = headLook.current + act.twist
        if (seen) fromChest(fig.root.worldToLocal(seen), over, round, up)
        crewLooks(K, seen, dt, HEAD_PIVOT, near ? fromChest(fig.root.worldToLocal(CHIN_L.copy(near.left)), over, round, up) : null, near ? fromChest(fig.root.worldToLocal(CHIN_R.copy(near.right)), over, round, up) : null)
      }
      if (fig.head) layHeadActing(act, fig.head, null, HEAD_PIVOT)
    }
    if (home) { layTrunkActing(home.a, fig.body); if (fig.head) layHeadActing(home.a, fig.head, null, HEAD_PIVOT) }
    if (fig.head && phoneK > 0) phoneHead(cell, fig.head, HEAD_PIVOT, CREW_EYE)
    if (fig.head) sipOn(fig.head, job?.sipHead, job?.sipPuff)
    // (item 675: a server's tray put by for an errand, their hands down at their sides, swinging as they walk (held out before them still,
    // at the tray's height, holding nothing, they went into the sink's cabinet as they stood at it); out to hold it and back eased, a
    // quarter second, not at once)
    // (off duty, nothing of the shop's carried and the hands their own (item 797))
    // (the stock keeper's hands out before him, his clipboard or what he carries (`carry`: a case, a roll, a box, a bag) in them, but where
    // whoever moves him puts them down (`handsDown`, item 854: held out holding nothing, they went into the stock room's cartons as he came
    // up to them))
    // (item 1977: the manager's, his board out as he goes round the stock with it (roasting/stockRound's `clip`, 0 .. 1))
    const board = role === 'manager' && !offDuty ? job?.clip ?? 0 : 0
    const carrying = !offDuty && (trays || (stocks && !job?.handsDown) || !!job?.carry || board > 0.5)
    const holdWant = carrying ? (trays && job?.trayDown && !job?.holding ? 0 : 1) : (role === 'cashier' || role === 'manager') && !offDuty ? 0.6 : 0
    // (eased back from what they held as it was held: a cook's hands, done carrying, went by the cashier's place on their way down)
    if (holdWant > 0) heldAs.current = carrying
    const holder = heldAs.current
    holdK.current = holdK.current < 0 ? holdWant : holdK.current + (holdWant - holdK.current) * Math.min(1, dt * 10)
    if (Math.abs(holdK.current - holdWant) < 0.003) holdK.current = holdWant
    const hold = holdK.current
    // (item 1211: their tray empty, turned up against them, eased there and back; with the hold, so put by it's nothing)
    // (item 1951: and at their phone: from there under their arm)
    const hugWant = trays && holder && !job?.trayDown && (job?.trayEmpty || phoning) ? 1 : 0
    const hugTo = trays && holder && !job?.trayDown ? job?.trayHug : undefined
    if (hugTo !== undefined) hugK.current = hugTo
    else hugK.current += (hugWant - hugK.current) * Math.min(1, dt * HUG_RATE)
    if (Math.abs(hugK.current - hugWant) < 0.002) hugK.current = hugWant
    const hug = hugK.current * hold
    asideK.current += ((job?.trayAside ?? 0) - asideK.current) * Math.min(1, dt * HUG_RATE)
    // (item 675: the tray lifted over the sink's top as they come up to it and go from it (GuestBar3D's trayLift, their own frame), the
    // hands under it with it)
    const lift = trays ? job?.trayLift ?? 0 : 0
    const hugY = HUG_AT.y + (hugTo !== undefined ? lift : 0)
    // (item 1555: squeezing past someone where it's tight (scene/people/passPose): side on, leant off them, the hands in before them. Sat, none of it;
    // at a job with their hands (the board, the fan, a cloth, the broom, a reach, their game, asleep on their feet), held in only; with something
    // held before them (a tray, what they carry), not turned nor leant by the figure: what's laid on a tray is the shop's to place, off it as the
    // figure turned under it; a server's turned by the shop, the tray and all, the tray lifted (pp.held))
    // (item 1691, the owner's 「我覺得這樣做狹窄空間的穿越很怪，動作請做細緻些。」: drawn in was their frame sized (narrower, taller), a server from
    // behind a narrow capsule. Held in now: the upper body a little back about the waist (the chest up, the belly in), the head and shoulders
    // turned to the other on it, a nod on it, all of it above the hands (they're on the body), so a tray held too; up on their toes and their steps
    // small (the body: a tray's kept level and still by STEADY below whatever the body does), not at a job with their hands, where it'd lift them
    // off it)
    let passTuck = 0
    {
      const pp = passPoseOf(o), satNow = sat || satK > 0
      const busy = viewer || !!job?.prep || !!job?.fanNow || job?.wipe !== undefined || job?.sweep !== undefined || job?.floorWipe !== undefined || !!job?.broom || !!job?.mop || job?.mopping !== undefined
        || (!!job?.handsAt && !(pp && loaded(pp, performance.now()))) || !!job?.reachR || !!job?.stoop || !!job?.stretch || slack || nap === 'doze' || !!job0?.onStair
      const held = !!holder && hold > 0.02, g = passGate.current, e = 1 - Math.exp(-8 * dt)
      if (pp) { pp.sat = satNow; pp.held = held && !satNow }
      g[0] += ((satNow || busy || held ? 0 : 1) - g[0]) * e
      g[1] += ((satNow || busy || held ? 0 : 1) - g[1]) * e
      g[2] += ((satNow ? 0 : 1) - g[2]) * e
      g[3] += ((satNow || busy ? 0 : 1) - g[3]) * e
      applyPassPose(o, pp, g[0], g[1])
      if (pp) pp.turned = pp.turn * g[0]
      passTuck = pp ? pp.tuck * g[0] : 0
      const up = passHoldOf(pp, g[2], PASS_HOLD_NOW)
      if (fig.waist) {
        if (up.back !== 0 || up.nod !== 0) fig.waist.rotation.x += up.nod - up.back
        const tw = up.look * PASS_HOLD.twist
        if (fig.waist.rotation.y !== tw) fig.waist.rotation.y = tw
      }
      const feet = passHoldOf(pp, g[3], PASS_HOLD_NOW)
      if (feet.step < 1 || feet.rise !== 0) fig.body.position.y = fig.body.position.y * feet.step + feet.rise
    }
    // (item 1701: lifting a hand to whoever's come in as they work, their head and shoulders turned to them a little (at the waist, half as
    // far as a free one turns the whole of them; STAFF_GAZE, the flow window's), their feet and hands where the work has them; eased back)
    {
      let want = 0
      if (gz && fig.waist && (glance || (greet?.hand && gzNow >= gz.from && gzNow < gz.until))) {
        const v = o.worldToLocal(LOOK_V.set(gz.x, o.matrixWorld.elements[13], gz.z))
        want = THREE.MathUtils.clamp(Math.atan2(v.x, v.z) - fig.body.rotation.y, -LOOK_MOST / 2, LOOK_MOST / 2)
      }
      headLook.current += (want - headLook.current) * Math.min(1, dt * LOOK_RATE)
      if (want === 0 && Math.abs(headLook.current) < 1e-3) headLook.current = 0
      if (fig.waist && headLook.current !== 0) fig.waist.rotation.y += headLook.current
    }
    if (act) layWaistActing(act, fig.body, fig.waist)
    if (home) layWaistActing(home.a, fig.body, fig.waist)
    // (item 1406: and put down on the bar beside a place they clear: where it is from them)
    const off0 = trays ? job?.trayOff?.[0] ?? 0 : 0, off1 = trays ? job?.trayOff?.[1] ?? 0 : 0, past = trays && job?.trayPush ? 1 + job.trayPush / Math.max(0.06, Math.hypot(off0, OBON_AT[2] + off1)) : 1
    const offX = off0 * past, offZ = (OBON_AT[2] + off1) * past - OBON_AT[2], trayTurn = trays ? job?.trayTurn ?? 0 : 0, aside = trays && holder && !job?.trayDown ? job?.trayByHand ?? 0 : 0
    // (item 1829: back from their own tray as it's lifted up before their chin (over the sink's top, by the bins): leant into their walk, their head down to what they're at, its
    // near edge was in their face, 5 cm of it)
    {
      let tip = 0
      if (lift > 0 && holder && !job?.trayDown && hold > hug && fig.head && fig.waist) {
        fig.head.updateMatrix(); fig.waist.updateMatrix(); fig.body.updateMatrix()
        HEAD_AT.set(0, HEAD_MID.up, HEAD_MID.on).applyMatrix4(fig.head.matrix).applyMatrix4(fig.waist.matrix).applyMatrix4(fig.body.matrix)
        const back = backFrom(HEAD_AT.y, HEAD_AT.z, TRAY_AT[1] + lift + 0.006, OBON_AT[2] - OBON_FIG.d / 2 + Math.max(0, offZ))
        // (item 1956: none from one held out to the side of them)
        if (back > 0) tip = Math.min(TRAY_BACK, back / HEAD_AT.y) * (hold - hug) * Math.max(0, 1 - Math.abs(offX) / (OBON_FIG.w / 2))
      }
      // (the tray set to the sink's edge, up from it easily: all of it in the one frame, their head came 10 cm forward)
      K.tray = tip >= K.tray || K.tray < 1e-3 ? tip : K.tray + (tip - K.tray) * Math.min(1, dt * 8)
      if (K.tray > 0) {
        fig.body.rotation.x -= K.tray
        if (job) job.tilt = (job.tilt ?? 0) - K.tray
      }
    }
    // (and their face out of the way of a hand a job has up by it: the weight over onto the other foot, or a little back; sat, back at the waist)
    {
      const by = !act || acting || job?.rest ? undefined : job?.handsAt
      if ((by || K.offX !== 0 || K.offZ !== 0) && fig.head && fig.waist) {
        fig.head.updateMatrix(); fig.waist.updateMatrix()
        HEAD_AT.set(0, HEAD_MID.up, HEAD_MID.on).applyMatrix4(fig.head.matrix).applyMatrix4(fig.waist.matrix)
        if (by) fig.root.updateWorldMatrix(true, false)
        crewGives(K, HEAD_AT, by ? fig.root.worldToLocal(CHIN_L.copy(by.left)) : null, by ? fig.root.worldToLocal(CHIN_R.copy(by.right)) : null, dt)
        if (rooted) fig.waist.rotation.x += K.offZ / (HEAD_AT.y - fig.waist.position.y)
        else if (K.offX !== 0 || K.offZ !== 0) {
          const b = fig.body, was = footLift(b.rotation.x, b.rotation.z, b.scale.x, b.scale.y), x = K.offZ / HEAD_AT.y, z = K.offX / HEAD_AT.y
          b.rotation.x += x; b.rotation.z -= z
          b.position.y += Math.max(0, footLift(b.rotation.x, b.rotation.z, b.scale.x, b.scale.y) - was)
          if (job) { job.tilt = (job.tilt ?? 0) + x; job.rock = (job.rock ?? 0) - z }
        }
      }
    }
    // (both hands where a job wants them in the world (item 177: the open sake bottle held at its foot and its neck as it's poured, a tokkuri
    // brought up onto the counter, a cup set down): eased to them and back as it begins and ends; each place to the hand on its side (the one
    // further along their +x to the +x hand), so the two never cross)
    const reach = job?.handsAt
    // (item 689: out and back over REACH_S, eased at both ends: a twelfth of what's left a frame, at double speed in a slow frame it was all
    // of it, the hand a metre in a frame to a plate on the bar)
    reachLin.current = Math.min(1, Math.max(0, reachLin.current + (reach ? 1 / REACH_S : -1 / reachFrom.current.s) * dt))
    reachK.current = reachLin.current * reachLin.current * (3 - 2 * reachLin.current)
    // (item 1392: till they're back: let go of as the job was done, the hands still out, the tray was gone for 0.15 s as they set off from each
    // place on the round for the settings, what was on it drawn on nothing)
    if (job?.trayHeld) trayKept.current = true
    else if (reachLin.current <= 0) trayKept.current = false
    // (item 1133: the right hand alone out to something and back (job's reachR: a plate taken up off the plating place onto the tray), eased
    // as a reach of both is)
    // (item 1613: or out on the shoulder of one they're shaking awake, pushing it to and fro, back as the shake ends)
    const one = job?.reachR ?? shakeHand(id)
    oneLin.current = Math.min(1, Math.max(0, oneLin.current + (one ? 1 : -1) * dt / REACH_S))
    oneK.current = oneLin.current * oneLin.current * (3 - 2 * oneLin.current)
    // (item 2026: their hand on what it's at as far off where the job has it as the motion editor's put it: a little higher on a door's edge, nearer in on a plate)
    const off = job?.act && !job.rest ? motionOf(job.act.id).touch : undefined
    if (one) { fig.root.updateWorldMatrix(true, false); fig.root.worldToLocal(oneAt.current.copy(one)); if (off) { oneAt.current.x += off[0]; oneAt.current.y += off[1]; oneAt.current.z += off[2] } }
    if (reach) {
      fig.root.updateWorldMatrix(true, false)
      const a = fig.root.worldToLocal(REACH_A.copy(reach.left)), b = fig.root.worldToLocal(REACH_B.copy(reach.right))
      if (a.x > b.x && !job?.handsKeep) { reachAt.current.R.copy(a); reachAt.current.L.copy(b) } else { reachAt.current.R.copy(b); reachAt.current.L.copy(a) }
      const F = reachFrom.current
      F.L.copy(reachAt.current.L).applyMatrix4(fig.body.matrix)
      F.R.copy(reachAt.current.R).applyMatrix4(fig.body.matrix)
      F.s = cook ? REACH_S * THREE.MathUtils.clamp(Math.max(F.L.distanceTo(REST.L), F.R.distanceTo(REST.R)) / REACH_NEAR, 1, REACH_LONG) : REACH_S
      if (off) { reachAt.current.R.x += off[0]; reachAt.current.L.x -= off[0]; reachAt.current.R.y += off[1]; reachAt.current.L.y += off[1]; reachAt.current.R.z += off[2]; reachAt.current.L.z += off[2] }
    } else if (reachLin.current > 0) {
      // (item 1829: back from where it was from where they stand, not from how they were bent over it: a cook straightening up from the board had his
      // hands swung up with him, back past his cheeks)
      fig.body.updateMatrix()
      LET_GO.copy(fig.body.matrix).invert()
      reachAt.current.L.copy(reachFrom.current.L).applyMatrix4(LET_GO)
      reachAt.current.R.copy(reachFrom.current.R).applyMatrix4(LET_GO)
    }
    handheld.visible = slack
    if (slack) handheld.position.y = HANDHELD_AT.y + Math.sin(t * 2.2 + seed) * 0.004
    // (item 1392: a tray held out flat kept level and steady in their upright frame whatever the body does (the tray's own, below), the hands'
    // hold under it with it; less so as an empty one's hugged to them)
    const steady = trays && holder
    if (steady) { fig.body.updateMatrix(); STEADY_M.copy(fig.body.matrix).invert() }
    // (item 1951: turned whole as they held their phone last frame: set again from here)
    if (cell.turned) { fig.handL?.rotation.set(0, 0, 0); fig.handR?.rotation.set(0, 0, 0) }
    // (the left hand and then the right, by index: a list of the two made every frame for each of them before (item 804))
    for (let hi = 0; hi < 2; hi++) {
      const hand = hi === 0 ? fig.handL : fig.handR, rest = hi === 0 ? REST.L : REST.R, sd = hi === 0 ? -1 : 1
      if (!hand) continue
      // (wiping the floor: the right hand on the cloth, going round with it, the left on the knee)
      if (job?.floorWipe !== undefined) {
        const p = floorWipePose(WIPE_AT.set(...(job.wipeAt ?? [0.05, 0.004, 0.62])), job.floorCloth?.at)
        hand.position.copy(sd > 0 ? p.right : p.left)
        hand.rotation.set(sd > 0 ? -1.2 : -0.5, 0, 0)
        continue
      }
      // (sweeping up broken glass: both hands on the long broom's handle, the right above the left, going with it from side to side (item 1710))
      if (job?.sweep !== undefined) {
        const p = ownerSweepPose(job.sweep)
        hand.position.copy(sd > 0 ? p.upper : p.lower)
        hand.rotation.set(-0.5, 0, 0)
        continue
      }
      // (item 1710: mopping, both hands on the mop's handle, going with it; the long things carried upright, up at the belly: the dustpan in
      // the left, the broom or the mop in the right (a job's places in the world have them first: taken off the wall, the mop wrung))
      if (job?.mopping !== undefined) {
        const p = mopPose(job.mopping)
        hand.position.copy(sd > 0 ? p.upper : p.lower)
        hand.rotation.set(-0.5, 0, 0)
        continue
      }
      if (!job?.handsAt && ((job?.broom && job.sweep === undefined) || (job?.mop && sd > 0))) {
        carryHand(hand.position, sd > 0, job)
        hand.position.y += Math.sin(t * 6 + seed + (sd > 0 ? 0 : 1.3)) * 0.006 * walk
        hand.rotation.set(-0.3, 0, 0)
        continue
      }
      if (slack) {
        const thumb = Math.max(0, Math.sin(t * (sd > 0 ? 13 : 11) + seed + (sd > 0 ? 1.7 : 0))) * 0.012
        hand.position.set(sd * HANDHELD_GRIP, HANDHELD_AT.y - 0.004 + thumb, HANDHELD_AT.z)
        hand.rotation.set(HANDHELD_TIP, 0, 0)
        continue
      }
      if (satK >= 1) {
        // (on the counter in front, a little apart; a spell of tapping at the keys every so often, a hand at a time) (0.45 up: at 0.4 they
        // rested 6 cm down in the till's counter all the while the cashier sat, item 387)
        const tap = tapping ? Math.max(0, Math.sin(t * 14 + (sd > 0 ? Math.PI : 0))) * 0.03 : 0
        // (at a counter of its own height (a number): the two hands nearer, round what's before them)
        // (item 1060: the hands a third bigger reach that much further down: up by it, on the counter, not in it (the till's, 5.9 cm))
        hand.position.set(sd * (typeof seated === 'number' ? 0.1 : 0.15), (typeof seated === 'number' ? seated : 0.45) + HAND_LIFT + tap, typeof seated === 'number' ? 0.3 : 0.34)
        hand.rotation.set(-0.5, 0, 0)
        continue
      }
      // (held out in front (a tray, a clipboard), together at the front (the cashier), swinging as they walk, or the fan waved)
      const swing = walk * Math.sin(ph + (sd > 0 ? Math.PI : 0)) * 0.07
      // (item 1420: under the oblong tray's short ends, turned with it as it's put down)
      // (with it put by for something else held before them (a takeaway's bag, the skewers): out for that as they were)
      const out = trays && holder && !job?.trayDown
        ? HAND_OUT.set(sd * OBON_HAND_X * (sd * offX > 0 ? 1 - aside : 1), 0, -0.02).applyAxisAngle(UP_Y, trayTurn).add(STEADY_P.set(offX, OBON_HAND_Y + lift, OBON_AT[2] + offZ))
        : HAND_OUT.set(sd * (holder ? 0.13 : 0.12) + (holder ? offX : 0), holder ? TRAY_AT[1] - 0.04 + lift : 0.22, holder ? TRAY_AT[2] - 0.02 + offZ : 0.26)
      if (steady) out.lerp(STEADY_P.copy(out).applyMatrix4(STEADY_M), 1 - hug)
      // (item 2012: held out to a side of them it's on that side's hand, under its middle, as they toss off it; the other's off it: at its far end and its near, the one was half as far
      // again as an arm goes)
      hand.position.lerpVectors(rest, out, sd * offX > 0 ? hold : hold * (1 - aside))
      if (!holder) hand.position.z += swing
      else if (hold < 1) hand.position.z += swing * (1 - hold)
      hand.rotation.x = holder ? -1.1 * hold : 0
      // (item 1211: the tray empty, hugged upright: the hands either side of it on its rim)
      if (holder && hug > 0.001) {
        hand.position.lerp(HUG_HAND.set(sd * HUG_HAND_X + asideK.current, hugY, HUG_AT.z + 0.004), hug)
        hand.rotation.x += (-0.25 - hand.rotation.x) * hug
      }
      // (item 676: the hand on a side that's up against something as they go by it drawn in to their side, as one does squeezing past: a server
      // going by the cats' stand at the door to clear a place had a hand 23 cm in it)
      {
        // (item 693: walking as they're seen to (`walk`, from how far they've gone), not only as whoever moves them says: the servers are moved by
        // GuestBar3D, which says neither, and their hands were never drawn in, told to or not; a server going to the sink with their tray put by
        // went along its cabinet with a hand into the washer's front)
        // (item 1555: and both squeezing past someone, stood or walking)
        // (item 1820: and stood in a lane one body wide (`narrow`): let out as they stopped, their sleeves went 3 cm into the stock beside it)
        const ti = sd > 0 ? 1 : 0, want = going || walk > 0.3 || passTuck > 0.5 || job?.narrow ? Math.max((sd > 0 ? job?.tuckR : job?.tuckL) ?? 0, passTuck) : 0
        // (in and out over TUCK_EASE_S, eased at both ends (item 693: a twelfth of what was left a frame, a slow frame at double speed took it in
        // at once, 0.2 to 0.33 of their frame, 30 to 55 cm, the Tester window's))
        tuckLin.current[ti] = Math.min(1, Math.max(0, tuckLin.current[ti] + (want > 0.5 ? 1 : -1) * dt / TUCK_EASE_S))
        tuckK.current[ti] = tuckLin.current[ti] * tuckLin.current[ti] * (3 - 2 * tuckLin.current[ti])
        const tk = tuckK.current[ti]
        const tkh = holder ? tk * (1 - hold) : hold < 1 ? tk : 0
        if (tkh > 0.002) { hand.position.x += (sd * TUCK_X - hand.position.x) * tkh; hand.position.z += (TUCK_Z - hand.position.z) * tkh }
      }
      // (item 1409: getting up onto their seat: their hands at their sides, then up, then out over the counter, and back the other way round as they get
      // down. Out before them all the way, and as they walked in and home, a cashier's went down through the counter's top and its end. Item 1546: low and
      // close before them as they go up (CLIMB_HAND), not out at their sides: got up onto the till's chair from beside it, as they turned to the counter
      // one hand went into the low stool's legs and the other the takeaways' bags on the barrel)
      if (satK > 0) {
        const up = THREE.MathUtils.smoothstep(satK, 0.5, 0.84), out = THREE.MathUtils.smoothstep(satK, 0.7, 1)
        hand.position.lerp(CLIMB_AT.set(sd * CLIMB_HAND[0], CLIMB_HAND[1], CLIMB_HAND[2]), THREE.MathUtils.smoothstep(satK, 0, 0.3))
        hand.position.x += (sd * 0.15 - hand.position.x) * out
        hand.position.y += (0.45 + HAND_LIFT - hand.position.y) * up
        hand.position.z += (0.34 - hand.position.z) * out
        hand.rotation.x += (-0.5 - hand.rotation.x) * out
      }
      if (job?.stretch) {
        // (finishing up: both arms up over the head in a long stretch, swaying a little)
        hand.position.set(sd * 0.16, 0.95 + Math.sin(t * 1.6) * 0.03, 0.02)
        hand.rotation.x = 0
      }
      if (job?.prep) {
        // (getting ready at a worktop: one hand down on it, the other going round over it, wiping it down (item 1829: the two of them were a
        // hand's length under the table's top, chopping at nothing where nobody could see them))
        const y = (job.prepTop ?? 0.5) + 0.07, a = t * 7
        if (sd > 0) hand.position.set(0.16, y, 0.37)
        else hand.position.set(-0.08 + 0.1 * Math.sin(a), y, 0.42 + 0.05 * Math.cos(a))
        hand.rotation.x = -0.9
      }
      if (job?.shape !== undefined) {
        // (shaping a rice ball by the rice tub (item 129; the third cook's at the counter are guestbar/platerActing's): the hands cupped round it before
        // them, the right on top pressing down on it and the left under it, coming together and easing apart three times over; as far apart as the ball
        // between them's thick, 6 cm since items 1824 and 1831)
        const k = job.shape * Math.PI * 2 * 3, press = 0.5 - 0.5 * Math.cos(k), y = job.shapeAt ?? TRAY_AT[1], z = TRAY_AT[2]
        if (sd > 0) hand.position.set(0.02 + 0.015 * Math.sin(k * 0.5), y + 0.114 - 0.024 * press, z)
        else hand.position.set(-0.03, y - 0.076, z + 0.01)
        hand.rotation.x = sd > 0 ? -1.5 : -0.3
      }
      if (job?.scrub !== undefined) {
        // (washing up at the sink (the owner's, 2026-11-12: the servers had no washing motion): both hands down in front into the basin, the
        // right scrubbing round on the plate, the left holding it, a little dip of the head's height in the arms' reach)
        const k = job.scrub * Math.PI * 10 + (sd > 0 ? 0 : 1.6)
        // (at the basin's height (the counter's top a little over the waist) and out in it, over the plate under the tap: at 0.27 they were
        // down at the knees, on the floor as seen; 0.36 out, they stopped at the counter's front edge)
        hand.position.set(sd * 0.1 + Math.sin(k) * (sd > 0 ? 0.07 : 0.02), 0.64 + (sd > 0 ? Math.abs(Math.sin(k * 0.5)) * 0.03 : 0), 0.6 + Math.cos(k) * (sd > 0 ? 0.04 : 0.01))
        hand.rotation.x = -0.9
        // (item 1407: a cloth wrung out: up out of the water by its two ends, twisted one against the other, a squeeze and another)
        if (job.wring) {
          hand.position.lerp(WRING_V.set(sd * WRING_AT.x, WRING_AT.y, WRING_AT.z), job.wring)
          hand.rotation.x += sd * job.wring * (0.5 + 0.28 * Math.sin(t * 13))
        }
      }
      if (cook && fanning.current && sd > 0) {
        // (item 1135: the hand low out in front over the fire, the forearm going a little down and in with each flick of the fan (it was
        // held up at the chest and the fan waved side to side, like waving to someone))
        const st = fanStroke(t)
        hand.position.set(0.12, 0.42 - st * 0.02, 0.34 + st * 0.012)
        hand.rotation.z = 0
      } else hand.rotation.z = 0
    }
    // (item 1684: and going by the one they're going out with, a little wave of the right hand, if it's free (nothing held, out to, at, or
    // sat at): up beside the shoulder, close in, a couple of flicks, down again; nothing near enough before them there to go into)
    // (item 2023: hugging an empty tray, to a customer kept waiting: the hand off its rim for it, the other keeping it to them)
    if ((greet?.wave || patFar) && fig.handR && (!holder || (!!greet?.over && hug > 0.9)) && !reach && !one && !slack && satK <= 0 && !job?.prep && job?.scrub === undefined && job?.shape === undefined
      && !job?.stretch && !job?.carry && job?.wipe === undefined && !(cook && fanning.current)) {
      // (item 2026: the staff's table's own `wave`, as the motion editor has it)
      layHandActing(waveOf(greetS, motionOf('wave')), 1, fig.handR)
    }
    // (item 1701: busy as someone comes in, a hand lifted to them a moment (game/staff/greetMoves' handUpOf): the right if it's free, else the
    // left, neither with both at something (a tray or what's carried, both out to a reach, the board, the sink, a rice ball, the broom, the
    // handheld, getting up onto their seat, told off); walking, at the till, at the fire with the fan in the other hand, all the same)
    if (greet?.hand && greetS > 0) {
      const both = (!!holder && hold > 0.3) || !!reach || slack || (satK > 0 && satK < 1) || !!job?.prep || job?.scrub !== undefined || job?.shape !== undefined
        || !!job?.stretch || job?.sweep !== undefined || job?.floorWipe !== undefined || !!job?.broom || hang > 0.001
      const side = handFor(both, both || !!one || (cook && fanning.current) || job?.wipe !== undefined)
      const hu = handUpOf(greetS), hand = side > 0 ? fig.handR : side < 0 ? fig.handL : null
      if (hand && hu.up > 0) {
        hand.position.lerp(HAND_UP_V.set(side * HAND_UP[0], HAND_UP[1], HAND_UP[2]), hu.up)
        hand.rotation.x *= 1 - Math.min(1, hu.up)
        hand.rotation.z = -side * hu.tilt
      }
    }
    // (item 1701: a pat on the shoulder of one they get on with as they go home, stood and free (as the wave's, but holding: what they last held
    // stays `holder` after it's put by): out to it on the side they're on, two pats, back; the shoulder's at their own's height)
    if (greet?.pat && !greet.hand && !patFar && greetS > 0 && walk < 0.2 && !(holder && hold > 0.05) && !reach && !one && !slack && satK <= 0 && !job?.prep
      && job?.scrub === undefined && job?.shape === undefined && !job?.stretch && !job?.carry && job?.wipe === undefined && !(cook && fanning.current)) {
      const po = patOf(greetS)
      if (po.out > 0) {
        fig.root.updateWorldMatrix(true, false)
        const l = fig.root.worldToLocal(PAT_V.set(greet.pat.x, fig.root.matrixWorld.elements[13], greet.pat.z)), side = patSide(l.x)
        const hand = side > 0 ? fig.handR : fig.handL
        if (hand) {
          patTarget(l.x, l.z, side, PAT_T)
          hand.position.lerp(PAT_V.set(PAT_T.x, PAT_T.y - po.dip, PAT_T.z), po.out)
          hand.rotation.x += (-1.2 - hand.rotation.x) * po.out
        }
      }
    }
    // (item 1694: and their hands drawn in low before them, clasped, if they're free (as the wave's))
    if (hang > 0.001 && !holder && !reach && !one && !slack && satK <= 0 && !job?.prep && job?.scrub === undefined && job?.shape === undefined
      && !job?.stretch && !job?.carry && job?.wipe === undefined && !(cook && fanning.current)) {
      for (let hi = 0; hi < 2; hi++) {
        const hand = hi === 0 ? fig.handL : fig.handR, sd = hi === 0 ? -1 : 1
        if (!hand) continue
        hand.position.lerp(HANG_AT_V.set(sd * HANG_HANDS[0], HANG_HANDS[1], HANG_HANDS[2]), hang)
        hand.rotation.x *= 1 - hang
      }
    }
    // (item 2023: and together low before them as they bow to a customer, what they carried put by first)
    if (clasp > 0.001 && !(holder && hold > 0.05) && !reach && !one && satK <= 0) {
      for (let hi = 0; hi < 2; hi++) {
        const hand = hi === 0 ? fig.handL : fig.handR, sd = hi === 0 ? -1 : 1
        if (!hand) continue
        hand.position.lerp(HANG_AT_V.set(sd * BOW_HANDS[0], BOW_HANDS[1], BOW_HANDS[2]), clasp)
        hand.rotation.x *= 1 - clasp
      }
    }
    // (item 1827: their arms with what they're acting out, those that are free)
    if (showing) { if (fig.handL) layHand(A.p, fig.handL, -1); if (fig.handR) layHand(A.p, fig.handR, 1) }
    // (item 1829: their head as it's nodded now, its middle, for their hands to go round)
    if (fig.head && fig.waist) { fig.head.updateMatrix(); fig.waist.updateMatrix(); HEAD_AT.set(0, HEAD_MID.up, HEAD_MID.on).applyMatrix4(fig.head.matrix).applyMatrix4(fig.waist.matrix) }
    // (item 1931: at a drinks fridge, their sleeves drawn out to their hands as far as those are out, as a customer's)
    // (item 1954: and at the till's phone, on its marble)
    reachArm(fig.handL, home ? home.l.arm * home.l.k : Math.max(job?.armL ?? 0, job?.handsAt?.arm ?? 0) * reachK.current)
    reachArm(fig.handR, home ? home.r.arm * home.r.k : Math.max(job?.armR ?? 0, job?.handsAt?.arm ?? 0) * reachK.current)
    // (item 1960: upstairs, their hands at what they're doing there: with their body, or (`on`) where it is on the table however they lean)
    if (home) {
      fig.body.updateMatrix(); UNDO.copy(fig.body.matrix).invert()
      if (fig.handL) homeHand(home.l, fig.handL, UNDO)
      if (fig.handR) homeHand(home.r, fig.handR, UNDO)
    }
    if (reachK.current > 0.002) {
      // (up first, then out to it, and back the same way: in a line from their side to what's on a counter as high as their chin, the hand
      // went through the counter's front and its top's slab on its way (item 509: the third cook's at the rice, the soup, the grater))
      const k = reachK.current, up = 1 - (1 - k) ** 3, out = k ** 3
      for (let hi = 0; hi < 2; hi++) {
        const hand = hi === 0 ? fig.handL : fig.handR, sd = hi === 0 ? -1 : 1
        if (!hand) continue
        const to = sd > 0 ? reachAt.current.R : reachAt.current.L
        // (item 675: down into what's lower, out over it first, then down: into the sink's basin from over its top, down first, the hand went
        // through its top's front edge, 7.5 cm)
        const down = to.y < hand.position.y, from = REACH_FROM.copy(hand.position)
        hand.position.set(hand.position.x + (to.x - hand.position.x) * (down ? up : out), hand.position.y + (to.y - hand.position.y) * (down ? out : up),
          hand.position.z + (to.z - hand.position.z) * (down ? up : out))
        // (item 1829: not through their own cheek to what's before their chin)
        roundHim(hand.position, from, to, HEAD_AT)
        hand.rotation.x += (-0.9 - hand.rotation.x) * reachK.current
        hand.rotation.z *= 1 - reachK.current
      }
    }
    // (item 1133: the right hand alone out to it, up first then out as a reach of both goes, the left under the tray's middle holding it alone)
    if (oneK.current > 0.002 && reachK.current < 0.002) {
      const k = oneK.current, up = 1 - (1 - k) ** 3, out = k ** 3
      if (fig.handR) {
        const hand = fig.handR, to = oneAt.current, down = to.y < hand.position.y
        hand.position.set(hand.position.x + (to.x - hand.position.x) * (down ? up : out), hand.position.y + (to.y - hand.position.y) * (down ? out : up),
          hand.position.z + (to.z - hand.position.z) * (down ? up : out))
        hand.rotation.x += (-0.9 - hand.rotation.x) * k
        // (item 1420: on its way across before them to something on their left, kept out in front of the belly, never through it (a straight
        // line from the tray's right end to a plate by their left side went in front of the belly only so far as the two were out before them))
        if (Math.abs(hand.position.x) < ONE_BODY_X && hand.position.y > ONE_BODY_Y[0] && hand.position.y < ONE_BODY_Y[1]) hand.position.z = Math.max(hand.position.z, ONE_FRONT)
      }
      if (fig.handL) fig.handL.position.x += (ONE_HOLD_X - fig.handL.position.x) * k
    }
    // (item 1407: the right hand to the cloth at their waist, drawn out of it or tucked back in, whatever else it's at; from as far off as the tray's other side
    // limitHand has it there a moment late: it stays till the cloth's gone over, and goes on from there)
    const tucked = who.female ? WAIST.f : WAIST.m, toCloth = !job?.cloth ? 0 : clothAt.current.late > 0 ? 1 : Math.min(1, job.cloth.at)
    if (fig.handR && toCloth > 0.001) { toWaist(fig.handR, tucked, toCloth); offHead(fig.handR.position, tucked, toCloth, handWas.current.R.y) }
    // (item 1951: at their phone: both hands to it from wherever they are otherwise (at their sides, on the till's counter, on their tray's rim), and back; the tray under their arm meanwhile)
    cell.tuck += ((phoning && cell.stow < 0 && !home ? 1 : 0) - cell.tuck) * Math.min(1, dt * PHONE_TUCK)
    if (cell.tuck < 0.002) cell.tuck = 0
    if (fig.handR && fig.handL && fig.phone && fig.point) {
      if (phoning) phoneHands(cell, cell.e?.stance ?? (satK < 1 ? 'stand' : job?.counter ? 'counter' : 'sit'), fig.handR, fig.handL, fig.phone, fig.point, fig.head, t, (trays && holder && !job?.trayDown) || stocks || board > 0.5 ? UNDER_HAND : null)
      else phoneAway(cell, fig.phone, fig.point)
    }
    // (item 689: no hand across more than HAND_SPEED of their own frame a second (the game's): a pose put on at once (the scrub at the sink,
    // a stretch, the board's), a reach eased in a frame or two at double speed in a slow frame, and a hand went a metre in one frame (a
    // reach to a plate 1.07, the plater's 0.97, the scrub 0.72); a hand moving as it should (the scrub's own round 2.2, the knife 0.6) is
    // well within it)
    // (reaching too: a job's places changed while the hand was out at them (from the plate on the bar to the cloth for the wipe) moved it a
    // metre in a frame; kept to it the way up first or out first, it keeps clear of a counter's edge as the reach itself does)
    // (item 1829: a cook's eased off and in as well: at that and no more they were off at it and stopped dead; everyone's round their own head and body)
    const atIt = reachK.current > 0.002 || slack || phoning || job?.sweep !== undefined || job?.mopping !== undefined || job?.floorWipe !== undefined || !!job?.broom || !!job?.mop || job?.shape !== undefined || !!home
    if (fig.handL) { if (cook) handOn(handWays.current.L, fig.handL.position, dt, HEAD_AT); else limitRound(fig.handL, handWas.current.L, handWas.current.set, dt, atIt) }
    if (fig.handR) { if (cook) handOn(handWays.current.R, fig.handR.position, dt, HEAD_AT); else limitRound(fig.handR, handWas.current.R, handWas.current.set, dt, atIt || oneK.current > 0.002 || toCloth > 0.001) }
    if (fig.handR && toCloth > 0.001) { offHead(fig.handR.position, tucked, toCloth, fig.handR.position.y); handWas.current.R.copy(fig.handR.position) }
    handWas.current.set = true
    // (items 1828, 1829: and their hands' own of the acting, as far as what they're at leaves them to it: out at something, none. What they
    // hold is drawn from where they stand (GuestBar3D's, Roasting's), and so's the top they're working at: the hands there kept where they'd be with their
    // body as it was before it, the lean of their work (KEPT) and no more, or it all went about in what they hold. Not told to handWas: it'd add up)
    if (act) {
      const told = !!acting || job?.act?.free !== undefined
      // (nor of one drawn in to their side as they go by something: swung with their steps, it went into their belly)
      // (item 1951: nor of one at their phone: the finger's on the glass)
      K.r = toShare(K.r, told ? 1 : 1 - Math.max(reachK.current, oneK.current, tuckK.current[1], phoneK), dt)
      K.l = toShare(K.l, told ? 1 : 1 - Math.max(reachK.current, tuckK.current[0], phoneK), dt)
      // (done at it and still bent over it, as they were till they're up again: their hands went down with the lean into what they were let go over)
      const at = !!job?.prep || job?.shape !== undefined || job?.scrub !== undefined, held = holder && !trays && (!stocks || job?.carry) ? hold : 0, up = workLean < 0.03
      K.kept = toShare(K.kept, acting || steady ? 0 : at ? 1 : up ? held : Math.max(held, K.kept), dt)
      K.bent = toShare(K.bent, job?.prep ? 0 : at || held > 0 || up ? 1 : K.bent, dt)
      const kept = K.kept * (1 - reachK.current)
      if (kept > 0.001) {
        fig.body.updateMatrix()
        // (over a worktop's top itself nothing of the lean: it took them down into it, 12 cm)
        UNDO.copy(fig.body.matrix).invert().multiply(KEPT.makeRotationX(workLean * K.bent).setPosition(0, 0, (job?.leanBack ?? 0) * K.bent))
        if (fig.handL) fig.handL.position.lerp(KEPT_P.copy(fig.handL.position).applyMatrix4(UNDO), kept)
        if (fig.handR) fig.handR.position.lerp(KEPT_P.copy(fig.handR.position).applyMatrix4(UNDO), kept)
      }
      if (fig.handR) layHandActing(act, 1, fig.handR, null, K.r)
      if (fig.handL) layHandActing(act, -1, fig.handL, null, K.l)
    }
    if (job?.pin) pinHand(job.pin.side > 0 ? fig.handR : fig.handL, job.pin)
    if (fig.fan && fig.handR) {
      const shown = cook && fanning.current
      fig.fan.scale.setScalar(shown ? 1 : 0)
      fig.fan.visible = shown
      // (item 1135: its paper out ahead over the coals, flicked down at them and lifted back: scene/uchiwa's fanStroke)
      if (shown) { fig.fan.position.copy(fig.handR.position).add(FAN_OFF); fig.fan.rotation.set(FAN_TILT + fanStroke(t) * FAN_FLICK, 0, -0.1) }
    }
    // (item 1829: a cook's knife in the right hand, as it's drawn from where it stands (`down`) and as it cuts: its edge along the board however
    // the body's leant and turned to it, its point up with the wrist between the cuts)
    if (fig.knife && fig.handL) {
      const kn = cook ? job?.knife : undefined, out = kn ? kn.k : 0
      fig.knife.scale.setScalar(out > 0.001 ? out : 0)
      if (kn && out > 0.001) {
        const cut = KNIFE_PITCH - (act ? act.lw * K.l : 0)
        fig.knife.position.copy(fig.handL.position)
        fig.knife.position.y -= kn.low ?? 0
        fig.knife.quaternion.copy(fig.body.quaternion).invert().multiply(KNIFE_Q.setFromEuler(KNIFE_E.set(cut + (Math.PI / 2 - cut) * kn.down, kn.yaw ?? 0, kn.roll ?? 0)))
      }
    }
    // (what's on the board before him: each where it is as he stands, his body's own bends undone; none of what isn't there)
    if (fig.bits) {
      const on = job?.board
      if (on) { fig.body.updateMatrix(); BIT_UNDO.copy(fig.body.matrix).invert() }
      for (let i = 0; i < fig.bits.length; i++) {
        const b = fig.bits[i], q = on ? on[i] : null, k = q ? q.k : 0
        if (q && k > 0.001) b.matrix.compose(BIT_P.set(q.x, q.y, q.z), BIT_Q.setFromEuler(BIT_E.set(0, q.turn, q.roll)), BIT_S.setScalar(k)).premultiply(BIT_UNDO)
        else if (b.scale.x > 0) b.matrix.makeScale(0, 0, 0)
        else continue
        b.scale.setScalar(k > 0.001 ? 1 : 0)
        b.matrixWorldNeedsUpdate = true
      }
    }
    // (and his long chopsticks, from the right hand to where their tips are)
    if (fig.sticks && fig.handL) {
      const st = cook ? job?.sticks : undefined, out = st ? st.k : 0
      fig.sticks.scale.setScalar(out > 0.001 ? out : 0)
      if (st && out > 0.001) {
        fig.sticks.position.copy(fig.handL.position)
        fig.sticks.quaternion.setFromUnitVectors(AHEAD, fig.body.worldToLocal(STICKS_TO.copy(st.tip)).sub(fig.handL.position).normalize())
      }
    }
    // (the stock keeper's clipboard, held up while they stand; item 1820: not with something else in their hands, or their hands at it: stood still at
    // the water bottles' rack, it came out before him, in the bottle he'd just taken in his arms)
    // (item 1977: a driver's, his delivery note, only as he has it signed)
    fig.clip?.scale.setScalar(role === 'stock' && !offDuty && !going && !slack && !reach && !job?.carry && (!isCourier || !!job?.note) ? 1 : smooth01(board))
    // (item 1951: tucked under his arm while he's at his phone)
    if (fig.clip && (cell.tuck > 0 || fig.clip.userData.under)) {
      const k = smooth01(cell.tuck)
      fig.clip.userData.under = k > 0
      fig.clip.quaternion.slerpQuaternions(FLAT_TURN, UNDER_CLIP, k)
      fig.clip.position.copy(CLIP_MID).lerp(UNDER_CLIP_AT, k).sub(HUG_P.copy(CLIP_MID).applyQuaternion(fig.clip.quaternion))
      fig.clip.position.x -= 0.1 * Math.sin(Math.PI * k)
    }
    // (item 1602: his toilet roll or his box of tissues, while guestbar/stocker has him carry one (his group's `holds`))
    const holds = stocks && !offDuty ? job?.holds : undefined
    fig.roll?.scale.setScalar(holds === 'roll' ? 1 : 0)
    fig.tissue?.scale.setScalar(holds === 'tissue' ? 1 : 0)
    // (a server's broom: swept, or carried at their side in their right hand, there and back; their tray put by meanwhile)
    // (item 1304: the pan carried in the left hand as the broom is in the right, both taken up off the stock room's stand and put back there)
    poseSweepSet(broom, pan, job, fig.handL?.position ?? REST.L, fig.handR?.position ?? REST.R)
    // (item 1710: the mop, worked over the floor, carried, wrung out in its bucket)
    poseMop(mop, job, fig.handR?.position ?? REST.R)
    if (cloths) {
      // (item 1407: their cloths, where their hands are now; the bar's tucked in at their waist, swinging out a little from it as they walk; stooped, up with
      // the belt it's in (as much of the waist's turn as their clothes take there) and a little further out from them, hanging straight still)
      const held = job?.cloth, floor = job?.floorCloth, b = fig.waist, handR = fig.handR?.position ?? REST.R
      cloths.table.mesh.visible = !!held
      if (!held) { clothAt.current.k = -1; clothAt.current.late = 0 }
      if (held) {
        HOME_P.copy(tucked.at)
        HOME_Q.setFromAxisAngle(UP_Y, tucked.turn).multiply(HELD_SWAY.setFromAxisAngle(X_AXIS, -0.06 * walk * (0.5 + 0.5 * Math.sin(ph * 2))))
        if (b && bend.current > 0.001) {
          const band = (b.userData.band as number | undefined) ?? 0.07, y = tucked.at.y - b.position.y, z = tucked.at.z, c = Math.cos(b.rotation.x), s = Math.sin(b.rotation.x)
          const on = smooth01((y + band) / (2 * band)), out = 0.0065 * down
          HOME_P.x += Math.sin(tucked.turn) * out
          HOME_P.y += on * (y * c - z * s - y)
          HOME_P.z += on * (y * s + z * c - z) + Math.cos(tucked.turn) * out
        }
        // (gone over only with the hand at it: the hand late, it flew a forearm's length to it)
        const c = clothAt.current, most = (2 * dt) / WAIST_BEAT.grab
        if (c.k < 0) c.k = held.k
        else if (c.late > CLOTH_LATE || handR.distanceTo(HOME_P) < CLOTH_NEAR) c.k += Math.max(-most, Math.min(most, held.k - c.k))
        c.late = Math.abs(held.k - c.k) < 1e-4 ? 0 : c.late + dt
        poseHeld(cloths.table, held, smooth01(c.k), who.female ? CLOTH_SHAPE.waistF : CLOTH_SHAPE.waistM, handR, fig.handL?.position ?? REST.L, 0.12 * walk * Math.sin(ph))
      }
      cloths.floor.mesh.visible = !!floor
      if (floor) poseFloorCloth(cloths.floor, floor, pan, job?.floorWipe !== undefined ? job.wipeAt : undefined, handR)
    }
    // (nor while they're down wiping the floor)
    // (nor while both hands are at a job (pouring the sake, item 177))
    // (nor while they're on an errand (GuestBar3D's trayDown: the till, the skewers, the sink, sweeping up): the tray's put down for it, picked
    // up again at their place, item 249)
    // (picked up again once their hands are out for it (item 675: they come out to it eased now); lifted with them over the sink's top)
    // (item 1381: kept in the left hand while the right works at the bins by the sink, both at their places then)
    fig.tray?.scale.setScalar(trays && !offDuty && !job?.broom && !job?.mop && job?.mopping === undefined && job?.mopAt === undefined && job?.floorWipe === undefined && !job?.trayDown && (reachK.current < 0.5 || trayKept.current) && hold > 0.9 ? 1 : 0)
    if (fig.tray && trays) {
      // (item 1392) held out flat: level and steady in their upright frame whatever the body does (its bob and sway as they walk, its lean
      // into a stride or to their work, its looking round, its breath and its jelly's stretch), where GuestBar3D lays what's carried on it
      // (its trayAt, from where they stand and face). Moved with the body it was 2.7 cm ahead of that and 9 mm under it in a stride, tipped
      // 4.6 degrees forward and rocking 4 either way, a stack of soy dishes on it over its back rim; and stood still, up and down 2.5 mm with
      // their breath and up 1 cm in a jelly. The hands' hold under it goes with it (above); shown or not as it was (its scale, above)
      const shown = fig.tray.scale.x
      fig.body.updateMatrix()
      // (the body undone whole, as the tray's matrix: bent to their work and stretched by a jelly at once, what undoes it isn't a place, a turn
      // and a scale any more, and put as those the tray rose 1 cm through the dishes on it)
      STEADY_M.copy(fig.body.matrix).invert().multiply(STEADY_L.makeTranslation(offX, lift, offZ))
      // (item 1420: turned about its own middle as it's put down, square to the counter)
      if (trayTurn !== 0) STEADY_M.multiply(STEADY_L.makeTranslation(OBON_AT[0], OBON_AT[1], OBON_AT[2])).multiply(TURN_M.makeRotationY(trayTurn)).multiply(STEADY_L.makeTranslation(-OBON_AT[0], -OBON_AT[1], -OBON_AT[2]))
      fig.tray.matrixAutoUpdate = false
      if (hug > 0.001) {
        STEADY_M.decompose(fig.tray.position, fig.tray.quaternion, STEADY_S)
        // (item 1211: its middle eased from where it's held out flat to against them, turned up about it; with them as they go, from steady)
        HUG_Q.slerpQuaternions(FLAT_TURN, HUG_TURN, hug)
        HUG_C.set(OBON_AT[0] + offX, OBON_AT[1] + lift, OBON_AT[2] + offZ).lerp(HUG_P.copy(HUG_AT).setY(hugY).setX(asideK.current), hug)
        // (item 1951: and under their arm while they're at their phone, round the front of them to it)
        if (cell.tuck > 0) {
          const k = smooth01(cell.tuck)
          HUG_Q.slerp(UNDER_TURN, k)
          HUG_C.lerp(UNDER_AT, k)
          HUG_C.x -= 0.12 * Math.sin(Math.PI * k); HUG_C.z += 0.1 * Math.sin(Math.PI * k)
        }
        fig.tray.position.lerp(HUG_C.sub(HUG_P.set(OBON_AT[0], OBON_AT[1], OBON_AT[2]).applyQuaternion(HUG_Q)), hug)
        fig.tray.quaternion.slerp(HUG_Q, hug)
        fig.tray.matrix.compose(fig.tray.position, fig.tray.quaternion, STEADY_S.lerp(HUG_ONE, hug).multiplyScalar(shown))
      } else fig.tray.matrix.copy(STEADY_M).scale(STEADY_S.setScalar(shown))
      fig.tray.matrixWorldNeedsUpdate = true
    }
    // (item 2012, last of all: their hands no further off than a short arm goes, their body after them; sat, from the waist up; at something of the shop's, off the floor for it if need be)
    const room = reachK.current > 0.002 || (oneK.current > 0.002 && holder && !job?.trayDown) ? AT_WORK : home || phoning ? (home && job?.homeRoom) || AT_HOME : holder || job?.prep || job?.shape !== undefined || job?.scrub !== undefined || job?.sweep !== undefined || job?.mopping !== undefined
      || job?.floorWipe !== undefined || job?.broom || job?.mop || oneK.current > 0.002 || toCloth > 0.001 ? WORKING : POSED
    // (both hands at nothing but the tray they carry: it goes with them, there's no stepping up to it nor leaning over to it)
    const lifted = (job?.trayLift ?? 0) > 0.12, onlyTray = trays && holder && !job?.trayDown && !job?.handsAt && !(reachK.current > 0.002 || oneK.current > 0.002)
    reaching.into = job?.pin?.into ?? null
    // (what they have in their hands upstairs is laid by their body as they're posed: the hands stay where that had them as the body goes after them)
    if (home && job) { asPosed.position.copy(fig.body.position); asPosed.quaternion.copy(fig.body.quaternion); asPosed.scale.copy(fig.body.scale); job.homeBody = asPosed }
    applyReach(reaching, dt, (job?.pin?.k ?? 0) > 0 && (job!.pin!.into || /^(slide|push)/.test(job?.act?.id ?? '')) ? AT_THE_DOOR : satK > 0.5 ? SAT : (walk > 0.5 && !(job?.trayOff && !aside)) || onlyTray ? (lifted ? LIFTING : CARRYING) : aside > 0 ? AT_THE_BINS : job?.byBar !== undefined ? byTheBar(job.byBar, room) : job?.handsAt?.room ?? room)
    if (job && trays) {
      let deep = -1
      if (reaching.on && lifted && holder && !job.trayDown && hug < 0.02 && fig.tray && fig.tray.scale.x > 0) for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) {
        STEADY_P.set((i * OBON_FIG.w) / 4, OBON_AT[1], OBON_AT[2] + (j * OBON_FIG.d) / 2).applyMatrix4(fig.tray.matrix)
        deep = Math.max(deep, inBelly(STEADY_P.x, STEADY_P.y, STEADY_P.z))
      }
      job.trayPast = trayPast(job.trayPush ?? 0, deep)
    }
  })
  // (clicked: the owner's ways with them (App's popover, item 348); the same handler from one redraw to the next (item 374: a new one each
  // time, their hit box was drawn again with them, 6 times a second))
  // (item 1806, the owner's 「對話部份也可以拿來用」: over one of the staff, the pointer says a click's a word with them (a kind one, a hurry, a
  // call to wake up); asleep in the dorm, let be (item 1043), only named)
  const hitCursor = useCallback(() => (asleep ? null : TALK_CURSOR), [asleep])
  const onHit = useCallback((e: ThreeEvent<PointerEvent>) => {
    if ((e.nativeEvent as PointerEvent).button !== 0) return
    e.stopPropagation()
    // (asleep: let be, item 1043)
    if (asleep) return
    // (item 1551: nodding off at their post, woken by it (and the owner's ways with them open as ever))
    clicked.current = true
    window.dispatchEvent(new CustomEvent('jgs-staff', { detail: { id, x: e.nativeEvent.clientX, y: e.nativeEvent.clientY } }))
  }, [id, asleep])
  const askCourier = courier?.onHit
  const onCourier = useCallback((e: ThreeEvent<PointerEvent>) => {
    if ((e.nativeEvent as PointerEvent).button !== 0) return
    e.stopPropagation()
    askCourier?.()
  }, [askCourier])
  return (
    <group ref={outer} userData={isCourier ? { staffId: id } : { staffRole: role, staffId: id }}>
      {/* (named as the pointer's over them: their role and name; never to be dragged, they keep to their work. Not in the viewer) */}
      {/* (and clicked: the owner's ways with them, praise or a push (App's popover, item 348)) */}
      {courier ? <FigureHit title={courier.tag} hint={courier.hint} onPointerDown={onCourier} own />
        : !id.startsWith('viewer-') && <FigureHit title={nameTag} hint={staffHint} onPointerDown={onHit} cursor={hitCursor} own />}
      {/* (a server's tray with a cup of tea on it, the stock keeper's clipboard: parts of the one mesh, shown as they're held) */}
      <primitive object={fig.root} />
      {brolly && <Suspense fallback={null}><HeldUmbrella carry={brolly} /></Suspense>}
    </group>
  )
}

for (const v of VARIANTS) useGLTF.preload(url(v))
useGLTF.preload(COURIER_URL)
useGLTF.preload(CLEAN_URL)

/**
 * Every outfit built and drawn as the shop loads, out of sight under the kitchen's floor, a few frames, then gone (the loading veil held
 * meanwhile): the staff only come in once it opens, and the programs they're drawn with, their shadows' among them (only drawing a thing
 * into the shadow's picture makes its program), were made as they first walked in, a frame stopped each.
 */
// (item 374: drawn again only as its own state changes: it was with every redraw of the kitchen, its forty frames long over)
export const StaffWarm = memo(function StaffWarm() {
  // (each outfit its own call, as each was preloaded (item 800): all five in one call is another entry in the loader's cache, the list its
  // key, and the five were fetched and read all over again as the shop loaded (0.6 MB, 6 s in); five calls written out, fixed in number and
  // order as hooks must be (item 193: one call per outfit in a loop broke their rules), in VARIANTS' order)
  const gltfs = [useGLTF(url('chef')), useGLTF(url('chefF')), useGLTF(url('server')), useGLTF(url('serverF')), useGLTF(url('stock')), useGLTF(url('stockF')),
    useGLTF(url('manager')), useGLTF(url('managerF')), useGLTF(url('part')), useGLTF(url('partF'))] as unknown as { scene: THREE.Group }[]
  if (import.meta.env.DEV && VARIANTS.join() !== 'chef,chefF,server,serverF,stock,stockF,manager,managerF,part,partF') console.error('[StaffWarm] VARIANTS changed: write its calls out again')
  const fan = useGLTF(UCHIWA_URL) as unknown as { scene: THREE.Group }
  // (item 1977: and the deliveries' man's, who comes as the shop's open or before it)
  const driver = useGLTF(COURIER_URL) as unknown as { scene: THREE.Group }
  const roots = useMemo(() => [...VARIANTS, 'courier' as const].map((v, i) => {
    if (!made.has(v)) made.set(v, v === 'courier' ? build(driver.scene, v, fan.scene, 'server') : build(gltfs[i].scene, v, fan.scene))
    const r = cloneFigure(made.get(v)!.root) as THREE.Group
    warmLater(r)
    // (drawn into the shadows' picture too, wherever the shadows' camera looks (item 589: under the floor, out of its view, it never was,
    // and the first of the staff to cast a shadow at the opening made the program for a figure bent by bones then, a frame stopped; from the
    // light the floor's nearer, so it leaves no shadow anywhere)
    r.traverse((o) => { o.frustumCulled = false })
    return r
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [])
  const [on, setOn] = useState(true)
  const frames = useRef(0)
  useEffect(() => (on ? holdVeil('staff-warm') : undefined), [on])
  useEffect(() => () => { for (const r of roots) releaseFigure(r) }, [roots])
  useFrame(() => { if (on && ++frames.current > 40) setOn(false) })
  return on ? <group position={[0, -0.6, 0]}>{roots.map((r, i) => <primitive key={i} object={r} position={[i * 0.3, 0, 0]} />)}</group> : null
})
