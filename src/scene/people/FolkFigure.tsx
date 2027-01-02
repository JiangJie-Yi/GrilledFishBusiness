import { memo, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { GUEST_FACES, GUEST_ROWS, LOOKS, guestFaceStrip, guestFrame, ON_STAND, usesSheet, type FaceKind, type GuestFace } from './faceSheet'
import { act as actOut, FaceOnly, forgetActor, HELD_DIP, heightsOn, layBody, layHand, layHead, newActor, newRoom, newWash, pressed, sight, tinted, upright, washHead, type Actor, type HeadSkin } from './moodPose'
import { fuming, guestCue, LIKED, newFumes, noCue } from '@/game/staff/moodCues'
import { endAct } from '@/game/staff/moodAct'
import { crashNear } from '@/game/staff/doze'
import { PEST_SEEN } from '@/game/world/pests'
import { callAt, PHONE_AWAY_S, PHONE_OUT_S, newPhoneDoes, newPhoneFlow, newPhoneSpan, phoneAt, phoneDoes, phoneFlows, phoneHabit, type PhoneDoes, type PhoneFlow, type PhoneSpan } from '@/game/people/phoneActs'
import { FOLK_STANCE, hungOn, thanksLean } from '@/game/world/doorGround'
import { GUEST_CALLS, lineFree, ringGuest, ringsAt } from '@/game/guests/guestCalls'
import { AT_IT, HANDS_BUSY, MENU_HANDS, coverOf, handsBusy, menuHands, menuPutsBy, newMenuHands, pastimeOf, readBeat, readingOf, READ_AWAY_S, READ_OUT_S, type MenuGrip, type Pastime, type ReadAt, type Reading } from '@/game/guests/pastime'
import { BACK, MENU_SIZE, MENU_SLOT, SAT_BACK, TRAY, wayIn, type OnWay } from '@/game/service/seatTray'
import { PHONES_AWAY } from '@/game/guests/seatDrawer'
import { PENCIL, WORKS, workPose, type WorkPose } from './homeworkPose'
import { eaveHands, eaveStoop } from './eavePose'
import { faceNow, gladShows, holdFace, newFaceLife, type FaceLife } from '@/game/staff/faceLife'
import { GAZE, LATE } from '@/game/world/shopState'
import { GUEST_SAYING, guestVoice, mouthAt } from '@/game/world/speechPace'
import { faceTime } from '@/scene/kit/speed'
import { GASSHO_MS, gasshoOn } from '@/game/guests/pairTalk'
import { MOTIONS } from '@/data/motions'
import { TO_SIGHT } from '@/data/moodActs'
import { CLIPS, CUT_MS, addClip, askMotion, clampReach, clearMix, type Free, handOf, handsWanted, letGo, type Mix, mixPlays, newMix, type Play, prune, rollOf, takeAsks, turnOf, weightAt } from '@/game/guests/motion'
import { chewFace, emptyMouth, jawAt, lipsAt, munch, ownBite, OWN_MOUTH, type Beat, type Bite, type Jaw } from '@/game/guests/chew'
import { CRUMBS, between, byHand, newMeal, nextOf, type Meal } from '@/game/guests/meal'
import { eatBeat, newEatBeat } from '@/game/guests/eatBeat'
import { atLips, gulpAt, GULPER, gulpsOf, SIP_BACK, SIP_TIP, sipFace, type Gulp, type Gulper, type SipWay } from '@/game/guests/gulp'
import { CRANE_EVERY, CRANE_FUME, CRANE_SALT, YAWN_EVERY, YAWN_SALT, idleAt, toastMeet } from '@/game/guests/motionCues'
/** (where one's looking at a thing in the room, worked out) */
const GZ_P = new THREE.Vector3(), GZ_H = new THREE.Vector3()
/** (item 348) how far their head turns to a thing they look at (GAZE: the world's x, z), as far as a neck goes */
function gazeYaw(fig: { body: THREE.Object3D }, gz: { x: number; z: number }) {
  fig.body.getWorldPosition(GZ_P)
  const e = fig.body.matrixWorld.elements
  const by = Math.atan2(e[8], e[10]), ty = Math.atan2(gz.x - GZ_P.x, gz.z - GZ_P.z)
  return Math.max(-0.9, Math.min(0.9, Math.atan2(Math.sin(ty - by), Math.cos(ty - by))))
}
/** (item 1781) and up or down to it: a little up (as it was), or to its height (`y`, the world's) as far as it is from their eyes, within
 * GAZE_PITCH (the menu board's page at the door, read: down to its lines, a child up to them) */
const GAZE_PITCH: readonly [number, number] = [-0.6, 0.35]
function gazePitch(fig: { head?: THREE.Object3D | null }, gz: { x: number; z: number; y?: number }) {
  if (gz.y === undefined || !fig.head) return 0.08
  fig.head.getWorldPosition(GZ_H)
  const p = Math.atan2(gz.y - GZ_H.y, Math.hypot(gz.x - GZ_H.x, gz.z - GZ_H.z))
  return Math.max(GAZE_PITCH[0], Math.min(GAZE_PITCH[1], p))
}
/** (item 1800) a long look at something in the room (GAZE's `turn`: the TV over the way in): what's left of the way round past NECK_EASY the body
 * turns on the seat, a beat (ms) after the head's begun; the head's middle, their eyes, this far up from the neck it turns about (the figure's
 * own measure) */
const NECK_EASY = 0.78, TURN_AFTER_MS = 230, NECK_TO_MID = 0.24
/** how tall each shape stands in its own units, its copies sharing its position data (the key); and a vector for the world's scale on one */
const TALL_OF = new WeakMap<object, number>()
const TALL_SCALE = new THREE.Vector3()
/** (item 1691) how one's holding themselves squeezing past, this frame (passHoldOf: one figure at a time) */
const PASS_HOLD_NOW = newPassHold()
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { NO_RAY } from '@/scene/interact/pickable'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { BOWL_LIFT } from './bowlLift'
import { applyPassPose, newPassHold, passHoldOf, passPoseOf } from './passPose'
import { WET_STEP, footDust, newSteps } from '@/scene/effects/DustPuffs'
import { goneOver, OnTread } from './tread'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { CHILDREN, KINDS as GUEST_KINDS, kindOf, WOMEN, type GuestKind } from '@/data/guests'
import { OUTFITS } from '@/data/outfits'
import { hairIn, inGlasses, monthFor, outfitNo, satchelOf } from '@/game/guests/dress'
import { airbrush, gradientMap, hash, lookOf } from './Person3D'
import { dyeOf, END_PART, HAT_RISE, HATS, hidByHat, IN_THE_HAND, IN_WIDE, onlyFaces, onStrip, OVER_CLOTHES, pieceOf, plainPiece, shapeOf, SLUNG, STRIP, tintOf, tintsOf, underSkirt, WIDE_CUFF, wideSleeved,
  type FolkTint } from './folkLooks'
import { PHONE_STEP } from './crewPhone'
import { phoneBuzz } from './phoneBuzz'
import { bowTo, newPhonePose, phoneFinger, phonePose, PHONE_IN_HAND, PHONES_HELD, type PhoneNear } from './phoneHold'
import { PHONE_CASES, phonePieces } from './phoneLook'
import { phoneScreens, PHONE_SCREEN, PHONE_UNIFORMS, screenGlow, screenUniforms, showScreen } from './phoneScreen'
import { BOOK, CARDS, MENU, PAPER, cardHole, cardRing, coverOffset, leafHinge, printAtlas, readPieces, tipHinge, type ReadPart } from './readLook'
import { cloneFigure, growParts, HAND_BIG, paintable, releaseFigure, rigidFigure, thinWithFade, type SkinPiece } from './rigidSkin'
import { addSleeves, armOf, bodyRound, PHONE_CUFF, reachArm, sleeveCuff, sleeveShare } from './sleeves'
import { applyReach, holdTaken, newFigureReach, undoReach } from './bodyReach'
import { atTill, AT_A_FRONT, AT_THE_DOOR, AT_THE_LEAF, AT_WORK, CHILD_FETCHING, FETCHING, overEdge, POSED, REACHING, type Room } from '@/game/staff/shortArm'
import { bakeable, colourVertices } from '@/scene/render/StaticBatch'
import { cloth, curls } from './patterns'
import type { Mood } from './people'
import { CROSS_FUME, RAGE_FUME } from '@/game/guests/guestFace'
import { warmLater } from '@/scene/render/Prewarm'
import { crownOf, puffBurst } from './angerPuffs'
import { OVERHEAD_MARKS } from './overheadMarks'
import { FOLD_AT, UMB_HAND, VINYL, furledHold, turnOverY } from '@/game/guests/rainGear'
import { BAG_MEET, TOTE, bagAside, bagHoldK, bagInK, bagOutK, bagOverAt, bagSwapAt } from '@/game/guests/bagSwap'
import { hairUnderHelmet } from '@/game/guests/helmetHair'
import { COTTON, DOWN, WEAVE_FN, feelOf, weaveNo, wornFeel, type ClothFeel } from './clothFeel'
import { boxReach, endOf, keepOut, offFront, sideOf } from '@/game/guests/shoeHands'
import { hoodFit, type HoodFit } from '@/game/guests/hoodFit'
import { DOOR_HAND_UP } from '@/game/world/slideDoor'
import { offShelf } from '@/game/guests/fridgeHands'
import { PAY_ARM_MOST, PAY_AT_X, PAY_COUNTER, PAY_STEP, PAY_TWIST, payNearer } from '@/game/world/payStep'
import { COAT_SHOULDER, GEAR_SHOWN, ROD_TIP, TIP_END, canopyScale, coatPictures, gearFader, headOut, hoodShapes, kasaUp, poseHood, rainMats, useKasa, useRaincoat, type GearAt } from './rainGear3D'
import { HANDS_DUE } from '@/game/guests/uncap'
import { CHOP_HOLDS, DRINK_DUE, actFirst, chopStep, chopsDown, newChopHold, wantsChops } from '@/game/guests/chopHold'
import { GRASP_OVER, chopPart, graspTurn, gripOf, lieMatrix, pairIn, pairLaid, tissueShape, type ChopPart } from './barHands'
import { CHOP_GRIP, CHOP_LEN, GRIP_Y, TIP_Y, TIPS, dropTips, newTips, type Tips } from './tips'
import { THUNDER_JOLT } from '@/scene/effects/lightning'

/*
 * A customer in the boss's style (blender/folk.py: public/models/folk.glb): an Overcooked cook's big round head on a short plump body, no
 * legs, floating mitten hands, the boss's height; low in faces and shaded smooth, the detail painted. What they wear is a picture round the
 * body (textures/folk/outfit_<kind>_<n>.jpg), their face a picture over the front of the head, one of eight expressions in a strip
 * (painted in the page, faceSheet's guestFaceStrip: as they are, blinking, delighted, cross, sad, chewing, talking, surprised; the
 * textures/folk/face_<type>.png blender/folk.py writes aren't fetched any more, item 767), slid along to the one they
 * show; their hair one of a dozen styles, and what some of them have about them (glasses, a hat, headphones, a randoseru...) shown as
 * their kind has it. Skin and hair in their own colours (lookOf, as the old figures had them).
 *
 * Each combination of hair and things about them is put together once and copied for each customer: all of it one mesh in one material
 * (scene/rigidSkin: two draws a customer, the owner's; they were 13 to 24), each vertex painted from its colour alone, the clothes' picture,
 * the face's strip (over the skin's colour, slid along to the expression) or the knit's, moved in parts by the groups that move them (the
 * body, the head, each hand, the chopsticks and their bite, the phone, the briefcase in hand and by the stool, each scaled to nothing while
 * it's not shown), its ink one line round its inked pieces; each customer their own colours over the shared shape, and their own material
 * (their clothes, their face, so they can fade alone).
 * Sat, the round body sits up on the stool's seat; walking, it waddles; eating, the chopsticks in the right hand go from the plate to the mouth.
 */
const URL = import.meta.env.BASE_URL + 'models/folk.glb'
const TEX = import.meta.env.BASE_URL + 'textures/folk/'
type FaceType = 'male' | 'female' | 'elder' | 'kid'
/** their faces (scene/faceSheet's strip, eight to a row, GUEST_ROWS of them): the expression's place on it */
type Expr = GuestFace

/** how each kind wears its hair (one picked by id) and what it has about it */
const HAIR: Record<GuestKind, string[]> = {
  salaryman: ['part', 'crop'], officeLady: ['bob', 'bunLow'], schoolgirl: ['twin', 'long', 'pony'], schoolboy: ['crop', 'spiky'],
  grandma: ['perm'], grandpa: ['bald'], kid: ['kid'], uncle: ['crop', 'bald'], collegeStudent: ['crop', 'spiky'], yukataLady: ['bunHigh'],
  // (item 1778: the bōsōzoku's pompadour the big one, standing up over his hachimaki; item 1856: a woman on her travels with her hair down, a
  // ponytail went through her straw hat's brim)
  delinquent: ['pomp'], bosozoku: ['pompBig', 'spiky'], foreignTourist: ['crop', 'long'], civilServant: ['part'], maidCoser: ['twin', 'long'], gyaru: ['gyaru'],
  // (item 377: those in a hat with their hair cropped under it)
  housewife: ['bob', 'bunLow', 'pony'], taxiDriver: ['crop'], nurse: ['bunLow', 'bob', 'pony'], constructionWorker: ['crop'], marketWorker: ['crop', 'bald'],
  bandman: ['long', 'spiky'], offShiftChef: ['crop'],
  // (item 1567: the Taiwanese grandmother's set perm)
  ama: ['amaPerm'],
  // (item 1946: hers in two bunches; the shrine maiden's cut straight across and tied low behind; the monk's shaved; the wrestler's topknot. Those a set
  // of clothes has a way of its own for: data/outfits)
  kidGirl: ['pigtails'], shrineMaiden: ['hime'], policeOfficer: ['crop'], postman: ['crop'], fireCorps: ['crop'], monk: ['shaven'], cabinCrew: ['bunLow'], florist: ['sidePlait'],
  ballPlayer: ['crop'], wrestler: ['topknot'],
}
// (item 1946: with a set of data/outfits', what that says instead)
const ACC: Partial<Record<GuestKind, string[]>> = {
  kid: ['schoolhat', 'randoseru'], uncle: ['moustache', 'towel'], grandpa: ['moustache'], grandma: ['shawl'], collegeStudent: ['backpack'],
  yukataLady: ['obibow', 'kanzashi'], delinquent: ['collar'], bosozoku: ['hachimaki'], foreignTourist: ['sunhat', 'camera'],
  maidCoser: ['maidcap'], gyaru: ['hoops'],
  // (item 377: the mother's shopping bag and its leek, the taxi driver's cap, the hard hat, the market hand's cap, the guitar, the cook's band)
  housewife: ['ecobag'], taxiDriver: ['drivercap'], constructionWorker: ['hardhat', 'towel'], marketWorker: ['cap', 'towel'], bandman: ['guitar'],
  offShiftChef: ['chefband'],
  // (item 1567: her 茄芷袋, the market's red, white and blue woven tote)
  ama: ['kachibag'],
}
const FEMALE = new Set<GuestKind>(['officeLady', 'schoolgirl', 'yukataLady', 'maidCoser', 'gyaru', 'housewife', 'nurse', 'shrineMaiden', 'cabinCrew', 'florist'])
/** what's worn on the head (turns with it) */
/** (item 2045) what sticks out before their face: a cap's peak, a hat's brim, a pompadour: at a sliding door their head's further round to the side it runs to, the tip of it along the leaf and not in it */
const PEAKED = new Set(['sunhat', 'schoolhat', 'drivercap', 'cap', 'brimhat', 'policecap', 'postcap', 'teamcapT', 'teamcapK', 'rescuecap']), ROUND_MORE = 0.85
const ON_HEAD = new Set(['glasses', 'moustache', 'phones', 'sunhat', 'schoolhat', 'maidcap', 'hachimaki', 'hoops', 'kanzashi', 'hardhat', 'drivercap', 'cap', 'chefband', ...HATS])
/** (item 1278, the owner's 「外送員又背一支吉他，感覺很怪」: a rider in the band musician's kind kept his guitar on his back, through the
 * delivery box worn there (item 1134), and the student his backpack, his headphones' cups out through the helmet's sides) what a rider's box
 * takes the place of on their back, and what their helmet takes the place of on their head (their glasses, moustache and earrings kept) */
const ON_BACK = new Set(['randoseru', 'backpack', 'guitar', ...Object.keys(SLUNG)])
/** (item 1864, the owner's 「不管是提菜籃還是拎菜籃，都得符合實際與邏輯」) the shopping bags, carried in the hand a briefcase is and as it is: put
 * down by the stool as they sit, up a little over the door's steps, never across them with a takeaway's bag */
// (item 1946: and a school's bag, a florist's flowers, a lantern, a case on its wheels: folkLooks' IN_THE_HAND)
const IN_HAND = new Set(['ecobag', 'kachibag', ...Object.keys(IN_THE_HAND)])
/** (item 1864) what's on the back put down by the stool as they sit (it stayed on their back at the bar): how each is made leant on them (radians: about
 * the x across them, about the z before them), stood up straight again by the stool; how far from their middle (what they're in's frame, on the side
 * the case goes) and how far before it; a guitar's leant to the counter's edge */
const PUT_DOWN: Record<string, { rx: number; rz: number; x: number; z: number; lean: number }> = {
  randoseru: { rx: (-12 * Math.PI) / 180, rz: 0, x: -0.28, z: 0.1, lean: 0 },
  backpack: { rx: 0, rz: 0, x: -0.28, z: 0.1, lean: 0 },
  guitar: { rx: 0, rz: (15 * Math.PI) / 180, x: -0.32, z: 0.045, lean: 0.06 },
  ...SLUNG,
}
/** (item 1864) sat on the waiting bench: what they've put down on the floor before them, not in the bench's legs (what they're in's frame); and how far
 * what was on their back is leant back to them */
const BY_BENCH = { x: -0.08, z: 0.3, lean: -0.14 }
const UNDER_HELMET = new Set([...ON_HEAD].filter((a) => a !== 'glasses' && a !== 'moustache' && a !== 'hoops'))
/** where the head turns from (the neck), in the model's frame */
const NECK = new THREE.Vector3(0, 0.56, 0)
/** (item 1946) a shrine maiden's tail, tied at the nape and down her back: how far up her it's its own part from; and under a raincoat how much of it is left,
 * drawn in about TAIL_IN: from her hair flat down her nape and in at the collar, as far down as the let-down hood's bottom (its end still in there as she bows
 * her head to her food), nothing of it out through the coat or the hood */
const TAIL_FROM = 0.64, TAIL_IN = new THREE.Vector3(0, 0.605, -0.1875), TAIL_TUCK = new THREE.Vector3(1, 0.5, 0.15), WHOLE = new THREE.Vector3(1, 1, 1)
const REST = { L: new THREE.Vector3(-0.31, 0.26, 0.05), R: new THREE.Vector3(0.31, 0.26, 0.05) }
/** (item 676) where each hand hangs at their side (the body's frame): for whoever moves them to look whether it's up against something */
export const FOLK_HAND_REST = REST
/** (item 1431) how much higher their hands are held over the door's steps, and the hand a briefcase hangs from (their own frame); and the hand with a
 * takeaway's bag for each radian of their bow of thanks */
const HAND_OVER = 0.03, CASE_OVER = 0.11, BAG_OVER = 0.35
/** (item 1864) the same for a shopping bag, hanging lower than the case; and how far it swings about its handles as they walk, behind the hand's own
 * swing (radians) */
const TOTE_OVER = 0.16, TOTE_SWING = 0.2
/** (item 1335) where the hands go this frame (the body's frame), worked out in these, not in two new vectors a customer a frame: each
 * customer's frame runs to its end before the next one's, and what's in them is copied out (onto the hands, into SIP_FROM), never kept.
 * Not REST's own: roundFront writes into these while it reads REST */
const HAND_AIM = { L: new THREE.Vector3(), R: new THREE.Vector3() }
/** (item 676) a hand drawn in to their side as they squeeze past something: across from their middle, and before them (the body's frame).
 * (Item 687, the Tester window's: at 0.19 across and 0.12 before them it was inside their belly (its side 0.23 out there, the hand 0.06
 * round), not to be seen; now before their belly to that side, just clear of it (its front 0.22 out at 0.15 across): a hand in front of
 * them, as one squeezing past holds it, 16 cm less out to the side than hanging) */
const TUCK_X = 0.15, TUCK_Z = 0.29
/** (item 687) how long a hand takes to be drawn in, or let out again (seconds of the game's) */
const TUCK_EASE_S = 0.25
/** (item 1134) stood still on their way: how long before standing's life comes over them (a stop at a corner is no rest), and before their
 * phone comes out (a moment in a queue is not worth it); how fast they must be turning on the spot to take steps round as they turn; their
 * right hand out before them for something handed over (the body's frame); a stood figure's breath, and how far their weight sways them */
const STAND_SETTLE_S = 0.5, STAND_PHONE_S = 2.5, STAND_CALL_S = 0.6, TURN_STEP = 0.7
// (item 1131: 0.7 up, out over the till's front edge for the bag let down to them there, held at a hip's height it was (0.4): the bag
// handed down to it from over the partition fell a metre in a fifth of a second)
const REACH_OUT = new THREE.Vector3(-0.12, 0.7, 0.44)
/** (item 1133) a hand's place out in the world, in the body's frame (reachAt's) */
const REACH_AT = new THREE.Vector3(), REACH_HAND = new THREE.Vector3()
const STAND_BREATH = 0.011, WEIGHT_SWAY = 0.035, WEIGHT_MOVE_S = 0.6
/** (item 1134) where a stood figure's weight is, -1 on one foot to 1 on the other: held 3 to 6 s (their own), moved across over WEIGHT_MOVE_S,
 * each hold the other foot */
function weightOn(t: number, id: number) {
  const hold = 3 + 3 * hash(id, 41), u = (t + id * 1.9) / hold, n = Math.floor(u), k = (u - n) * hold
  const side = (n + id) % 2 ? 1 : -1, e = Math.min(1, k / WEIGHT_MOVE_S)
  return -side + 2 * side * e * e * (3 - 2 * e)
}
/** (item 676) the group above a figure that says which of its hands to draw in (tuckL / tuckR), found once */
const TUCK_SAYS = new WeakMap<THREE.Object3D, THREE.Object3D | null>()
const tuckSays = (o: THREE.Object3D) => {
  let g = TUCK_SAYS.get(o)
  if (g === undefined) { g = null; for (let q = o.parent; q && !g; q = q.parent) if ('tuckL' in q.userData || q.userData.guest !== undefined) g = q; TUCK_SAYS.set(o, g) }
  return g
}
/**
 * The pair of chopsticks in a customer's hand while they eat: the bar's own lacquered ones, picked up off their rest (the owner's: they ate with
 * none to be seen, the pair on the rest untouched; the brown sticks in their fist pointed back into them): black over the top third, a fine
 * gold band, deep red to the tips, along +y from well behind the grip to the tips, coming together toward them: their black ends standing out
 * of the round fist (held at a quarter of their length they were all inside it, a red stick under the hand being all there was to see). One
 * shape for every customer, its colours in its vertices.
 */
const CHOP_HALF = 0.0075, CHOP_LEAN = 0.034
// (item 1947: a stick a part of its own, turned about the grip: open on their way to a piece, shut on it as wide as it is)
const CHOP_STICKS = (() => {
  const y0 = -CHOP_GRIP, y1 = CHOP_LEN - CHOP_GRIP, third = y0 + CHOP_LEN / 3
  const r = (y: number) => 0.0062 - (0.0032 * (y - y0)) / CHOP_LEN
  const SIDES = 6
  // (a band of a stick: an open six-sided tube from a to b, its colour in its vertices; the back end shut by a cap fanned from its rim (no
  // point in its middle), the tips left open (3 mm across): 40 triangles a stick, they were 72)
  const band = (a: number, b: number, c: string, shut: boolean) => {
    const pos: number[] = [], nrm: number[] = [], idx: number[] = []
    for (const y of [a, b]) for (let k = 0; k < SIDES; k++) {
      const t = (k / SIDES) * Math.PI * 2
      pos.push(Math.cos(t) * r(y), y, Math.sin(t) * r(y))
      nrm.push(Math.cos(t), 0, Math.sin(t))
    }
    for (let k = 0; k < SIDES; k++) {
      const k1 = (k + 1) % SIDES
      idx.push(k, k1 + SIDES, k1, k, k + SIDES, k1 + SIDES)
    }
    if (shut) {
      const o = pos.length / 3
      for (let k = 0; k < SIDES; k++) {
        const t = (k / SIDES) * Math.PI * 2
        pos.push(Math.cos(t) * r(a), a, Math.sin(t) * r(a))
        nrm.push(0, -1, 0)
      }
      for (let k = 1; k < SIDES - 1; k++) idx.push(o, o + k, o + k + 1)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3))
    g.setIndex(idx)
    const cc = new THREE.Color(c), n = pos.length / 3, col = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) col.set([cc.r, cc.g, cc.b], i * 3)
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    return g
  }
  return ([-1, 1] as const).map((sd) => {
    const parts = [band(y0, third, '#151112', true), band(third, third + 0.007, '#d9b04a', false), band(third + 0.007, y1, '#7c2a1e', false)]
    for (const g of parts) { g.rotateZ(sd * CHOP_LEAN); g.translate(sd * CHOP_HALF, 0, 0) }
    const all = mergeGeometries(parts)
    parts.forEach((g) => g.dispose())
    return all
  })
})()
/** (item 1947) how far a stick's turned out about the grip for the tips to be `wide` apart, and how much further open on their way to a piece (rad) */
const tipsApart = (wide: number) => (wide > 0 ? Math.asin(Math.min(0.5, Math.max(0, wide / 2 - 0.001) / GRIP_Y)) : 0)
const TIPS_OPEN = 0.17
/** where the chopsticks' tips go, in the figure's frame: down to their plate on the bar in front of them (measured: the bar's top 0.3 up from
 * the seat, the plate 0.72 out), or up to the mouth (the head's middle 0.8 up, blender/folk.py's C) */
const CHOP_PLATE = new THREE.Vector3(-0.03, 0.3, 0.72)
/** reaching their own plate (the owner's, 2026-11-10: the tips stopped short of the food, a grandmother picking at the air): the right
 * shoulder, in the body's frame, and how far the arm reaches from it; the chopsticks' tips beyond the hand (in it a little: the tips in the
 * food); how far forward they lean in at most when it's further */
// (their hands are round mitts with no arm drawn to them: one goes as far as it must, and the body leans in past the arm's own reach)
const SHOULDER_R = new THREE.Vector3(-0.2, 0.6, 0.08)
/** (items 1131, 1142) the left shoulder, for the left hand's reach as the right's; and where a basin has them wash, in the body's frame */
const SHOULDER_L = new THREE.Vector3(0.2, 0.6, 0.08)
const WASH_HANDS = new THREE.Vector3()
/** (item 1529) a toast's meeting place: each of a pair, while they toast, where their drink would go out to on their own (data/motions'
 * cheers `toward`), their right shoulder and how far that arm goes (the world's); the two drinks meet at one place, worked out alike by both
 * (toastMeet) */
const TOAST_PT = new Map<number, { at: THREE.Vector3; sh: THREE.Vector3; r: number }>()
const TOAST_MID = new THREE.Vector3(), MO_P = new THREE.Vector3(), TOAST_SCALE = new THREE.Vector3()
const TOAST_TO: [number, number, number] = [0, 0, 0]
/** (item 1529) while they toast: the body further round toward the one they came with, and the head round to look at them (rad, at the full) */
const TOAST_TURN = 0.2, TOAST_LOOK = 0.4
// (for the probes: an action asked of a customer by id, as the shop asks them)
/** (dev, for the probes) each customer's actions under way */
const DEV_PLAYS = new Map<number, Play[]>()
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __motion: { ask: askMotion, MOTIONS, plays: DEV_PLAYS } })
const ARM = 0.42
const ARM_MOST = 0.66
const TIP_IN = TIP_Y * 0.93
/** (item 1947) a hand picking something up itself (a rice ball), its middle this far off the thing's */
const FINGERS_IN = 0.07
const LEAN_MAX = 0.32
/** (item 1565) as far as they lean in for their chopsticks on the rest, taking them up or laying them down. The rest lies further from them
 * than ARM_MOST, and no length of stick helps the hand there as it does a bite: stopped at ARM_MOST (and LEAN_MAX, only while there was food
 * before them), a hand closed on the pair some 22 cm off it (47 at most) and let go of it 16 cm off (50 when they'd done eating and didn't lean
 * at all, 59 at most), and the pair flew the rest of the way between the hand and the rest. Leaning in further, and the hand all the way to
 * them past ARM_MOST for the moment it's there */
const LEAN_CHOP = 0.5
/** (item 1565) how far into its way out to the pair (a take's, a put's) the hand's there over it, to settle a moment before it closes on it or
 * lets it go: arriving only just as it did, the hand (after its place at 24 a second) was still some 6 cm short of its place over the
 * sticks as it closed on them and 4 as it let them go (on their own side of it, and a little above), and the pair slid that far into the
 * hand or out of it; 2.7 and 1.5 now (tests/e2e/_people1566lay, outside git: the medians, a busy evening's every take and put) */
const CH_SETTLE = 0.82
/**
 * (item 1356) a reach over the till's counter to a place on it (reachAt: their note onto the change tray and their change up off it, their
 * card to the reader): the hand up first and then in over the counter's edge (down: out first, then down), as far as the place is, up to
 * ARM_TILL (further, at its height and short of it); up on their toes for it (TILL_RISE, a little taller with it, TILL_STRETCH) as far as
 * it's past the arm (full at TILL_PAST past it), never leant in
 */
// (the till's top comes up to a grown-up's head as they stand in the genkan before it (0.78 over the floor they stand on, the tops of their
// heads 0.96, the till's frame), the tray 0.34 in from its edge: leant in for it as for their food (up to LEAN_MAX), their heads went into
// its marble edge; held to ARM_MOST, their hand stopped short, down at the counter's front and inside it, and their note went on to the
// tray by itself; straight out from their side to the tray, the hand went through the counter's front (tests/e2e/_tray1356b.mjs))
// (ARM_TILL in their own measure: to the tray's middle a grown-up's hand goes 1.08 of it from their shoulder, an elementary schooler's
// (the till's top as high as their eyes) 1.39, as far out in the room's own; at 1.25 a child's stopped 9 to 21 cm short of where it was
// to be, their note going on to the tray by itself (tests/e2e/_tray1356c.mjs WHO=kid))
// (both with the tray where it was at first, on the marble at the till's bell end (item 1356's first go); on the walnut stand behind the
// partition (item 1382), their hand up over the partition and down to it (guestbar/register's PAYER_LIFT): a grown-up's hand comes to
// within 4 mm of its middle, a child's 2 to 3 cm off it (7 at most), tests/e2e/_tray1382.mjs)
// (item 1953, the owner's 「我看客人都要身很長的手來結帳」: up on the small step before the till now (game/world/payStep), nearer it and higher, their right
// shoulder round after their hand as it goes (PAY_TWIST), the hand at the tray's near edge: a grown-up's goes 0.59 to 0.71 of it from their shoulder, about
// what it goes for their food (`reachEasy`: flat on their feet to ARM_MOST), a child's 0.83 to 0.88; 1.2 before, a child's 1.45)
const ARM_TILL = PAY_ARM_MOST, TILL_RISE = 0.07, TILL_STRETCH = 0.03, TILL_PAST = 0.3
/** (item 1953) and how their arm bends at the elbow on its way up over the counter's edge (./sleeves' reachArm: how much, how far out to their side), a
 * grown-up's, and a child's, their shoulder lower under it: more, and up */
const PAY_ELBOW = [0.18, 0.55] as const, PAY_ELBOW_LOW = [0.24, 0.4] as const, PAY_LOW = 0.86
/** (item 1744) how high in the body's frame a reach's place is at least for them to go up on their toes for it (their middle: the till's counter is up past it) */
const LOW_REACH = 0.3
/** (item 1356) how far their head nods with their thanks at the till (radians: the head alone; bowed from their feet (`bow`), it went
 * into the till's marble edge) */
const NOD_PITCH = 0.22
const REACH = new THREE.Vector3()
/** a sip: the hand at the drink on the bar (from its foot up to where it's held), at the mouth with a bottle or can (tipped up, its top at the
 * lips) or with a sake cup (nearer, tipped less); with no drink to go to, just out in front */
const SIP_AT = new THREE.Vector3()
/** (item 1332) where the right hand would be but for the sip (at the phone's screen, at what they read, or at their side): the sip from there
 * and back to it (from their side it went, wherever the hand was: from the screen straight back through the chest, and past a camera there) */
const SIP_FROM = new THREE.Vector3()
/** (item 1336) the foot of what's held under the hand's middle, in its frame, till it's been found in the hand (heldFootOf): a drink taken
 * 0.06 over its foot, as all were (and up in the hand a grown-up's bottle a centimetre under where it had stood, a child's 4 to 6 cm down
 * into the bar, a sake cup 6 cm over it, tests/e2e/_sip1336) */
const SIP_FOOT = new THREE.Vector3(0, -0.06, 0)
/** (item 1336) the hand's middle at least this far over the drink's foot as it takes it up and puts it down: the mitten's half-height (0.081,
 * HAND_BIG's) and a centimetre (at 0.06 the mitten's foot was 1 to 2 cm in the bar's top); the drink let down in the hand by as much while
 * it's by the bar */
const SIP_HAND_UP = 0.09
/** (item 1336) the hand's middle this far over the bar's top as it goes over the bar's front edge (the mitten's half-height and 2 cm); and
 * this much higher still on its way out over the bar, let down onto the drink at the last */
const SIP_CLEAR = 0.1
const SIP_ARC = 0.03
/** (item 1336) how much of the sip the hand's at the drink, still, before taking it up and after putting it down */
const SIP_HOLD = 0.035
/** where the group of what's held sits in the hand (its JSX); item 1336: let down in it by the sip's `slip` while it's by the bar */
const HELD_Y = 0.02
/** (item 1792) round to the side of an open cup it holds (`heldBy`), or back round its middle: how long that takes (s) */
const HELD_BY_S = 0.2
/** (item 1792) for `heldBy`: how far the mitten's side is from its middle (HAND_BIG's mitten, 3 mm of a paper cup pressed into it), the cup's own
 * radius half way up it to be added */
export const GRIP_SIDE = 0.061
/** (item 1792) the hand drawn in with an open cup in to its side (TUCK_X): the cup's way round their belly, this much further before it halfway */
const TUCK_ROUND = 0.08
/** where the hand carries what it holds by their side (the body's frame), unless it's told (`heldAt`) */
const HELD_AT = new THREE.Vector3(-0.22, 0.34, 0.2)
const HF_BOX = new THREE.Box3()
const HF_M = new THREE.Matrix4()
const HF_V = new THREE.Vector3()
/** (item 1336) the foot of what's held (its lowest, under its middle) in the hand's own frame, as it hangs in it unturned and not let down:
 * where the hand is to be for the drink in it to stand just where it stood on the bar. False till there's something there to measure.
 * (item 1868) `brim`: the middle of its top likewise (x, y), and how far round it is (z) */
function heldFootOf(held: THREE.Object3D, hand: THREE.Object3D, out: THREE.Vector3, brim: THREE.Vector3) {
  hand.updateWorldMatrix(true, true)
  HF_M.copy(hand.matrixWorld).invert()
  HF_BOX.makeEmpty()
  held.traverse((o) => {
    const g = (o as THREE.Mesh).isMesh ? (o as THREE.Mesh).geometry : null
    if (!g) return
    if (!g.boundingBox) g.computeBoundingBox()
    const b = g.boundingBox!
    for (let i = 0; i < 8; i++) {
      HF_V.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(o.matrixWorld).applyMatrix4(HF_M)
      HF_BOX.expandByPoint(HF_V)
    }
  })
  if (HF_BOX.isEmpty()) return false
  out.set((HF_BOX.min.x + HF_BOX.max.x) / 2, HF_BOX.min.y + HELD_Y - held.position.y, (HF_BOX.min.z + HF_BOX.max.z) / 2)
  brim.set(out.x, HF_BOX.max.y + HELD_Y - held.position.y, Math.min(HF_BOX.max.x - HF_BOX.min.x, HF_BOX.max.z - HF_BOX.min.z) / 2)
  return true
}
/** (item 1336) the right hand's way from `from` out to the drink at `to` on the bar, `e` 0..1 along it (the body's frame; `clear`: the hand's
 * middle's height over the bar's top, far under everything when they're not at the bar): straight where that's over the bar all the way (from
 * the phone, from what they read); else up first by the body, out over the bar's edge only once it's over its top, and down onto the drink
 * at the last. Straight from their side it went in under the bar's front edge and up through its top: 10 cm in a grown-up's own units, 12 in
 * a child's (tests/e2e/_sip1336, every frame) */
function overBar(out: THREE.Vector3, from: THREE.Vector3, to: THREE.Vector3, e: number, clear: number) {
  if (from.y >= clear) return out.copy(from).lerp(to, e)
  const ss = THREE.MathUtils.smoothstep, hi = Math.max(clear, to.y) + SIP_ARC, go = ss(e, 0.25, 1)
  out.x = from.x + (to.x - from.x) * go
  out.z = from.z + (to.z - from.z) * go
  out.y = from.y + (hi - from.y) * ss(e, 0, 0.5) - (hi - to.y) * ss(e, 0.7, 1)
  return out
}
const SIP_REST = new THREE.Vector3(-0.12, 0.36, 0.42)
/** (item 1868, the owner's 「嘴巴應該要怎動、怎喝」) their lips (the figure's frame at rest: scene/people/faceSheet's MOUTH_EL under the eyes' line, the
 * face there 0.259 out), a hair in, a bottle's mouth held between them; how much of what's drunk from is before its brim's middle, where the lips meet
 * it (a cup's near rim, a can's hole; its half-width's); how low under its top it's held as it's drunk from, at least (the mitten is 0.081 high: held
 * by the middle, a can's top was down in the hand and the hand in the face). The hand was sent to one place whatever was in it (0.74 up, 0.36 out), so
 * a bottle's mouth came up by the cheek or over the head, a cup's to the chin */
const SIP_LIPS = new THREE.Vector3(0, 0.709, 0.256), LIP_AT = new THREE.Vector3(), LIP_TOP = new THREE.Vector3(), LIP_X = new THREE.Vector3(1, 0, 0)
const SIP_RIM: Record<SipWay, number> = { bottle: 0, can: 0.55, cup: 0.9, sake: 0.9, bowl: 0 }
const SIP_UNDER = 0.095
/** (the same) how far what's in the other hand (a page, their phone) goes down out of its way */
const SIP_ASIDE = 0.16
/** (the same) how far the head nods with a swallow, how much the cheeks fill out, how far back they lean with it (a grown man's; each drinker's `big`) */
const SIP_NOD = 0.085, SIP_PUFF = 0.045, SIP_LEAN = 0.05
/** (item 1933) a mouthful being chewed: how far the cheeks go out as the teeth meet, and in as they part (a share of the head's width), how far the head
 * goes down with it (radians); with nothing told of what it is, meat or fish */
const CHEW_CHEEK = 0.035, CHEW_NOD = 0.05
const TENDER = (): Bite => 'tender'
const JAW_NOW: Jaw = { shut: 1, dip: 0, chewing: false }, OWN_BITE = { n: 0, q: 0 }
export const GULPS_AS: Record<FaceKind, Gulper> = { boss: 'owner', male: 'man', female: 'woman', elder: 'old', kid: 'kid' }
/** where what's held is in the hand, as found (heldFootOf): whether it is yet, its foot, its brim */
type HeldFoot = { ok: boolean; v: THREE.Vector3; brim: THREE.Vector3 }
const newHeldFoot = (): HeldFoot => ({ ok: false, v: new THREE.Vector3(), brim: new THREE.Vector3() })
/** (item 1868) how far up in the hand it's held to be drunk from (SIP_UNDER; none held by its side, `heldBy`) */
const sipLift = (hf: HeldFoot, heldBy: number) => (heldBy ? 0 : Math.max(0, SIP_UNDER - (hf.ok ? hf.brim.y : 0.12)))
/** (the same) where the hand is (the body's frame) for the brim of what's in it to be on their lips, their head (`neck` its place at rest) as it is now, the
 * drink tipped `tilt` toward them */
function toLips(out: THREE.Vector3, head: THREE.Object3D | null, neck: THREE.Vector3 | null, hf: HeldFoot, heldBy: number, way: SipWay, tilt: number) {
  LIP_AT.copy(SIP_LIPS)
  if (head && neck) { head.updateMatrix(); LIP_AT.sub(neck).applyMatrix4(head.matrix) }
  LIP_TOP.set(hf.ok ? hf.v.x - heldBy : 0, (hf.ok ? hf.brim.y : 0.12) + sipLift(hf, heldBy), hf.ok ? hf.v.z - hf.brim.z * SIP_RIM[way] : 0.03).applyAxisAngle(LIP_X, -tilt)
  return out.copy(LIP_AT).sub(LIP_TOP)
}
/** (scratch) the mouthful this frame */
const GULP_NOW: Gulp = { tip: 0, puff: 0, down: 0 }
const REACH_U = new THREE.Vector3()
/** a bite's places for the hand with the chopsticks, in the body's frame (item 242): at the food (found each frame, BITE_FOOD; with no plate
 * known, out in front), up by the mouth (out in front of it: right at it the sticks went into the head), and resting between bites, a little
 * up and back from the food toward the mouth, the tips over the plate */
const BITE_FOOD = new THREE.Vector3()
const BITE_FRONT = new THREE.Vector3(-0.07, 0.38, 0.5)
const BITE_MOUTH = new THREE.Vector3(-0.15, 0.64, 0.36)
const BITE_REST = new THREE.Vector3()
const BITE_UP = new THREE.Vector3(0, 0.05, 0)
/** (item 1947) which way the chopsticks point with the tips at the lips (in from their right, a little up); the lips, the hand with what it's got at them, and what
 * the tips are after, this frame; the hand's way through a mouthful (game/guests/eatBeat), and the mouthful of one eating with no meal of theirs known */
const TO_LIPS = new THREE.Vector3(0.15, 0.06, -0.1).normalize()
const EAT_LIPS = new THREE.Vector3(), EAT_TOP = new THREE.Vector3(), EAT_AIM = new THREE.Vector3()
const EAT = newEatBeat(), OWN_MEAL = newMeal()
/** (item 1947) their bowl of rice in the other hand while they eat with the chopsticks, as it's done (茶碗を持つ): its foot's place before their chest (the body's
 * frame), the hand's under and outside it, `RICE_SIDE` by its side while it's on the bar (the hand under it there was in the wood); how far over the bar its foot's held at least
 * (a child sits lower to it: their hand under the bowl was sunk in its edge); how long taking it up or putting it down takes (s), and how much of that's the hand's way out to it */
const RICE_HELD = new THREE.Vector3(0.12, 0.45, 0.43), RICE_HAND = new THREE.Vector3(0.028, -0.02, -0.012), RICE_SIDE = new THREE.Vector3(0.105, 0.045, -0.02), RICE_OVER = 0.105
const RICE_UP_S = 0.6, RICE_REACH_K = 0.38
/** (item 1961) a pupil's hands at their homework, and the pencil's way; how far they lean in over it at most, and how far their arm goes out to it */
const WORK_L = new THREE.Vector3(), WORK_R = new THREE.Vector3(), PENCIL_V = new THREE.Vector3(), PENCIL_Q = new THREE.Quaternion()
const LEAN_WORK = 0.46, ARM_WORK = ARM_MOST
const RICE_AT = new THREE.Vector3(), RICE_BAR = new THREE.Vector3(), RICE_MID = new THREE.Vector3(), RICE_GRIP = new THREE.Vector3()
/** that hand's place `k` (0 on the bar's edge .. 1 up before the chest with it) of the way through taking it up, `rp` its place without; the bowl's foot on the bar
 * RICE_BAR, and as it's carried RICE_MID (the body's frame) */
function riceHand(rp: THREE.Vector3, k: number) {
  const ss = THREE.MathUtils.smoothstep
  RICE_MID.copy(RICE_BAR)
  if (k < RICE_REACH_K) {
    const e = ss(k, 0, RICE_REACH_K)
    rp.lerp(RICE_AT.copy(RICE_BAR).add(RICE_SIDE), e)
    rp.y += 0.07 * Math.sin(Math.PI * e)
  } else {
    // (up off the bar by its side, the hand in under it as it comes clear)
    RICE_AT.copy(RICE_HELD)
    RICE_AT.y = Math.max(RICE_HELD.y, RICE_BAR.y + RICE_OVER)
    RICE_MID.lerp(RICE_AT, ss(k, RICE_REACH_K, 1)).y += 0.03 * Math.sin(Math.PI * ss(k, RICE_REACH_K, 0.9))
    rp.copy(RICE_MID).add(RICE_GRIP.copy(RICE_SIDE).lerp(RICE_HAND, ss(k, RICE_REACH_K + 0.2, 0.92)))
  }
}
/** a mouthful of miso soup (item 345), in the body's frame: the bowl's middle with nothing on the bar to go to, at the mouth (a little out in
 * front of it and below, the rim at the lips), where the right hand and the left hold it from its middle; the bowl's foot is that far under
 * its middle (its place on the bar is its foot) */
/** the anger mark (怒りマーク, item 347): four red veins bulging toward a middle, white-edged, drawn, not a character; drawn as a sprite
 * facing the camera, its program made at load (the steam over the head: scene/angerPuffs, item 534) */
const VEIN_TEX = (() => {
  if (typeof document === 'undefined') return null
  const n = 64, c = document.createElement('canvas')
  c.width = c.height = n
  const g = c.getContext('2d')!
  g.lineCap = 'round'
  for (const [w, col] of [[11, '#ffffff'], [6, '#d4253a']] as const) {
    g.strokeStyle = col
    g.lineWidth = w
    // (four veins, one in each corner, each the quarter of a circle nearest the middle: together a star of four points with its sides
    // curved in, mirrored left to right and top to bottom (never turning one way round: drawn so, it read as a 卍))
    for (const [sx, sy] of [[1, 1], [-1, 1], [-1, -1], [1, -1]] as const) {
      const cx = 32 + sx * 17, cy = 32 + sy * 17
      const a0 = Math.atan2(0, -sx), a1 = Math.atan2(-sy, 0)
      g.beginPath()
      // (the short way round from the one to the other, a gap left at each point)
      const d = ((a1 - a0 + 3 * Math.PI) % (2 * Math.PI)) - Math.PI
      g.arc(cx, cy, 14, a0 + d * 0.1, a0 + d * 0.9, d < 0)
      g.stroke()
    }
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
})()
// (drawn over everything, as an emote is: by the head it stood inside the hair and was never seen)
const VEIN_MAT = new THREE.SpriteMaterial({ map: VEIN_TEX, transparent: true, depthWrite: false, depthTest: false })
if (typeof document !== 'undefined') { const g = new THREE.Group(); g.add(new THREE.Sprite(VEIN_MAT)); warmLater(g) }
const SOUP_REST = new THREE.Vector3(0.05, 0.36, 0.46)
const SOUP_MOUTH = new THREE.Vector3(-0.01, 0.6, 0.3)
const SOUP_GRIP_R = new THREE.Vector3(-0.075, 0.015, 0)
const SOUP_GRIP_L = new THREE.Vector3(0.05, -0.035, 0.01)
const SOUP_UP = new THREE.Vector3(0, 0.03, 0)
const SOUP_AT = new THREE.Vector3(), BOWL_C = new THREE.Vector3(), BOWL_SIDE = new THREE.Vector3()
const BOWL_DOWN = new THREE.Vector3(0, -0.035, 0), BOWL_TIP = new THREE.Quaternion()
/** how a hand, the lean and the head follow where they're to be: so much of the way a second, the same whatever the frame rate (item 242: a
 * share of it each frame, dt x 10, which at double speed or on a slow frame was all of it at once) */
const follow = (dt: number, rate: number) => 1 - Math.exp(-dt * rate)
const UP = new THREE.Vector3(0, 1, 0)
const X_AXIS = new THREE.Vector3(1, 0, 0)
/** where they sit on the stool, in the customers' frame (blender/stools.py: its oak seat's top, and on the cushion, pressed down). Item 1085:
 * 0.158 the seat now, the stools lowered with the bar (0.29 it was, 0.31 here), the seat as far under the bar's top as it was */
/** (item 1707) how many of the customers jump at a clap of thunder overhead (data/motions' jolt), and how long after it's heard (ms, each their
 * own: a startle's about a fifth of a second) */
export const JOLT_SHARE = 0.85, JOLT_REACT = [90, 260] as const
/** (item 1827, the owner's 「3D 人物，表情變化不太明顯，請做得活潑一點」) what's come over them acted out (game/staff/moodCues, data/moodActs):
 * the cue and what they've room for, worked out in these (a customer's frame runs to its end before the next one's) */
const CUE = noCue(), CUE_IN: Parameters<typeof guestCue>[0] = { fed: false, mood: null, leaving: false, fuming: false, fume: 0, jolted: false, crash: false, vermin: false, wept: 1e9, cheered: 1e9 }
const ACT_ROOM = newRoom()
/** (ms) how long each of these is news to them: a clap of thunder or a crash, a plate put down before them, something run across the floor, how
 * they've taken it all come over them */
const JOLT_NEWS = 600, FED_NEWS = 1200, PEST_NEWS = 2500, MOOD_NEWS = 3500
/** their height, their own measure (the hops are shares of it), and the foot and the top of their head */
const FOLK_TALL = 1, HEAD_SPAN = [0.53, 1.07] as const
/** how far out to their sides their arms go sat at the bar and on the bench, the next one close by, and walking (up, not out: the aisle's narrow,
 * they went into the backs of those sat along it and a doorway's side) (1: as far as anyone's) */
const WIDE_BAR = 0.45, WIDE_BENCH = 0, WIDE_WALK = 0
export const SEAT = 0.178
/** (item 1332) the bar's top in the customers' frame (shops/grill/bar's GRILL_BAR_TOP 0.47, in the bar's units; the customers' frame is
 * theirs over guestbar's PEOPLE_SCALE 1.3, the stools' floor its floor): what's held up to read kept over it, however small they are (in a
 * child's own units it's at their chest: a book held where a grown-up holds it was in it). 0.29 over a grown-up's seat in their own units,
 * 0.37 over a small one's (tests/e2e/_out1332.mjs) */
const BAR_TOP = 0.47 / 1.3
/** (item 2012) how far before the middle of one sat on their stool the bar's edge is (bar's SIT_BACK, BAR_EDGE), and before one up on the step at the till the marble's, how high that's over
 * the step (the same frame): what they lean over */
const BAR_NEAR = 0.239 / 1.3, TILL_NEAR = (PAY_AT_X - PAY_COUNTER.x) / 1.3, TILL_OVER = (PAY_COUNTER.top - PAY_STEP.treads[0].top) / 1.3
/** where they sit on the waiting bench (blender/bench.py's seat 0.29, its mat's top 7 mm under it: the bench drawn at their scale, its units
 * theirs): their lowest on its mat (item 1085: the stools lowered and the bench not, its sitters sat on the stools' seat 26 cm into it (its
 * four tiers of culms and their lashings, the owner's items 846 and 1003, haven't the room at the stools' height); at the stools' old 0.31
 * they sat 9 cm over the mat in the world, tests/e2e/_benchsit1085) */
export const BENCH_SEAT = 0.277
/** how long getting up onto a stool's seat or down off it takes (s) (item 242) */
const SIT_T = 0.32
/** (their wipe's first part, the reach down to the drawer for a tissue (ms): the bar's TISSUE_REACH_MS, which scene/ can't import) */
const WIPE_REACH_MS = 800
/** (item 1565) the wipe's other parts (ms), as guestbar/service's WIPE_MOUTH_MS has them all: the tissue wiped over the mouth in both hands;
 * crumpled and put down by the plate, on its right (where the bar draws the one left there); then their hands are their own again as they
 * wait to go. And when the tissue's out of the drawer in the hand (the drawer's sheet pulled then: barTableware's TISSUE_REACH_MS * 0.45) */
const WIPE_MOUTH_F = 900, WIPE_PUT_MS = 600, WIPE_END_MS = WIPE_REACH_MS + WIPE_MOUTH_F + WIPE_PUT_MS, WIPE_TISSUE_AT = WIPE_REACH_MS * 0.45
/** (item 1565) where the tissue's put down, from the plate's middle in the body's frame (the bar's own one by the plate: 0.13 along to the
 * customer's right of the place's middle and 0.06 nearer them, the world's), and the mitten's middle over it as it lets go */
const TISSUE_DOWN = new THREE.Vector3(-0.16, 0.07, -0.08)
/** (item 1565) scratch for the chopsticks' take and put: the bar's pair as the hand's would lie there (the world's, and in the hand's frame),
 * its parts, the hand's place over the pair's grip and where it goes after (the body's frame), the part of the beat it's in */
const CH_W = new THREE.Matrix4(), CH_L = new THREE.Matrix4(), CH_P = new THREE.Vector3(), CH_Q = new THREE.Quaternion(), CH_S = new THREE.Vector3()
const CH_OVER = new THREE.Vector3(), CH_TO = new THREE.Vector3(), CH_ON = new THREE.Vector3(), CH_PART: ChopPart = { part: 'none', e: 0 }
const ONE3 = new THREE.Vector3(1, 1, 1)
/** (item 1565) the left hand resting on the bar's edge (as it rests while they eat) */
const RP_EDGE = new THREE.Vector3(0.17, 0.31, 0.36)
/** (item 1947: on it, whoever's it is: the bar's higher before a child, and their hand was sunk in it) `bar` its top in their frame */
const onEdge = (out: THREE.Vector3, bar: number) => { out.copy(RP_EDGE); out.y = Math.max(out.y, bar + 0.078); return out }
const EDGE_AT = new THREE.Vector3()
/** how tall the figure stands, to the top of its head (blender/folk.py: the head's top), in its own frame */
export const FOLK_HEIGHT = 1.07
/** (item 1778) how much higher than that a hairstyle stands where it does: the pompadours' rolls (blender/folk.py's POMP_PROF, POMP_BIG:
 * their tops 1.206 and 1.296, the rest's 1.09 to 1.19), so the foot of a label's bubble over the head (GuestBar3D's labelY, 0.08 over
 * it) stays just over the roll, not on it */
const HAIR_RISE: Readonly<Record<string, number>> = { pomp: 0.055, pompBig: 0.155, topknot: 0.03 }
/** a customer's height to the top of their head, their hair's if it stands higher (FOLK_HEIGHT's frame), their size in it */
export function folkTop(id: number) {
  const s = folkSpec(id)
  return (FOLK_HEIGHT + Math.max(HAIR_RISE[s.hair] ?? 0, ...s.acc.map((a) => HAT_RISE[shapeOf(a)] ?? 0))) * s.size
}
/** parts with no ink line round them (by their material: the face's picture, the glasses' frames, gold, the little red ties and flowers; the
 * randoseru's piping, its silver and the light on it) */
// (item 1743: the school cap's name tag and its chin elastic, a card and a line too fine for one)
const UNINKED = /FolkFrame|FolkGold|FolkRed|FolkBagTrim|FolkSilver|FolkGloss|FolkGuitarZip|FolkCapTag|FolkCapElastic/
/** parts drawn flat, unlit, as they're coloured (the light caught on the randoseru's leather: its gloss painted, the figure one toon material) */
// (item 1946: and a night round's lantern, lit)
const FLAT = /FolkGloss|FolkPaper/
/** which picture a vertex is painted from (its `paint`'s z): its colour alone, the clothes', the face's strip over the skin's colour, the knit's */
// (item 1734: the hair (8) its locks' shade and normals from textures/folk/hair.png, over their hair's colour)
// (item 1743: the school cap (9) its seams', stitches', band's, eyelets' and name tag's shade and normals from textures/folk/cap.png, over
// the cap's colour)
// (item 1803: a pompadour's (10): the hair's, and the light on its roll drawn over it, folkMaterial's `glossTint`)
const PIC = { none: 0, outfit: 1, face: 2, knit: 3, hair: 8, cap: 9, gloss: 10 } as const
/** the parts that move, in the order the vertices name them: the body, the head and the hands, what's in the hands, the briefcase by the stool;
 * (item 1332) what they read, in the left hand: the book (its right half, its turning leaf and that leaf's outer half), the word cards (the
 * front card), the newspaper (as the book) */
// (item 1565: and the tissue from their drawer, in the right hand)
// (item 1864: what's on their back, and the belts it's on by (none of them on it put down))
const FOLK_BONES = ['body', 'head', 'handL', 'handR', 'chop', 'chopL', 'chopR', 'phone', 'carried', 'parked',
  'book', 'bookR', 'bookLeaf', 'bookTip', 'cards', 'cardLeaf', 'paper', 'paperR', 'paperLeaf', 'paperTip', 'menu', 'menuR', 'menuLeaf', 'menuTip', 'pencil', 'tissue', 'armL', 'armR', 'worn', 'belts', 'armLCuff', 'armRCuff',
  // (item 1946: what's pinned or tied to their front: a crest, a ribbon, a belt of tools, not over a raincoat; a long tail of hair down their back, gone in
  // under one; and the cord sewn round a wide sleeve's mouth, under its sleeve)
  'pins', 'tail', 'trimL', 'trimR',
  // (item 1951: the finger the right hand has out for their phone's screen: ./phoneHold)
  'point'] as const
type FolkBone = (typeof FOLK_BONES)[number]

/** in development, ?hair=<style> puts every customer in that hairstyle, to look at it */
const FORCE_HAIR = import.meta.env.DEV && typeof location !== 'undefined' ? new URLSearchParams(location.search).get('hair') : null
/** (item 1332) in development, ?read=book|cards|paper|none gives every customer that to read */
const FORCE_READ = import.meta.env.DEV && typeof location !== 'undefined' ? new URLSearchParams(location.search).get('read') : null
/** (item 1332) in development, ?acc=camera puts that on every customer too (a camera on the chest: to see what they hold kept clear of it) */
const FORCE_ACC = import.meta.env.DEV && typeof location !== 'undefined' ? new URLSearchParams(location.search).get('acc') : null
/** (item 1567) in development, ?kind=<kind> dresses every customer as that kind (data/guests' KINDS), to look at it at the bar: their look
 * only, who they are and what they do stay their own. (Item 1946) `monk:1` in that set of clothes of its kind (its picture's number); and several,
 * a comma between, in turn by their numbers: a bar full of whoever's to be looked at */
const FORCE_KIND = (import.meta.env.DEV && typeof location !== 'undefined' ? new URLSearchParams(location.search).get('kind') ?? '' : '').split(',')
  .map((s) => { const [k, n] = s.split(':'); return { kind: k as GuestKind, n: n ? Number(n) : null } }).filter((f) => GUEST_KINDS.some((x) => x.kind === f.kind))

export type FolkSpec = { kind: GuestKind; hair: string; acc: string[]; face: FaceType; outfit: string; size: number; skin: string; hairColor: string
  top: string
  /** something in the hand on their +x side: a briefcase, or (item 1864: `tote`) a shopping bag */
  briefcase: boolean; tote: boolean
  /** (item 1946) how what's in that hand is held and put down, if it's not a bag as any other (folkLooks) */
  hold: (typeof IN_THE_HAND)[string] | null
  /** which of their face type's designs their face is (scene/faceSheet's LOOKS; item 466, the owner's 「你的臉都豆子臉??」) */
  faceLook: number
  /** (item 1332) what they've brought to read (game/guests/pastime's readingOf), and if it's a book, which cover it's in */
  reading: Reading | null; cover: number
  /** (item 1743) a schoolchild's cap's colour: yellow or orange, theirs; (item 1946) and their satchel's */
  capColor: string; bagColor: string }
/** a customer's face's picture's name: their face type's, and its design's number after it but for the first */
export const faceKey = (s: Pick<FolkSpec, 'face' | 'faceLook'>) => `face_${s.face}${s.faceLook ? `_${s.faceLook}` : ''}`
/** (item 1743, the owner's 「橘色也很好」) the school cap's colours, one each child: the classic yellow, and orange */
const CAP_COLOURS = ['#f2c62a', '#f28a26']
/** (item 1946) who's always clean-shaven: a pupil, those in the uniform they serve in, a monk */
const CLEAN: ReadonlySet<GuestKind> = new Set<GuestKind>(['schoolboy', 'policeOfficer', 'postman', 'fireCorps', 'monk'])
/** how this customer looks: their kind's hair and things, their colours */
export function folkSpec(id: number): FolkSpec {
  const forced = FORCE_KIND.length ? FORCE_KIND[id % FORCE_KIND.length] : null, kind = forced?.kind ?? kindOf(id).kind
  const l = lookOf(id, kind)
  // (item 377, the owner's 「服裝樣式也多變些」: each kind two ways of dressing (its pictures 0 and 1, 2 and 3), each in two colours; item 1946, his
  // 「同職業卻有不同類型的服飾」: and more of them, each with its own things (game/guests/dress, data/outfits))
  const usual = (hash(id, 41) < 0.5 ? 0 : 2) + (id % 2)
  const n = forced?.n ?? outfitNo(kind, id, monthFor(id), usual), set = OUTFITS[kind]?.[n]
  const hairs = HAIR[kind]
  const hair = FORCE_HAIR ?? (set?.hair ? hairIn(set.hair, id) : hairs[Math.floor(hash(id, 31) * hairs.length) % hairs.length])
  const acc = [...(set?.wears ?? ACC[kind] ?? [])]
  if (set?.strip) acc.push(STRIP)
  if (FORCE_ACC && !acc.includes(FORCE_ACC)) acc.push(FORCE_ACC)
  // (glasses and headphones as the old figures had them)
  if (kind === 'grandpa' || (kind === 'salaryman' && id % 3 === 0) || (kind === 'collegeStudent' && id % 2 === 0) || (kind === 'civilServant' && id % 2 === 1)
    || (kind === 'taxiDriver' && id % 3 === 0) || (kind === 'nurse' && id % 4 === 1) || (kind === 'offShiftChef' && id % 4 === 2)
    || (kind === 'ama' && id % 3 === 0) || inGlasses(kind, id)) acc.push('glasses')
  // (item 1946: none over a hood, nor with glasses in his club's jacket)
  if (kind === 'collegeStudent' && hash(id, 23) < 0.34 && !acc.includes('hood') && !(set && acc.includes('glasses'))) acc.push('phones')
  const face: FaceType = CHILDREN.has(kind) ? 'kid' : kind === 'grandma' || kind === 'grandpa' || kind === 'ama' || (kind === 'monk' && n !== 1) ? 'elder'
    : FEMALE.has(kind) || (kind === 'foreignTourist' && hair === 'long') ? 'female' : 'male'
  // (item 1946: a schoolgirl's own of the children's faces, the last of them, the boys' the rest; and never the men's last, stubble and bags under the
  // eyes, for those who shave: CLEAN)
  const boys = LOOKS.kid.length - 1, shaved = face === 'male' && CLEAN.has(kind)
  const faceLook = kind === 'kidGirl' ? boys : Math.floor(hash(id, 59) * (kind === 'kid' ? boys : shaved ? LOOKS.male.length - 1 : LOOKS[face].length)) % LOOKS[face].length
  const inHand = acc.map(shapeOf).find((a) => IN_HAND.has(a))
  const reading = FORCE_READ === 'book' || FORCE_READ === 'cards' || FORCE_READ === 'paper' ? FORCE_READ : FORCE_READ === 'none' ? null : readingOf(kind, id)
  return { kind, hair, acc, face, outfit: `outfit_${kind}_${n}`, size: l.size, skin: l.skin, hairColor: l.hair, top: l.top,
    briefcase: (kind === 'salaryman' && id % 2 === 0) || kind === 'civilServant' || inHand !== undefined, tote: inHand !== undefined, hold: (inHand && IN_THE_HAND[inHand]) || null, faceLook,
    reading, cover: coverOf(kind, id), capColor: CAP_COLOURS[Math.floor(hash(id, 67) * CAP_COLOURS.length) % CAP_COLOURS.length], bagColor: satchelOf(kind, id) }
}

/** the pictures: every kind's clothes (two ways, two colours each: item 377; item 1946: and data/outfits' sets') and their folds, loaded together before any customer's drawn;
 * the faces are painted in the page (item 767: their four PNGs were fetched and decoded only to be painted over, faceSheet's strips put in
 * their place) */
const KINDS: GuestKind[] = GUEST_KINDS.map((k) => k.kind)
const SETS = (k: GuestKind) => { const own = Object.keys(OUTFITS[k] ?? {}).map(Number); return own.includes(0) ? own : [0, 1, 2, 3, ...own.filter((n) => n > 3)] }
const PICTURES = [...KINDS.flatMap((k) => SETS(k).map((n) => `outfit_${k}_${n}`)), 'outfit_normal', 'hair', 'cap']
/** the clothes' folds and weave as a normal map (item 375, blender/folk.py's fold_normals): one for every customer's clothes, set as the
 * pictures load, on every customer's material (one program for them all) */
const FOLD_N: { t: THREE.Texture | null } = { t: null }
/** the hair's locks (item 1734, blender/folk.py: their normals in its colour, their shade in its alpha), one for every customer */
const HAIR_PIC: { t: THREE.Texture | null } = { t: null }
/** the school cap's seams and stitches, its band, eyelets and name tag (item 1743, blender/folk.py's cap_picture: as the hair's) */
const CAP_PIC: { t: THREE.Texture | null } = { t: null }
// (the clothes JPEGs (item 347: at twice the pixels, PNGs were four times the bytes), item 1946's WebP (a third of a JPEG's bytes); the folds' PNG)
const PICTURE_URLS = PICTURES.map((n) => { const [w, k, no] = n.split('_'); return TEX + n + (w !== 'outfit' || no === undefined ? '.png' : OUTFITS[k as GuestKind]?.[Number(no)] ? '.webp' : '.jpg') })
const prepared = new WeakSet<THREE.Texture>()
const otherFaces = new Map<string, THREE.Texture>()
/** a face type's design's strip (the first, `face_<type>`, too), painted, as a picture set up as the loaded pictures are */
function otherFace(kind: FaceKind, n: number) {
  const key = `${kind}_${n}`
  let t = otherFaces.get(key)
  if (!t) {
    const strip = guestFaceStrip(kind, n), pic = new THREE.CanvasTexture(strip)
    t = pic
    // (item 1918: painted again as an expression's shown more or less strongly)
    usesSheet(strip, () => { pic.needsUpdate = true })
    t.colorSpace = THREE.SRGBColorSpace
    t.flipY = false
    t.anisotropy = 4
    otherFaces.set(key, t)
  }
  return t
}
function usePictures() {
  const list = useLoader(THREE.TextureLoader, PICTURE_URLS)
  return useMemo(() => {
    const out = new Map<string, THREE.Texture>()
    list.forEach((t, i) => {
      if (!prepared.has(t)) {
        prepared.add(t)
        t.colorSpace = THREE.SRGBColorSpace
        // (as glTF has it: the picture's top row at the top of the UVs)
        t.flipY = false
        t.anisotropy = 4
        if (PICTURES[i].startsWith('outfit')) t.wrapS = THREE.RepeatWrapping
        // (the folds' normal map: data, not a colour)
        if (PICTURES[i] === 'outfit_normal') { t.colorSpace = THREE.NoColorSpace; FOLD_N.t = t }
        if (PICTURES[i] === 'hair') { t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; HAIR_PIC.t = t }
        if (PICTURES[i] === 'cap') { t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; CAP_PIC.t = t }
        t.needsUpdate = true
      }
      out.set(PICTURES[i], t)
    })
    // (the faces painted as the owner's and the staff's are (scene/faceSheet: Overcooked's bold eyes, brows and mouths), in blender/folk.py's
    // strip of eight and its order: each face type's first design as `face_<type>`, its others (item 466) as `face_<type>_<n>`, made once
    // for the page)
    for (const kind of ['male', 'female', 'elder', 'kid'] as const) {
      for (let n = 0; n < LOOKS[kind].length; n++) out.set(n === 0 ? `face_${kind}` : `face_${kind}_${n}`, otherFace(kind, n))
    }
    return out
  }, [list])
}

/** where in the one mesh the skin or the hair is (its vertices from `start`, `count` of them), coloured for each customer; the head's: how high each
 * of them is on it (moodPose's heightsOn, worked out once) */
type Tint = { start: number; count: number; tint: FolkTint; h?: Float32Array }
type Template = { root: THREE.Group; tints: Tint[]
  /** (item 1864) what's on their back put down (PUT_DOWN): stood up straight by a stool, and before a bench leant back to them, its foot's middle at the
   * origin; where by the stool; (item 1946) how much nearer their back it hangs than it's made (SLUNG) */
  down: { stool: THREE.Matrix4; bench: THREE.Matrix4; x: number; z: number; near: number } | null }
const templates = new Map<string, Template>()
const SHEEN_HSL = { h: 0, s: 0, l: 0 }
const COOL_SHEEN = new THREE.Color()
/** (item 1778) the shine on a pompadour's roll, so a black pompadour shows its roll, not a black lump: their hair's own colour lighter, its
 * hue kept (sRGB lightness: blond a pale gold, auburn a light copper); black hair's (dark, next to no colour) a cool grey instead, as black
 * hair's shine is drawn, for the shop's warm lights turn it a clean light grey (its own grey-blue, #707098, came out a dusty pink in them,
 * rgb 139, 96, 97 on the screen; item 1803: a bluer one, saturation 0.38, was a blue tape round it); between the two by how dark and grey the
 * hair is, mixed as colours (not round the hue wheel) */
function sheenOf(hair: THREE.Color) {
  const c = hair.getHSL(SHEEN_HSL, THREE.SRGBColorSpace)
  const own = new THREE.Color().setHSL(c.h, c.s * 0.9, c.l + (1 - c.l) * 0.45, THREE.SRGBColorSpace)
  const cool = Math.min(1, Math.max(0, (0.32 - c.l) / 0.2)) * Math.min(1, Math.max(0, (0.25 - c.s) / 0.15))
  return cool > 0 ? own.lerp(COOL_SHEEN.setHSL(0.583, 0.2, c.l + (1 - c.l) * 0.5, THREE.SRGBColorSpace), cool) : own
}

/** (item 1929) the rain on them, in their material (folkMaterial's `soak`): what's worked out for it, and what it does to their colours */
const WET_FN = /* glsl */ `uniform vec4 soak;
vec2 wetRnd(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
vec2 wetBeads(vec2 p, float wide, float big) {
  vec2 g = p / wide, id = floor(g), r = wetRnd(id);
  float u = fract(r.x * 7.13 + r.y * 3.7), size = big * (0.35 + 0.65 * u * u) * smoothstep(r.y * 0.8, r.y * 0.8 + 0.2, soak.z) * step(fract(r.x * 5.31), 0.5), soft = max(0.0012, length(fwidth(p)));
  vec2 off = (g - id - 0.25 - 0.5 * r) * wide;
  float d = length(off), there = step(0.001, size);
  return there * vec2((1.0 - smoothstep(size, size + soft, d)) * smoothstep(size * 0.3, size, d), 1.0 - smoothstep(size * 0.4, size * 0.4 + soft, length(off - vec2(-0.25, -0.3) * size)));
}
`
const WET_LOOK = /* glsl */ `  // (item 1929, the owner's 「人沒撐傘會淋濕」: wet by the rain: the drops' marks on their shoulders first, each in its own place, spreading till they run
  // together and on down them; their hair a shade darker; a raincoat no darker, stood in beads that run off it)
  if (soak.x > 0.003 && ((vPaint.z > 0.5 && vPaint.z < 1.5) || (vPaint.z > 2.5 && vPaint.z < 3.5))) {
    float got = smoothstep(0.15, 0.7, soak.x);
    if (vPaint.z < 1.5) {
      got = 0.0;
      vec2 g = vMapUv * vec2(30.0, 26.0), id = floor(g), f = g - id;
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
        vec2 q = id + vec2(float(i), float(j)), r = wetRnd(q);
        float due = 0.04 + 0.26 * r.x + 0.55 * max(0.0, (q.y + 0.5) / 26.0 - 0.1), grown = 1.15 * smoothstep(due, due + 0.16, soak.x);
        got = max(got, (1.0 - smoothstep(grown - 0.16, grown + 0.16, length(f - vec2(float(i), float(j)) - 0.2 - 0.6 * r))) * step(0.001, grown));
      }
    }
    diffuseColor.rgb *= mix(vec3(1.0), mix(0.52, 0.72, smoothstep(0.1, 0.7, dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)))) * vec3(0.97, 1.0, 1.05), got);
  } else if (soak.y > 0.003 && vPaint.z > 7.5) diffuseColor.rgb *= 1.0 - 0.42 * soak.y;
  if (soak.z > 0.003 && (vPaint.z < -0.5 || (vPaint.z > 0.5 && vPaint.z < 1.5))) {
    vec2 p = vMapUv * vec2(1.0, 0.85), b = wetBeads(p, 0.062, 0.0125) + wetBeads(p + 0.017, 0.034, 0.0062);
    float u = vMapUv.x * 22.0, col = floor(u);
    vec2 r = wetRnd(vec2(col, 7.0));
    float t = soak.w * (0.45 + 0.4 * r.x) + 6.0 * r.y, turn = floor(t), d = vMapUv.y - 1.15 * (t - turn), x = (u - col - 0.5 - 0.1 * sin(vMapUv.y * 21.0 + r.x * 30.0)) / 22.0;
    float runs = step(0.0, vPaint.z) * step(fract(sin(col * 12.9 + turn * 4.1) * 4375.5), 0.55) * soak.z, soft = max(0.0015, fwidth(vMapUv.x));
    b.y += runs * max(1.0 - smoothstep(0.005, 0.005 + soft, length(vec2(x, d * 0.6))), 0.45 * step(d, 0.0) * smoothstep(-0.22, 0.0, d) * (1.0 - smoothstep(0.0012, 0.0012 + soft, abs(x))));
    diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - 0.3 * min(1.0, b.x)), vec3(0.9, 0.96, 1.0), 0.6 * min(1.0, b.y));
  }`
/**
 * A customer's own material: toon light with the people's airbrush, its vertices' paint (scene/rigidSkin), and three pictures picked by it:
 * the clothes' (`map`), the face's strip (slid along by `faceOffset`, laid over the skin's colour by its own alpha: no see-through sheet,
 * so its soft edges stay soft), the knit's (tiled as it says). Made fresh for each, its uniforms its own.
 */
function folkMaterial(outfit: THREE.Texture | null, face: THREE.Texture | null, knit: THREE.Texture | null, feel: ClothFeel = COTTON) {
  const u = { faceMap: { value: face }, faceOffset: { value: new THREE.Vector2() }, knitMap: { value: knit }, knitRepeat: { value: knit?.repeat ?? new THREE.Vector2(1, 1) },
    // (item 1251, the owner's 「手機要像一點」: their phone's screen and its case's colour, theirs; item 1951: what's on it put together as it's drawn
    // (./phoneScreen), and its light on their face: how much and what colour, and where from)
    screenMap: { value: phoneScreens() }, ...screenUniforms(), caseTint: { value: new THREE.Color('#ffffff') },
    phoneGlow: { value: new THREE.Vector3() }, phoneFrom: { value: new THREE.Vector3() },
    // (item 1332: what they read: its print (scene/people/readLook's picture), a book's cover slid to theirs)
    printMap: { value: printAtlas() }, coverOffset: { value: new THREE.Vector2() }, hairMap: { value: HAIR_PIC.t }, capMap: { value: CAP_PIC.t },
    // (item 1803: the colour of the light on a pompadour's roll, theirs: sheenOf)
    glossTint: { value: new THREE.Color('#ffffff') },
    // (item 1856: what their clothes are made of (clothFeel): the light on them, their down, and where on them)
    clothFeel: { value: new THREE.Vector3() }, clothOn: { value: new THREE.Vector3() },
    // (item 1946: how it's woven, above and below somewhere up them and where it's open down their front; how wide that is, where it closes, how high it goes)
    clothWeave: { value: new THREE.Vector4() }, clothOpen: { value: new THREE.Vector3() },
    // (item 1929: how wet by the rain their clothes are, their hair, their raincoat (0..1 each), and the time (s), for what runs down it)
    soak: { value: new THREE.Vector4() } }
  // (hashed from the start, so a fade (theirs as they come in and go) only moves its opacity: switched on and off for each, the last fade
  // over let the hashed program go and the next one linked it again, a hitch at every customer's coming and going; at full opacity nothing's
  // cut)
  const m = paintable(airbrush(new THREE.MeshToonMaterial({ color: '#ffffff', map: outfit, vertexColors: true, gradientMap, alphaHash: true,
    // (the clothes' folds and weave in the light (item 375): on the clothes alone, below)
    ...(FOLD_N.t ? { normalMap: FOLD_N.t } : {}) })))
  const wear = ({ gloss, from, fuzz, folds, on: [half, low, high] = [1, 0, 1], open: [gap, closes = DOWN, upTo = 1] = [0], weave = ['plain'] }: ClothFeel) => {
    u.clothWeave.value.set(weaveNo(weave[0]), weaveNo(weave[1] ?? weave[0]), weave[2] ?? 0, weaveNo(weave[3] ?? 'plain'))
    u.clothOpen.value.set(gap, closes, upTo)
    u.clothFeel.value.set(gloss, from, fuzz)
    u.clothOn.value.set(half, low, high)
    m.normalScale.setScalar(folds)
  }
  wear(feel)
  m.userData.hashed = true
  const before = m.onBeforeCompile
  m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r)
    Object.assign(sh.uniforms, u)
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${WET_FN}uniform sampler2D faceMap;\nuniform vec3 glossTint;\nuniform vec3 clothFeel;\nuniform vec3 clothOn;\nuniform vec2 faceOffset;\nuniform sampler2D knitMap;\nuniform vec2 knitRepeat;\nuniform sampler2D screenMap;\nuniform vec3 phoneGlow;\nuniform vec3 phoneFrom;\n${PHONE_UNIFORMS}${PHONE_SCREEN.replaceAll('PHONE_PIC', 'screenMap')}uniform vec3 caseTint;\nuniform sampler2D printMap;\nuniform vec2 coverOffset;\nuniform sampler2D hairMap;\nuniform sampler2D capMap;`)
      // (item 1946: the weaves after the clothes' own place on their picture is declared (vMapUv: three's uv_pars_fragment, further on than common); item 1951: and where that is on a
      // sleeve drawn out (rigidSkin's DRAWN))
      .replace('#include <map_pars_fragment>', `#ifdef USE_MAP\n${WEAVE_FN}#endif\n#include <map_pars_fragment>`)
      // (item 1251: the phone's screen (its paint 4) from the apps' picture; its case (5) their colour)
      // (item 1332: what they read (6) from its print, a book's cover (7) slid to theirs; the word cards' backs their colour, as the case)
      .replace('#include <map_fragment>', `#ifdef USE_MAP
  phFrom(vMapUv);
  if (vPaint.z > 0.5 && vPaint.z < 1.5) {
    diffuseColor *= texture2D(map, vMapUv);
    // (item 1946, how their cloth's woven, from close by: its hollows darker; denim's uneven threads, tweed's flecks)
    vec2 wp = weaveAt(); float wk = weaveHere(), wn = weaveSeen(wp, wk);
    if (wn > 0.0) diffuseColor.rgb = weaveDye(diffuseColor.rgb, wp, wk, wn);
  }
  else if (vPaint.z > 3.5 && vPaint.z < 4.5) diffuseColor.rgb *= phoneScreen(vMapUv);
  else if (vPaint.z > 2.5 && vPaint.z < 3.5) diffuseColor *= texture2D(knitMap, vMapUv * knitRepeat);
  else if (vPaint.z > 9.5) diffuseColor.rgb *= texture2D(hairMap, vMapUv).a * 1.15;
  else if (vPaint.z > 8.5) diffuseColor.rgb *= texture2D(capMap, vMapUv).a;
  else if (vPaint.z > 7.5) diffuseColor.rgb *= texture2D(hairMap, vMapUv).a * 1.15;
  else if (vPaint.z > 5.5) diffuseColor *= texture2D(printMap, vMapUv + (vPaint.z > 6.5 ? coverOffset : vec2(0.0)));
#endif
if (vPaint.z > 4.5 && vPaint.z < 5.5) diffuseColor.rgb *= caseTint;`)
      // (the face over the skin once the skin's colour and the airbrush are in (the face's own colours not shaded by them, as its own sheet
      // had them), its faintest edges cut as they were (that sheet's alpha test))
      // (the folds' normal map on the clothes alone (their paint's 1): the face and the head, on the same UVs' other pictures, left smooth)
      // (item 1946: `sheenN`, how the light lies on them: by their folds alone, the same picture as from further off. By its fine twill too, each rib that crossed the
      // light's clean edge was a white scratch: satin, a raincoat, the builder's vest looked hatched over from close by)
      .replace('#include <normal_fragment_maps>', `vec3 sheenN = normal;
#ifdef USE_NORMALMAP_TANGENTSPACE
  if (vPaint.z > 0.5 && vPaint.z < 1.5) {
    vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0, softN = texture2D( normalMap, vNormalMapUv, 3.0 ).xyz * 2.0 - 1.0;
    mapN.xy *= normalScale;
    softN.xy *= normalScale;
    sheenN = normalize( tbn * softN );
    vec2 wp = weaveAt(); float wk = weaveHere(), wn = weaveSeen(wp, wk);
    if (wn > 0.0) { float w0 = weaveOf(wp, wk); mapN.xy += wn * weaveDeep(wk) / 0.0008 * vec2(w0 - weaveOf(wp + vec2(0.0008, 0.0), wk), w0 - weaveOf(wp + vec2(0.0, 0.0008), wk)); }
    normal = normalize( tbn * mapN );
  } else if (vPaint.z > 8.5 && vPaint.z < 9.5) {
    vec3 mapN = texture2D( capMap, vMapUv ).xyz * 2.0 - 1.0;
    normal = normalize( tbn * mapN );
  } else if (vPaint.z > 7.5) {
    vec3 mapN = texture2D( hairMap, vMapUv ).xyz * 2.0 - 1.0;
    normal = normalize( tbn * mapN );
  }
#endif`)
      .replace('#include <alphamap_fragment>', `#ifdef USE_MAP
  if (vPaint.z > 1.5 && vPaint.z < 2.5) { vec4 fc = texture2D(faceMap, vec2(vMapUv.x + faceOffset.x, vMapUv.y * ${(1 / GUEST_ROWS).toFixed(6)} + faceOffset.y)); diffuseColor.rgb = mix(diffuseColor.rgb, fc.rgb, fc.a < 0.35 ? 0.0 : fc.a); }
  // (item 1803, the light on a pompadour's roll: once a flat strip of its own faces, a tape stuck round it. A streak on each lock of it (the
  // hair picture's 36 round it, blender/folk.py's pomp_shell: 21 of them here, the middle one at 10.5), long and short by turns, drawn out to
  // a point at both ends along the lock, where the roll turns over forward (0.83 up the locks: its top is at 0.74, so it's down its front too,
  // seen from in front), gone at its sides; a fainter one further back, over the crown; the comb's finest lines catching it all over, so black
  // hair shows how it's combed; and the roll's under side, where it tucks in over the brow (0.93 up and on), in its own shade)
  float lockAt = vMapUv.x * 36.0, lockSoft = max(0.12, fwidth(lockAt) * 1.5);
  if (vPaint.z > 9.5) {
    float up = vMapUv.y * 2.0, lock = floor(lockAt), off = abs(fract(lockAt) - 0.5) * 2.0, r = fract(sin(lock * 78.233) * 43758.5453);
    float over = max(0.0, 1.0 - pow(abs(lockAt - 10.5) / 8.0, 2.0));
    float a = (up - 0.83 - 0.03 * (r - 0.5)) / max(0.02, (0.06 + 0.09 * r) * over), b = (up - 0.44 - 0.04 * (r - 0.5)) / (0.03 + 0.05 * r);
    float lit = 0.85 * over * smoothstep(-lockSoft, lockSoft, 0.8 * (1.0 - a * a) - off), dim = 0.3 * smoothstep(-lockSoft, lockSoft, 0.6 * (1.0 - b * b) - off);
    float comb = 0.22 * smoothstep(0.82, 1.0, texture2D(hairMap, vMapUv).a);
    diffuseColor.rgb = mix(diffuseColor.rgb, glossTint, max(max(lit, dim), comb)) * (1.0 - 0.45 * smoothstep(0.93, 0.99, up));
  }
${WET_LOOK}
#endif
#include <alphamap_fragment>`)
      // (item 1856, the lamps' light on their clothes: as much as lights them there (what the cloth sends back over its own colour), where a fold
      // of them faces half way between the view and up over its shoulder, a clean edge to it as the rest of them is shaded; a knit's down, at its
      // edges)
      // (item 1951, the owner's 「要有點回饋感」: their phone's light on whatever of them is turned to it, fading as it's further off: their face, their front, the hand at it)
      .replace('#include <opaque_fragment>', `#ifdef USE_MAP
  if (phoneGlow.x + phoneGlow.y + phoneGlow.z > 0.002 && (vPaint.z < 3.5 || vPaint.z > 4.5)) {
    vec3 toGlass = (viewMatrix * vec4(phoneFrom, 1.0)).xyz + vViewPosition;
    float far = max(0.02, length(toGlass));
    outgoingLight += diffuseColor.rgb * phoneGlow * (smoothstep(0.0, 0.5, dot(normal, toGlass / far)) * 0.62 / (1.0 + 11.0 * far * far));
  }
  if (vPaint.z > 0.5 && vPaint.z < 1.5 && clothFeel.x + clothFeel.z > 0.0) {
    vec3 toEye = normalize(vViewPosition), lamps = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) / max(diffuseColor.rgb, vec3(0.025));
    float shine = max(dot(sheenN, normalize(normalize(vec3(0.3, 0.86, 0.42)) + toEye)), 0.0);
    float up = 1.0 - vMapUv.y, side = abs(vMapUv.x - 0.5), there = step(side, clothOn.x) * step(clothGap(up), side) * step(clothOn.y, up) * step(up, clothOn.z);
    outgoingLight += lamps * (clothFeel.x * there * smoothstep(clothFeel.y, clothFeel.y + 0.07, shine));
    outgoingLight += lamps * mix(diffuseColor.rgb, vec3(1.0), 0.2) * (clothFeel.z * pow(1.0 - clamp(dot(normal, toEye), 0.0, 1.0), 2.5));
  }
  // (item 1929: wet, the light on it: sharp on hair stuck together, a little on soaked cloth and on a raincoat run with water)
  float wetHere = vPaint.z > 7.5 ? soak.y : vPaint.z < -0.5 ? 0.4 * soak.z : vPaint.z > 0.5 && vPaint.z < 1.5 ? 0.35 * soak.x + 0.4 * soak.z : 0.0;
  if (wetHere > 0.003) {
    vec3 lamps = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) / max(diffuseColor.rgb, vec3(0.025));
    float shine = max(dot(vPaint.z > 7.5 ? normal : sheenN, normalize(normalize(vec3(0.3, 0.86, 0.42)) + normalize(vViewPosition))), 0.0);
    outgoingLight += lamps * (wetHere * (vPaint.z > 7.5 ? 0.34 * smoothstep(0.9, 0.97, shine) : 0.16 * smoothstep(0.84, 0.92, shine)));
  }
#endif
#include <opaque_fragment>`)
  }
  const key = m.customProgramCacheKey.bind(m)
  m.customProgramCacheKey = () => `${key()}|folk`
  return { material: m, face: u.faceOffset, screen: u, caseTint: u.caseTint, cover: u.coverOffset, gloss: u.glossTint, soak: u.soak, wear }
}

// ---- (item 623, part three) the rain's things in the hands, in the body's frame: the umbrella in the right hand (handL) up at the side of
// the head while it's open over them (its shaft leant in over the head); furled and turned over, tip down, at the shoulder; out to the
// stand, high over it (UMB_LIFT: its point clear of the rim), then down into it. The raincoat: both hands to its collar, spread out and back
// as it's shrugged off (or on), together in front folding it
const UMB_OVER = new THREE.Vector3(-0.27, 0.86, 0.12), UMB_LIFT = 0.3
/** (item 1929) their head's middle over its bone, how big round it is (its own frame: the rain lands on it); how long a raincoat out in the rain takes to stand in
 * beads, and to dry (s); a hand held over their brow as they run in out of it with nothing (the right one's: the left's across from it), and where both brush
 * it off down their front, from and to */
const RAINED_MID = 0.24, RAINED_ROUND = 0.27, COAT_BEADS_S = 2, COAT_DRY_S = 45
const COVER_AT = new THREE.Vector3(0.13, 0.98, 0.27), BRUSH_FROM = new THREE.Vector3(0.1, 0.54, 0.25), BRUSH_TO = new THREE.Vector3(0.12, 0.28, 0.27)
/** (item 1929) how far round they twist to and fro shaking it off (their body; their head goes the other way after it), and how much quicker their feet go running in */
const SHAKE_TURN = 0.5, SHAKE_HEAD = 0.75, DASH_FEET = 5
/** (item 1963, 「走路要有走路的樣子」) as they walk: how far they're turned with each step, the shoulder on the side they're over going forward with its hand (their head staying where they're
 * going), how much of their height they're squashed as they come down on a foot, how much of a hand's swing forward is up */
const STRIDE_TURN = 0.1, STRIDE_SQUASH = 0.025, SWING_UP = 0.6
/** (item 1431) how far off the floor its point's carried, furled (the bar's units): as far as a shake takes it down */
const UMB_OFF = 0.03
const COAT_AT = {
  collarL: new THREE.Vector3(-0.12, 0.55, 0.24), collarR: new THREE.Vector3(0.12, 0.55, 0.24),
  spreadL: new THREE.Vector3(-0.38, 0.47, -0.06), spreadR: new THREE.Vector3(0.38, 0.47, -0.06),
  foldL: new THREE.Vector3(-0.06, 0.38, 0.32), foldR: new THREE.Vector3(0.06, 0.38, 0.32),
}
// (item 1688) the raincoat off by the door: held up before them by its shoulders (COAT_HELD high, COAT_OUT out; as far apart as its shoulders
// are), shaken down twice (COAT_SHAKE: the jolt's lift and its snap), and up to the rack's hook by its hood's loop, both hands at it (COAT_LOOP
// either side), lifted over the peg first (COAT_LIFT); hung there, left to it
const COAT_HELD = 0.6, COAT_OUT = 0.33, COAT_SHAKE = 0.05, COAT_LOOP = 0.035, COAT_LIFT = 0.045
// (item 1823) a hand on its hood's rim, just outside it by the temple (HOOD_GRIP, in the hood's own frame), carried with it as it's put up or pushed
// back; no further back than behind the ears (HOOD_LET up): let fall from there, taken hold of there
const HOOD_GRIP = new THREE.Vector3(0.315, 0.3, 0.165), HOOD_LET = 0.45, HOOD_O = new THREE.Object3D()
/** from the hood's own frame (the neck its middle) to the figure's at rest, and back */
const HOOD_TO = new THREE.Matrix4().makeTranslation(NECK), HOOD_FROM = HOOD_TO.clone().invert()
/** where the right hand (`side` 1; the left -1) is on the rim of a hood `up` so far, made to go over what's on their head (`fit`), the head turned
 * `q`: in the body's frame */
function hoodRim(v: THREE.Vector3, side: 1 | -1, up: number, fit: HoodFit, q: THREE.Quaternion | null) {
  poseHood(HOOD_O, Math.max(up, HOOD_LET), fit)
  HOOD_O.updateMatrix()
  v.copy(HOOD_GRIP).setX(side * HOOD_GRIP.x).applyMatrix4(HOOD_O.matrix)
  return (q ? v.applyQuaternion(q) : v).add(NECK)
}
/** (item 1931) at a drinks fridge: the hand's place in their frame; where their hands meet to pass a drink across; how high their eyes are */
const FETCH_V = new THREE.Vector3(), FETCH_MEET = new THREE.Vector3(0, 0.4, 0.31), FETCH_EYES = 0.82
const TAKEN_AT = new THREE.Vector3(), TAKEN_M = new THREE.Matrix4(), TAKEN_BY = { out: 0, down: 0 }
const GEAR_V = new THREE.Vector3(), HOOK_V = new THREE.Vector3(), HOOK_Q = new THREE.Quaternion(), BODY_Q = new THREE.Quaternion()
const COAT_FACING = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI)
// (item 1686) a typhoon's gust pulling the umbrella: the hand holding it pulled up (BLOW_UP) and the way the wind goes (BLOW_OUT), shaken as its
// cloth flaps (BLOW_SHAKE); the other hand up to the shaft just under it (BLOW_UNDER below it, BLOW_IN nearer their middle); the umbrella
// itself leant over the way it's pulled (BLOW_TILT, radians, in the hardest pull) and shaken with its cloth (BLOW_WOBBLE). The wind in the
// body's frame (BLOW_W), worked out from the world's while it pulls (BLOW_INV)
const BLOW_UP = 0.1, BLOW_OUT = 0.13, BLOW_SHAKE = 0.022, BLOW_UNDER = 0.13, BLOW_IN = 0.1, BLOW_TILT = 0.55, BLOW_WOBBLE = 0.09
const BLOW_W = new THREE.Vector3(), BLOW_INV = new THREE.Matrix4(), BLOW_GRAB = new THREE.Vector3()
/** the wind's way in `body`'s frame (level, unit; none: across them to their right), into BLOW_W */
function blowIn(body: THREE.Object3D, wind: THREE.Vector3 | null | undefined) {
  if (!wind) return BLOW_W.set(-1, 0, 0)
  BLOW_W.copy(wind).transformDirection(BLOW_INV.copy(body.matrixWorld).invert())
  BLOW_W.y = 0
  return BLOW_W.lengthSq() > 1e-8 ? BLOW_W.normalize() : BLOW_W.set(-1, 0, 0)
}
/** (item 1502) each mitten about its hand's middle, the hand's own frame, as made (HAND_BIG's): its lowest x, y, z and its highest
 * (tests/e2e/_mitt1502); the furthest across its corners reach from its middle; and how far clear of the shoe cupboard's doors' faces it's
 * kept, before their cubby (the world's) */
const MITT_L = [-0.067, -0.068, -0.045, 0.073, 0.067, 0.06] as const, MITT_R = [-0.076, -0.068, -0.045, 0.067, 0.067, 0.06] as const
const MITT_ACROSS = 0.092, FACE_CLEAR = 0.004
/** (item 1502) how far out from the body's middle line a hand hanging at their side reaches, mitten and all (their own units): turned on the spot
 * further out from the shoe cupboard's doors than this, it comes round past them clear */
export const FOLK_HAND_SWEEP = Math.hypot(REST.L.x, REST.L.z) + MITT_ACROSS
/** (item 1502) the shoe cupboard's doors' faces in the body's frame as it stands this frame (faceIn): the way into them across (a unit), how far
 * across that is of the way in (the body leant or bowed, it tips), the way in's up, and how far in along it a point may be (the way in's own);
 * and from where to where across (along (-uz, ux)) they run, to the cupboard's ends (none known: all the way) */
const FACE = { ux: 0, uz: 0, c: 1, ny: 0, most: 0, s0: -Infinity, s1: Infinity }
const FACE_P = new THREE.Vector3(), FACE_N = new THREE.Vector3(), FACE_W = new THREE.Vector3(), FACE_A = new THREE.Vector3(), FACE_B = new THREE.Vector3()
/** (item 1502) FACE from its doors' faces (`at` on them, `out` the way out of them; the world's), the body's frame brought up to this frame first
 * (their turn at it is this frame's: the shop turns them before their figure's frame), and its ends (`ends`, the cupboard's front's, the
 * world's), FACE_CLEAR outside them; false: not to be had (the way in straight up or down) */
function faceIn(body: THREE.Object3D, at: THREE.Vector3, out: THREE.Vector3, ends?: readonly [THREE.Vector3, THREE.Vector3] | null) {
  body.updateWorldMatrix(true, false)
  body.worldToLocal(FACE_P.copy(at))
  body.worldToLocal(FACE_N.copy(at).sub(out)).sub(FACE_P)
  const per = FACE_N.length()
  if (!(per > 1e-9)) return false
  FACE_N.divideScalar(per)
  const c = Math.hypot(FACE_N.x, FACE_N.z)
  if (!(c > 1e-3)) return false
  FACE.ux = FACE_N.x / c; FACE.uz = FACE_N.z / c; FACE.c = c; FACE.ny = FACE_N.y
  FACE.most = FACE_N.dot(FACE_P) - FACE_CLEAR * per
  FACE.s0 = -Infinity; FACE.s1 = Infinity
  if (ends) {
    body.worldToLocal(FACE_W.copy(ends[0]))
    const a = FACE_W.z * FACE.ux - FACE_W.x * FACE.uz
    body.worldToLocal(FACE_W.copy(ends[1]))
    const b = FACE_W.z * FACE.ux - FACE_W.x * FACE.uz
    FACE.s0 = Math.min(a, b) - FACE_CLEAR * per; FACE.s1 = Math.max(a, b) + FACE_CLEAR * per
  }
  return true
}
/** (item 1502) how far a mitten (MITT_L, MITT_R) reaches from its hand's middle along FACE's way in, the hand turned `tilt` about its x as it is
 * (as it holds the door's handle, tipped half a radian, its foot and back go further than its side: kept off by the most of them all, 9.2 cm
 * across a corner, a free hand by the doors as they opened was pushed round into the door swinging out) */
const mittReach = (m: readonly number[], tilt: number) => boxReach(m, FACE.ux * FACE.c, FACE.ny, FACE.uz * FACE.c, tilt)
/** (item 1502) how far along FACE's way in, across, a hand's middle at the height `y` (the body's frame) may be, its mitten reaching `reach` */
const faceMost = (y: number, reach: number) => (FACE.most - reach - FACE.ny * y) / FACE.c
/** (item 1502) a hand as it stands to FACE this frame (handFace): its mitten's reach in along it; from where to where across the cupboard is in
 * its way (FACE's ends, its mitten's reach across taken off them); and where it was last frame: the side of their middle it was on, and
 * whether it was beside one of the cupboard's ends (shoeHands' sideOf, endOf) */
type FaceHand = { reach: number; lo: number; hi: number; side: number; end: number }
const FACE_HL: FaceHand = { reach: 0, lo: 0, hi: 0, side: 0, end: 0 }, FACE_HR: FaceHand = { reach: 0, lo: 0, hi: 0, side: 0, end: 0 }
/** (item 1502) where the hand going out to its door's handle is sent for it, before anything else moves where it's sent */
const FACE_D = new THREE.Vector3()
/** (item 1502) a hand's FaceHand (`k`), its mitten `m` turned `tilt` about its x, from where it was last frame (`was`, the body's frame now) */
function handFace(k: FaceHand, m: readonly number[], tilt: number, was: THREE.Vector3) {
  k.reach = mittReach(m, tilt)
  k.lo = FACE.s0 - boxReach(m, -FACE.uz, 0, FACE.ux, tilt)
  k.hi = FACE.s1 + boxReach(m, FACE.uz, 0, -FACE.ux, tilt)
  k.side = sideOf(was, FACE.ux, FACE.uz)
  k.end = endOf(was, FACE.ux, FACE.uz, faceMost(was.y, k.reach), k.lo, k.hi)
}
/** (item 1502) a hand's middle `h` kept out of the cupboard (shoeHands' offFront), as its FaceHand `k` has it, no further in than `most`; on
 * its way to `to` (where it's sent: across the doors from it, it's pushed straight back off them to go on along them, not held round its side) */
const faceOff = (h: THREE.Vector3, k: FaceHand, most = faceMost(h.y, k.reach), to?: THREE.Vector3) =>
  offFront(h, FACE.ux, FACE.uz, most, k.lo, k.hi, k.side, k.end, to ? sideOf(to, FACE.ux, FACE.uz) : 0)
/** (item 1138) what's left lying by the stool, from the world back into the figure's frame */
const AWAY_M = new THREE.Matrix4(), DOWN_M = new THREE.Matrix4()
/** (item 1946) where a case on its wheels is, in the figure's frame; and how much what's in the hand is drawn out over its shape */
const CASE_M = new THREE.Matrix4(), CASE_K = new THREE.Vector3(1.4, 1.4, 1.4)
/** (item 1332) a camera hung on the chest (the foreign tourist's: blender/folk.py's acc "camera", a box 13 cm across and 8 high at 0.43 to
 * 0.51 up, its front 2.3 cm off the chest, its lens 4.2 cm more): what they hold before them held further out over it and a little to their
 * left, the phone (its foot and the right hand at its screen were 2.2 and 2.5 cm in the camera, all the while they were at it) and what they
 * read (the right hand opening the book, 1.9 cm in it); what they read kept in the jacket at their side, not behind the camera (the hand into
 * it went through the camera: tests/e2e/_cam1332.mjs) */
const CAM_PHONE = new THREE.Vector3(0.04, 0.04, 0.07), CAM_READ = new THREE.Vector3(0.01, 0.045, 0.05)
/** and the right hand's way round the front to it, and back, bowed out further (roundFront's `reach`): round before the camera, not over it */
const ROUND_OUT_CAM = 0.42
/** (item 1600, the owner's 「像是在吸拇指」: the chin pastime was the left hand under the chin, palm up, the mitten up at the mouth) the cheek on
 * the left hand (頬杖): the hand's middle off the head's ball at the cheek low on their left (CHEEK_AZ round from the front, CHEEK_EL down
 * from its middle, HEAD_MID over the neck, HEAD_R round), CHEEK_OUT off it: the mitten's palm side is 6.6 cm deep with its thumb, and a
 * bob's and long hair's ends fall by the cheek (clear of the ball and of every hairstyle's and head-worn thing's shell, vertex by vertex
 * both ways, the head turned about as far as it looks about meanwhile; further round toward the ear or lower down the hair was in it). The
 * palm on the cheek, the fingers up it, the wrist down and forward toward the bar (CHEEK_BACK); the head tipped over onto it (CHEEK_ROLL),
 * level (CHEEK_PITCH), the body leant in a little on that arm (CHEEK_LEAN). Clear of a camera on the chest and its strap as it is */
const HEAD_MID = new THREE.Vector3(0, 0.24, 0), HEAD_R = 0.27
const CHEEK_AZ = 0.75, CHEEK_EL = -0.5, CHEEK_OUT = 0.08, CHEEK_BACK = 0.7
const CHEEK_ROLL = -0.2, CHEEK_PITCH = 0.02, CHEEK_LEAN = 0.03
/** the way out of the ball there (the head's frame), the hand's middle in that frame (from the neck), and the hand's turn in the body's with
 * the head looking straight ahead */
const CHEEK_N = new THREE.Vector3(Math.sin(CHEEK_AZ) * Math.cos(CHEEK_EL), Math.sin(CHEEK_EL), Math.cos(CHEEK_AZ) * Math.cos(CHEEK_EL))
const CHEEK_H = CHEEK_N.clone().multiplyScalar(HEAD_R + CHEEK_OUT).add(HEAD_MID)
const CHEEK_Q0 = (() => {
  // (the mitten's own frame: the fingers down its -y, the palm and thumb its +z face: +z into the cheek, +y toward the wrist)
  const z = CHEEK_N.clone().applyEuler(new THREE.Euler(-CHEEK_PITCH, 0, CHEEK_ROLL, 'YXZ')).negate()
  const y = new THREE.Vector3(0, -1, CHEEK_BACK).normalize()
  y.sub(z.clone().multiplyScalar(y.dot(z))).normalize()
  const x = new THREE.Vector3().crossVectors(y, z).normalize()
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z))
})()
const CHEEK_E = new THREE.Euler(0, 0, 0, 'YXZ'), CHEEK_Q = new THREE.Quaternion(), CHEEK_TURN = new THREE.Euler()
/** the left hand's place for it (`out`, the body's frame) and its turn (CHEEK_TURN), the head turned `yaw` as it is this frame */
function cheekPose(out: THREE.Vector3, yaw: number) {
  out.copy(CHEEK_H).applyEuler(CHEEK_E.set(-CHEEK_PITCH, yaw, CHEEK_ROLL, 'YXZ')).add(NECK)
  CHEEK_TURN.setFromQuaternion(CHEEK_Q.setFromAxisAngle(UP, yaw).multiply(CHEEK_Q0), 'XYZ')
  return out
}
const RD_POCKET_SIDE = new THREE.Vector3(0.17, 0.45, 0.17), RD_DRAWN_SIDE = new THREE.Vector3(0.086, 0.025, 0.083)
/** (item 1600) the least height in their frame of a hand's middle `z` out before them over the bar's top (`bar`) as they're leant `lean` in
 * about their seat: the mitten's lowest under its middle and a centimetre clear of the top (PH_CLEAR), as far again as the lean takes it down
 * out there. Leant in over their chopsticks as they laid them down and the phone came out (0.37), held where it's held when sat up the hand
 * and the phone went 3 to 4.4 cm into the top (tests/e2e/_people1600.mjs: 6 of 711 at it) */
const PH_CLEAR = 0.086
const overLean = (z: number, bar: number, lean: number) => (bar + PH_CLEAR + z * Math.sin(lean)) / Math.cos(lean)
/** (item 1600) where the eyes are in the head's frame (from the neck: the face sheet's eyes, 3 degrees over the ball's middle), and how much of
 * a look down at the phone is the eyes' own (the rest is the head's: ./phoneHold's bowTo) */
const PH_EYE = { y: 0.255, z: 0.254 }
/** (item 1951) the hands at their phone, everybody's (./phoneHold): what's near them for it, written over for each of them; how far out over the bar it's held */
const PH_NEAR: PhoneNear = { rest: REST.R, other: REST.L, neck: NECK }
const PH_REACH = 0.47
/** (item 1951) an old one's held well out from them, to make out what's on it */
const PH_FAR_SIGHTED = new THREE.Vector3(0, -0.012, 0.045)
const PH_TURN_Q = new THREE.Quaternion(), PH_TURN_E = new THREE.Euler()
/** (item 1966) out of the pocket this far, it's in their hand (PHONES_HELD) */
const PHONE_THERE = 0.3
const phSm = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k) }
/** past where it's going and back (the follow-through) */
const phBack = (x: number) => { const c = 1.6, k = Math.max(0, Math.min(1, x)) - 1; return 1 + (c + 1) * k * k * k + c * k * k }

// ---- (item 1332, the owner's 「每個客人都拿手機有點固定，比方說學生或拿書或單字本看」) reading (game/guests/pastime's beats), in the body's
// frame: what they read in the left hand (+x, handR) before the chest, tipped up and back to the face, its lower outer corner in the fist (the
// book's left half's, the newspaper's left quarter's outer edge low down; the word cards' foot); the right hand (-x, handL) holding the other
// half's corner, or by the cards' side. A page turned: the right hand off its corner and round in front of the pages to the leaf's top
// outer corner (the newspaper's: its top edge, the left hand being low on its outer edge), lifting it (its outer half curling up first), over
// the spine and laying it down on the right, the leaf's inner half falling ahead and its outer half after, then down the outer edge back to
// its corner. A word card: the right hand to its free edge, flicking it up; up over the ring by itself and falling behind the stack, a
// little bounce. Taken out of the jacket at the chest shut (drawn out straight, then up before them) and opened with the right hand; shut and
// put back the same way
/** where the left hand holds each thing (the body's frame); the thing's turn there (up and back toward the face), turned to them a little (the
 * cards, held to the left of the face); the hands' own turns */
const RD_HOLD: Record<Reading, THREE.Vector3> = { book: new THREE.Vector3(0.115, 0.43, 0.33), cards: new THREE.Vector3(0.09, 0.4, 0.36), paper: new THREE.Vector3(0.2, 0.46, 0.36),
  menu: new THREE.Vector3(0.14, 0.41, 0.37) }
const RD_TILT: Record<Reading, number> = { book: 0.95, cards: 0.45, paper: 0.8, menu: 0.86 }
const RD_YAW: Record<Reading, number> = { book: 0, cards: 0.2, paper: 0, menu: 0 }
const RD_HAND: Record<Reading, number> = { book: 0.5, cards: 0.45, paper: 0.35, menu: 0.45 }
const RD_HAND_R: Record<Reading, number> = { book: 0.5, cards: 0.2, paper: 0.35, menu: 0.45 }
/** how far they lean in over it; their head's tip down to it */
const RD_LEAN: Record<Reading, number> = { book: 0.05, cards: 0.03, paper: 0.03, menu: 0.06 }
/** how far over the bar's top the left hand's middle is kept at least (sat at the bar): its lowest over it (a book's foot is a little over the
 * hand, a newspaper's lower edge under it) */
const RD_OVER: Record<Reading, number> = { book: 0.03, cards: 0.03, paper: 0.06, menu: 0.04 }
const RD_PITCH: Record<Reading, number> = { book: -0.38, cards: -0.28, paper: -0.3, menu: -0.36 }
/** where each is kept: inside the jacket at the chest (the book in its inner pocket, the newspaper folded in there, the word cards in the
 * shirt's breast pocket), the left hand's middle just before the chest there as it slips in (the body's round middle about 0.225 out at
 * 0.5 up, 0.25 at 0.4: tests/e2e/_body1332); and drawn out from there straight before taking it up, as far as the thing is deep before the
 * hand and more (it grows out of the hand as it's drawn: at the hip, the phone's place, a book or a newspaper grew inside the body and
 * under the bar's top). (Items 1961, 1966: the menu's in the drawer at their place instead: menuPose) */
const RD_POCKET: Record<Reading, THREE.Vector3> = { book: new THREE.Vector3(0.06, 0.5, 0.225), cards: new THREE.Vector3(0.09, 0.47, 0.225),
  paper: new THREE.Vector3(0.08, 0.48, 0.23), menu: new THREE.Vector3() }
const RD_DRAWN = new THREE.Vector3(0.015, 0.025, 0.12)
/** the left hand's middle from the thing (its own frame): behind its lower outer corner, the corner in the fist; the cards' foot in the fist */
const RD_GRIP: Record<Reading, THREE.Vector3> = {
  book: new THREE.Vector3(BOOK.w - 0.02, -BOOK.h / 2 - 0.015, BOOK.t + 0.02).applyAxisAngle(new THREE.Vector3(0, 1, 0), BOOK.v),
  cards: new THREE.Vector3(0, -CARDS.h / 2 - 0.05, 0),
  paper: new THREE.Vector3(PAPER.w + 0.015, -0.07, PAPER.t + 0.02).applyAxisAngle(new THREE.Vector3(0, 1, 0), PAPER.v),
  menu: new THREE.Vector3(MENU.w - 0.012, -MENU.h / 2 + 0.005, MENU.t + 0.02).applyAxisAngle(new THREE.Vector3(0, 1, 0), MENU.v),
}
/** the right hand's, on the other half (turned with it as it shuts), or by the cards' free side, ready */
const RD_GRIP_R: Record<Reading, THREE.Vector3> = {
  book: new THREE.Vector3(-(BOOK.w - 0.02), -BOOK.h / 2 - 0.015, BOOK.t + 0.02).applyAxisAngle(new THREE.Vector3(0, 1, 0), -BOOK.v),
  cards: new THREE.Vector3(-CARDS.w / 2 - 0.075, -0.035, -0.02),
  paper: new THREE.Vector3(-(PAPER.w + 0.015), -0.07, PAPER.t + 0.02).applyAxisAngle(new THREE.Vector3(0, 1, 0), -PAPER.v),
  menu: new THREE.Vector3(-(MENU.w - 0.012), -MENU.h / 2 + 0.005, MENU.t + 0.02).applyAxisAngle(new THREE.Vector3(0, 1, 0), -MENU.v),
}
/** (item 1961) those that open in two halves, a leaf between them */
type Folding = 'book' | 'paper' | 'menu'
const FOLD: Record<Folding, { readonly w: number; readonly h: number; readonly v: number; readonly gap: number }> = { book: BOOK, paper: PAPER, menu: MENU }
/** where the right hand takes a leaf turning it, from the leaf's outer half's hinge (its frame, flat): the book's top outer corner, the
 * newspaper's top edge three quarters out; the hand's middle a little past it and before it (the corner in the mitten) */
const RD_TAKE: Record<Folding, THREE.Vector3> = {
  book: new THREE.Vector3(BOOK.w / 2 + 0.012, BOOK.h / 2 + 0.012, -0.03),
  paper: new THREE.Vector3(PAPER.w / 4, PAPER.h / 2 + 0.014, -0.03),
  menu: new THREE.Vector3(MENU.w / 2 + 0.012, MENU.h / 2 + 0.012, -0.03),
}
/** the word card's free edge (its middle, the side away from the ring), from its hole, and the right hand's middle off it (past it, before it) */
const CARD_HOLE = cardHole(new THREE.Vector3())
const CARD_EDGE = new THREE.Vector3(-CARDS.w / 2 - CARD_HOLE.x - 0.028, -CARD_HOLE.y, -0.03)
/** the word cards' ring: its middle, and how far round it the front card's hole is from its foot (the back card's the same the other way) */
const CARD_RING = cardRing(new THREE.Vector3())
const CARD_A0 = Math.atan2(CARDS.t / 2 + CARDS.gap, Math.sqrt(CARDS.ring * CARDS.ring - (CARDS.t / 2 + CARDS.gap) ** 2))
const TWO_PI = Math.PI * 2
/** the front card's hole as it's turned `b` over the ring (0 on the stack's front, 2 pi behind it): slid round the ring over its top */
function cardHoleAt(out: THREE.Vector3, b: number) {
  const a = CARD_A0 + (TWO_PI - 2 * CARD_A0) * Math.min(1, Math.max(0, b / TWO_PI))
  return out.set(CARD_RING.x, CARD_RING.y - CARDS.ring * Math.cos(a), CARD_RING.z - CARDS.ring * Math.sin(a))
}
/** a beat's pose: the thing's turn before them (tilt about x, yaw, roll: the body's frame), the hands' turns, how far it's shut (1 shut, 0
 * open; below 0 opened flatter), its leaf's turn over the spine and that leaf's outer half's (a page), the front card's (cards), whether
 * it's out (1) or in the pocket (0), the lean in over it; (item 1966) how far it's in the right hand instead, the left not on it yet (`free`: RD_FREE where that would have it), its size
 * to its own */
const RD_POSE = { lr: 0, rr: 0, tilt: 0, yaw: 0, roll: 0, shut: 0, leaf: 0, tip: 0, card: 0, shown: 1, lean: 0, free: 0, size: 1 }
const RD_E = new THREE.Euler(), RD_V = new THREE.Vector3(), RD_V2 = new THREE.Vector3(), RD_V3 = new THREE.Vector3(), RD_H = new THREE.Vector3()
const RD_Q = new THREE.Vector3()
/** a point of the thing (its own frame) in the body's: the left hand's middle at `hold`, holding it at its grip, it turned as the pose says */
function rdAt(out: THREE.Vector3, p: THREE.Vector3, reading: Reading, hold: THREE.Vector3) {
  const r = RD_POSE
  return out.copy(p).sub(RD_GRIP[reading]).applyEuler(RD_E.set(r.tilt, r.yaw, r.roll)).add(hold)
}
/** the right hand's grip on the thing's other half (turned with it as it shuts), in the body's frame */
function rightGrip(out: THREE.Vector3, reading: Reading, hold: THREE.Vector3) {
  out.copy(RD_GRIP_R[reading])
  if (reading !== 'cards') out.applyAxisAngle(UP, -RD_POSE.shut * (Math.PI - 2 * FOLD[reading].v))
  return rdAt(out, out, reading, hold)
}
/** where the right hand is on a leaf turned `leaf` over the spine, its outer half `tip` further (the thing's frame): before its face while
 * it lies on the left page, round to its back as it goes over (on the right page its back's up), never through the page under it */
function onLeaf(out: THREE.Vector3, reading: Folding, leaf: number, tip: number) {
  const f = FOLD[reading], take = RD_TAKE[reading], over = Math.PI - 2 * f.v
  leafHinge(f, out)
  out.add(RD_Q.set(f.w / 2, 0, 0).applyAxisAngle(UP, f.v + leaf))
  return out.add(RD_Q.set(take.x, take.y, take.z * Math.cos(Math.PI * Math.min(1, Math.max(0, leaf / over)))).applyAxisAngle(UP, f.v + leaf + tip))
}
/** the right hand's place at the front card's free edge as it's turned `b` over the ring (the body's frame) */
function cardEdge(out: THREE.Vector3, b: number, hold: THREE.Vector3) {
  return rdAt(out, cardHoleAt(RD_Q, b).add(RD_V3.copy(CARD_EDGE).applyAxisAngle(X_AXIS, b)), 'cards', hold)
}
/** a curve from a by way of m to b (a quadratic Bezier) */
const bend = (out: THREE.Vector3, a: THREE.Vector3, m: THREE.Vector3, b: THREE.Vector3, e: number) =>
  out.copy(a).multiplyScalar((1 - e) * (1 - e)).addScaledVector(m, 2 * e * (1 - e)).addScaledVector(b, e * e)
/** how far out from the body's middle line a hand's middle keeps as it goes round its front: the round body (0.26 out at its widest,
 * tests/e2e/_body1332) and a mitten's half (HAND_BIG's) */
const ROUND_OUT = 0.335
const RF_C = new THREE.Vector3()
/** a hand's way from `a` to `b`, `e` along it (the body's frame; `out` neither of them): straight where that's clear of the body, else bowed
 * out round its front, the way's middle as far out as clears it (the right hand from its side to what's held before them, to its cover or
 * the phone's screen, went straight through the belly: 13 cm in, tests/e2e/_out1332) */
function roundFront(out: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3, e: number, reach = ROUND_OUT) {
  RF_C.copy(a).add(b).multiplyScalar(0.5)
  const r = Math.hypot(RF_C.x, RF_C.z)
  if (r < reach && r > 1e-4) {
    const push = (2 * (reach - r)) / r
    RF_C.x += RF_C.x * push
    RF_C.z += RF_C.z * push
  }
  return bend(out, a, RF_C, b, e)
}
/** (item 1332) the body's round middle's radius by height, lowest to highest (its frame: the lathe as made, tests/e2e/_body1332) */
const BODY_RING: readonly (readonly [number, number])[] = [[0.2976, 0.262], [0.3968, 0.25], [0.4836, 0.225], [0.5456, 0.19]]
function bodyRadius(y: number) {
  const P = BODY_RING
  if (y <= P[0][0]) return P[0][1]
  for (let i = 1; i < P.length; i++) if (y <= P[i][0]) return P[i - 1][1] + ((P[i][1] - P[i - 1][1]) * (y - P[i - 1][0])) / (P[i][0] - P[i - 1][0])
  return P[P.length - 1][1]
}
/** a hand's middle kept out from the body's middle line (pushed straight out from it as far as needed) by as far as the mitten reaches in
 * toward it tipped forward, holding a cover's corner (its foot's back corner 8 cm in from its middle, 5 cm lower): the right hand on the
 * cover of a book or a newspaper swinging it open or shut, the corner's arc coming in toward the chest at its middle (the mitten was 1.5 to
 * 3 cm in the chest: tests/e2e/_out1332) */
const HAND_IN = 0.085
function offBody(p: THREE.Vector3) {
  const r = Math.hypot(p.x, p.z), min = bodyRadius(p.y - 0.05) + HAND_IN
  if (r < min && r > 1e-4) {
    p.x *= min / r
    p.z *= min / r
  }
  return p
}
/** (item 1961) where the finger stops as it goes down the menu: the skewers' pictures on the right page, two by three, then the list on the left (each how far out from the spine, its
 * height from the page's middle: the hand's middle, the finger before it) */
const MENU_STOPS: readonly (readonly [number, number])[] = [[-0.1, 0.05], [-0.05, 0.045], [-0.09, -0.02], [0.06, 0.0], [0.075, -0.05]]
const MENU_FROM = 0.14, MENU_TO = 0.86
/** the pointing hand's middle, `k` through going down it (the body's frame): out over the first, a stop on each with a little tap, and home to its corner */
function pointAt(out: THREE.Vector3, k: number, hold: THREE.Vector3) {
  const n = MENU_STOPS.length, q = THREE.MathUtils.clamp((k - MENU_FROM) / (MENU_TO - MENU_FROM), 0, 0.9999) * n, i = Math.floor(q), f = q - i
  const to = MENU_STOPS[i], from = MENU_STOPS[Math.max(0, i - 1)], e = phSm(f / 0.4)
  const x = from[0] + (to[0] - from[0]) * e, y = from[1] + (to[1] - from[1]) * e
  // (lifted a little on its way to the next, down on it, a tap)
  const off = 0.05 + 0.016 * Math.sin(Math.PI * Math.min(1, f / 0.4)) - 0.01 * Math.sin(Math.PI * THREE.MathUtils.clamp((f - 0.45) / 0.25, 0, 1))
  out.set(x, y - 0.035, -off).applyAxisAngle(UP, x < 0 ? -MENU.v : MENU.v)
  rdAt(out, out, 'menu', hold)
  const c = 1 - phSm(k / MENU_FROM) + phSm((k - MENU_TO) / (1 - MENU_TO))
  return c > 0 ? out.lerp(rightGrip(RD_V3, 'menu', hold), Math.min(1, c)) : out
}
/** (item 1966) shut, as it's in the right hand (its own frame): its middle; that hand's, by its foot, over its cover */
const RD_SHUT = new THREE.Vector3(MENU.w / 2, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), MENU.v), RD_FOOT = new THREE.Vector3(MENU.w / 2 - 0.036, -MENU.h * 0.36, -0.018).applyAxisAngle(new THREE.Vector3(0, 1, 0), MENU.v)
/** where it lies in the drawer (its middle's); its way there from before them; where the left hand would have it */
const RD_TO = [MENU_SLOT[0], MENU_SLOT[1] + MENU_SIZE.T / 2, MENU_SLOT[2]] as const, RD_FROM: [number, number, number, number] = [0, 0, 0, 0], RD_WAY: OnWay = { along: 0, up: 0, over: 0, tip: 0 }
const RD_FREE = new THREE.Vector3(), RD_MH = newMenuHands(), RD_QT = new THREE.Quaternion()
/** the right hand's turn on each thing it's at */
const RD_AT: Record<MenuGrip, number> = { side: 0, pull: -0.35, menu: -0.2, cover: RD_HAND_R.menu }
/** (what stands by the bar in their body's frame, it leant `lean` about their seat) */
const leant = (p: THREE.Vector3, lean: number) => p.applyAxisAngle(X_AXIS, -lean)
/** where the right hand is on each (their body's frame) */
function menuGrip(out: THREE.Vector3, at: MenuGrip, bar: number, u: number, lean: number) {
  if (at === 'side') return out.copy(REST.L)
  if (at === 'menu') return rdAt(out, RD_FOOT, 'menu', RD_FREE)
  if (at === 'cover') return offBody(rightGrip(out, 'menu', RD_FREE))
  return leant(out.set(TRAY.x * u, bar + (TRAY.y + TRAY.pull[0]) * u, (SAT_BACK + TRAY.z + TRAY.pull[1] - 0.012 - RD_MH.out * TRAY.sat) * u), lean)
}
/**
 * (items 1961, 1966) The menu out of the drawer at their place, the one their phone goes in, and opened before them, or shut and back in it, `t` s into that (game/guests/pastime's
 * menuHands): the right hand has the drawer out, takes the menu by its foot up out of it (the way one laid on the bar goes in: game/service/seatTray), its corner into the left's, pushes
 * the drawer home and swings the cover open; and the other way about. `hold`, where the left has it read; `u`, the bar's measure in theirs; `lean`, how far they're leant just now (back off
 * the drawer as it comes out at their belly: the drawer stays where it is, their hands on it)
 */
function menuPose(beat: 'out' | 'away', t: number, hold: THREE.Vector3, lp: THREE.Vector3, rp: THREE.Vector3, bar: number, u: number, lean: number) {
  const r = RD_POSE, m = menuHands(beat, t, RD_MH)
  r.shut = m.shut
  RD_FREE.copy(hold)
  if (m.way > 0) {
    const c = leant(rdAt(RD_V, RD_SHUT, 'menu', hold), -lean)
    RD_FROM[0] = c.x / u; RD_FROM[1] = (c.y - bar) / u; RD_FROM[2] = c.z / u - SAT_BACK; RD_FROM[3] = r.tilt + lean - Math.PI / 2
    const w = wayIn(MENU_SIZE.D / 2, RD_TO, RD_FROM, m.out * TRAY.sat, m.way, RD_WAY), e = phSm(m.way)
    r.tilt = Math.PI / 2 + w.tip - lean
    r.yaw -= (r.yaw + MENU.v) * e
    RD_FREE.copy(RD_GRIP.menu).sub(RD_SHUT).applyEuler(RD_E.set(r.tilt, r.yaw, r.roll))
    RD_FREE.add(leant(RD_V.set(w.along * u, bar + w.up * u, (w.over + SAT_BACK) * u), lean))
    r.size = 1 + ((MENU_SIZE.W * u) / MENU.w - 1) * e
  }
  // (still seen as it's let go of in there: the one lying in the drawer drawn from then (guestbar/menuPile), never neither)
  r.shown = m.has || (beat === 'away' && t < 1.92) ? 1 : 0
  // (the right hand's till the left's on it: half way between the two as the left came for it, it hung in the air with neither on it)
  r.free = 1 - m.by
  roundFront(rp, REST.R, RD_FREE, m.left)
  r.rr = RD_HAND.menu * m.left
  const a = menuGrip(RD_V, m.from, bar, u, lean), b = menuGrip(RD_V2, m.to, bar, u, lean), near = (m.from === 'pull' && m.to === 'menu' && beat === 'out') || (m.from === 'menu' && m.to === 'pull' && beat === 'away')
  // (from the pull in to it, or back: a little up over the drawer's front, not round before them)
  if (near) { lp.copy(a).lerp(b, m.k); lp.y += 0.03 * Math.sin(Math.PI * m.k) } else roundFront(lp, a, b, m.k)
  r.lr = RD_AT[m.from] + (RD_AT[m.to] - RD_AT[m.from]) * m.k
  return r
}
/** `bar`: the bar's top in their frame (sat at it; else far below); `cam`: a camera hung on their chest (CAM_READ); `u`: the bar's measure in their frame's; `lean`: how far they're leant */
function readPose(rb: ReadAt, reading: Reading, t: number, id: number, lp: THREE.Vector3, rp: THREE.Vector3, bar: number, cam: boolean, u: number, lean: number) {
  const r = RD_POSE, k = rb.k
  r.tilt = RD_TILT[reading]; r.yaw = RD_YAW[reading]; r.roll = 0; r.rr = RD_HAND[reading]; r.lr = RD_HAND_R[reading]
  r.shut = 0; r.leaf = 0; r.tip = 0; r.card = 0; r.shown = 1; r.lean = RD_LEAN[reading]; r.free = 0; r.size = 1
  // (held still, but for their breath; over the bar's top)
  const H = RD_H.copy(RD_HOLD[reading])
  H.y = Math.max(H.y, bar + RD_OVER[reading]) + 0.004 * Math.sin(t * 1.7 + id)
  if (cam) H.add(CAM_READ)
  if (reading === 'menu' && (rb.beat === 'out' || rb.beat === 'away')) return menuPose(rb.beat, rb.k * (rb.beat === 'out' ? READ_OUT_S : READ_AWAY_S).menu, H, lp, rp, bar, u, lean)
  // (where it's kept, and just out of there; how the hand's turned and the thing lies up against the chest in the jacket)
  const pocket = cam ? RD_POCKET_SIDE : RD_POCKET[reading], drawnBy = cam ? RD_DRAWN_SIDE : RD_DRAWN, turn0 = -0.6, tilt0 = 0.12
  switch (rb.beat) {
    case 'out': {
      r.lean *= phSm((k - 0.3) / 0.7)
      r.shut = 1
      lp.copy(REST.L)
      r.lr = 0
      const drawn = RD_V2.copy(pocket).add(drawnBy)
      if (k < 0.3) {
        // (up into the jacket for it first, round the front of the body (straight there from the side, the hand went through it))
        const e = phSm(k / 0.3)
        roundFront(rp, REST.R, pocket, e)
        r.rr = turn0 * e
        r.tilt = tilt0
        r.yaw = 0
        r.shown = 0
        return r
      }
      if (k < 0.48) {
        // (drawn out straight, quick at first: it's out of the hand as it comes, once the hand's a little way out (the hand following its place
        // a little behind), the hand clear of the chest by more than it's deep)
        const q = (k - 0.3) / 0.18
        rp.copy(pocket).lerp(drawn, 1 - (1 - q) * (1 - q))
        r.rr = turn0
        r.tilt = tilt0
        r.yaw = 0
        r.shown = k < 0.34 ? 0 : 1
        return r
      }
      // (up before them with it, laid back as it comes, a touch past and back; opened once it's laid back (its half swung open up toward the
      // face over the chest, not at the chest), the right hand coming to its cover's edge and swinging it open)
      const e = phBack((k - 0.48) / 0.52), s = phSm((k - 0.48) / 0.3)
      rp.copy(drawn).lerp(H, e)
      r.rr = turn0 + (RD_HAND[reading] - turn0) * s
      r.tilt = tilt0 + (RD_TILT[reading] - tilt0) * s
      r.yaw *= s
      r.shut = 1 - phSm((k - 0.66) / 0.28)
      const c = phSm((k - 0.58) / 0.25)
      roundFront(lp, REST.L, offBody(rightGrip(RD_V, reading, rp)), c, cam ? ROUND_OUT_CAM : ROUND_OUT)
      r.lr = RD_HAND_R[reading] * c
      return r
    }
    case 'away': {
      // (shut by the right hand, which lets go of it; down before the chest with it, and in straight, it going as it goes in; the hand out
      // of the jacket again and down)
      r.shut = phSm((k - 0.08) / 0.28)
      r.lean *= 1 - phSm(k / 0.6)
      const drawn = RD_V2.copy(pocket).add(drawnBy)
      if (k < 0.38) rp.copy(H)
      else if (k < 0.62) {
        const e = phSm((k - 0.38) / 0.24)
        rp.copy(H).lerp(drawn, e)
        r.rr = RD_HAND[reading] + (turn0 - RD_HAND[reading]) * e
        r.tilt = RD_TILT[reading] + (tilt0 - RD_TILT[reading]) * e
        r.yaw *= 1 - e
      } else if (k < 0.78) {
        const q = (k - 0.62) / 0.16
        rp.copy(drawn).lerp(pocket, q * q)
        r.rr = turn0
        r.tilt = tilt0
        r.yaw = 0
        r.shown = 0
      } else {
        const e = phSm((k - 0.78) / 0.22)
        roundFront(rp, pocket, REST.R, e)
        r.rr = turn0 * (1 - e)
        r.tilt = tilt0
        r.yaw = 0
        r.shown = 0
      }
      const c = phSm((k - 0.36) / 0.25)
      roundFront(lp, offBody(rightGrip(RD_V, reading, rp)), REST.L, c, cam ? ROUND_OUT_CAM : ROUND_OUT)
      r.lr = RD_HAND_R[reading] * (1 - c)
      return r
    }
    case 'up': {
      // (up from it a while, lowered a little and tipped back)
      const e = phSm(k / 0.2) * (1 - phSm((k - 0.8) / 0.2))
      H.y -= 0.035 * e
      H.z -= 0.012 * e
      r.tilt -= 0.12 * e
      r.lean = RD_LEAN[reading] * (1 - 0.8 * e)
      break
    }
    case 'point': {
      // (item 1961: a finger down the menu's pictures, a stop at each, on to the list)
      rp.copy(H)
      pointAt(lp, k, H)
      r.lr = RD_HAND_R[reading] - 0.25 * (phSm(k / MENU_FROM) - phSm((k - MENU_TO) / (1 - MENU_TO)))
      return r
    }
    case 'snap': {
      // (the newspaper shaken straight: both hands out and up with a jerk, the sheets pulled flatter, the loose page fluttering, and back)
      const j = k < 0.3 ? phSm(k / 0.3) : 1 - phSm((k - 0.3) / 0.7)
      H.x += 0.012 * j
      H.y += 0.014 * j
      r.shut = -0.07 * j
      r.leaf = 0.03 * Math.sin(Math.PI * k)
      r.tip = 0.12 * Math.sin(Math.PI * k) * (1 - k)
      break
    }
    case 'turn': {
      rp.copy(H)
      if (reading === 'cards') {
        // (the front card: still while the hand comes to its free edge; flicked up with it, on over the ring by itself and over its top,
        // falling behind the stack, a little bounce as it meets it)
        let b = 0
        if (k < 0.3) b = 0
        else if (k < 0.72) b = 3.3 * phSm((k - 0.3) / 0.42)
        else if (k < 0.9) { const q = (k - 0.72) / 0.18; b = 3.3 + (TWO_PI - 3.3) * q * q }
        else { const q = (k - 0.9) / 0.1; b = TWO_PI - 0.12 * Math.sin(Math.PI * q) * (1 - q) }
        r.card = b
        const rest = rdAt(RD_V, RD_GRIP_R.cards, reading, H)
        if (k < 0.3) lp.copy(rest).lerp(cardEdge(RD_V2, 0, H), phSm(k / 0.3))
        else if (k < 0.505) cardEdge(lp, b, H)
        else lp.copy(cardEdge(RD_V2, 1.6, H)).lerp(rest, phSm((k - 0.505) / 0.3))
        r.lr = RD_HAND_R.cards - 0.3 * Math.sin(Math.PI * Math.min(1, k / 0.8))
        return r
      }
      // (a page: lifted at its corner (its outer half curling up first), pushed up over the spine, laid down on the right, the inner half
      // falling ahead and the outer after it; the hand round in front of the pages to the corner, with it till it's down, and back down the
      // outer edge to its own corner)
      const f = FOLD[reading], over = Math.PI - 2 * f.v, up = Math.PI / 2 - f.v + 0.15
      let leaf = 0, tip = 0
      if (k < 0.22) { leaf = 0; tip = 0 }
      else if (k < 0.34) { const q = phSm((k - 0.22) / 0.12); leaf = 0.2 * q; tip = 0.55 * q }
      else if (k < 0.52) { const q = phSm((k - 0.34) / 0.18); leaf = 0.2 + (up - 0.2) * q; tip = 0.55 - 0.35 * q }
      else if (k < 0.8) { const q = (k - 0.52) / 0.28; leaf = up + (over - up) * q * q; tip = 0.2 - 0.55 * phSm(q) }
      else { const q = (k - 0.8) / 0.2; leaf = over; tip = -0.35 * (1 - q) ** 2 - 0.04 * Math.sin(Math.PI * q) }
      r.leaf = leaf
      r.tip = tip
      if (k < 0.22) {
        // (off its corner, round in front of the spine, to the leaf's corner)
        rightGrip(RD_V, reading, H)
        rdAt(RD_V2, RD_Q.set(0, 0, -0.13), reading, H)
        rdAt(RD_V3, onLeaf(RD_V3, reading, 0, 0), reading, H)
        bend(lp, RD_V, RD_V2, RD_V3, phSm(k / 0.22))
      } else if (k < 0.8) rdAt(lp, onLeaf(lp, reading, leaf, tip), reading, H)
      else {
        // (let go of it, down round past the outer edge to its own corner)
        rdAt(RD_V, onLeaf(RD_V, reading, leaf, tip), reading, H)
        rdAt(RD_V2, RD_Q.set(-(f.w + 0.045) * Math.cos(f.v), 0, -0.01), reading, H)
        bend(lp, RD_V, RD_V2, rightGrip(RD_V3, reading, H), phSm((k - 0.8) / 0.2))
      }
      r.lr = RD_HAND_R[reading] - 0.4 * (k > 0.1 && k < 0.9 ? 1 : 0)
      return r
    }
  }
  rp.copy(H)
  rightGrip(lp, reading, H)
  return r
}

/** (item 1332) each piece of what they read is made in its thing's own frame: its root's */
const READ_ROOT: Record<ReadPart, FolkBone> = { book: 'book', bookR: 'book', bookLeaf: 'book', bookTip: 'book', cards: 'cards', cardLeaf: 'cards',
  paper: 'paper', paperR: 'paper', paperLeaf: 'paper', paperTip: 'paper', menu: 'menu', menuR: 'menu', menuLeaf: 'menu', menuTip: 'menu' }
/** (item 1961) a primary pupil's pencil: its lead down (-y), as long and as thick as scene/people/homeworkPose's, about the hand's middle on it: six sides of it, its cut wood, its lead,
 * the band and the rubber on its end (52 triangles) */
function pencilShapes(): { geo: THREE.BufferGeometry; colour: string; flat?: boolean }[] {
  const { l, r, hold } = PENCIL, tube = (a: number, b: number, ra: number, rb: number) => {
    const g = new THREE.CylinderGeometry(rb, ra, b - a, 6, 1, true)
    return g.translate(0, (a + b) / 2 - hold, 0)
  }
  // (its end shut across, no point in its middle)
  const cap = new THREE.BufferGeometry(), at: number[] = [], up: number[] = []
  for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI * 2; at.push(Math.sin(t) * r, l - hold, Math.cos(t) * r); up.push(0, 1, 0) }
  cap.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); cap.setAttribute('normal', new THREE.Float32BufferAttribute(up, 3))
  cap.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(0), 2)); cap.setIndex([0, 1, 5, 1, 4, 5, 1, 2, 4, 2, 3, 4])
  return [
    { geo: tube(0, 0.007, 0.0005, r * 0.3), colour: '#2c2c33' }, { geo: tube(0.007, 0.024, r * 0.3, r), colour: '#e8c594' },
    { geo: tube(0.024, l - 0.024, r, r), colour: '#2f8f6d', flat: true }, { geo: tube(l - 0.024, l - 0.014, r * 1.06, r * 1.06), colour: '#c9ced6' },
    { geo: tube(l - 0.014, l, r, r), colour: '#e98390' }, { geo: cap, colour: '#e98390' },
  ]
}
/** what's held in the hands, at rest in its part's own frame (or `frame`'s, moved by its part): the chopsticks, their bite, the phone (its
 * screen lit), the briefcase, what they read */
type Held = { part: FolkBone; geo: THREE.BufferGeometry; colour?: string; flat?: boolean; inked?: boolean; pic?: number; frame?: FolkBone; tint?: Tint['tint'] }
function heldShapes(inCase: boolean): Held[] {
  const at = (g: THREE.BufferGeometry, m: THREE.Matrix4) => { g.applyMatrix4(m); return g }
  const out: Held[] = [
    ...CHOP_STICKS.map((g, i): Held => ({ part: i ? 'chopR' : 'chopL', geo: g!.clone() })),
    // (item 1251: a phone's own shape, its screen and its case (scene/people/phoneLook): it was a dark box with a pale card on it; item 1951: bigger, held in the hand
    // as one's held, everybody's the same (./phoneHold); and the other hand's finger for its screen, their own skin)
    ...phonePieces().map((p) => ({ part: 'phone' as const, ...p, geo: at(p.geo, PHONE_IN_HAND) })),
    { part: 'point', geo: phoneFinger(), colour: '#f0c8a0', inked: true, tint: 'skin' },
    // (item 1565: the tissue from their drawer, wiped over the mouth: scene/people/barHands)
    { part: 'tissue', geo: tissueShape(), colour: '#f7f5ef', inked: true },
    // (item 1961: in every figure, as what they read is: one shape for every customer)
    ...pencilShapes().map((p): Held => ({ part: 'pencil', ...p })),
  ]
  if (inCase) {
    // (as Person3D's Briefcase: its handle, its body (inked), two latches; in hand as it hangs, by the stool stood on its end)
    const bag = (): { geo: THREE.BufferGeometry; colour: string; inked?: boolean }[] => [
      { geo: at(new THREE.TorusGeometry(0.012, 0.003, 3, 6, Math.PI), new THREE.Matrix4().makeTranslation(0, 0.012, 0).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2))), colour: '#1a1410' },
      { geo: at(new THREE.BoxGeometry(0.028, 0.1, 0.14), new THREE.Matrix4().makeTranslation(0, 0.065, 0)), colour: '#2a1e16', inked: true },
      ...[-0.035, 0.035].map((z) => ({ geo: at(new THREE.BoxGeometry(0.031, 0.012, 0.014), new THREE.Matrix4().makeTranslation(0, 0.024, z)), colour: '#c8b070' })),
    ]
    for (const b of bag()) out.push({ part: 'carried', ...b })
    for (const b of bag()) out.push({ part: 'parked', ...b, geo: at(b.geo, new THREE.Matrix4().makeTranslation(0, 0.105, 0).multiply(new THREE.Matrix4().makeRotationZ(Math.PI))) })
  }
  // (item 1332: the book, the word cards and the newspaper, in every figure: one shape for every customer whatever they carry)
  for (const p of readPieces()) out.push({ ...p, frame: READ_ROOT[p.part] })
  return out
}

/** the middle of some pieces' foot (turned by `by`): between their sides, as low as they go */
function middleOf(ps: readonly SkinPiece[], by?: THREE.Matrix4) {
  const box = new THREE.Box3(), v = new THREE.Vector3()
  for (const { geo } of ps) {
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos as THREE.BufferAttribute, i); if (by) v.applyMatrix4(by); box.expandByPoint(v) }
  }
  return box.getCenter(v).setY(box.min.y)
}
/** (item 1946) how far down an arm (its side) a point's: from its shoulder's middle along the way it hangs as made */
const downArm = (side: number) => { const { T, a } = armOf(side); return (x: number, y: number, z: number) => (x - T[0]) * a[0] + (y - T[1]) * a[1] + (z - T[2]) * a[2] }
/** one combination of hair, things and a briefcase or not, put together and inked once */
function template(scene: THREE.Group, hair: string, acc: string[], inCase: boolean): Template {
  const key = `${hair}|${[...acc].sort().join(',')}|${inCase}`
  const hit = templates.get(key)
  if (hit) return hit
  scene.updateWorldMatrix(true, true)
  const inv = new THREE.Matrix4().copy(scene.matrixWorld).invert()
  // (item 1946: each thing by its shape's name (one dyed is another's, folkLooks); the back of the head, seen only with no hair over it)
  const wears = new Map(acc.map((a) => [shapeOf(a), a])), bare = hair === 'bald' || hair === 'shaven', wide = wideSleeved(acc), hid = hidByHat(acc), under = underSkirt(acc)
  const keep = (n: string) => n === 'FolkBody' || n === 'FolkHead' || n === 'FolkFace' || n === 'FolkHandL' || n === 'FolkHandR'
    || n === 'FolkArmL' || n === 'FolkArmR' || n === `Folk_hair_${hair}` || (bare && n === 'FolkHeadBack') || wears.has(pieceOf(n)?.of ?? '')
  const partOf = (n: string): FolkBone => {
    const p = pieceOf(n)
    if (p) return p.end ? END_PART[p.end] : ON_HEAD.has(p.of) ? 'head' : IN_HAND.has(p.of) ? 'carried' : ON_BACK.has(p.of) || p.of === 'schoolthings' ? 'worn' : OVER_CLOTHES.has(p.of) ? 'pins' : 'body'
    return n === 'FolkHandL' ? 'handL' : n === 'FolkHandR' ? 'handR' : n === 'FolkArmL' ? 'armL' : n === 'FolkArmR' ? 'armR' : n === 'FolkBody' ? 'body' : 'head'
  }
  // ---- the parts' groups, at the places they're moved about
  const root = new THREE.Group()
  const groups = new Map<string, THREE.Group>()
  const group = (name: FolkBone, parent: THREE.Object3D, at?: THREE.Vector3) => {
    const g = new THREE.Group()
    g.name = name
    if (at) g.position.copy(at)
    parent.add(g)
    groups.set(name, g)
    return g
  }
  const body = group('body', root)
  const head = group('head', body, NECK)
  const handL = group('handL', body, REST.L)
  const handR = group('handR', body, REST.R)
  const chop = group('chop', handL)
  group('chopL', chop)
  group('chopR', chop)
  group('phone', handR)
  group('point', handL)
  const carried = group('carried', handR, new THREE.Vector3(0, 0, 0.02))
  carried.rotation.z = Math.PI
  carried.scale.setScalar(1.4)
  group('parked', root)
  group('worn', body)
  group('belts', body)
  group('pins', body)
  group('tail', head, TAIL_IN.clone().sub(NECK))
  group('tissue', handL)
  group('pencil', handL)
  {
    // (item 1729, the owner's 「其他角色也跟老闆一樣長出肩膀，就照老闆的版型去做」: their sleeves, the owner's (scene/people/sleeves), on the
    // body as their hands are, turned toward them; kept out of their body's and head's round)
    const shapes: THREE.BufferGeometry[] = []
    scene.traverse((o) => {
      const m = o as THREE.Mesh
      const n = (m.name.startsWith('Folk') ? m.name : m.parent?.name ?? '').replace(/_\d+$/, '')
      if (m.isMesh && (n === 'FolkBody' || n === 'FolkHead' || n === 'FolkHeadBack')) shapes.push(m.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)))
    })
    const arms = addSleeves(body, bodyRound(shapes.map((g) => g.attributes.position)), { name: (k) => `arm${k}`, hand: (k) => `hand${k}`,
      rest: (k) => (k === 'L' ? REST.L : REST.R).toArray() })
    for (const g of shapes) g.dispose()
    groups.set('armL', arms[0])
    groups.set('armR', arms[1])
    groups.set('armLCuff', arms[0].children[0] as THREE.Group)
    groups.set('armRCuff', arms[1].children[0] as THREE.Group)
    group('trimL', arms[0].children[0] as THREE.Group)
    group('trimR', arms[1].children[0] as THREE.Group)
  }
  // (item 1332: what they read, in the left hand: the book (its right half shutting about the spine, the leaf turning over it at its hinge,
  // the leaf's outer half at its middle), the word cards (the front card at its hole), the newspaper (as the book))
  const book = group('book', handR)
  group('bookR', book)
  group('bookTip', group('bookLeaf', book, leafHinge(BOOK, new THREE.Vector3())), tipHinge(BOOK, new THREE.Vector3()))
  group('cardLeaf', group('cards', handR), cardHole(new THREE.Vector3()))
  const paper = group('paper', handR)
  group('paperR', paper)
  group('paperTip', group('paperLeaf', paper, leafHinge(PAPER, new THREE.Vector3())), tipHinge(PAPER, new THREE.Vector3()))
  // (item 1961: the shop's menu, as the book)
  const menu = group('menu', handR)
  group('menuR', menu)
  group('menuTip', group('menuLeaf', menu, leafHinge(MENU, new THREE.Vector3())), tipHinge(MENU, new THREE.Vector3()))
  root.updateMatrixWorld(true)
  const bones = FOLK_BONES.map((n) => groups.get(n)!)
  // ---- every piece of the figure in its frame, with its part, its picture or its colour, inked or not, shadowed or not
  const pieces: (SkinPiece & { tint?: Tint['tint'] })[] = [], round: typeof pieces = []
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (!mesh.isMesh) return
    // (a part's own node, or a primitive under it: named for the node)
    const named = mesh.name.startsWith('Folk') ? mesh.name : mesh.parent?.name ?? ''
    const n = named.replace(/_\d+$/, '')
    if (!keep(n)) return
    const part = partOf(n)
    const src = mesh.material as THREE.MeshStandardMaterial
    let geo = bakeable(mesh.geometry, new THREE.Matrix4().multiplyMatrices(inv, mesh.matrixWorld))
    const arm = part === 'armL' || part === 'armR' ? (part === 'armL' ? -1 : 1) : 0, plainArm = n === 'FolkArmL' || n === 'FolkArmR'
    // (item 1946: what of the hair and the head's under a hat, of the body's under a skirt, and of a sleeve's in a wide one over it, not drawn; and a sleeve
    // in a cloth of its own)
    if (hid && (n === 'FolkHead' || n === `Folk_hair_${hair}`)) geo = onlyFaces(geo, (a, b, c) => !hid(a, b, c))
    if (under && n === 'FolkBody') geo = onlyFaces(geo, (a, b, c) => !under(a, b, c))
    if (plainArm && wide) { const down = downArm(arm); geo = onlyFaces(geo, (a, b, c) => Math.min(down(a.x, a.y, a.z), down(b.x, b.y, b.z), down(c.x, c.y, c.z)) < IN_WIDE) }
    if (plainArm && acc.includes(STRIP)) onStrip(geo)
    if (!geo.attributes.position.count) return
    // (item 1567: the Taiwanese grandmother's perm in her hair's colour, its curls a picture over it as the shawl's knit is (patterns' curls))
    const tint = tintOf(src.name)
    const pic = src.name === 'FolkBody' ? PIC.outfit : src.name === 'FolkFace' ? PIC.face : src.name === 'FolkKnit' || src.name === 'FolkCurl' ? PIC.knit
      : src.name === 'FolkHair' && HAIR_PIC.t ? PIC.hair : src.name === 'FolkHairGloss' && HAIR_PIC.t ? PIC.gloss
      : (src.name === 'FolkSchoolCap' || src.name === 'FolkCapTag' || src.name === 'FolkBrimHat') && CAP_PIC.t ? PIC.cap : PIC.none
    // (the clothes' picture white under it; the knit over its own colour, as its material had it; the plain ones' colours, the gold's too, in
    // their vertices)
    const dyed = dyeOf(wears.get(pieceOf(n)?.of ?? ''), src.name)
    colourVertices(geo, pic === PIC.outfit ? new THREE.Color('#ffffff') : dyed ? new THREE.Color(dyed) : src.name === 'FolkGold' ? new THREE.Color('#e0b040') : src.color)
    // (the head takes no shadows: the shop's one shadow map is too coarse for a face, and the hair's and the hat's fell on it in blotches and
    // streaks; its toon light shades it)
    // (item 1946: a wide sleeve's, all of it past its top ring its cuff's; what stands off the clothes turned in at its edge as a sleeve is: no ink in there)
    const down = arm ? downArm(arm) : null
    const trim = arm && src.name === 'FolkRibRed'
    ;(pieceOf(n)?.end === 'HandR' ? round : pieces).push({ geo, bone: FOLK_BONES.indexOf(trim ? (arm < 0 ? 'trimL' : 'trimR') : part), inked: !UNINKED.test(src.name) && !UNINKED.test(named) && !plainPiece(n, src.name), pic, tint, shadowless: part === 'head',
      flat: FLAT.test(src.name), sleeve: !!arm || (pic === PIC.outfit && n !== 'FolkBody'), ...(trim ? {} : arm ? { arm: plainArm || n.startsWith('Folk_acc_yukata') ? arm : 0, blend: { bone: FOLK_BONES.indexOf('body'), w: sleeveShare(arm) },
        cuff: { bone: FOLK_BONES.indexOf(`${part as 'armL' | 'armR'}Cuff`), w: plainArm && !wide ? sleeveCuff(geo.attributes.position, arm) : (x: number, y: number, z: number) => (down!(x, y, z) > WIDE_CUFF ? 1 : 0) } }
      : n === 'Folk_hair_hime' ? { cuff: { bone: FOLK_BONES.indexOf('tail'), w: (_x: number, y: number, z: number) => (y < TAIL_FROM && z < -0.2 ? 1 : 0) } } : {}) })
  })
  // (item 1864: a shopping bag by the stool, one more of it, stood on the floor at its part's middle)
  {
    const tote = pieces.filter((p) => p.bone === FOLK_BONES.indexOf('carried'))
    if (tote.length) {
      // (item 1946: flowers leant to the bar's front)
      const lean = new THREE.Matrix4().makeRotationX(IN_THE_HAND[acc.map(shapeOf).find((a) => IN_HAND.has(a)) ?? '']?.lean ?? 0), c = middleOf(tote, lean)
      const put = new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z).multiply(lean)
      for (const p of tote) pieces.push({ ...p, geo: p.geo.clone().applyMatrix4(put), bone: FOLK_BONES.indexOf('parked') })
    }
  }
  // (and what's on their back: how it goes from there to stood at a middle of its own, its broad side to them)
  const back = acc.map(shapeOf).find((a) => ON_BACK.has(a)), worn = back ? pieces.filter((p) => p.bone === FOLK_BONES.indexOf('worn')) : []
  let down: Template['down'] = null
  if (back && worn.length) {
    const d = PUT_DOWN[back], up = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(d.rx, 0, d.rz)), c = middleOf(worn, up)
    const stood = new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z).multiply(up)
    const turned = (lean: number, turn: number) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(lean, turn, 0)).multiply(stood)
    down = { stool: turned(d.lean, Math.PI / 2), bench: turned(BY_BENCH.lean, Math.PI), x: d.x, z: d.z, near: acc.includes('pleats') ? 0 : SLUNG[back]?.near ?? 0 }
  }
  // (the hands a cartoon's, item 1060)
  growParts(pieces, [FOLK_BONES.indexOf('handL'), FOLK_BONES.indexOf('handR')], HAND_BIG)
  // (item 1946: and what's round one of them, made for it as big as it's drawn)
  pieces.push(...round)
  for (const h of heldShapes(inCase)) {
    const b = groups.get(h.frame ?? h.part)!
    const geo = bakeable(h.geo, b.matrixWorld)
    h.geo.dispose()
    if (h.colour) colourVertices(geo, new THREE.Color(h.colour))
    pieces.push({ geo, bone: FOLK_BONES.indexOf(h.part), inked: !!h.inked, flat: h.flat, pic: h.pic, tint: h.tint })
  }
  // (where the skin and hair fall in the one mesh, by the order its pieces go in)
  const tints: Tint[] = []
  let start = 0
  for (const p of pieces) {
    const k = p.geo.attributes.position.count
    if (p.tint) tints.push({ start, count: k, tint: p.tint })
    start += k
  }
  const { mesh } = rigidFigure(root, pieces, folkMaterial(null, null, null).material, bones, 0.006)
  for (const p of pieces) p.geo.dispose()
  mesh.name = 'FolkMesh'
  mesh.castShadow = true
  mesh.receiveShadow = true
  // (what's held starts put away)
  for (const n of ['chop', 'phone', 'point', 'carried', 'parked', 'book', 'cards', 'paper', 'menu', 'pencil', 'tissue']) groups.get(n)!.scale.setScalar(0)
  const t = { root, tints, down }
  templates.set(key, t)
  return t
}

/**
 * One customer made with the page and never shown: their program (the customers' material on their skinned figure) linked while the page
 * loads (scene/Prewarm), not when the first one comes in (a hitch of a tenth of a second or more), and kept (this one's material is never
 * let go), so it isn't let go and linked again when the shop has emptied and the next one comes.
 */
const folkWarmed = new WeakSet<object>()
// (item 374: drawn again only when its own props change, not each time what holds it is drawn)
export const FolkWarm = memo(FolkWarmImpl)
function FolkWarmImpl() {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const pictures = usePictures()
  const gl = useThree((st) => st.gl)
  useEffect(() => {
    // (once for the page: the bar mounted again (or twice, in development) makes no more of it)
    if (folkWarmed.has(gltf.scene)) return
    folkWarmed.add(gltf.scene)
    // (every face's strip, every design of it (item 466), sent to the GPU now, not as the first customer with that face comes in)
    for (const [k, t] of pictures) if (k.startsWith('face_')) gl.initTexture(t)
    // (item 1541: and their phones' apps (phoneLook's picture, painted as it's first asked for), not as the first one takes their phone out)
    const screens = phoneScreens()
    if (screens) gl.initTexture(screens)
    const spec = folkSpec(0)
    const root = cloneFigure(template(gltf.scene, spec.hair, spec.acc, spec.briefcase && !spec.tote).root) as THREE.Group
    const mesh = root.getObjectByName('FolkMesh') as THREE.SkinnedMesh
    mesh.material = folkMaterial(pictures.get(spec.outfit) ?? null, pictures.get(faceKey(spec)) ?? null, null, feelOf(spec.outfit)).material
    // (item 1792: one who'll be about the shop: the washrooms' mirrors want this one's program for their own picture too)
    root.userData.person = true
    warmLater(root)
  }, [gltf, pictures, gl])
  return null
}

/**
 * A customer, as Person3D's Person has them (the same props): sat on their stool or walking, eating, talking to the one they came with,
 * passing the time (looking about, at their phone, chin in hand, reading: item 1332), their mood on their face, a hop of delight when their food comes,
 * fading as they go; `fit`: their size in the frame they're drawn in (the boss's height there).
 */
// (item 374: drawn again only when its own props change: what it does frame by frame it reads through its callbacks)
export const FolkFigure = memo(FolkFigureImpl)
/** (item 1870) the hand on a thing taken up off a shelf, tipped over their food and put back (the shared soy, the seven spice), as their bar has it this
 * frame: how far out to it the hand is (0..1), whether it has it, how far it's tipped, where the hand goes and what they look at (the world's) */
export type DashHand = { out: number; held: boolean; tip: number; at: THREE.Vector3; look: THREE.Vector3
  /** (item 1979) it's in both hands (a present for the owner): the other one's place on it (the world's), how far they're bowed over it, how far their eyes are up
   * off it at who it's for */
  both?: { at: THREE.Vector3; bow: number; face: number; /** (item 1947) how far out to it by itself (none: as the other) */ out?: number }
  /** (item 2012) in their left hand: it's on that side of them */
  left?: boolean
  /** (item 1947) the hand turned about its own up (a bottle's cap twisted off) */
  turn?: number
  /** (item 1966) how far they lean back meanwhile (0 .. 1), off the drawer coming out at their belly */
  back?: number }
const DASH_AT = new THREE.Vector3(), DASH_FROM = new THREE.Vector3()
function FolkFigureImpl({ id, eating: eatingDrawn, eats, walking, still, sat, clock, talk = 0, partner, gassho, toast, mood = null, fade, pose, washAt, away, held, fit = 1, ground = false, seat = SEAT, plate, chops, sip, sipWay, gulpK, drinkAt, heldShown, heldBy = 0, cup = false, meal, feel, chew, dash, soup, soupAt, soupKey, fume, gear, gearScale = 1, reach: reachOut, reachAt, reachHand, heldAt, bow, nod, stoop, phoneOften = false, hat, pack, acting, reachLong, reachEasy }: {
  id: number; eating: boolean; /** (item 1947) whether they've something to eat before them just now, read each frame: `eating` is told a drawing of the bar late, or not at all */ eats?: () => boolean; walking: boolean; still?: () => boolean; /** (item 1853) whether they're up on their seat just now, read each frame: `walking` is told a drawing of the bar late */ sat?: () => boolean; clock?: { current: number }; talk?: number; mood?: Mood | null
  /** (item 1565, sat at the bar) where their chopsticks lie on their rest: the world's matrix of their place's pair (BarTableware's
   * `chop-pair-<place>`), for the right hand to take them up off it before they eat and lay them back on it after, or before a sip or their
   * soup (game/guests/chopHold); and their hold on them told to the bar (CHOP_HOLDS) only by a figure given this. None: in the hand while
   * they eat, at once, as before */
  chops?: () => THREE.Matrix4 | null
  /** (item 1526) the one they came with (Roasting's `partner`): they listen, turned to them, as that one says something */
  partner?: number
  /** (item 1526) when their hands go together for their food (ms, the shop's clock; below 0 none): game/guests/pairTalk's GASSHO_MS of it */
  gassho?: () => number
  /** (item 1529) how far through a toast with the one they came with they are (0 to 1; below 0, not): their first sip of their drinks
   * together, paused as the drink's up for it (game/guests/motionCues' toastK); the one they came with `partner` */
  toast?: () => number
  fade?: () => number; slippers?: () => boolean; pose?: string; held?: ReactNode; fit?: number
  /** (pose 'Wash', items 1131, 1142) where the basin they wash at has them hold their hands, in the world: both to it, rubbing round each
   * other there, whatever their height, as far as an arm goes; none given, out in front at their own height (item 1080's) */
  washAt?: () => THREE.Vector3 | null
  /** (item 1138) up from their place a while (to the toilet, to the fridge): what they'd put down by their stool (their briefcase, their
   * folded raincoat) left lying there as it lay, not carried off with them and into the washroom */
  away?: () => boolean
  /** (sat eating) where their food is, in the world: their plate's middle, for the chopsticks to come down on */
  plate?: () => THREE.Vector3 | null
  /** (sat with a drink) how far into a sip they are (0 to 1; below 0, not sipping), and where their drink stands on the bar, in the world:
   * a sip is the hand out to it, up to the mouth with it, drunk, and back down (the owner's, 2026-11-10: it was never drunk); and whether
   * what's in their hand is showing (a drink in hand only while it's up off the bar) */
  sip?: () => number
  /** (item 1868) what they sip from (game/guests/gulp): how it's put to the lips and tipped; and, stood drinking a cup off at the dispenser, how far
   * through it (0 to 1; -1: not) */
  sipWay?: SipWay
  gulpK?: () => number
  drinkAt?: () => THREE.Vector3 | null
  heldShown?: () => boolean
  /** (what's sipped is a sake cup: held nearer the mouth and tipped less) */
  cup?: boolean
  /** (sat with a bowl of miso soup at their place, item 345) how far into a mouthful of it they are (0 to 1; below 0, not), where the bowl
   * stands on the bar (the world's), and its key there: as the Japanese drink it, the chopsticks put down, both hands to the bowl (the left
   * under it, the right at its side), up to the mouth, tipped and drunk, and down again; the bowl in their hands meanwhile (scene/bowlLift) */
  /** (item 1870) the shared soy or seven spice in their right hand this frame (null, not): their chopsticks down first, as for a sip */
  dash?: () => DashHand | null
  soup?: () => number
  soupAt?: () => THREE.Vector3 | null
  soupKey?: string
  /** (sat waiting) how near the end of their patience they are (0..1, item 347): past a half, an anger mark beside the head, pulsing; past
   * seven tenths the cross face; past eight, steam off the top of the head, more as it goes on */
  fume?: () => number
  /** (item 1947) the meal they're at (game/guests/meal), its mouthfuls' clock their hand and jaw go by (none known: their own pace) */
  meal?: () => Meal | undefined
  /** (item 1933) what they're eating is like between the teeth; and each beat of a mouthful as it comes (the bite, a chew, the swallow: game/guests/chew), to be
   * heard, with their head */
  feel?: () => Bite
  chew?: (beat: Beat, feel: Bite, head: THREE.Object3D) => void
  /** stood on the floor, not sat on a stool's seat, when not walking (the character viewer's turntable: there's no stool there, and sat
   * at the seat's height over it they floated, the briefcase set down by them on the floor) */
  ground?: boolean
  /** (item 1828) their actions' mix taken over, frame by frame (the motion editor's, on its stage) */
  acting?: (mix: Mix) => void
  /** how high they sit when they're not walking, in the customers' frame: a stool's seat (SEAT), or the waiting bench's (BENCH_SEAT) */
  seat?: number
  /** (item 623, part three) their things against the rain this frame (scene/rainGear3D's GearAt: the umbrella and its pose, the raincoat,
   * the folded coat), and how the bar's units go into the figure's (the umbrella's and the coat's sizes are the bar's) */
  gear?: () => GearAt | null
  gearScale?: number
  /** (item 1134) how far their right hand's out before them for something handed to them (0 to 1: a takeaway's bag over the till) */
  reach?: () => number
  /** (item 1133) where that hand goes in the world instead of before them (null: before them): their money at the till */
  reachAt?: () => THREE.Vector3 | null
  /** (item 1884) whether that reach is so far off that their arm's drawn out to their hand (item 1851's), as it is down to a cat: up to a cord on the wall */
  reachLong?: () => boolean
  /** (item 1953) whether they stand flat for a reach as far as they'd go for their food (up on the step before the till), only then up on their toes */
  reachEasy?: () => boolean
  /** (item 1133) told where that hand is (the world) every frame it's out: what's held in it drawn there */
  reachHand?: (at: THREE.Vector3) => void
  /** (item 1409) where that hand is as they go about with what they hold, their own measure (a takeaway's bag, hung clear of their robe); none: a drink's,
   * before them */
  heldAt?: THREE.Vector3
  /** (item 1792) how far to its outer side the hand holds it (the hand's own measure; none, its middle in the hand's): an open cup by its side,
   * the hand in the middle of it seen from above, up through the water. The cup's where it was in everything done with it, the hand out from it */
  heldBy?: number
  /** (item 1134) how far through a little bow of thanks they are (0 to 1) */
  bow?: () => number
  /** (item 1356) how far through a nod of the head they are (0 to 1): their thanks at the till, its top as high as their head */
  nod?: () => number
  /** (item 1463) bent forward from their feet the way they face (radians): to their shoes at the genkan's step, to their cubby in the shoe
   * cupboard. Their whole group was tipped over the bar's x for it, not the way they faced: at the cupboard they leant back or aside */
  stoop?: () => number
  /** (item 1134) stood waiting, their phone the pastime they turn to most (a rider: the delivery app) */
  phoneOften?: boolean
  /** (item 1134) worn on the head (a rider's helmet) and on the back (their delivery box): drawn in the figure's frame as it stands at rest,
   * and put on the head's part and the body's the first frame they stand so, to turn, breathe and sway with them */
  hat?: ReactNode
  pack?: ReactNode }) {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const pictures = usePictures()
  // (item 1278: a rider's box and helmet in place of what their kind has on their back and on their head)
  const boxed = pack != null, helmeted = hat != null
  const spec = useMemo(() => {
    const s = folkSpec(id)
    if (!boxed && !helmeted) return s
    // (item 1400, the owner's 「刺蝟會穿過帽子」: and their hair pressed down under the helmet to a style that goes under it
    // (game/guests/helmetHair): a rider's spikes, quiff, high bun and perm came out through its crown, 4.6 to 6.8 cm)
    return { ...s, hair: helmeted ? hairUnderHelmet(s.hair) : s.hair, acc: s.acc.filter((a) => !(boxed && ON_BACK.has(a)) && !(helmeted && UNDER_HELMET.has(a))) }
  }, [id, boxed, helmeted])
  // (item 1332: a camera hung on their chest, what they hold before them held out over it)
  const chestCam = spec.acc.includes('camera')
  // (their figure: the template's, put together for them (its shapes and ink shared); made while drawing, so nothing in it that must be let
  // go: a copy made and thrown away (React's strict checks make two) leaves nothing behind)
  const fig = useMemo(() => {
    const t = template(gltf.scene, spec.hair, spec.acc, spec.briefcase && !spec.tote)
    // (a copy whose one mesh is bound to the copy's own parts)
    const root = cloneFigure(t.root) as THREE.Group
    const get = (n: string) => root.getObjectByName(n) ?? null
    return { root, tints: t.tints, down: t.down, worn: get('worn'), belts: get('belts'), body: get('body')!, head: get('head'), handL: get('handL'), handR: get('handR'), chop: get('chop'), chopL: get('chopL'), chopR: get('chopR'),
      pins: get('pins'), tail: get('tail'), trimL: get('trimL'), trimR: get('trimR'), phone: get('phone'), point: get('point'), carried: get('carried'), parked: get('parked'), tissue: get('tissue'), pencil: get('pencil'), mesh: root.getObjectByName('FolkMesh') as THREE.SkinnedMesh,
      face: null as { value: THREE.Vector2 } | null, screen: null as ReturnType<typeof folkMaterial>['screen'] | null,
      // (item 1332: what they read and its moving parts)
      read: { book: get('book'), bookR: get('bookR'), bookLeaf: get('bookLeaf'), bookTip: get('bookTip'), cards: get('cards'), cardLeaf: get('cardLeaf'),
        paper: get('paper'), paperR: get('paperR'), paperLeaf: get('paperLeaf'), paperTip: get('paperTip'),
        menu: get('menu'), menuR: get('menuR'), menuLeaf: get('menuLeaf'), menuTip: get('menuTip') } }
  }, [gltf, spec])
  // (their skeleton's picture let go as they go)
  useEffect(() => () => releaseFigure(fig.root), [fig])
  // (item 1332: their hands' business let go of with them)
  useEffect(() => () => { HANDS_BUSY.delete(id); PHONES_HELD.delete(id); TOAST_PT.delete(id); DEV_PLAYS.delete(id); PEST_SEEN.delete(id); forgetActor(id) }, [id])
  // (item 1431: and how far they're leant forward and what hangs low on them, for how high they stand on the door's steps, and how far up they're to hold
  // their hands there; let go of with them, if it's still theirs (one called off the bench is drawn twice a moment, sat there and setting off))
  const stance = useMemo(() => ({ tilt: 0, up: 0, hung: hungOn(spec.acc), x: 0, y: 0, z: 0, facing: 0 }), [spec])
  useEffect(() => {
    FOLK_STANCE.set(id, stance)
    return () => { if (FOLK_STANCE.get(id) === stance) FOLK_STANCE.delete(id) }
  }, [id, stance])
  /** (item 1827) their head's skin in their own colours, and what's washed over it now (scene/people/moodPose) */
  const skins = useRef<HeadSkin[]>([])
  const wash = useRef(newWash())
  // (their own material (their clothes, their face, their knit; theirs alone, to fade) and their own colours (skin and hair over the shared
  // shape): made as they're shown and let go as they go, the template's put back (in development every customer left a set behind: the copy
  // that was made twice and dropped))
  useLayoutEffect(() => {
    const m = fig.mesh
    const was = m.material
    const { material, face, screen, caseTint, cover, gloss, soak, wear } = folkMaterial(pictures.get(spec.outfit) ?? null, pictures.get(faceKey(spec)) ?? null,
      spec.hair === 'amaPerm' ? curls() : spec.acc.includes('shawl') ? cloth('knit', '#8a6a9a', [6, 2]) : null, feelOf(spec.outfit))
    m.material = material
    clothes.current = { mat: material, outfit: pictures.get(spec.outfit) ?? null, soak, wear }
    fig.face = face
    // (item 1251: their phone's case, theirs; what's on its screen told it as they're at it)
    caseTint.value.set(PHONE_CASES[Math.floor(hash(id, 53) * PHONE_CASES.length)])
    // (item 1332: their book's cover, theirs)
    coverOffset(spec.cover, cover.value)
    fig.screen = screen
    const src = m.geometry
    const g = new THREE.BufferGeometry()
    for (const [k, a] of Object.entries(src.attributes)) if (k !== 'color') g.setAttribute(k, a)
    const col = (src.attributes.color as THREE.BufferAttribute).clone()
    const dyes = tintsOf(spec), skin = dyes.skin
    // (item 1803: the light on their pompadour, if they've one, a lighter shade of their hair's own colour)
    gloss.value.copy(sheenOf(dyes.hair))
    for (const t of fig.tints) {
      const c = dyes[t.tint]
      for (let i = t.start; i < t.start + t.count; i++) col.setXYZ(i, c.r, c.g, c.b)
    }
    g.setAttribute('color', col)
    // (item 1827: their head's skin, for the red, the blue and the pale of what they're acting out)
    const part = src.attributes.skinIndex, headAt = FOLK_BONES.indexOf('head')
    skins.current = []
    for (const t of fig.tints) if (t.tint === 'skin' && part.getX(t.start) === headAt) skins.current.push({ col, start: t.start, count: t.count, base: skin, h: (t.h ??= heightsOn(src.attributes.position as THREE.BufferAttribute, t.start, t.count, HEAD_SPAN[0], HEAD_SPAN[1])) })
    wash.current = newWash()
    m.geometry = g
    // (their new material opaque, with no expression yet: their fading and their face set afresh)
    faded.current = 1
    exprNow.current = null
    return () => {
      m.material = was
      m.geometry = src
      for (const k of Object.keys(g.attributes)) if (k !== 'color') g.deleteAttribute(k)
      g.dispose()
      material.dispose()
      fig.face = null
      fig.screen = null
      clothes.current = null
    }
  }, [fig, spec, pictures, id])

  const heldRef = useRef<THREE.Group>(null)
  // (item 1336: the foot of the drink in the hand, in the hand's frame, measured once it's there; again when what's held changes)
  const heldFoot = useRef<HeldFoot | null>(null)
  /** (item 1792) how far out to the side of what it holds the hand is now (0 .. 1 of `heldBy`) */
  const heldSide = useRef(0)
  heldFoot.current ??= newHeldFoot()
  useEffect(() => { if (heldFoot.current) heldFoot.current.ok = false }, [held])
  /** (item 1134) the figure's frame (the hat and the pack drawn in it), and the hat and the pack, put on the head's and the body's parts */
  const inner = useRef<THREE.Group>(null)
  const hatRef = useRef<THREE.Group>(null)
  const packRef = useRef<THREE.Group>(null)
  /** (item 1929) how far round their body's twisted shaking the rain off, as it was put on it the frame before; how much further their feet have gone, running in */
  const shook = useRef(0)
  /** (item 1953) and round after their hand as they pay */
  const twisted = useRef(0)
  const dashFeet = useRef(0)
  /** (item 623, part three) their material and their clothes' picture (the raincoat's put in its place while they wear one) */
  const clothes = useRef<{ mat: THREE.MeshToonMaterial; outfit: THREE.Texture | null; soak: { value: THREE.Vector4 }; wear: (feel: ClothFeel) => void } | null>(null)
  const kasa = useKasa()
  /** (item 1431) how they carry an umbrella furled, tip down (game/guests/rainGear's furledHold): how long it is, where the hand is, how far back it's leant */
  const umbHeld = useMemo(() => {
    const long = TIP_END * gearScale, h = furledHold(long, UMB_OFF * gearScale)
    return { long, back: h.back, at: new THREE.Vector3(UMB_HAND.x, h.y, UMB_HAND.z) }
  }, [gearScale])
  /** the umbrella (its rod, its canopy on a pivot at the rod's tip, scaled about it to furl it) and the folded coat: their own meshes of the
   * shared shapes and materials, hidden till there's one; none casts a shadow */
  /** (item 1138) where their briefcase and folded raincoat last lay by the stool, in the world (kept as they sit), for while they're away */
  const left = useMemo(() => ({ parked: new THREE.Matrix4(), bundle: new THREE.Matrix4(), hasParked: false, hasBundle: false }), [])
  const coats = useRaincoat()
  const rain = useMemo(() => {
    const m = rainMats()
    const root = new THREE.Group(), pivot = new THREE.Group()
    const rod = new THREE.Mesh(kasa.rod, m.rod), canopy = new THREE.Mesh(kasa.canopy, m.canopy[0]), bundle = new THREE.Mesh(kasa.bundle, m.bundle[0])
    // (item 1688: the raincoat off, held up before them by its shoulders, shaken, up to the hook by its loop (blender/raincoat.py's CoatHung,
    // its origin its loop; the folded coat's materials))
    const coat = new THREE.Mesh(coats.hung, m.bundle[0])
    // (item 1823: its hood as they wear it, on their head: up over it out in the rain, down on their shoulders else; drawn as the rest of them is, in
    // their own material (no other program), its points on their head's bone (hoodShapes; HOOD_TO))
    const hoods = coats.hood ? hoodShapes(coats.hood, NECK, FOLK_BONES.indexOf('head')) : null
    const hood: THREE.SkinnedMesh | null = hoods ? new THREE.SkinnedMesh(hoods[0], m.bundle[0]) : null
    if (hood) {
      hood.name = 'hood'
      hood.raycast = NO_RAY
      if (!coats.hood!.boundingSphere) coats.hood!.computeBoundingSphere()
      hood.boundingSphere = coats.hood!.boundingSphere!.clone()
    }
    pivot.position.y = ROD_TIP
    pivot.add(canopy)
    root.add(rod, pivot)
    // (none casts a shadow; their materials are everyone's, so the figure's fade passes them by (a dithering set on one would be on them all):
    // faded with it through its own copies instead (gearMat, item 1764's review), drawn till it's as good as gone (rainGear3D's GEAR_SHOWN))
    for (const x of [rod, canopy, bundle, coat, hood]) if (x) { x.castShadow = false; x.userData.rainGear = true }
    root.visible = false
    bundle.visible = false
    coat.visible = false
    if (hood) hood.visible = false
    return { root, pivot, rod, canopy, bundle, coat, hood, hoods }
  }, [kasa, coats])
  // (item 2012: their arms short, the body after their hands (./bodyReach); how far it may go for them, by what they're at)
  const reaching = useMemo(() => newFigureReach(fig.body, [fig.handL, fig.handR], [fig.root.getObjectByName('armL'), fig.root.getObjectByName('armR')], [[() => fig.parked, -1], [() => rain.coat, 2]], [fig.head]), [fig, rain])
  const reachBy = useRef<Room>(POSED), overIt = useMemo(() => ({ bar: overEdge(0, 0), till: atTill(0, 0) }), [])
  const hoodOver = useMemo(() => hoodFit(spec.hair, spec.acc), [spec]), peaked = useMemo(() => spec.hair.startsWith('pomp') || spec.acc.some((a) => PEAKED.has(shapeOf(a))), [spec])
  useEffect(() => {
    fig.handL?.add(rain.root)
    fig.root.add(rain.bundle)
    fig.body.add(rain.coat)
    if (rain.hood && fig.head) {
      rain.hood.skeleton = fig.mesh.skeleton
      rain.hood.material = fig.mesh.material
      fig.head.add(rain.hood)
    }
    return () => { rain.root.removeFromParent(); rain.bundle.removeFromParent(); rain.coat.removeFromParent(); rain.hood?.removeFromParent() }
  }, [fig, rain])
  // (the anger mark and the steam: on the head, made with the figure, shown as they get cross (item 347))
  const fx = useMemo(() => {
    const g = new THREE.Group()
    const vein = new THREE.Sprite(VEIN_MAT)
    // (up at the head's top corner, out past the hair)
    vein.position.set(0.3, 0.42, 0.1)
    vein.renderOrder = 20
    // (the steam (item 534, scene/angerPuffs): bursts of puffs out of the crown (their hair's or hat's top, as their head carries it), from
    // just under it)
    const steam = puffBurst(8, crownOf(fig.mesh, fig.head) - 0.03)
    g.add(vein, ...steam.sprites)
    g.visible = false
    return { g, vein, steam }
  }, [fig])
  // (item 1221: the mark among those the page's bubbles keep clear of, while the figure's about; theirs (their label's `g<id>`), a bubble
  // of theirs ends its tail on it)
  useEffect(() => {
    fx.vein.userData.who = `g${id}`
    OVERHEAD_MARKS.add(fx.vein)
    return () => { OVERHEAD_MARKS.delete(fx.vein) }
  }, [fx, id])
  // (a drink in their hand rides with it: handL is at the figure's -x, which facing +z is its right hand (the chopsticks and a drink in the
  // right, the phone and the briefcase in the left: parts of the one mesh))
  useEffect(() => {
    if (heldRef.current && fig.handL) fig.handL.add(heldRef.current)
    return () => { heldRef.current?.removeFromParent() }
  }, [fig])
  // (item 1134: the hat and the pack taken off their parts as they go (their figure's copy goes back to be used again), put back in the
  // figure's frame as drawn; put on again their first frame at rest)
  useEffect(() => () => {
    for (const g of [hatRef.current, packRef.current]) {
      if (!g) continue
      g.position.set(0, 0, 0); g.quaternion.identity(); g.scale.set(1, 1, 1)
      if (inner.current) inner.current.add(g); else g.removeFromParent()
    }
  }, [fig])

  /** (item 1963, the owner's 「圖2，走路要有走路的樣子，目前沒有。」) the floor going by under them where they stand, on the character viewer's stand: their walk's by its
   * clock (there's no shop's clock there: theirs never came on a tick, and with the walk on they stood like a statue) and by how far it's gone */
  const tread = useContext(OnTread)
  const timeNow = () => clock?.current ?? tread?.t ?? 0
  // (alone at the counter, passing the time one way and another, each their own pace)
  const spellOf = (t: number) => Math.floor((t + id * 9) / (12 + 18 * hash(id, 7)))
  const [spell, setSpell] = useState(() => spellOf(timeNow()))
  // (item 1134: stood waiting with their phone the pastime they turn to most (a rider, the delivery app), at it two spells in three)
  // (item 1332, the owner's 「每個客人都拿手機有點固定，比方說學生或拿書或單字本看」: each kind its own way (game/guests/pastime): a student at
  // their word cards or a paperback, a salaryman or a grandfather at the newspaper, the phone for those it's like; it was look, phone, chin
  // for everyone, the phone a third of the time)
  // (item 1966: their phone in the drawer at their place, none in hand)
  const pastimeAt = (s: number, r: Reading | null): Pastime => { const p = walking && phoneOften ? (s % 3 === 1 ? 'look' : 'phone') : pastimeOf(spec.kind, id, s, r); return p === 'phone' && PHONES_AWAY.has(id) ? 'look' : p }
  const idle = tread ? 'look' : pastimeAt(spell, spec.reading)
  const last = useRef<number | null>(null)
  const served = useRef<{ was: boolean; at: number; back: boolean }>({ was: eatingDrawn, at: -99, back: false })
  const eatLean = useRef(0)
  /** (item 687) how far each hand's drawn in (left, right), eased in time to what whoever moves them says */
  const tuckEase = useRef([0, 0])
  /** (item 1555) how much of squeezing past they can take now, eased: turned, leant and the hands in; drawn in */
  const passGate = useRef(new Float32Array(2))
  /** (item 1502) where each hand was in the world last frame (left, right), before the shoe cupboard's doors: the side of their middle it's on */
  const faceWas = useRef<{ ok: boolean; L: THREE.Vector3; R: THREE.Vector3 } | null>(null)
  const leanWant = useRef(0)
  /** (item 1931) a drink just taken at the fridge, placed by bodyReach's holdTaken */
  const fetchHeld = useRef(false)
  /** (item 1356) how far up on their toes they are for a reach over the till's counter (reachAt's; 0 to 1), wanted and as it is (item
   * 1133 leant them in for it: their heads went into the counter's marble edge) */
  const tillRiseWant = useRef(0), tillRise = useRef(0)
  /** (item 1967) how far past their arm what they reach for at the bar is (0 to 1; `far` where they are toward it), how far their sleeve's drawn out for it */
  const faded = useRef(1)
  const look = useRef({ yaw: 0, pitch: 0, roll: 0 })
  /** (item 1800) the neck the head turns about, where it's put together; and how far it's tipped about its own middle instead (0..1) */
  const neckAt = useMemo(() => fig.head?.position.clone() ?? null, [fig]), tuck = useRef(0)
  const pace = useRef(0)
  // (their footfalls' puffs of dust (scene/DustPuffs), and how tall they stand in the world, measured once)
  const steps = useRef(newSteps())
  const tall = useRef(0)
  const lastPos = useRef<THREE.Vector3 | null>(null)
  const outer = useRef<THREE.Group>(null)
  /** how far up they're lifted, eased to the seat's height as they sit (null till first drawn) */
  const lifted = useRef<number | null>(null)
  /** when their wipe began (performance.now()): its first part the reach down to their drawer for the tissue (item 269) */
  const wipeFrom = useRef<number | null>(null)
  /** up onto the stool or down off it under way: from what height to what, how far through (0..1) (item 242) */
  const sitMove = useRef<{ from: number; to: number; t: number } | null>(null)
  const exprNow = useRef<Expr | null>('idle')
  /** (item 625) how far their phone's out (eased to nothing if they're interrupted at it), and how far they lean in over it */
  const phoneShown = useRef(0)
  const phoneLean = useRef(0)
  /** (item 1951) how far the finger for its screen is out; whether their hands are turned as they are at it (till they're back from it) */
  const pointShown = useRef(0)
  const phoneTurned = useRef(false)
  /** when they last came to their phone (the spell's turned to it, or they've sat down, or stopped talking, part way through it) */
  const phoneSince = useRef<number | null>(null)
  /** (item 1951) when they were last on a call (the shop's s): not straight back to it after */
  const rungOff = useRef(-99)
  /** their beat at it this frame, all that's seen of it, and where their hands and it are (an object each, written over each frame) */
  const phoneSpan = useRef<PhoneSpan | null>(null)
  const phoneSeen = useRef<PhoneDoes | null>(null)
  const phoneFlow = useRef<PhoneFlow | null>(null)
  /** how far their sleeves are drawn out to their phone (the left's, the right's) */
  const phoneArms = useRef([0, 0])
  const phonePosed = useRef<ReturnType<typeof newPhonePose> | null>(null)
  /** what they're mostly at on it: the old the news, a rider the map, the rest as they are */
  const phoneLikes = useMemo(() => (phoneOften ? 'map' : phoneHabit(id, { female: WOMEN.has(spec.kind), old: spec.face === 'elder' })), [id, phoneOften, spec])
  /** (item 1332) how far what they read is out (as the phone), which it is (kept as it's put away), when they came to it, their beat at it */
  const readShown = useRef(0)
  const readThing = useRef<Reading | null>(null)
  const readSince = useRef<number | null>(null)
  /** (item 1966) the menu put back before its spell's over: which spell, since when (-1: it isn't); no more of it this spell */
  const menuBack = useRef({ spell: -1, at: -1, off: false })
  const readAt = useRef<ReadAt>({ beat: 'out', k: 0, n: -1, len: 1 })
  /** (item 1134) how long they've stood still on their way (walking, `still`), and how far standing's life has come over them (0..1, eased) */
  const stoodFor = useRef(0)
  const stoodK = useRef(0)
  /** (item 1134) their facing in the world last frame, to see them turn on the spot */
  const yawWas = useRef<number | null>(null)
  const v3 = useMemo(() => new THREE.Vector3(), [])
  const chopDir = useMemo(() => new THREE.Vector3(), [])
  const chopQ = useMemo(() => new THREE.Quaternion(), [])
  /** (item 1565) their hold on their chopsticks (game/guests/chopHold); where the hand set out from and its turn as a take or a put began
   * (`beat`: the one it was set for), and the pair in the hand's frame as the hand closed on it (a take) or as it was held as a put began */
  const hold = useMemo(() => newChopHold(), [])
  const chopSet = useMemo(() => ({ beat: 'rest', from: new THREE.Vector3(), turn: 0, lie: false, p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(1, 1, 1) }), [])
  useEffect(() => () => { if (CHOP_HOLDS.get(id) === hold) CHOP_HOLDS.delete(id) }, [id, hold])
  /** (item 1565) how much of the tissue shows in the right hand (eased away if the wipe's cut short) */
  const tissueShown = useRef(0)

  /** (item 1764's review) the rain things faded with the figure, through this one's own copies of their materials (rainGear3D's gearFader:
   * everyone's are shared), put on while they're fading, the shared ones back once they're all there */
  const fader = useMemo(() => gearFader(), [])
  useEffect(() => () => fader.dispose(), [fader])
  const gearMat = <M extends THREE.Material>(m: M): M => fader.mat(m, faded.current)
  const applyFade = (f: number) => {
    if (Math.abs(f - faded.current) < 0.01 && (f < 1) === (faded.current < 1)) return
    const was = faded.current < 1
    faded.current = f
    fig.root.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh || m.userData.rainGear) return
      const mat = m.material as THREE.Material
      // (their outline: thinned with them as they fade, to nothing (hidden at once as a fade began, it was gone in a blink before the rest of
      // them, the owner saw them vanish); its material's shared, so its width is set just for their draw and put back after)
      if ((mat as THREE.MeshBasicMaterial).side === THREE.BackSide && mat.type !== 'MeshToonMaterial') { m.visible = f > 0.04; m.userData.fade = f; thinWithFade(m); return }
      if (mat.userData.base === undefined) mat.userData.base = { opacity: mat.opacity, transparent: mat.transparent }
      const base = mat.userData.base as { opacity: number; transparent: boolean }
      if (was !== f < 1 && !base.transparent && !mat.userData.hashed) { mat.alphaHash = f < 1; mat.needsUpdate = true }
      mat.opacity = base.opacity * f
    })
  }
  const setExpr = (e: Expr) => {
    if (exprNow.current === e || !fig.face) return
    exprNow.current = e
    // (its frame on the strip: eight across, GUEST_ROWS down (the face's UVs brought to a row's height in the shader))
    const i = GUEST_FACES.indexOf(e)
    fig.face.value.set((i % 8) / 8, Math.floor(i / 8) / GUEST_ROWS)
  }
  /** their face's life (game/faceLife, item 368), and their head's turn last frame (the eyes go first where it's turning) */
  const life = useRef<FaceLife | null>(null)
  /** (item 1933) what's in their mouth, and their clock as it was last told on */
  const mouthful = useRef(emptyMouth()), mouthT = useRef(0)
  /** (item 1947) their chopsticks as whoever draws what they eat goes by them (scene/people/tips); where the hand's after now, eased from one thing to the next, and
   * whether there's anything; how far past the tips they bite, eased; how far apart the sticks are; and their bowl of rice up in the other hand (0 on the bar .. 1) */
  const tipsNow = useRef<Tips | null>(null), foodAt = useMemo(() => new THREE.Vector3(), []), foodSeen = useRef(false)
  /** how long they've been cheering (or raging) with food before them and their hands at nothing else (s: by the page's clock, by the shop's); eating out of the hand just now */
  const cheers = useRef({ s: 0, shop: 0 }), handEats = useRef(false)
  const biteAt = useRef(0), apart = useRef(0), riceHeld = useRef({ k: 0, key: '', top: new THREE.Vector3() })
  useEffect(() => () => {
    if (tipsNow.current) dropTips(id, tipsNow.current)
    if (riceHeld.current.key) BOWL_LIFT.delete(riceHeld.current.key)
    tipsNow.current = null
  }, [id, fig])
  /** (item 1827) its time with no shop's clock to go by (the character viewer): stood still, a face asked for there never got past half way through the
   * blink it comes by: the pictures of their expressions all the one face, its eyes half shut, and cross they stayed cross, whatever was pressed next */
  const faceT = useRef(0)
  const headYaw = useRef(0)
  /** (item 1855) since when they've been glad (ms; -1 they aren't) */
  const gladAt = useRef(-1)
  /** (items 1855, 1885) how loud they talk and how slow they blink: their kind's temper */
  const voice = useRef<ReturnType<typeof guestVoice> | null>(null)
  // (item 1529: the actions going on them, this frame's mix of them, what their doing leaves free (for those asked: begun the next frame), and
  // the last of their idle ones begun (game seconds))
  const motionPlays = useRef<Play[]>([])
  /** (item 1529) their toast as it was last frame: how far through, how much of it showed, when, where their drink went out to (their body's) */
  const toastLast = useRef({ k: -1, w: 0, at: 0, to: [0, 0, 0] as [number, number, number], met: false })
  const motionMix = useRef<Mix | null>(null)
  const motionFree = useRef<Free>({ right: false, left: false, sat: false, eating: false })
  const idleDone = useRef({ yawn: -1, crane: -1 })
  /** (item 1707) the last clap of thunder they've had (scene/effects/lightning's THUNDER_JOLT.n): no jump at one from before they came */
  const joltSeen = useRef(THUNDER_JOLT.n)
  /** (item 1827) when they start at the last one (ms); when their food was last put down before them (ms) and how they've taken it all, since when */
  const startleAt = useRef(-1e9)
  const fedAt = useRef(-1e9)
  /** (item 1827) how long they've been at the end of their patience, and when they next let it out (moodCues' fuming) */
  const fumes = useRef(newFumes())
  const taken = useRef<{ mood: Mood | null; at: number }>({ mood: null, at: -1e9 })
  /** what they're acting out (or its colour alone, sat for a picture of it), and how far it moved their hands and turned them last frame (their own ways are
   * eased from where those are without it) */
  const actor = useRef<Actor | null>(null), faceOnly = useContext(FaceOnly)
  const actLaid = useRef({ on: false, head: false, turn: 0, l: new THREE.Vector3(), r: new THREE.Vector3() })

  useFrame(({ camera }, delta) => {
    const t = timeNow()
    // (item 1947: as it is now: with the bar not drawn again as their portion was set down, they sat with their hands in their lap and it went down before them)
    const eating = eats ? eats() : eatingDrawn
    const dt = last.current === null ? 0 : Math.min(0.1, Math.max(0, t - last.current))
    last.current = t
    if (spellOf(t) !== spell) setSpell(spellOf(t))
    applyFade(fade?.() ?? 1)
    const o = outer.current
    if (!o) return
    // (item 2012: and the last frame's reach: laid on last, off first)
    undoReach(reaching)
    // (item 1827: the last frame's acting off them first)
    const laid = actLaid.current
    if (laid.on) { laid.on = false; fig.handL?.position.sub(laid.l); fig.handR?.position.sub(laid.r); fig.body.rotation.y -= laid.turn }
    // (their own line being said just now (item 1099); item 1526: or the one they came with saying one to them, and they listen. Sat
    // together, the two talk by turns (`turnTalk`: their sides are opposite, so one's quiet while the other's going), never both at once:
    // their mouths had gone together all evening, nothing said)
    const own = GUEST_SAYING.get(id), saying = !!own && own.until > performance.now()
    const theirs = partner !== undefined ? GUEST_SAYING.get(partner) : undefined, hearing = !saying && !!theirs && theirs.until > performance.now()
    const turnTalk = !!talk && talk * Math.sin(t * 0.9 + (Math.min(id, partner ?? id) % 7)) > 0.3
    // (item 1526: their food come, their hands together for it a moment (`gk` through it), a small bow over them, before the chopsticks)
    const gs = gassho?.() ?? -1, gk = gs >= 0 ? (t * 1000 - gs) / GASSHO_MS : -1
    // (their phone or book put away for it, from the beat before (GASSHO_LEAD) on: a book had been held between their hands as they were put
    // together, the shop's word of their food (FED) come a moment before they were drawn eating)
    const praying = gasshoOn(gs, t * 1000)
    // (item 1565: their wipe begun once their chopsticks are down on the rest (`wipeT`: how far into it, ms; below 0 not begun); done with it,
    // the tissue put down, their hands their own again while they wait to go (`poseNow`: the pose as it's played). Their hands held up at the
    // mouth with nothing in them all the while they sat on for the till read as sucking a thumb)
    if (pose === 'Wipe') { if (wipeFrom.current === null && hold.beat === 'rest') wipeFrom.current = performance.now() }
    else wipeFrom.current = null
    const wipeT = wipeFrom.current === null ? -1 : performance.now() - wipeFrom.current
    const poseNow = pose === 'Wipe' && wipeT >= WIPE_END_MS ? undefined : pose
    // (item 1529: the actions played over what they're doing (game/guests/motion, data/motions): those asked of them (MOTION_ASKS) begun as
    // they were free for them; a toast, through their sip's pause for it; their hands together for their food, both started by the shop. The
    // body's and the head's added below, the hands laid over theirs after what they hold, the face over theirs)
    const nowMs = performance.now()
    const mx = clearMix((motionMix.current ??= newMix()))
    const plays = motionPlays.current
    if (import.meta.env?.DEV) DEV_PLAYS.set(id, plays)
    prune(plays, nowMs)
    mixPlays(plays, nowMs, mx)
    // (item 2026: opening a door or shutting it, their body with their hand on it)
    const atDoor = gear?.()?.door, moment = gear?.()?.act
    if (atDoor?.act) {
      addClip(mx, atDoor.act.id, atDoor.act.t, weightAt(CLIPS[atDoor.act.id], atDoor.act.t), atDoor.left)
      if (peaked) mx.yaw *= 1 + ROUND_MORE
    }
    // (and at the other moments of their visit: their shoes, the stool, a fridge's door, the till's tray)
    if (moment && nowMs - moment.at < 250) addClip(mx, moment.id, moment.t, weightAt(CLIPS[moment.id], moment.t))
    acting?.(mx)
    const tk = walking ? -1 : toast?.() ?? -1
    if (tk >= 0 && tk < 1) {
      // (their drinks out to meet between them, where both reach (toastMeet; the body's frame as it was drawn last); turned a little further
      // round to them, and looking at them as they do)
      const mine = TOAST_PT.get(id) ?? TOAST_PT.set(id, { at: new THREE.Vector3(), sh: new THREE.Vector3(), r: 0 }).get(id)!
      const tw = MOTIONS.cheers.toward, w = weightAt(MOTIONS.cheers, tk)
      fig.body.localToWorld(mine.at.set(tw[0], tw[1], tw[2]))
      fig.body.localToWorld(mine.sh.copy(SHOULDER_R))
      mine.r = ARM_MOST * fig.body.getWorldScale(TOAST_SCALE).x
      const theirs = partner !== undefined ? TOAST_PT.get(partner) : undefined
      let to: [number, number, number] | null = null
      if (theirs) {
        fig.body.worldToLocal(id < partner! ? toastMeet(TOAST_MID, mine, theirs) : toastMeet(TOAST_MID, theirs, mine))
        const side = Math.sign(TOAST_MID.x)
        clampReach(TOAST_MID, SHOULDER_R, ARM_MOST)
        TOAST_TO[0] = TOAST_MID.x; TOAST_TO[1] = TOAST_MID.y; TOAST_TO[2] = TOAST_MID.z
        to = TOAST_TO
        mx.turn += side * TOAST_TURN * w
        mx.yaw += side * TOAST_LOOK * w
      }
      addClip(mx, 'cheers', tk, w, false, to)
      const tl = toastLast.current
      tl.k = tk; tl.w = w; tl.at = nowMs; tl.met = to !== null
      if (to) { tl.to[0] = to[0]; tl.to[1] = to[1]; tl.to[2] = to[2] }
    } else {
      if (TOAST_PT.has(id)) TOAST_PT.delete(id)
      // (let go of part way, the one they came with up off their stool: out from where it stood over CUT_MS, not dropped in a frame)
      const tl = toastLast.current
      if (tl.w > 0) {
        const f = 1 - (nowMs - tl.at) / CUT_MS
        if (f > 0) addClip(mx, 'cheers', tl.k, tl.w * f * f * (3 - 2 * f), false, tl.met ? tl.to : null)
        else tl.w = 0
      }
    }
    if (gk >= 0 && gk < 1) addClip(mx, 'gassho', gk, weightAt(MOTIONS.gassho, gk))
    // (up onto the stool's seat as they sit, down off it as they stand, over SIT_T: it was put there at once, a hop of 0.8 in a frame
    // (tests/e2e/_popguest.mjs found it); then a share of what was left each frame, which at double speed did seven tenths of it in the first
    // frame (item 242): now eased in and out over its time, whatever the frames, with a bob of the body (below) as they hop up or step down;
    // the first time, where they are already)
    let sitBob = 0
    {
      const want = (sat ? !sat() : walking) || ground ? 0 : seat
      if (lifted.current === null) lifted.current = want
      if ((sitMove.current ? sitMove.current.to : lifted.current) !== want) sitMove.current = { from: lifted.current, to: want, t: 0 }
      const m = sitMove.current
      if (m) {
        m.t = Math.min(1, m.t + dt / SIT_T)
        const k = m.t
        lifted.current = m.from + (m.to - m.from) * k * k * (3 - 2 * k)
        // (hopping up: down a little into the knees first, stretched as they rise, squashed a touch as they land on the seat; stepping
        // down: stretched off the seat, squashed as their feet meet the floor)
        sitBob = m.to > m.from
          ? (k < 0.2 ? -0.06 * Math.sin((k / 0.2) * Math.PI) : k < 0.75 ? 0.05 * Math.sin(((k - 0.2) / 0.55) * Math.PI) : -0.04 * Math.sin(((k - 0.75) / 0.25) * Math.PI))
          : (k < 0.6 ? 0.03 * Math.sin((k / 0.6) * Math.PI) : -0.04 * Math.sin(((k - 0.6) / 0.4) * Math.PI))
        if (m.t >= 1) { lifted.current = m.to; sitMove.current = null }
      }
      o.position.y = lifted.current
    }
    // (walking: how fast they're going, from how far they've come since the last frame; stood still on the way, they stand)
    goneOver(o.getWorldPosition(v3), tread)
    const moved = lastPos.current ? Math.hypot(v3.x - lastPos.current.x, v3.z - lastPos.current.z) / Math.max(dt, 1e-3) : 0
    lastPos.current = (lastPos.current ?? new THREE.Vector3()).copy(v3)
    const going = walking && !still?.()
    // (item 1134: turned on the spot (stood waiting, turned to the till): a few small steps round as they turn, not swung round like a
    // statue on a turntable; their facing in the world from their frame as last drawn)
    const we = o.matrixWorld.elements, facing = Math.atan2(we[8], we[10])
    const turnRate = yawWas.current === null || dt <= 0 ? 0 : Math.abs(Math.atan2(Math.sin(facing - yawWas.current), Math.cos(facing - yawWas.current))) / dt
    yawWas.current = facing
    // (item 1800: where their eyes are and which way they face, for whether the TV's to be seen from there (FOLK_STANCE))
    if (fig.head) {
      const he = fig.head.matrixWorld.elements
      stance.x = he[12] + he[4] * NECK_TO_MID; stance.y = he[13] + he[5] * NECK_TO_MID; stance.z = he[14] + he[6] * NECK_TO_MID
      stance.facing = facing
    }
    const shuffle = walking && !going && turnRate > TURN_STEP ? Math.min(0.55, turnRate * 0.35) : 0
    pace.current += ((going ? Math.min(1, Math.max(0.6, moved / 0.5)) : shuffle) - pace.current) * follow(dt, 8)
    const walk = pace.current
    // (item 1496, dev: how far into their walk's gait they are, and whether they're going, for the probes)
    if (import.meta.env?.DEV) { fig.root.userData.walk = walk; fig.root.userData.going = going }
    // (item 1134, the owner's 「外送員也是」: stood still on their way (walking, `still`: in a queue, in the genkan waiting for a takeaway) they
    // stood like statues, all of a sitter's life given only to those not walking (the head still, no breath): stood there a moment now, alive
    // as anyone waiting stands, breathing, their weight now on one foot and now the other, looking about, their phone out now and then; it
    // comes over them gently and is gone the moment they go on)
    // (item 1463: not while a hand's on their cubby's door at the shoe cupboard: stood there a moment, their hands went together before them
    // (the chin's pastime's polite wait) into its open cubby, their weight from foot to foot)
    const stoodNow = walking && !going && !((gear?.()?.shoe?.k ?? 0) > 0)
    stoodFor.current = stoodNow ? stoodFor.current + dt : 0
    const settled = stoodNow && stoodFor.current > STAND_SETTLE_S
    stoodK.current += ((settled ? 1 : 0) - stoodK.current) * follow(dt, settled ? 2 : 10)
    const sk = stoodK.current
    /** at their ease: sat, or stood a while */
    const calm = !walking || settled
    // (not while they're looking at someone (GAZE: paying, their food come))
    const gazeNow = GAZE.get(id), gazing = !!gazeNow && gazeNow.until > performance.now()
    // (dev: every one of them at one pastime, or reading one thing, to see it played (window.__idleAs = 'read', window.__readAs = 'cards'))
    const askedNow = import.meta.env?.DEV ? (globalThis as { __idleAs?: string }).__idleAs : undefined
    const forced = askedNow === 'look' || askedNow === 'phone' || askedNow === 'chin' || askedNow === 'read' || askedNow === 'menu' ? askedNow : null
    // (item 1951: on a call (game/guests/guestCalls), it's that they're at, whatever the spell; on their way to take it over by the wall, or just rung off, only looking about)
    const ringing = GUEST_CALLS.on.get(id)
    if (ringing) rungOff.current = t
    // (item 1961: at the bar, what the shop has them at (guestbar/passing): their own way, but by who's either side of them; a primary pupil at their homework (its
    // book on the bar), put away before anything else is done. A spell of theirs just over before the shop's told: the one it's due)
    const spellS = 12 + 18 * hash(id, 7), spellNow = Math.floor((t + id * 9) / spellS)
    const atIt = walking || tread ? undefined : AT_IT.get(id), workOut = walking ? undefined : WORKS.get(id), work = workOut?.off ? undefined : workOut, over = !!atIt && atIt.spell !== spellNow
    const idleNow: Pastime = ringing ? (ringing.there ? 'phone' : 'look') : t - rungOff.current < 5 && t >= rungOff.current ? 'look'
      : work ? 'homework' : forced ?? (atIt ? (over ? atIt.next ?? atIt.what : atIt.what) : idle)
    const wasAt = forced ?? (atIt ? (over ? atIt.what : atIt.was) : null), nextAt = forced ?? (atIt && !over ? atIt.next : null)
    const readAs = import.meta.env?.DEV ? (globalThis as { __readAs?: string }).__readAs : undefined
    const reading: Reading | null = idleNow === 'menu' ? 'menu' : readAs === 'book' || readAs === 'cards' || readAs === 'paper' ? readAs : (atIt ? atIt.reading : spec.reading) ?? (forced === 'read' ? 'book' : null)
    // (item 1332: a mouthful of their soup under way: both hands at the bowl, so not at their phone or what they read meanwhile (the shop holds
    // the soup back while they are: HANDS_BUSY below))
    const soupK = !walking && soup ? soup() : -1
    const soupNow = soupK >= 0 && soupK < 1
    // (item 1529: put by for an action of the hands asked of them, a wave or a hand up for the staff (game/guests/motion's handsWanted))
    // (item 1827: and for a cheer, a rage or a cry of theirs; a fright they have with whatever's in their hands)
    const A = (actor.current ??= newActor(id))
    // (item 1947: and for a bottle still to be opened)
    // (item 1966: with the shop's menu in them, that's shut and back in the drawer at their place first: put by for their food too, on its way to them; not gone out of their hands.
    // One there'd hardly be time to read before the spell's over isn't taken out)
    const mb = menuBack.current, menuOn = MENU_HANDS.get(id), menuBy = menuPutsBy(menuOn)
    if (mb.spell !== spellNow || idleNow !== 'menu') { mb.spell = spellNow; mb.at = -1; mb.off = false }
    if (idleNow === 'menu' && !mb.off) {
      if (menuOn && menuBy === 'away' && mb.at < 0 && (HANDS_DUE.has(id) || eating)) mb.at = t - Math.max(0, menuOn.back)
      if (mb.at >= 0 ? t - mb.at >= READ_AWAY_S.menu : !menuOn && spellS * (spellNow + 1) - (t + id * 9) < READ_OUT_S.menu + READ_AWAY_S.menu + 1.5) mb.off = true
    }
    const putsBack = mb.at >= 0 && !mb.off
    const handsFor = handsWanted(id, motionPlays.current, nowMs) || (HANDS_DUE.has(id) && !putsBack && menuBy !== 'first') || (A.on && (A.s.mood === 'joy' || A.s.mood === 'anger' || A.s.mood === 'sorrow'))
    // (item 1864: stood with a briefcase or a shopping bag in that hand, nothing else in it: the phone came out in the hand the case hung from)
    // (item 1951: over by the wall for a call, straight out with it; their case is by their stool)
    const calls = !!ringing?.there
    const handsIdle = (!walking || (settled && stoodFor.current > (calls ? STAND_CALL_S : STAND_PHONE_S) && !held)) && !(spec.briefcase && (walking || ground) && !calls)
    // (item 1966: nor with it in the drawer at their place, or on its way in)
    const stowed = PHONES_AWAY.has(id)
    const showPhone = handsIdle && !eating && !talk && !poseNow && (!gazing || calls) && !soupNow && !praying && !handsFor && idleNow === 'phone' && !stowed
    const showRead = !!reading && handsIdle && (!eating || putsBack || menuBy === 'first') && !talk && !poseNow && !gazing && !soupNow && !praying && !handsFor && (idleNow === 'read' || (idleNow === 'menu' && !mb.off))
    // (how tall they stand, for the dust a running child kicks up (DustPuffs' footDust: a grown-up customer never does, and it's never
    // asked of them): a child's measured once for each shape, its copies sharing it (item 374: every customer's skinned mesh was posed vertex
    // by vertex for it as they came in, three's bone sums for each vertex garbage, the most the shop made after the door's sound)
    const kid = CHILDREN.has(spec.kind)
    if (kid && !tall.current) {
      const key = fig.mesh?.geometry?.attributes.position, sc = fig.root.getWorldScale(TALL_SCALE).y, known = key ? TALL_OF.get(key) : undefined
      if (known !== undefined) tall.current = known * sc
      // (their body's own shape at rest (item 596: the scene's box round them took the skinned mesh's own, stale from its first pose, a staff
      // figure's 2.9 to 4.4 for a body 1.8 tall))
      else if (fig.mesh?.geometry) {
        const geo = fig.mesh.geometry
        if (!geo.boundingBox) geo.computeBoundingBox()
        tall.current = (geo.boundingBox!.max.y - geo.boundingBox!.min.y) * sc
        if (key && sc > 0) TALL_OF.set(key, tall.current / sc)
      }
    }
    // (on the character viewer's turntable (`ground`) off its own floor (item 1963), in its own little canvas: the room's puffs are the room's)
    // (their waddle: a step each half turn, their body down on the next foot as each begins)
    // (item 1929: quicker as they run in out of the rain)
    const wetNow = gear?.() ?? null
    if (going && (wetNow?.cover ?? 0) > 0.5) dashFeet.current += dt * DASH_FEET
    const ph = t * 9 + id + dashFeet.current
    if ((tall.current || !kid) && going && (!ground || tread)) footDust(steps.current, v3, walk, tall.current, dt, kid ? 'kid' : 'guest', Math.floor(ph / Math.PI), faded.current, tread?.dust)
    // (the food's come: their eyes shut happy a moment; item 1827: a cheer at it, below, where they'd only hopped; none as they sit down again to a dish
    // they'd left for the fridge or the toilet (`back`), nor the hop)
    if (eating !== served.current.was) { served.current.was = eating; if (eating && !walking) { served.current.at = t; served.current.back = !!away?.(); if (!served.current.back) fedAt.current = nowMs; fig.root.userData.served = (fig.root.userData.served ?? 0) + 1 } }
    const since = t - served.current.at
    // (item 1707: a clap of thunder right overhead: most jump at it, each a moment after it's heard (their own start); a few don't)
    if (THUNDER_JOLT.n !== joltSeen.current) {
      joltSeen.current = THUNDER_JOLT.n
      if (hash(id, 47) < JOLT_SHARE && nowMs < THUNDER_JOLT.at + 500) startleAt.current = THUNDER_JOLT.at + JOLT_REACT[0] + hash(id + THUNDER_JOLT.n * 17, 48) * (JOLT_REACT[1] - JOLT_REACT[0])
    }
    // (item 1827: what's come over them just now acted out (game/staff/moodCues' guestCue), with as much of them as what they're at leaves free:
    // their food put down before them, cross with the wait now and then, how they've taken it all as it comes over them, a fright; let go of as
    // their hands go together for their food. How they're drawn alone: nothing waits for it)
    // (item 1827: how well they've eaten, seen by the owner too)
    if (mood !== taken.current.mood) { taken.current.mood = mood; taken.current.at = nowMs; if (mood === 'joy' && !ground && !acting) LIKED.at = nowMs }
    {
      const news = nowMs - taken.current.at < MOOD_NEWS, cross = fume?.() ?? 0, jolt = nowMs - startleAt.current
      CUE_IN.jolted = jolt >= 0 && jolt < JOLT_NEWS
      CUE_IN.crash = crashNear(v3.x, v3.z, nowMs)
      CUE_IN.vermin = nowMs - (PEST_SEEN.get(id) ?? -1e9) < PEST_NEWS
      CUE_IN.fed = nowMs - fedAt.current < FED_NEWS && gk < 0
      CUE_IN.mood = news ? mood : null
      CUE_IN.leaving = news && walking && mood === 'mad'
      CUE_IN.wept = nowMs / 1000 - (A.s.last.sorrow ?? -1e9)
      CUE_IN.cheered = nowMs / 1000 - (A.s.last.joy ?? -1e9)
      CUE_IN.fume = cross
      // (at their place: not shut in the toilet, nor at the fridge)
      CUE_IN.fuming = !eating && !walking && !away?.() && fuming(fumes.current, id, nowMs / 1000, cross, dt > 0)
      guestCue(CUE_IN, CUE)
      // (item 1828: the motion editor's own acting on its stage)
      if (acting) CUE.mood = null
      if (ground && !faceOnly) { pressed(A, mood, nowMs / 1000); ON_STAND.c = guestFaceStrip(spec.face, spec.faceLook) }
      const fr = motionFree.current, busyNow = (soupK >= 0 && soupK < 1) || !!poseNow || (reachOut?.() ?? 0) > 0 || hold.beat !== 'rest' || handEats.current, at = !walking && !ground
      ACT_ROOM.head = poseNow ? 0.4 : 1
      ACT_ROOM.dip = busyNow ? HELD_DIP : 1
      ACT_ROOM.body = busyNow ? 0.35 : walking ? 0.7 : 1
      ACT_ROOM.up = busyNow ? 0 : at ? 0.5 : ACT_ROOM.body
      ACT_ROOM.spin = busyNow ? 0 : at ? TO_SIGHT.seat : settled ? TO_SIGHT.stand : 0
      ACT_ROOM.l = fr.right && hold.beat === 'rest' && !handEats.current && mx.right.keep > 0.9 ? 1 : 0
      ACT_ROOM.r = fr.left && hold.beat === 'rest' && !handEats.current && mx.left.keep > 0.9 ? 1 : 0
      ACT_ROOM.wide = ground ? 1 : walking ? (settled ? WIDE_BAR : WIDE_WALK) : seat === SEAT ? WIDE_BAR : WIDE_BENCH
      // (on the bench their heads all but touch and the wall's right behind them: neither over to a side nor back)
      ACT_ROOM.near = at && seat !== SEAT ? 0 : 1
    }
    if (!ground) sight(A, fig.root, camera)
    // (by the frame's own step, not the shop's clock (`dt`): the character viewer gives them none, and they'd stand there unmoved by what's pressed; none
    // of it while the shop stands still)
    const showing = faceOnly ? tinted(A, CUE.mood, CUE.size) : actOut(A, id, CUE.mood, ACT_ROOM, nowMs / 1000, ground || dt > 0 ? delta : 0, CUE.size, CUE_IN.fed || ground ? 0 : undefined, CUE.news || ground, ground ? null : CUE.weight)
    if (gk >= 0 && A.s.mood === 'joy') endAct(A.s, nowMs / 1000)
    // (as many of the shop as may be at theirs already (game/staff/moodStage): the thunder's the small jump it was (item 1707), and a plate put down
    // before them a small hop: a crouch, up stretched tall, and down again squashed, half a second)
    if (A.kept && CUE_IN.jolted) { startleAt.current = -1e9; askMotion(id, 'jolt', nowMs, 900) }
    const yay = !showing && !served.current.back && since >= 0 && since < 0.55 ? since / 0.55 : -1
    const squash = sitBob + (yay < 0 ? 0 : yay < 0.15 ? -0.08 * Math.sin((yay / 0.15) * Math.PI) : yay < 0.8 ? 0.07 * Math.sin(((yay - 0.15) / 0.65) * Math.PI) : -0.05 * Math.sin(((yay - 0.8) / 0.2) * Math.PI))
    const hop = mood === 'joy' && !walking && !showing ? Math.max(0, Math.sin(t * 9 + id)) * 0.02 * Math.max(0, Math.sin(t * 0.7 + id * 2)) : 0
    // (a sip under way: the chopsticks put down meanwhile, the head tipped back a little as it's drunk)
    const sipK = !walking && sip ? sip() : -1
    // (or a mouthful of soup (soupK, above): the chopsticks put down, as for a sip; `sipping` covers both, as all that waits on it waits on
    // either)
    const souping = soupK >= 0 && soupK < 1 && !(sipK >= 0 && sipK < 1)
    // (item 1870: or at the shared soy or seven spice: the same hand, all that waits on a sip waiting on it too)
    const dashNow = !walking && !souping && !(sipK >= 0 && sipK < 1) ? dash?.() ?? null : null
    const sipping = (sipK >= 0 && sipK < 1) || souping || !!dashNow
    // (item 1868: how far through the time it's at their lips they are (below 0 on its way up, past 1 down again), whoever they are and whatever it is
    // (game/guests/gulp: a mouthful at a time); how much of the drinking's in their head and body just now)
    const gulper = GULPS_AS[spec.face], way: SipWay = souping ? 'bowl' : sipWay ?? (cup ? 'cup' : 'bottle')
    const lips = souping ? (soupK - 0.42) / 0.26 : sipping && !dashNow ? atLips(sipK) : pose === 'Gulp' && gulpK ? (gulpK() - 0.16) / 0.68 : -9
    const drinks = lips > -1 && lips < 2 ? THREE.MathUtils.smoothstep(lips, -0.6, 0) * (1 - THREE.MathUtils.smoothstep(lips, 1, 1.5)) : 0
    const gulpNow = gulpAt(lips, gulpsOf(gulper, way), GULP_NOW), gulpBig = GULPER[gulper].big
    // (item 1565: their chopsticks: taken up off the rest while there's food to eat and the right hand's for nothing else; laid back on it when
    // they've done, or before a sip or a mouthful of soup (game/guests/chopHold); with no place to take them from, in the hand at once. Their
    // hold told to the bar, which hides the rest's pair while it's up and holds a sip back till they're down)
    const pm = !walking && chops ? chops() : null
    if (walking) chopsDown(hold)
    // (a sip or the soup begun with them still out (the bar holds those back till they're down): down at once)
    else if (sipping && hold.beat !== 'rest') chopsDown(hold)
    // (item 1947: for a drink, the soy or getting up only between two mouthfuls, nothing in the tips; and down on their rest for what's eaten out of the hand)
    const mealNow = eating ? meal?.() : undefined, inHand = byHand(mealNow), ch = cheers.current
    // (at a cheer or a rage over it: their hands at that first, for a moment)
    if (!showing) ch.s = ch.shop = 0
    else if (eating && hold.beat === 'rest') { ch.s += delta; ch.shop += dt }
    const cheering = showing && hold.beat === 'rest' && actFirst(ch.s, ch.shop)
    if (walking) { /* (down already) */ }
    else if (sipping && hold.beat !== 'rest') { /* (and here) */ }
    else chopStep(hold, wantsChops({ eating: eating && !inHand && !work, sat: true, drinkDue: DRINK_DUE.has(id) && between(mealNow), sipping, praying: praying || cheering, wiping: pose === 'Wipe' }), pm ? dt : 99)
    if (chops && !walking) { if (CHOP_HOLDS.get(id) !== hold) CHOP_HOLDS.set(id, hold) }
    else if (CHOP_HOLDS.get(id) === hold) CHOP_HOLDS.delete(id)
    /** eating with them in hand; taking them up or laying them down */
    const eatNow = eating && !sipping && hold.beat === (inHand ? 'rest' : 'hold') && !(inHand && (cheering || !!work))
    // (item 1961: their homework: whatever else their hands are wanted for first; the pencil put down on the page meanwhile (guestbar/homework draws it there))
    const workNow = !!work && !sipping && !soupNow && !poseNow && !praying && !handsFor && hold.beat === 'rest'
    handEats.current = eatNow && inHand
    const chopMove = !!pm && (hold.beat === 'take' || hold.beat === 'put')
    // (item 625: where they are with their phone through this spell at it; item 1951: everybody's one table (game/people/phoneActs), and all that's seen of
    // it: where the phone is, what the finger's at, what the screen shows, how they take it)
    // (item 1951: a spell of it just begun, a call instead now and then: how far into it is theirs to say; something else come up in the middle of it (their food), it's cut short)
    if (showPhone && !ringing && phoneSince.current === null && !phoneOften && lineFree() && (forced ? GUEST_CALLS.ask === id : ringsAt(spec.kind, id, spellNow))) ringGuest(id, spec.kind, false, !walking && seat === SEAT)
    const gc = GUEST_CALLS.on.get(id)
    if (gc?.there) {
      if (showPhone) { gc.at = Math.min(gc.len, gc.at + dt); gc.seen = nowMs } else if (gc.at > 0) gc.cut = true
    }
    const phoneSeed = gc ? gc.seed : id * 131 + spellNow, span = (phoneSpan.current ??= newPhoneSpan())
    const pb = !showPhone ? null : gc ? callAt(gc.seed, gc.at, gc.len, gc.way, span) : phoneAt(phoneSeed, t + id * 9 - spellNow * spellS, spellS, phoneLikes, span)
    if (pb && gc) pb.who = gc.who
    if (!showPhone || gc) phoneSince.current = null
    else if (phoneSince.current === null) phoneSince.current = t
    if (pb && gc) { if (import.meta.env?.DEV) Object.assign(pb, (globalThis as { __phoneSpan?: Partial<PhoneSpan> }).__phoneSpan) } else if (pb) {
      const since = t - phoneSince.current!
      // (come to it part way through the spell (they've just sat down, or stopped talking): taken out of the pocket first all the same)
      if (since < PHONE_OUT_S) { if (pb.beat !== 'out' && pb.beat !== 'away') { pb.beat = 'out'; pb.k = since / PHONE_OUT_S; pb.n = -1; pb.len = PHONE_OUT_S } }
      // (the spell after at it too: kept out, a press and on to the next thing on it, not put away and taken straight out again)
      else if (pb.beat === 'away' && (atIt || forced ? nextAt : pastimeAt(spellNow + 1, reading)) === 'phone') { pb.beat = 'tap'; pb.len = PHONE_AWAY_S }
      else if (pb.beat === 'out') { pb.beat = 'read'; pb.k *= 0.5 }
      // (dev: held at a moment of it, to look at (window.__phoneSpan = { beat: 'type', k: 0.3, len: 3, app: 'chat' }))
      if (import.meta.env?.DEV) Object.assign(pb, (globalThis as { __phoneSpan?: Partial<PhoneSpan> }).__phoneSpan)
    }
    const pd = pb ? phoneFlows(phoneFlow.current ??= newPhoneFlow(), pb, phoneDoes(pb, phoneSeed, phoneSeen.current ??= newPhoneDoes()), dt) : null, pp = (phonePosed.current ??= newPhonePose())
    if (pd?.rings) phoneBuzz(fig.root, pb!.app === 'call')
    // (item 1332: and with what they read: where they are with it through this spell (game/guests/pastime's beats); a spell at it after one
    // at it goes on with it, not put away and taken out again; come to it part way through, taken out first all the same)
    const rb = showRead && reading ? readBeat(reading, id * 173 + spellNow, t + id * 9 - spellNow * spellS, spellS, readAt.current) : null
    if (!showRead) readSince.current = null
    else if (readSince.current === null) readSince.current = t
    if (rb && reading) {
      const fresh = readSince.current !== null && t - readSince.current < READ_OUT_S[reading]
      if (fresh && rb.beat !== 'out' && rb.beat !== 'away') { rb.beat = 'out'; rb.k = (t - readSince.current!) / READ_OUT_S[reading]; rb.n = -1; rb.len = READ_OUT_S[reading] }
      // (the spell before at it too: read on (from the right page), not taken out again; the spell after at it too: a page turned to go on
      // with, not put away)
      else if (!fresh && rb.beat === 'out' && (atIt || forced ? wasAt : pastimeAt(spellNow - 1, reading)) === idleNow) { rb.beat = 'read'; rb.k = 0; rb.n = -3 }
      else if (rb.beat === 'away' && (atIt || forced ? nextAt : pastimeAt(spellNow + 1, reading)) === idleNow) { rb.beat = 'turn'; rb.n = -2 }
      if (putsBack && reading === 'menu') { rb.beat = 'away'; rb.k = Math.min(1, (t - mb.at) / READ_AWAY_S.menu); rb.n = -2; rb.len = READ_AWAY_S.menu }
    }
    // (item 1332: what their hands are about, for the shop to hold back a mouthful of soup (both hands) or a sip (the right) till they're free)
    // (item 1951: on a call, both: no sip with it at the ear)
    const busy = gc ? 2 : work ? (work.h.at === 'on' && work.h.beat !== 'turn' ? 1 : 2) : handsBusy(rb ? rb.beat : null, pb ? pb.beat : null, readShown.current > 0 || phoneShown.current > 0)
    if (HANDS_BUSY.get(id) !== busy) HANDS_BUSY.set(id, busy)
    // (dev: the beat on the phone's part, for the probes to find one at it; and what they read and their beat at it)
    if (import.meta.env?.DEV && fig.phone) fig.phone.userData.beat = pb ? pb.beat : null
    // (items 1961, 1966: the menu out of the drawer at their place, or back into it: that out as far as their hand has it, one of the shop's twelve menus out of it meanwhile
    // (guestbar/passing))
    if (rb && reading === 'menu') {
      const at = rb.beat === 'out' ? menuHands('out', rb.k * READ_OUT_S.menu, RD_MH) : rb.beat === 'away' ? menuHands('away', rb.k * READ_AWAY_S.menu, RD_MH) : null
      let h = MENU_HANDS.get(id)
      if (!h) MENU_HANDS.set(id, (h = { out: 0, has: false, back: -1, taking: false }))
      h.out = at ? at.out : 0; h.has = at ? at.has : true; h.back = rb.beat === 'away' ? rb.k * READ_AWAY_S.menu : -1; h.taking = rb.beat === 'out'
    } else if (menuOn) MENU_HANDS.delete(id)
    if (import.meta.env?.DEV) { fig.root.userData.readThing = rb ? reading : null; fig.root.userData.readBeat = rb ? rb.beat : null; fig.root.userData.readK = rb ? rb.k : 0 }
    // (item 1336, dev: how far through a sip they are (-1 none), for the probes to find one under way)
    if (import.meta.env?.DEV) fig.root.userData.sipK = sipping && !souping && !dashNow ? sipK : -1
    // (item 1600: the bar's top in their frame, sat at it (else far under everything), for the phone held over it)
    const barNow = walking || ground || seat !== SEAT ? -9 : (BAR_TOP - (lifted.current ?? seat)) / (fit * spec.size)
    // (item 1600: the cheek on the hand (the chin pastime): sat, with nothing to eat, not talking or drinking, nor looking at someone, the hands
    // not wanted for anything else; let go of meanwhile, taken up again after)
    const chinNow = !walking && !ground && idleNow === 'chin' && !eating && !talk && !poseNow && !handsFor && !sipping && !gazing && !praying
    // (dev: what they're passing the time with as it's seen, for the counts of an evening's)
    if (import.meta.env?.DEV) fig.root.userData.pastime = gc?.there && showPhone ? 'call' : talk ? 'talk' : workNow ? 'homework' : showPhone ? 'phone' : showRead ? reading : chinNow ? 'chin' : idleNow === 'look' ? 'look' : 'busy'
    phoneLean.current += ((pb ? pp.lean : rb && reading ? (rb.beat === 'up' ? 0.01 : reading === 'menu' && RD_MH.back && (rb.beat === 'out' || rb.beat === 'away') ? -BACK : reading !== 'cards' && (rb.beat === 'turn' || rb.beat === 'out' || rb.beat === 'away') ? -0.01 : RD_LEAN[reading]) : chinNow ? CHEEK_LEAN : 0) - phoneLean.current) * follow(dt, 5)
    const b = fig.body
    // (item 1356: up on their toes for a reach over the till's counter (TILL_RISE))
    tillRise.current += (tillRiseWant.current - tillRise.current) * follow(dt, 6)
    // (item 1991: jumping for a drink on a shelf over their reach)
    const jump = gear?.()?.fetch
    b.position.y = walk * Math.abs(Math.sin(ph)) * 0.035 + hop + (jump?.on ? jump.rise : 0) + (pd ? 0.011 * Math.abs(pd.shake) : 0)
      + TILL_RISE * tillRise.current + mx.rise
    // (item 1951: stood on a call, a step to one side and back as they talk, as the crew take it (./crewPhone))
    const paces = pd && walking && settled ? pd : null
    b.position.x = paces ? PHONE_STEP * paces.pace : 0
    if (paces) b.position.y += 0.022 * paces.step
    // (item 1134: stood, their weight from one foot to the other now and then)
    b.rotation.z = walk * Math.sin(ph) * 0.07 + (sk > 0.01 ? weightOn(t, id) * WEIGHT_SWAY * sk : 0) + (pd ? 0.014 * pd.shake : 0) + (paces ? 0.02 * paces.pace : 0)
    // (leaning in to reach their plate, if it's further than the arm goes (below); item 1565: and in for their chopsticks on the rest as they
    // take them up or lay them down, done eating or not (laid down when they'd done, they'd not leaned at all), and quicker: in over them by
    // the time the hand's there)
    eatLean.current += (((eating || chopMove || dashNow || workNow) && !walking ? leanWant.current : 0) - eatLean.current) * follow(dt, chopMove ? 9 : 4)
    // (item 1134: and a little bow of thanks, when asked (a takeaway's bag in hand): down, a beat, up)
    const thanks = thanksLean(bow?.() ?? 0)
    // (item 2026: and all of them in a sip or a mouthful, by the drink's own clock and the mouthful's (data/motions' sip, bite))
    const alone = ownBite(id, t, hash, OWN_BITE)
    if (!acting && sipK >= 0 && sipK < 1) addClip(mx, 'sip', sipK, weightAt(CLIPS.sip, sipK))
    else if (!acting && eatNow && !walking) { const k = mealNow ? mealNow.k : alone.q; addClip(mx, 'bite', k, weightAt(CLIPS.bite, k)) }
    b.rotation.x = walk * 0.08 + eatLean.current + phoneLean.current + thanks + (stoop?.() ?? 0) + (wetNow?.eave ? eaveStoop(wetNow.eave) : 0) + mx.lean - SIP_LEAN * gulpBig * drinks * (0.4 + 0.6 * gulpNow.tip)
    stance.tilt = b.rotation.x
    // (talking to the one they came with: turned toward them)
    // (item 1526: further round while a word's said between them)
    // (item 1800: a long look at the TV, their mouth and hands at nothing else (a sip, the food, a wipe of the mouth: down to it, and up again
    // after): the head first, and what a neck won't do round on the seat a beat after it)
    const lookMs = gazing && gazeNow!.turn !== undefined && !walking && !eating && !chopMove && !poseNow && !praying && !sipping ? performance.now() - (gazeNow!.from ?? 0) : -1
    let round = 0
    if (lookMs >= TURN_AFTER_MS) {
      const to = Math.atan2(gazeNow!.x - v3.x, gazeNow!.z - v3.z) - facing, off = Math.atan2(Math.sin(to), Math.cos(to))
      round = Math.sign(off) * Math.min(gazeNow!.turn ?? 0, Math.max(0, Math.abs(off) - NECK_EASY))
    }
    if (import.meta.env?.DEV) fig.root.userData.lookMs = lookMs
    const turn = (lookMs >= 0 ? round : !walking && talk && !eating ? talk * (saying || hearing ? 0.55 : 0.35) : 0) + mx.turn
    // (item 1929: shaking the rain off, twisted to and fro, on top of whichever way they're turned)
    b.rotation.y -= shook.current + twisted.current
    b.rotation.y += (turn - b.rotation.y) * (acting ? 1 : follow(dt, lookMs >= 0 ? 3 : 4))
    shook.current = SHAKE_TURN * (wetNow?.twist ?? 0) + STRIDE_TURN * walk * Math.sin(ph)
    // (item 1953: paying, their right shoulder forward after their hand as it goes out to the tray)
    twisted.current = reachEasy?.() ? PAY_TWIST * Math.min(1, reachOut?.() ?? 0) : 0
    b.rotation.y += shook.current + twisted.current
    b.scale.y = 1 + (walking ? sk * STAND_BREATH : 0.008) * Math.sin(t * 1.7 + id) + squash + TILL_STRETCH * tillRise.current
    b.scale.x = b.scale.z = 1 - squash * 0.5
    if (jump?.on && jump.tall !== 1) { b.scale.y += jump.tall - 1; b.scale.x -= (jump.tall - 1) * 0.5; b.scale.z -= (jump.tall - 1) * 0.5 }
    const low = STRIDE_SQUASH * walk * Math.abs(Math.cos(ph))
    b.scale.y -= low; b.scale.x += low * 0.5; b.scale.z += low * 0.5
    // (item 1827: and what they're acting out, over all that)
    if (showing) { layBody(A.p, b, FOLK_TALL); laid.on = true; laid.turn = A.p.turn; laid.l.set(0, 0, 0); laid.r.set(0, 0, 0) } else upright(b)
    // (a bite's beats (item 242): the hand out from where it rests to the food, the tips down into it and up with a bite, up to the mouth (the
    // head coming up to meet it), the bite, back down to rest over the plate, and chewing there a while. It was the hand put at the plate or
    // at the mouth by turns, 1.4 s round, all evening: pecking, the chewing face only while the hand was up)
    // (item 1947: by the mouthful's own clock, which has what's on the plate less as well (game/guests/meal, eatBeat): with none known, their
    // own pace, 2 to 2.8 s a bite, every third or fourth a longer chew)
    // (item 1565: only with their chopsticks in hand)
    if (!mealNow) { OWN_MEAL.of = 'side'; OWN_MEAL.k = alone.q }
    const eb = eatBeat(mealNow ?? OWN_MEAL, EAT)
    // (item 1933: what's in their mouth (game/guests/chew): bitten off as it comes to their lips, chewed three or four times and swallowed, on by itself
    // after their chopsticks are down; heard as their teeth meet. The jaw went five and a half times a second, by itself, from when the hand was up
    // till the next bite was reached for)
    const mouth = mouthful.current
    lipsAt(mouth, !eatNow ? '' : mealNow ? 'meal' : 'own', mealNow ? mealNow.bit : alone.n + (alone.q >= OWN_MOUTH ? 1 : 0), feel ?? TENDER)
    const beat = munch(mouth, Math.min(0.5, Math.max(0, t - mouthT.current)))
    mouthT.current = t
    if (beat && fig.head) chew?.(beat, mouth.feel, fig.head)
    const jawNow = jawAt(mouth, JAW_NOW), chewing = jawNow.chewing
    // (their eyes shut over the bite, open again as they chew on; one in four (or the food just come) all the way through it: shut the whole while, they ate asleep)
    const savour = chewing && (chewFace(mouth, false) === 'good' || mood === 'joy' || hash(id * 3 + mouth.n, 31) > 0.75)
    // (the chewing face's two halves by turns (item 368: it was the chewing face and their idle one): pressed shut, and between)
    const jaw = jawNow.shut > 0.5
    // (item 1961: their homework: where their hands, their pencil and their head are at it (scene/people/homeworkPose))
    let wp: WorkPose | null = null
    if (workNow && work && fig.head && neckAt) {
      fig.body.updateWorldMatrix(true, false)
      EAT_LIPS.copy(SIP_LIPS)
      fig.head.updateMatrix(); EAT_LIPS.sub(neckAt).applyMatrix4(fig.head.matrix)
      wp = workPose(work, fig.body, t, id, EAT_LIPS, WORK_L.copy(REST.L), WORK_R.copy(REST.R))
    }
    if (work) work.held = !!wp && wp.pencil
    // (the head: looking about by beats while they sit, down at the phone or the plate, nodding as they talk)
    if (fig.head) {
      let yaw = 0, pitch = 0, roll = 0
      // (item 1963: straight ahead on the motion editor's stage: left turned to whatever they were glancing at as it was opened)
      if (calm && !acting) {
        const beat = 2.5 + 4 * hash(id, 11)
        const n = Math.floor((t + id * 3.1) / beat)
        yaw = (hash(id * 7 + n, 1) - 0.5) * 0.9
        pitch = (hash(id * 7 + n, 2) - 0.6) * 0.3
        if (eating && !work) { pitch = -0.28 + (hash(id * 7 + n, 3) > 0.7 ? 0.3 : 0); yaw *= 0.3 }
        else if (wp) { yaw = wp.yaw; pitch = wp.pitch; roll = wp.roll }
        else if (pb && pd) {
          // (item 625: down at it, the eyes going over it (a small turn now and then); up from it a while, looking about; item 1600: as far down as it takes to see
          // the screen where it's held just now; item 1951: down with it as it's taken out and put away, a nod to what's on it or what's said, over to it at the ear)
          const down = bowTo(pp.screen, NECK, PH_EYE)
          pitch = 0.02 * (1 - pd.bow) - down * pd.bow - 0.3 * pd.nod
          yaw = yaw * 0.8 * (1 - Math.min(1, pd.bow)) + (hash(id * 13 + Math.floor(t * 1.7), 4) - 0.5) * 0.08 * Math.min(1, pd.bow)
          roll = -0.07 * pd.ear
        } else if (rb && reading) {
          // (item 1332: down at what they read; the eyes down each column and across the page from the right (written down the page) to the
          // left, a turned page followed over; up from it a while (from the word cards, recalling the word: a little up); taking it out and
          // putting it away, the head going down with it and up again)
          const base = RD_PITCH[reading]
          // (a book's or a newspaper's half opened or shut, a page turned, swings up toward the face over the spine: the head up out of its
          // way meanwhile (the probe had a newspaper's page 6 mm into the face, a book's 2 cm from it), watching it go over)
          if (rb.beat === 'up') { pitch = reading === 'cards' ? 0.1 : 0.02; yaw *= reading === 'cards' ? 0.3 : 0.8 }
          // (item 1961: down at the drawer by their right as the menu comes out of it or goes back; down its page after their finger)
          else if (reading === 'menu' && (rb.beat === 'out' || rb.beat === 'away')) {
            const d = RD_MH.down, s = rb.beat === 'out' ? phSm((rb.k * READ_OUT_S.menu - 1.05) / 0.45) : 1 - phSm((rb.k * READ_AWAY_S.menu - 0.4) / 0.3)
            pitch = base * s - 0.55 * d; yaw = -0.45 * d
          } else if (rb.beat === 'point') { pitch = base - 0.02 - 0.05 * phSm(rb.k); yaw = 0.1 - 0.16 * phSm(rb.k) }
          else if (reading === 'cards' && (rb.beat === 'out' || rb.beat === 'away')) { pitch = base * (rb.beat === 'out' ? phSm((rb.k - 0.4) / 0.6) : 1 - phSm(rb.k / 0.6)); yaw *= 0.3 }
          else if (rb.beat === 'out') { pitch = 0.04 + (base - 0.04) * phSm((rb.k - 0.8) / 0.2); yaw *= 0.3 }
          else if (rb.beat === 'away') { pitch = 0.04; yaw *= 0.3 }
          else if (reading === 'cards') { pitch = base; yaw = (hash(id * 13 + Math.floor(t * 0.9), 4) - 0.5) * 0.06 }
          else if (rb.beat === 'turn') {
            const lift = phSm((rb.k - 0.08) / 0.15) * (1 - phSm((rb.k - 0.72) / 0.2))
            pitch = base + 0.04 + (0.02 - base - 0.04) * lift
            yaw = 0.09 - 0.18 * phSm((rb.k - 0.2) / 0.6)
          }
          else { const col = ((t + id) % 1.4) / 1.4; pitch = base + 0.025 - 0.05 * col; yaw = (reading === 'paper' ? 0.12 : 0.09) * (2 * rb.k - 1) }
        }
        // (eating: down at the food as they pick it up, up a little to meet it as it comes, level while they chew, a look about now and then)
        if (eatNow) {
          pitch = -0.32 * eb.look + (chewing && hash(id * 7 + n, 3) > 0.7 ? 0.14 : 0)
        }
        // (item 1565: down at their place as they take their chopsticks up off the rest or lay them back on it)
        else if (chopMove) { pitch = -0.34; yaw *= 0.25 }
        // (item 1600: tipped over onto the hand at the cheek, level, looking about only a little (the hand goes with it))
        if (chinNow) { yaw *= 0.25; pitch = CHEEK_PITCH; roll = CHEEK_ROLL }
        // (item 1526: turned further to them as a word's said between them; listening, a nod now and then; talking, the head going with it.
        // Eating, a look round at them only)
        if (talk && !eating) {
          yaw = talk * (saying || hearing ? 0.4 : 0.25)
          pitch = hearing ? 0.04 - 0.08 * Math.max(0, Math.sin(t * 3.4 + id)) ** 3 : 0.05 + Math.sin(t * 7 + id) * 0.05 * (saying || turnTalk ? 1 : 0)
        } else if (talk && (saying || hearing)) yaw = talk * 0.3
        // (item 1868: facing what they drink, from as it's taken up; how far back with it, SIP_BACK, below)
        if ((sipping && !souping && sipK > 0.12 && sipK < 0.74) || (souping && soupK > 0.3 && soupK < 0.72)) { yaw = 0; pitch = 0 }
        // (item 1870: at what the hand's going to, then at what they're pouring it on)
        if (dashNow) {
          DASH_AT.copy(dashNow.look)
          fig.body.worldToLocal(DASH_AT)
          yaw = Math.min(0.75, Math.max(-0.75, Math.atan2(DASH_AT.x, DASH_AT.z))) * 0.8
          // (item 1979: up at who it's for as they say it's theirs, and down with their bow)
          pitch = -0.3 - BACK * (dashNow.back ?? 0) + (dashNow.both ? 0.42 * dashNow.both.face - 0.3 * dashNow.both.bow : 0)
        }
        if (pose === 'Wipe' && wipeT >= 0 && wipeT < WIPE_REACH_MS) { yaw *= 0.2; pitch = -0.42 }
        // (item 1565: and down at their plate as they put the tissue down by it)
        else if (poseNow === 'Wipe' && wipeT >= WIPE_REACH_MS + WIPE_MOUTH_F) { yaw *= 0.3; pitch = -0.3 }
        // (looking at a thing in the room as they speak of it (item 348, GAZE): their head turned to it as far as a neck goes, a little up)
        // (item 1800: or up at the TV a good while, unless their hands or their mouth are at something (lookMs, above))
        const gz = GAZE.get(id)
        if (gz && gz.until > performance.now() && !eating && (gz.turn === undefined || lookMs >= 0)) {
          yaw = gazeYaw(fig, gz)
          // (item 1781: or up or down to its height, if it's given (the menu board's page at the door, read))
          pitch = gazePitch(fig, gz)
          // (item 1800: a good while at it (the TV), the head going a little over what's on it, not held like a statue's)
          if (gz.turn !== undefined) { pitch += 0.018 * Math.sin(t * 0.83 + id); yaw += 0.03 * Math.sin(t * 0.57 + id * 1.7) }
          // (item 1133: and a little nod of thanks half way through, if it's someone setting their food down before them)
          if (gz.nod && gz.from !== undefined && gz.until > gz.from) {
            const k = (performance.now() - gz.from) / (gz.until - gz.from)
            if (k > 0.4 && k < 0.75) pitch -= Math.sin(((k - 0.4) / 0.35) * Math.PI) * 0.3
          }
        }
      } else if (walking) {
        // (item 1781: on their way, a look asked of them as they go (`walk`: the menu board at the door as they come in past it, or walk over
        // to read it); ahead of them otherwise, as ever)
        const gz = GAZE.get(id)
        if (gz?.walk && gz.until > performance.now()) { yaw = gazeYaw(fig, gz); pitch = gazePitch(fig, gz) }
      }
      // (item 1332: quickly up out of the way of a page coming up toward the face)
      const ease = acting ? 1 : 1 - Math.exp(-dt * (drinks > 0 || (sipping && !souping && sipK > 0.12 && sipK < 0.42) ? 8 : rb && reading !== 'cards' && (rb.beat === 'turn' || rb.beat === 'out' || rb.beat === 'away') ? 7 : 3))
      look.current.yaw += (yaw - look.current.yaw) * ease
      look.current.pitch += (pitch - look.current.pitch) * ease
      // (item 1600: and tipped over to a side, onto the hand at the cheek, as slowly)
      look.current.roll += (roll - look.current.roll) * ease
      // (item 1356: and a nod with their thanks at the till, the head alone (`nod`))
      const nk = nod?.() ?? 0
      // (item 1529: and the actions' (their head down over their hands together, a nod, a yawn's head back), over the look as it's eased:
      // eased with it, a nod's quick down and up was smoothed away)
      // (item 1868: back with what they drink, further each mouthful, a little nod as each goes down; the cheeks out with it)
      const tipped = drinks * (SIP_BACK[way][0] + (SIP_BACK[way][1] - SIP_BACK[way][0]) * gulpNow.tip - SIP_NOD * gulpBig * gulpNow.down), puff = SIP_PUFF * gulpBig * gulpNow.puff + (chewing ? CHEW_CHEEK * (jawNow.shut - 0.5) : 0)
      fig.head.scale.set(1 + puff, 1 - puff * 0.5, 1 + puff * 0.4)
      // (item 1933: a little down with each chew, and as it's swallowed: over the look as it's eased, or it was smoothed away)
      fig.head.rotation.set(-look.current.pitch - mx.pitch - tipped + CHEW_NOD * jawNow.dip + (nk > 0 && nk < 1 ? Math.sin(Math.PI * nk) * NOD_PITCH : 0), look.current.yaw + mx.yaw - SHAKE_HEAD * shook.current - twisted.current, look.current.roll + 0.3 * shook.current, 'YXZ')
      // (item 1800: looking up at it on the bench, their heads as near as their shoulders: tipped back about the head's own middle, not over the
      // neck onto the one beside them)
      const tuckTo = lookMs >= 0 && seat !== SEAT ? 1 : 0, tucked = tuckTo || tuck.current > 0
      if (neckAt && tucked) {
        tuck.current = tuckTo || tuck.current > 1e-3 ? tuck.current + (tuckTo - tuck.current) * ease : 0
        const up = Math.max(0, look.current.pitch), s = NECK_TO_MID * Math.sin(up) * tuck.current
        fig.head.position.set(neckAt.x + s * Math.sin(look.current.yaw), neckAt.y + NECK_TO_MID * (1 - Math.cos(up)) * tuck.current, neckAt.z + s * Math.cos(look.current.yaw))
      }
      // (item 1827: and over all of that, what they're acting out; back at its place the frame after)
      if (neckAt && (showing || laid.head)) {
        if (!tucked) fig.head.position.copy(neckAt)
        if (showing) layHead(A.p, fig.head, neckAt.y, 1 - A.round)
        laid.head = showing
      }
    }
    // (item 1134: the hat and the pack put on the head's part and the body's the first frame they're at rest (the head straight, not a step
    // taken, not breathing in yet: as they're drawn in the figure's frame), to go with them from then on)
    {
      const rest = walk < 0.01 && sk < 0.01 && Math.abs(look.current.yaw) + Math.abs(look.current.pitch) + Math.abs(look.current.roll) < 1e-3 && !sitMove.current && !showing
      if (rest && hatRef.current && fig.head && hatRef.current.parent !== fig.head) fig.head.attach(hatRef.current)
      if (rest && packRef.current && packRef.current.parent !== b) b.attach(packRef.current)
    }
    // (the hands: swinging as they walk; at the table, the left on the bar and the chopsticks from the plate to the mouth in the right; the phone
    // up in the left; the chin on the left hand; reaching into the fridge; a drink held in the right)
    // (item 623, part three: their rain things this frame, if any)
    const ga = gear?.() ?? null
    const L = fig.handL, Rh = fig.handR
    // (their food, in the body's frame)
    // (item 1947: the very piece they're after, as whoever draws it says (tips); gone over to the next as the hand goes, not in a frame)
    const tips = tipsNow.current ??= fig.chop && fig.handL ? newTips(fig.chop, fig.handL) : null
    if (tips) {
      if (meal && !walking) { if (TIPS.get(id) !== tips) TIPS.set(id, tips) } else if (TIPS.get(id) === tips) dropTips(id, tips)
      tips.talking = saying || cheering
      tips.eats = eatNow && phoneShown.current < 0.1 && readShown.current < 0.1
    }
    // (their rice's in the bowl in their other hand, once it's up there)
    // (taken up while they eat with it, put down with their chopsticks and once it's empty)
    const rice = riceHeld.current, riceWant = !!tips?.bowl && eatNow && !inHand && !!mealNow && (mealNow.rice > CRUMBS || mealNow.of === 'rice')
    if (rice.key && (rice.key !== tips?.bowl || walking)) { BOWL_LIFT.delete(rice.key); rice.key = ''; rice.k = 0 }
    if (riceWant || rice.k > 0) {
      rice.key = tips!.bowl
      rice.k = Math.min(1, Math.max(0, rice.k + (riceWant ? dt : -dt) / RICE_UP_S))
    }
    if (tips) tips.up = rice.k >= 1
    const riceUp = !!mealNow && rice.k > RICE_REACH_K && BOWL_LIFT.has(rice.key) && (mealNow.of ?? nextOf(mealNow)) === 'rice'
    const onto = !eating || walking || sipping ? null : riceUp ? RICE_AT.copy(rice.top) : tips?.ok ? tips.food : plate?.() ?? null
    if (!onto) foodSeen.current = false
    else if (!foodSeen.current || foodAt.distanceTo(onto) > 1.5) { foodAt.copy(onto); foodSeen.current = true }
    else foodAt.lerp(onto, follow(dt, riceUp ? 30 : 15))
    const where = onto ? foodAt : null
    if (import.meta.env?.DEV) fig.root.userData.reach = where ? where.clone() : null
    const reach = where ? fig.body.worldToLocal(REACH.copy(where)) : null
    if (L && Rh) {
      const swing = walk * Math.sin(ph) * 0.08
      const lp = HAND_AIM.L.copy(REST.L), rp = HAND_AIM.R.copy(REST.R)
      // (item 1600: and the left hand's turn about its own up (its y), for the palm on the cheek)
      let lr = 0, rr = 0, rollL = 0, rollR = 0, yawR = 0, yawL = 0
      // (item 1946: an arm pulling a case behind them, or holding flowers up, hardly swings)
      const swingR = spec.hold?.still ? swing * 0.15 : swing
      if (walking) { lp.z += swing; rp.z -= swingR; lp.y += Math.max(0, swing) * SWING_UP; rp.y += Math.max(0, -swingR) * SWING_UP }
      // (item 1431: up a little over the door's steps, the one with a briefcase well up: held at their side as ever, it went 0.07 into the step ahead)
      if (walking) { lp.y += HAND_OVER * stance.up; rp.y += (spec.tote ? TOTE_OVER : spec.briefcase ? CASE_OVER : HAND_OVER) * stance.up }
      // (at the food: put out from the shoulder toward it, so the tips come down in it, as far as the arm goes; past that they lean in, while
      // the hand's out there; and resting over it between bites. Item 1565: worked out while there's food before them, for the bites and for
      // the chopsticks' way up to it from their rest)
      if (eating && !sipping) {
        BITE_FOOD.copy(BITE_FRONT)
        leanWant.current = 0
        if (reach) {
          REACH_U.copy(SHOULDER_R).sub(reach).normalize()
          // (down into the bowl before their chest, not in level)
          if (riceUp) { REACH_U.y += 0.6; REACH_U.normalize() }
          BITE_FOOD.copy(reach).addScaledVector(REACH_U, inHand ? FINGERS_IN : TIP_IN)
          const d = BITE_FOOD.distanceTo(SHOULDER_R)
          if (eatNow && eb.down > 0 && eb.up < 0.3) leanWant.current = Math.min(LEAN_MAX, Math.max(0, (d - ARM) * 1.2))
          if (d > ARM_MOST) BITE_FOOD.sub(SHOULDER_R).setLength(ARM_MOST).add(SHOULDER_R)
        }
        BITE_REST.copy(BITE_FOOD).lerp(BITE_MOUTH, 0.3).add(BITE_UP)
      }
      if (eatNow) {
        // (the right hand, the chopsticks in it, through a bite's beats (above): the food on their plate, by the mouth, resting between; the
        // left resting on the bar's edge)
        // (item 1947: the tips, or what's bitten past them, come to the very lips, wherever the head has them; the same of what's in the hand
        // itself. The way up a little out before them, not up their front)
        EAT_LIPS.copy(SIP_LIPS)
        if (fig.head && neckAt) { fig.head.updateMatrix(); EAT_LIPS.sub(neckAt).applyMatrix4(fig.head.matrix) }
        const past = biteAt.current += ((tips?.past ?? 0) - biteAt.current) * follow(dt, 16)
        if (inHand && tips) EAT_TOP.copy(EAT_LIPS).sub(tips.lip)
        else EAT_TOP.copy(EAT_LIPS).addScaledVector(TO_LIPS, -(TIP_Y + past))
        lp.copy(BITE_REST).lerp(BITE_FOOD, eb.down)
        lp.y -= 0.022 * eb.dip
        lp.lerp(EAT_TOP, eb.up)
        lp.z += 0.035 * Math.sin(Math.PI * eb.up)
        if (eb.up === 0 && eb.down === 0) lp.y += Math.sin(t * 11 + id) * 0.003
        EAT_AIM.copy(reach ?? CHOP_PLATE).lerp(EAT_LIPS, eb.up)
        lr = inHand ? -0.25 : -0.7 - 0.6 * eb.up
        onEdge(rp, barNow)
        rr = -0.3
      } else if (wp) {
        // (item 1961: the pencil in the right hand, the left on the page; leant in over it as far as it takes, their arms no longer than they are)
        lp.copy(WORK_L); rp.copy(WORK_R)
        leanWant.current = Math.min(LEAN_WORK, Math.max(0, (Math.max(lp.distanceTo(SHOULDER_R), rp.distanceTo(SHOULDER_L)) - ARM) * 1.3))
        clampReach(lp, SHOULDER_R, ARM_WORK); clampReach(rp, SHOULDER_L, ARM_WORK)
        lr = wp.rightTurn; rr = wp.leftTurn
      } else if (pb) {
        // (item 625: the phone in the left hand before the chest, the right at its screen, through the beat; item 1951: as everybody's is (./phoneHold), held up over
        // the bar's top and out over a camera on their chest)
        PH_NEAR.off = chestCam ? CAM_PHONE : spec.face === 'elder' ? PH_FAR_SIGHTED : undefined
        PH_NEAR.over = overLean(PH_REACH, barNow, b.rotation.x)
        PH_NEAR.head = fig.head?.quaternion
        phonePose('folk', walking || ground ? 'stand' : 'sit', pd!, PH_NEAR, pp)
        lp.copy(pp.tap)
        rp.copy(pp.hold)
      } else if (rb && reading) {
        // (item 1332: what they read in the left hand, the right holding its other side, turning a page, flicking a card)
        const rd = readPose(rb, reading, t, id, lp, rp, walking || ground || seat !== SEAT ? -9 : (BAR_TOP - (lifted.current ?? seat)) / (fit * spec.size), chestCam, 1 / (1.3 * fit * spec.size), fig.body.rotation.x)
        lr = rd.lr
        rr = rd.rr
      } else if (chinNow) {
        // (item 1600: the left hand at the cheek, its palm on it, going with the head as it looks about; 頬杖)
        cheekPose(rp, look.current.yaw)
        rr = CHEEK_TURN.x
        yawR = CHEEK_TURN.y
        rollR = CHEEK_TURN.z
      }
      // (item 1565: their chopsticks taken up off their rest, or laid back on it: the right hand out to them over the bar's front edge and down
      // onto their grip, closed on them, and up with them to rest over the food (a take); or out to the rest with them, down, let go, and away
      // to wherever it's going next (a put); the left on the bar's edge meanwhile while there's food, as it is while they eat)
      if (chopMove && pm) {
        const p = chopPart(hold, CH_PART)
        // (there a moment before it closes on them or lets them go (CH_SETTLE), turned to them by then)
        if (p.part === 'reach') p.e = Math.min(1, p.e / CH_SETTLE)
        // (setting out: from where the hand was as the take or the put began, as it was turned)
        if (chopSet.beat !== hold.beat) { chopSet.beat = hold.beat; chopSet.from.copy(L.position); chopSet.turn = L.rotation.x; chopSet.lie = false }
        fig.body.updateWorldMatrix(true, false)
        fig.body.worldToLocal(gripOf(pm, CH_OVER))
        CH_OVER.y += GRASP_OVER
        // (past where the arm goes they lean in for them, as for a bite, but further (LEAN_CHOP), while the hand's out there, and back up as it
        // comes away (done eating too: they'd stayed leaned in till the put was over); and the hand on them however far that leaves them: not
        // stopped short at ARM_MOST, with the pair put into it or taken out of it from there)
        const d = CH_OVER.distanceTo(SHOULDER_R)
        leanWant.current = p.part === 'reach' || p.e < 0.5 ? Math.min(LEAN_CHOP, Math.max(0, (d - ARM) * 1.2)) : 0
        // (out over the bar's front edge, not in under it, as a sip's hand goes: the bar's top in their frame)
        const clear = walking || ground || seat !== SEAT ? -9 : (BAR_TOP - (lifted.current ?? seat)) / (fit * spec.size) + SIP_CLEAR
        const taking = hold.beat === 'take'
        // (where it goes after: over the food to eat (a take); else wherever it'd be now (the drink's side, their chin, their knee))
        CH_TO.copy(taking ? BITE_REST : lp)
        const toTurn = taking ? -0.7 : lr
        if (p.part === 'reach') overBar(lp, chopSet.from, CH_OVER, p.e, clear)
        else { overBar(lp, CH_TO, CH_OVER, 1 - p.e, clear); if (taking) lp.y += 0.03 * Math.sin(Math.PI * p.e) }
        lr = graspTurn(p, chopSet.turn, toTurn)
        if (eating) { onEdge(rp, barNow); rr = -0.3 }
      } else chopSet.beat = hold.beat
      // (item 1521, the owner's 「這手是在幹嘛?」: stood, with no bar to lean on, their hands were held together before them (item 1134's polite
      // wait): two round fists out before their middle, and from the overview a paper lamp over the bar hung just there for those in the till's
      // line behind the stools, a glowing ball held in both hands. Their hands at their sides now, as one stands in a queue)
      // (item 1431: and no lower than that whatever the hand's at: into their pocket for their phone, the briefcase in it went 0.04 into the edge by the till)
      if (walking && spec.briefcase) rp.y = Math.max(rp.y, REST.R.y + (spec.tote ? TOTE_OVER : CASE_OVER) * stance.up)
      // (item 1717: at the water dispenser, the paper cup in the hand: held out under its tap ('Pour'), then up at the mouth, tipped, drunk
      // ('Gulp'))
      if (pose === 'Pour') { lp.set(-0.05, 0.5, 0.34); lr = 0 }
      // (item 1868: what's in the hand, and its brim, found once it's there; how far it's tipped now, at the lips)
      const hf = heldFoot.current!
      if (!hf.ok && (pose === 'Gulp' || (sipping && !souping && !!drinkAt?.())) && heldRef.current && fig.handL) { heldRef.current.position.x = heldBy; hf.ok = heldFootOf(heldRef.current, fig.handL, hf.v, hf.brim) }
      const tipNow = SIP_TIP[way][0] + (SIP_TIP[way][1] - SIP_TIP[way][0]) * gulpNow.tip
      if (pose === 'Gulp') {
        const on = lips > -9 ? drinks : 1
        lr = -tipNow * on
        toLips(SIP_AT, fig.head, neckAt, hf, heldBy, way, -lr)
        lp.set(-0.05, 0.5, 0.34).lerp(SIP_AT, on)
      }
      // (washing their hands at a basin: both out in front, rubbing round each other under the tap)
      if (pose === 'Wash') {
        const r = Math.sin(t * 11 + id) * 0.025, q = Math.cos(t * 11 + id) * 0.015
        // (items 1131, 1142: at the basin's own spot, over its drain under the tap, whatever their height (at their own height, set in their
        // frame, a schoolchild's hands were down at the counter under the bowl's foot, a grown-up's off its side), as far as an arm goes from
        // its shoulder)
        const w = washAt?.() ?? null
        if (w) {
          fig.body.worldToLocal(WASH_HANDS.copy(w))
          lp.set(WASH_HANDS.x - 0.045 + r, WASH_HANDS.y + q, WASH_HANDS.z); rp.set(WASH_HANDS.x + 0.045 - r, WASH_HANDS.y - q, WASH_HANDS.z)
          if (lp.distanceTo(SHOULDER_R) > ARM_MOST) lp.sub(SHOULDER_R).setLength(ARM_MOST).add(SHOULDER_R)
          if (rp.distanceTo(SHOULDER_L) > ARM_MOST) rp.sub(SHOULDER_L).setLength(ARM_MOST).add(SHOULDER_L)
        } else {
          // (item 1080: up and out into the washstand's bowl, lowered to their height, a step further from it: 0.5 up and 0.4 out they
          // were, in the cabinet under its counter)
          lp.set(-0.045 + r, 0.62 + q, 0.55); rp.set(0.045 - r, 0.62 - q, 0.55)
        }
        lr = rr = -1.25
      }
      // (done eating: first the right hand down under the bar's edge to their drawer for a tissue, the head bowed to it (item 269: the drawer
      // slides out to it, GuestBar3D's DRAWER_KICK); then the tissue to the mouth in both hands, wiped side to side a few times; item 1565: then
      // crumpled and put down by the plate, and the left hand back down to the bar's edge. Begun once their chopsticks are down (wipeT, above);
      // after it, their hands are their own (poseNow))
      if (poseNow === 'Wipe' && wipeT >= 0) {
        if (wipeT < WIPE_REACH_MS) {
          const dip = Math.sin((wipeT / WIPE_REACH_MS) * Math.PI)
          lp.set(-0.06, 0.34 - 0.13 * dip, 0.42 + 0.1 * dip)
          rp.set(0.12, 0.33, 0.38)
          lr = -0.5 * dip
          rr = -0.3
        } else if (wipeT < WIPE_REACH_MS + WIPE_MOUTH_F) {
          const w = Math.sin(t * 13 + id) * 0.03
          lp.set(-0.03 + w, 0.64, 0.34); rp.set(0.05 + w, 0.62, 0.34)
          lr = rr = -1.4
        } else {
          // (over to the plate's right with it, down, let go; up off it a little as it's let go)
          const k = (wipeT - WIPE_REACH_MS - WIPE_MOUTH_F) / WIPE_PUT_MS, ss = THREE.MathUtils.smoothstep
          const on = plate?.() ?? null
          if (on) { fig.body.updateWorldMatrix(true, false); fig.body.worldToLocal(CH_ON.copy(on)).add(TISSUE_DOWN) } else CH_ON.copy(CHOP_PLATE).add(TISSUE_DOWN)
          CH_TO.set(-0.03, 0.64, 0.34)
          lp.copy(CH_TO).lerp(CH_ON, ss(k, 0, 0.75))
          lp.y += 0.05 * Math.sin(Math.PI * ss(k, 0, 0.75)) + 0.04 * ss(k, 0.8, 1)
          lr = -1.4 + 1.1 * ss(k, 0, 0.6)
          rp.set(0.05, 0.62, 0.34).lerp(onEdge(EDGE_AT, barNow), ss(k, 0, 0.7))
          rr = -1.4 + 1.1 * ss(k, 0, 0.7)
        }
      }
      // (a sip: the right hand out to the drink on the bar, up to the mouth with it, tipped up and drunk, and down to the bar again)
      // (item 1336: the drink let down in the hand by `slip` while it's by the bar; the hand held to its place by `grip` while it's at the drink)
      let slip = 0, grip = pose === 'Gulp' ? drinks : 0, bothK = 0
      // (item 1870: the shared soy or seven spice: the hand out to it on its shelf over the bar's front edge, on it outright while it has it (it goes
      // where the bar has it, the vessel with it), and home; leant in as far as the arm falls short)
      if (dashNow) {
        fig.body.updateWorldMatrix(true, false)
        fig.body.worldToLocal(DASH_AT.copy(dashNow.at))
        const clear = walking || ground || seat !== SEAT ? -9 : (BAR_TOP - (lifted.current ?? seat)) / (fit * spec.size) + SIP_CLEAR, w = dashNow.out
        leanWant.current = dashNow.back ? -BACK * dashNow.back : Math.min(LEAN_CHOP, Math.max(0, (DASH_AT.distanceTo(dashNow.left && !dashNow.both ? SHOULDER_L : SHOULDER_R) - ARM) * 0.9)) * w
        // (item 1979: taken up off their lap, under the bar's edge: straight to it, not up over the bar and down)
        const both = dashNow.both, left = !both && !!dashNow.left, way = (h: THREE.Vector3, w: number) => { if (both && DASH_AT.y < clear - SIP_CLEAR) h.lerp(DASH_AT, w); else overBar(h, DASH_FROM.copy(h), DASH_AT, w, clear) }
        way(left ? rp : lp, w)
        const tips = (-0.35 - 0.5 * dashNow.tip) * w, on = dashNow.held ? 1 : THREE.MathUtils.smoothstep(w, 0.97, 1)
        // (item 2012: what's on their left had with their left hand, the other on the bar's edge)
        if (left) { rr = tips; bothK = on; onEdge(lp, barNow); lp.x = -lp.x; lr = -0.3 } else { yawL = dashNow.turn ?? 0; lr = tips; grip = on; onEdge(rp, barNow); rr = -0.3 }
        // (and the other hand on its other side, a bow over it as it's held out)
        if (both) {
          const own = both.out ?? w
          fig.body.worldToLocal(DASH_AT.copy(both.at))
          way(rp, own)
          rr = both.out === undefined ? lr : -0.3 - 0.1 * own
          bothK = dashNow.held && own > 0.97 ? 1 : 0
          leanWant.current = Math.max(leanWant.current, 0.2 * both.bow)
        }
      }
      if (sipping && !souping && !dashNow) {
        const k = sipK
        const at = drinkAt?.()
        // (item 1336: the hand where the drink in it stands just where it stood on the bar (its foot under the hand found once it's held,
        // heldFootOf), its middle at least SIP_HAND_UP over the drink's foot, the drink let down in it by as much)
        let on = SIP_REST, low = 0
        if (at) {
          const foot = hf.ok ? hf.v : SIP_FOOT
          low = Math.max(0, SIP_HAND_UP + foot.y)
          // (the body's frame as it is this frame (bobbed and squashed above, their hop as the food comes), not as it was drawn last)
          fig.body.updateWorldMatrix(true, false)
          on = fig.body.worldToLocal(SIP_AT.copy(at)).sub(foot)
          on.y += low
          // (item 1792: out to its side after all this, below)
          if (hf.ok) on.x += heldBy
          if (import.meta.env?.DEV) (fig.root.userData.sipFoot ??= new THREE.Vector3()).copy(at)
        }
        // (item 1868: at the lips the drink's brim is put to them (toLips), tipped as it's drunk (tipNow); its mouth, not the hand, goes to the mouth)
        const tip = SIP_TIP[way][k < 0.5 ? 0 : 1], up = sipLift(hf, heldBy)
        // (item 1336: done eating part way through a sip, the drink put down and the hand back by their side, not on from it down into their
        // drawer for a tissue (through the bar's top): the reach to the drawer from there, under the bar's edge as it always goes)
        const from = SIP_FROM.copy(pose === 'Wipe' ? REST.L : lp)
        // (item 1336: out over the bar's front edge, not in under it: the bar's top in their frame, as what they read is held over it)
        const clear = walking || ground || seat !== SEAT ? -9 : (BAR_TOP - (lifted.current ?? seat)) / (fit * spec.size) + SIP_CLEAR
        const ss = THREE.MathUtils.smoothstep
        // (item 1336: at the drink a moment before it's taken up and after it's put down (SIP_HOLD), the hand caught up with its place (it
        // follows it, a little behind): handed over there, the drink in it was 2 to 4 cm from where it stood)
        if (k < 0.2) { overBar(lp, from, on, ss(k, 0, 0.2 - SIP_HOLD), clear); lr = 0 }
        else if (k < 0.42) { const u = ss(k, 0.2, 0.41); lr = -ss(k, 0.24, 0.41) * tip; toLips(REACH_U, fig.head, neckAt, hf, heldBy, way, -lr); lp.copy(on).lerp(REACH_U, u); slip = low * (1 - u) - up * u }
        else if (k < 0.66) { lr = -tipNow; toLips(lp, fig.head, neckAt, hf, heldBy, way, tipNow); slip = -up }
        else if (k < 0.86) { const u = ss(k, 0.66, 0.86 - SIP_HOLD); lr = -(1 - ss(k, 0.655, 0.78)) * tip; toLips(REACH_U, fig.head, neckAt, hf, heldBy, way, -lr); lp.copy(REACH_U).lerp(on, u); slip = low * u - up * (1 - u) }
        else { overBar(lp, from, on, 1 - ss(k, 0.86, 1), clear); lr = 0 }
        // (item 1336: the hand held to the drink while it's at it, not following a little behind as it does: the body moving under it as it was
        // there (their hop of delight as the food came, lifted and squashed; turned to the one they came with as they talked), the hand was left
        // behind, the drink in it handed over 2 to 3 cm from where it stood, or 1.3 cm into the bar's top)
        // (item 1868: and to the lips while it's at them)
        grip = k < 0.2 ? ss(k, 0.2 - SIP_HOLD, 0.2 - SIP_HOLD / 2) : k < 0.42 ? Math.max(1 - ss(k, 0.2, 0.26), ss(k, 0.36, 0.41)) : k < 0.66 ? 1
          : k < 0.86 ? ss(k, 0.8, 0.86 - SIP_HOLD / 2) : 1 - ss(k, 0.86, 0.9)
      }
      if (heldRef.current) heldRef.current.position.y = HELD_Y - slip
      // (item 1868: what they read or their phone in the other hand down out of the way of it, as far as the bar's top lets it: up before them, its page was over
      // their mouth as they drank)
      if (sipping && !souping && (rb || pb)) rp.y = Math.max(rp.y - SIP_ASIDE * THREE.MathUtils.smoothstep(sipK, 0.2, 0.36) * (1 - THREE.MathUtils.smoothstep(sipK, 0.68, 0.86)), Math.min(rp.y, barNow + SIP_CLEAR))
      if (souping) {
        // (a mouthful of miso soup: both hands out to the bowl, the right at its side, the left under it; up to the mouth with it, tipped
        // toward them as it's drunk, and down to its place again; then the hands back)
        const k = soupK, at = soupAt?.()
        const on = at ? fig.body.worldToLocal(SOUP_AT.copy(at)).add(SOUP_UP) : SOUP_REST
        const up = k < 0.2 ? 0 : k < 0.42 ? THREE.MathUtils.smoothstep(k, 0.2, 0.42) : k < 0.68 ? 1 : k < 0.86 ? 1 - THREE.MathUtils.smoothstep(k, 0.68, 0.86) : 0
        const reach = k < 0.2 ? THREE.MathUtils.smoothstep(k, 0, 0.2) : k < 0.86 ? 1 : 1 - THREE.MathUtils.smoothstep(k, 0.86, 1)
        // (item 1868: tipped further each mouthful, as everything that's drunk is)
        const tip = drinks * tipNow
        BOWL_C.copy(on).lerp(SOUP_MOUTH, up)
        lp.copy(REST.L).lerp(BOWL_SIDE.copy(BOWL_C).add(SOUP_GRIP_R), reach)
        rp.copy(REST.R).lerp(BOWL_SIDE.copy(BOWL_C).add(SOUP_GRIP_L), reach)
        lr = rr = -tip
      }
      // (item 1332: not while it's at their phone or what they read: a drink by them, their right hand was put here, still, all the while they
      // were at their phone, the screen never touched)
      // (item 1431: up with their bow of thanks, a takeaway's bag in it)
      // (item 1565: nor while it's at their chopsticks or the tissue: wiping their mouth with a drink by them, the right hand stayed here and
      // the left went up to the mouth alone, empty)
      if (held && !eating && !sipping && !pb && !rb && !chopMove && poseNow !== 'Wipe') { lp.copy(heldAt ?? HELD_AT); lp.y += BAG_OVER * thanks; lr = -0.3 }
      // (item 1529: the actions' hands (game/guests/motion's mix) over where they'd be, in from there and back to it: after the drink's place
      // by their side (`held`: item 1526's hands together for their food, the left hand kept there, the right alone at their chest, 53 cm
      // apart, tests/e2e/_gasshonum1526); before what's still to come over them (a reach over the till, the rain things, drawn in squeezing past)
      {
        let w = handOf(mx.right, MO_P)
        if (w > 0) lp.lerp(clampReach(MO_P, SHOULDER_R, ARM_MOST), w)
        w = handOf(mx.left, MO_P)
        if (w > 0) rp.lerp(clampReach(MO_P, SHOULDER_L, ARM_MOST), w)
        lr += (turnOf(mx.right) - lr) * (1 - mx.right.turnKeep)
        rr += (turnOf(mx.left) - rr) * (1 - mx.left.turnKeep)
        rollL = rollOf(mx.right) * (1 - mx.right.rollKeep)
        // (item 1600: over the left's own turn at the cheek, as its turn about x is)
        rollR += (rollOf(mx.left) - rollR) * (1 - mx.left.rollKeep)
        yawR *= mx.left.turnKeep
      }
      // (item 1134: their right hand out before them for what's handed to them (a takeaway's bag over the till), and back)
      const rk = reachOut?.() ?? 0
      tillRiseWant.current = 0
      reachArm(fig.handL, 0)
      if (rk > 0) {
        // (item 1133: or out to a place in the world (their note over the till's tray, their change up off it, their card to the reader))
        const to = reachAt?.() ?? null
        if (to) {
          fig.body.worldToLocal(REACH_AT.copy(to))
          // (item 1356: over the till's counter, as far as ARM_TILL: up on their toes as far as it's past the arm, not leant in; the hand up
          // first and then in over the counter's edge, coming back out first and then down)
          const d = REACH_AT.distanceTo(SHOULDER_R)
          // (item 1851: down to a cat on the street, their arm all the way out to their hand)
          // (item 1884: and up to the wall fan's cord, over the benches' ends; item 1953: and over the till's counter)
          if (REACH_AT.y < LOW_REACH || reachLong?.()) reachArm(fig.handL, rk)
          else if (reachEasy?.()) { const e = spec.size < PAY_LOW ? PAY_ELBOW_LOW : PAY_ELBOW; reachArm(fig.handL, rk, undefined, e[0], e[1]) }
          // (item 1744: not for a reach down below their middle (a cat on the street, bent down to it): up on their toes for that, they rose off it)
          tillRiseWant.current = REACH_AT.y < LOW_REACH ? 0 : Math.min(1, Math.max(0, (d - (reachEasy?.() ? ARM_MOST : ARM)) / TILL_PAST)) * rk
          // (past ARM_TILL, short of it across the counter at its height: drawn in along the line from the shoulder, a child's hand (the
          // till's top as high as their eyes) went down into the marble's edge short of the tray and grazed the bell's dome on its way back)
          if (d > ARM_TILL) {
            const dy = REACH_AT.y - SHOULDER_R.y, h = Math.hypot(REACH_AT.x - SHOULDER_R.x, REACH_AT.z - SHOULDER_R.z)
            if (Math.abs(dy) < ARM_TILL && h > 1e-6) {
              const s = Math.sqrt(ARM_TILL * ARM_TILL - dy * dy) / h
              REACH_AT.set(SHOULDER_R.x + (REACH_AT.x - SHOULDER_R.x) * s, REACH_AT.y, SHOULDER_R.z + (REACH_AT.z - SHOULDER_R.z) * s)
            } else REACH_AT.sub(SHOULDER_R).setLength(ARM_TILL).add(SHOULDER_R)
          }
          const up = 1 - (1 - rk) ** 4, out = rk ** 3, down = REACH_AT.y < lp.y
          lp.set(lp.x + (REACH_AT.x - lp.x) * (down ? up : out), lp.y + (REACH_AT.y - lp.y) * (down ? out : up), lp.z + (REACH_AT.z - lp.z) * (down ? up : out))
        } else lp.lerp(REACH_OUT, rk)
        lr += (-0.9 - lr) * rk
      }
      if (heldRef.current) heldRef.current.visible = !!held && (heldShown ? heldShown() : true)
      // (item 1764's review: a takeaway's bag over to the other hand while an umbrella's in this one (both had been in handL: the bag went up by
      // their head with it, and was hidden for it), carried there as it is here; back as the umbrella's put away. With a briefcase in that hand
      // too, hung beside it (bagAside), not through it)
      // (its second and third reviews: handed over before they look for a folding one (game/guests/bagSwap, the beat's clock `ga.swap`), the
      // hands put where that says outright (`swapK`, below): the bag where it was as it changes hands, never through them)
      let swapK = 0
      {
        const carried = !!ga && !ga.pose.inStand && !!held && !!heldRef.current?.visible, st = carried ? ga!.swap : undefined
        const swapping = st !== undefined && st < FOLD_AT, over = carried && (swapping ? st >= BAG_MEET : ga!.umb >= 0)
        const at = heldAt ?? HELD_AT
        const inHand = spec.tote ? TOTE : spec.briefcase
        let across = over ? -bagAside(inHand, spec.size) : 0
        if (swapping) {
          swapK = bagHoldK(st)
          across = bagSwapAt(st, lp, rp, at, REST.L, inHand, spec.size)
          if (over) { lr = -0.3 * (1 - bagOutK(st)); rr = -0.3 } else rr += (-0.3 - rr) * bagInK(st)
        } else if (over) { bagOverAt(rp, at, inHand); rp.y += BAG_OVER * thanks; rr = -0.3 }
        const h = over ? fig.handR : fig.handL
        if (heldRef.current && h) {
          if (heldRef.current.parent !== h) h.add(heldRef.current)
          heldRef.current.position.x = across
        }
      }
      // (item 623, part three: an umbrella at the door: up by the head open, at the shoulder furled and turned over, shaken, out to the stand
      // high over it and down into it (or out of it); a raincoat at the step: the hands at its collar, spread as it's shrugged, folding it)
      if (ga && ga.umb >= 0) {
        const p = ga.pose, fl = p.flip * p.flip * (3 - 2 * p.flip)
        lp.copy(UMB_OVER).lerp(umbHeld.at, fl)
        lp.y = turnOverY(UMB_OVER.y, umbHeld.at.y, umbHeld.long, fl)
        lp.y -= 0.035 * p.shake
        // (item 1686: blown inside out: the hand yanked up and away with the wind, shaken as it flaps; the other up to the shaft under it, both
        // fighting it)
        if (p.pull > 0 || p.grab > 0) {
          const w = blowIn(fig.body, ga.wind)
          const shake = BLOW_SHAKE * p.flutter
          lp.x += w.x * BLOW_OUT * p.pull + shake * Math.sin(t * 19.1)
          lp.y += BLOW_UP * p.pull + shake * Math.sin(t * 23.7 + 0.9)
          lp.z += w.z * BLOW_OUT * p.pull
          BLOW_GRAB.set(lp.x * (1 - BLOW_IN / Math.max(0.2, Math.abs(lp.x))), lp.y - BLOW_UNDER, lp.z + 0.04)
          rp.lerp(BLOW_GRAB, p.grab)
          rr = -0.6 * p.grab
        }
        if (p.reach > 0 && ga.standAt) {
          fig.body.worldToLocal(GEAR_V.copy(ga.standAt))
          GEAR_V.y += UMB_LIFT * p.lift
          lp.lerp(GEAR_V, p.reach)
        }
        lr = 0
      }
      if (ga && ga.coat >= 0 && ga.coatPose) {
        const c = ga.coatPose
        // (item 1823: its hood up, or wanted up: the hands at its rim in place of the collar, back off the head with it, or over it)
        const rim = ga.hood && !hat ? THREE.MathUtils.smoothstep(ga.hood.t, 0, 0.3) : 0
        const turned = fig.head ? fig.head.quaternion : null
        lp.lerp(rim > 0 ? GEAR_V.copy(COAT_AT.collarL).lerp(hoodRim(HOOK_V, -1, ga.hood!.up, hoodOver, turned), rim) : COAT_AT.collarL, c.collar)
          .lerp(COAT_AT.spreadL, c.spread).lerp(COAT_AT.foldL, c.fold)
        rp.lerp(rim > 0 ? GEAR_V.copy(COAT_AT.collarR).lerp(hoodRim(HOOK_V, 1, ga.hood!.up, hoodOver, turned), rim) : COAT_AT.collarR, c.collar)
          .lerp(COAT_AT.spreadR, c.spread).lerp(COAT_AT.foldR, c.fold)
        // (item 1688: held up before them by its shoulders, shaken down (lifted a little first, then snapped), up to the hook by its loop)
        const held = Math.max(c.held, c.reach), wide = COAT_SHOULDER * gearScale
        if (held > 0) {
          lp.lerp(GEAR_V.set(-wide, COAT_HELD, COAT_OUT), held)
          rp.lerp(GEAR_V.set(wide, COAT_HELD, COAT_OUT), held)
          lp.y -= COAT_SHAKE * c.shake
          rp.y -= COAT_SHAKE * c.shake
        }
        if (c.reach > 0 && ga.hookAt) {
          fig.body.worldToLocal(HOOK_V.copy(ga.hookAt))
          HOOK_V.y += COAT_LIFT * c.lift
          lp.lerp(GEAR_V.set(HOOK_V.x - COAT_LOOP, HOOK_V.y, HOOK_V.z), c.reach)
          rp.lerp(GEAR_V.set(HOOK_V.x + COAT_LOOP, HOOK_V.y, HOOK_V.z), c.reach)
        }
        lr = rr = -0.6 * Math.max(c.collar, c.fold, held)
      }
      // (item 1929: run in out of the rain with nothing over them, their hands held over their brow, let down at the door as they shake it off, then brushed down
      // their front, twice (game/guests/soak's shakeOff); one with a briefcase or a bag in a hand, the other alone)
      const cover = ga?.cover ?? 0, brush = ga?.brush ?? -1, soaking = cover > 0 || brush >= 0
      if (soaking) {
        const freeL = !(held && heldRef.current?.visible), bob = 0.014 * Math.sin(ph * 2)
        for (const side of [-1, 1] as const) {
          if (side < 0 ? !freeL : !!spec.briefcase) continue
          const h = side < 0 ? lp : rp
          if (cover > 0) h.lerp(GEAR_V.set(side * COVER_AT.x, COVER_AT.y + bob, COVER_AT.z), cover)
          else h.set(side * (BRUSH_FROM.x + (BRUSH_TO.x - BRUSH_FROM.x) * brush), BRUSH_FROM.y + (BRUSH_TO.y - BRUSH_FROM.y) * brush, BRUSH_FROM.z + (BRUSH_TO.z - BRUSH_FROM.z) * brush)
          if (side < 0) lr = -1.3 * cover; else rr = -1.3 * cover
        }
      }
      // (item 1974: up on the steps out of the rain: their hands rubbed, one held out into it and shaken dry, their arms round them)
      if (ga?.eave) {
        const et = eaveHands(ga.eave, lp, rp, !spec.briefcase)
        lr += (et.r - lr) * et.rk; rr += (et.l - rr) * et.lk
      }
      // (item 1823: the hood put up or pushed back out of the coat's own beats (the rain come on or stopped as they walk, a takeaway's customer in
      // under the eave or on out): the hands up to its rim and over (or back) with it; not one with a takeaway's bag or a briefcase in it)
      const hoodHand = !hat && ga && ga.coat >= 0 && ga.worn ? ga.hood?.hand ?? 0 : 0
      if (hoodHand > 0) {
        const up = ga!.hood!.up, turned = fig.head ? fig.head.quaternion : null
        if (!spec.briefcase) { rp.lerp(hoodRim(GEAR_V, 1, up, hoodOver, turned), hoodHand); rr = -0.6 * hoodHand }
        if (!(held && heldRef.current?.visible)) { lp.lerp(hoodRim(GEAR_V, -1, up, hoodOver, turned), hoodHand); lr = -0.6 * hoodHand }
      }
      // (closely, through a bite's or a sip's beats, which are eased themselves; more loosely from one thing to the next)
      // (and closely through the phone's: a swipe or a tap is a fifth of a second)
      // (item 1502: before their cubby in the shoe cupboard (over to it, at it and back) its doors' faces, in the body's frame as it stands this
      // frame: stood as near its handle as they are, a hand at their side turned toward them was in them (as they came up to it and turned to
      // its handle, and turned away from it to go back), 1 to 6 cm; round their middle instead (game/guests/shoeHands), on the side of it each
      // hand was on in the room last frame (it can't get round to the other but through them; turned away at double speed, a frame turned them
      // a long way round under it), or beside the cupboard's end where it was there (it's clear of it there: FaceHand): where each is sent, and
      // the one going to its door's handle from where it'd be)
      const fa = ga?.shoe?.face
      const faceOn = !!fa?.on && faceIn(fig.body, fa.at, fa.out, fa.endsOn ? fa.ends : null)
      if (faceOn) {
        const was = faceWas.current?.ok ? faceWas.current : null
        handFace(FACE_HL, MITT_L, L.rotation.x, was ? fig.body.worldToLocal(FACE_W.copy(was.L)) : FACE_W.copy(L.position))
        handFace(FACE_HR, MITT_R, Rh.rotation.x, was ? fig.body.worldToLocal(FACE_W.copy(was.R)) : FACE_W.copy(Rh.position))
        faceOff(lp, FACE_HL)
        faceOff(rp, FACE_HR)
      }
      // (item 1106: the shoe cupboard's door's handle in the right hand, as far as it's out to it)
      // (item 1463: in the hand on the side its door swings to as it opens, as the genkan door's pull's (`rp` their left, on their +x; `left` false:
      // their right), on the handle as the door swings)
      if (ga?.shoe && ga.shoe.k > 0) {
        fig.body.worldToLocal(GEAR_V.copy(ga.shoe.at))
        if (ga.shoe.left === false) { lp.lerp(GEAR_V, ga.shoe.k); lr = -0.5 * ga.shoe.k } else { rp.lerp(GEAR_V, ga.shoe.k); rr = -0.5 * ga.shoe.k }
        FACE_D.copy(ga.shoe.left === false ? lp : rp)
      }
      // (item 1146: the genkan door's pull in a hand, as far as it's out to it (their left coming in, their right going out): the door slid
      // open by it, the hand on it as it runs)
      const onPull = (ga?.door?.k ?? 0) > 0
      if (onPull && ga?.door) {
        fig.body.worldToLocal(GEAR_V.copy(ga.door.at)).y = Math.min(GEAR_V.y, DOOR_HAND_UP)
        if (ga.door.left) { rp.lerp(GEAR_V, ga.door.k); rr = -0.5 * ga.door.k } else { lp.lerp(GEAR_V, ga.door.k); lr = -0.5 * ga.door.k }
      }
      // (item 1931: at a drinks fridge: the one hand on its leaf, drawn open with it, the other in to the very drink and out with it, both all the way out on their
      // arms, up on their toes for a high shelf, their eyes on it; one taken in the left passed over to the right before them, as it's carried)
      const fe = ga?.fetch?.on ? ga.fetch : null
      let feL = 0, feR = 0
      reachArm(fig.handR, 0)
      // (item 2012: the sleeve out with its hand on the genkan door, on their cubby's door and up at the coat's hook too, no longer than a short arm: a hand by itself on them)
      const coatUp = ga && ga.coat >= 0 && ga.coatPose ? Math.max(ga.coatPose.held, ga.coatPose.reach) : 0
      if (coatUp > 0) { reachArm(fig.handL, coatUp); reachArm(fig.handR, coatUp) }
      if (ga?.shoe && ga.shoe.k > 0) reachArm(ga.shoe.left === false ? fig.handL : fig.handR, ga.shoe.k)
      if (onPull && ga?.door) reachArm(ga.door.left ? fig.handR : fig.handL, ga.door.k)
      if (fe) {
        const right = fe.left, take = right ? lp : rp, ss = THREE.MathUtils.smoothstep
        fig.body.updateWorldMatrix(true, false)
        if (!right && fe.has && fe.pass < 0.5) { rp.set(-HELD_AT.x, HELD_AT.y, HELD_AT.z); rr = -0.3 }
        fig.body.worldToLocal(FETCH_V.copy(fe.at))
        if (fig.head && fe.look > 0) {
          const far = Math.hypot(FETCH_V.x, FETCH_V.z), c = THREE.MathUtils.clamp
          fig.head.rotation.y += (c(Math.atan2(FETCH_V.x, FETCH_V.z), -0.6, 0.6) - fig.head.rotation.y) * fe.look
          fig.head.rotation.x += (c(-Math.atan2(FETCH_V.y - FETCH_EYES, far), -0.5, 0.5) - fig.head.rotation.x) * fe.look
        }
        if (fe.take > 0) {
          const d = FETCH_V.distanceTo(right ? SHOULDER_R : SHOULDER_L)
          tillRiseWant.current = FETCH_V.y < SHOULDER_R.y || fe.rise > 0 ? 0 : Math.min(1, Math.max(0, (d - ARM) / TILL_PAST)) * Math.min(1, fe.take * 2)
          // (up to its height first and then in over its shelf's edge; out over it first and then down)
          const up = 1 - (1 - fe.take) ** 4, out = fe.take ** 3, down = FETCH_V.y < take.y
          take.set(take.x + (FETCH_V.x - take.x) * out, take.y + (FETCH_V.y - take.y) * (down ? out : up), take.z + (FETCH_V.z - take.z) * out)
          if (right) { lr *= 1 - fe.take; feL = fe.take } else { rr *= 1 - fe.take; feR = fe.take }
        }
        if (fe.pull > 0 && fe.leaf) {
          fe.leaf.updateWorldMatrix(true, false)
          fig.body.worldToLocal(fe.leaf.localToWorld(FETCH_V.copy(fe.grip)))
          if (right) { rp.lerp(FETCH_V, fe.pull); rr = -0.5 * fe.pull; feR = fe.pull } else { lp.lerp(FETCH_V, fe.pull); lr = -0.5 * fe.pull; feL = fe.pull }
        }
        if (!right && fe.has) {
          const w = fe.pass < 0.5 ? ss(fe.pass, 0, 0.42) : 1 - ss(fe.pass, 0.58, 1)
          rp.lerp(FETCH_V.set(FETCH_MEET.x + 0.045, FETCH_MEET.y - 0.015, FETCH_MEET.z), w); lp.lerp(FETCH_V.set(FETCH_MEET.x - 0.045, FETCH_MEET.y, FETCH_MEET.z), w)
          rr += (-0.3 - rr) * w; lr += (-0.3 - lr) * w
          feR = 1; feL = Math.max(feL, w)
        }
        // (the sleeve out with its hand from the first: by as much as the hand's on its way, a child's hand was up at a shelf before their arm)
        const sL = right ? fe.take : fe.pull, sR = right ? fe.pull : fe.take
        reachArm(fig.handL, 1 - (1 - sL) ** 4); reachArm(fig.handR, 1 - (1 - sR) ** 4)
      }
      // (item 1951: and at their phone, both of them, as far as each is out at it)
      const pa = phoneArms.current, armIn = follow(dt, pb ? 24 : 12)
      pa[0] += ((pb && pd ? phSm(pd.at / 0.75) * (1 - pd.ear) : 0) - pa[0]) * armIn
      pa[1] += ((pb && pd ? phSm(pd.up) : 0) - pa[1]) * armIn
      if (pa[0] > 0.004) reachArm(fig.handL, Math.max((fig.handL?.userData.armOut as number | undefined) ?? 0, pa[0]), PHONE_CUFF)
      if (pa[1] > 0.004) reachArm(fig.handR, Math.max((fig.handR?.userData.armOut as number | undefined) ?? 0, pa[1]), PHONE_CUFF)
      const gearOn = !!ga && (ga.umb >= 0 || !!ga.coatPose || soaking || hoodHand > 0 || (ga.shoe?.k ?? 0) > 0 || onPull || swapK > 0 || !!fe)
      // (item 1146: and on the pull closely as it runs: at 16 a second the hand fell behind it)
      // (item 1332: and closely with what they read, the right hand closer still on a page it's turning)
      // (item 1332: the right hand close on its place turning a page, and opening it or shutting it (its corner swung over in an arc: behind it, the
      // hand cut in under the arc, over a camera on the chest))
      // (item 1336: and on its place outright while it's at the drink in a sip (grip), as long as it's by it: its place gone from under it (the
      // drink on the bar changed for one set elsewhere), it goes after it as ever, not across in a frame)
      // (item 1356: and closely on a reach over the till's counter: their hand on the change tray as they pushed it (a tenth of a second at x1)
      // went a good way behind it at 10 a second; item 1382: up over the till's partition and down to the tray behind it, it'd cut the corner)
      const tillHand = (reachOut?.() ?? 0) > 0 && !!reachAt?.()
      // (item 1947: their bowl of rice in the other hand; the hand on it to the frame from when it has it)
      if (rice.k > 0) {
        fig.body.worldToLocal(RICE_BAR.copy(tips!.bowlAt))
        riceHand(rp, rice.k)
        rr += (-0.55 - rr) * THREE.MathUtils.smoothstep(rice.k, 0, RICE_REACH_K)
        bothK = 0
      }
      const riceGrip = THREE.MathUtils.smoothstep(rice.k, RICE_REACH_K * 0.4, RICE_REACH_K)
      // (item 1792: an open cup held by its side: the hand out from its middle by `heldBy`, the cup in from the hand by as much, so where it was;
      // out already by the time a sip's taken up off the bar; round its middle while it's reached somewhere with (`reachOut`: the tube and the bin
      // are in a gap a hand's width wide), out to its side once it's back from there)
      if (heldBy) {
        const ss = THREE.MathUtils.smoothstep
        if (sipping && !souping && !dashNow) heldSide.current = sipK < 0.2 ? ss(sipK, 0, 0.2 - SIP_HOLD) : sipK < 0.86 ? 1 : 1 - ss(sipK, 0.86, 1)
        else heldSide.current = Math.min(1, Math.max(0, heldSide.current + (heldRef.current?.visible && rk <= 0 ? dt : -dt) / HELD_BY_S))
        lp.x -= heldBy * heldSide.current
      }
      // (item 1764: and each on its place outright handing a takeaway's bag over (swapK): easing after them, they weren't there yet as it changed)
      // (item 1870: and with the shared soy or seven spice in it, on its way over: at two or three times the game's speed it was 1 to 3 cm behind it)
      const kL = Math.max(swapK, feL, dashNow?.held ? 1 - THREE.MathUtils.smoothstep(L.position.distanceTo(lp), 0.12, 0.25) : 0, grip * (1 - THREE.MathUtils.smoothstep(L.position.distanceTo(lp), 0.03, 0.06)),
        // (item 1951: and on their phone's glass, the finger where the ring is; the other hand with it)
        pb ? 1 - THREE.MathUtils.smoothstep(L.position.distanceTo(lp), 0.05, 0.14) : 0,
        // (item 2026: on the motion editor's stage just where the motion has them: the stand's clock stands still there (item 1963), and their hands stayed at whatever they'd been at as it was opened)
        acting ? 1 : follow(dt, tillHand ? 30 : wp ? 26 : eating || sipping || chopMove ? 24 : rb && (rb.beat === 'turn' || rb.beat === 'out' || rb.beat === 'away') ? 40 : pb || rb || onPull ? 28 : gearOn ? 16 : 10))
      const kR = Math.max(swapK, feR, riceGrip, bothK * (1 - THREE.MathUtils.smoothstep(Rh.position.distanceTo(rp), 0.12, 0.25)), pb ? 1 - THREE.MathUtils.smoothstep(Rh.position.distanceTo(rp), 0.05, 0.14) : 0, acting ? 1 : follow(dt, souping ? 24 : rb && (rb.beat === 'out' || rb.beat === 'away') ? 40 : pb || rb || wp || onPull ? 28 : gearOn ? 16 : 10))
      // (item 676, the owner's 「客人會穿越」: the hand on a side that's up against something as they walk by it drawn in to their side, as one does
      // squeezing past (whoever moves them says which, on their group: tuckL / tuckR); coming in by the cats' stand at the door, the passage
      // narrower than their arms, their hands went 13 to 19 cm into it)
      // (item 687, the Tester window's 688: drawn in and let out over TUCK_EASE_S, eased at both ends: told at once (0 or 1), the place the hand
      // goes after moved 0.29 in a frame, the hand 15 cm in a slow one)
      // (item 1356: not the right hand as it's out to something (reachOut): stood paying in the genkan, the step's edge or the counter by their
      // side on the shop's map, their hand out over the counter to the change tray was drawn back to their belly, 0.6 short of it)
      {
        const ud = walking && !gearOn ? tuckSays(o)?.userData as { tuckL?: number; tuckR?: number } | undefined : undefined
        // (item 1555: squeezing past someone where it's tight (scene/people/passPose): side on, leant off them, drawn in, both hands in. Sat, none of it;
        // a hand on something (their rain things, a door's pull or the shoe cupboard's, the till's tray), their hands together praying: drawn in only)
        const pp = passPoseOf(o), free = walking && !gearOn && !tillHand && !praying
        if (pp) pp.sat = !walking
        const pg = passGate.current, pe = 1 - Math.exp(-8 * dt)
        pg[0] += ((free ? 1 : 0) - pg[0]) * pe
        pg[1] += ((walking ? 1 : 0) - pg[1]) * pe
        applyPassPose(o, pp, pg[0], pg[0])
        // (item 1691: held in, not sized: the chest up and the belly in (their whole body back a little about their feet: it has no waist of its
        // own), up on their toes, their steps small (less of a step's bob and sway, and of the lean into it); the head turned to the other, a nod)
        const sq = passHoldOf(pp, pg[1], PASS_HOLD_NOW)
        if (sq.step < 1 || sq.rise !== 0 || sq.back !== 0) {
          b.rotation.x -= walk * 0.08 * (1 - sq.step) + sq.back
          b.rotation.z *= sq.step
          b.position.y = (b.position.y - TILL_RISE * tillRise.current - mx.rise) * sq.step + TILL_RISE * tillRise.current + mx.rise + sq.rise
        }
        if (fig.head && (sq.look !== 0 || sq.nod !== 0)) { fig.head.rotation.y += sq.look; fig.head.rotation.x += sq.nod }
        const passTuck = pp && free ? pp.tuck : 0
        const te = tuckEase.current, r = dt / TUCK_EASE_S
        te[0] = Math.min(1, Math.max(0, te[0] + ((ud?.tuckL ?? 0) > 0 || passTuck > 0.5 ? r : -r)))
        te[1] = Math.min(1, Math.max(0, te[1] + ((ud?.tuckR ?? 0) > 0 || passTuck > 0.5 ? r : -r)))
        if (te[0] > 0) { const k = te[0] * te[0] * (3 - 2 * te[0]) * (1 - rk); lp.x += (-TUCK_X - lp.x) * k; lp.z += (TUCK_Z - lp.z) * k + (heldBy ? TUCK_ROUND * heldSide.current * k * (1 - k) : 0) }
        if (te[1] > 0) { const k = te[1] * te[1] * (3 - 2 * te[1]); rp.x += (TUCK_X - rp.x) * k; rp.z += (TUCK_Z - rp.z) * k }
        if (heldBy && heldRef.current) heldRef.current.position.x = heldBy * heldSide.current
      }
      // (item 1502: before the shoe cupboard's doors, each hand not on its door's handle, where it's sent after all that (drawn in squeezing past,
      // before them), kept off them; and as it is now, eased after that: round their middle (coming back to their side from round it, it cut in
      // through their belly), off them; the one going out to its handle or back from it no further in than where it's sent for it (FACE_D: eased
      // after it as they turned to it, it lagged into the cubbies; drawn in before them squeezing past on their way over, let go of only as it
      // goes out, it was sent into them), on it as the door swings, as it was. Never round across their middle line, nor held round its side
      // where it's sent is across the doors from it: pushed straight back off them, on along them (turned to the handle, a hand drawn in before
      // their belly went round in front of them with the doors to their other side, and stayed there: before the door they opened, or their
      // arms crossed). Where each is in the room, for the next frame's side)
      const shoeK = faceOn ? ga?.shoe?.k ?? 0 : 0, doorL = shoeK > 0 && ga?.shoe?.left === false, doorR = shoeK > 0 && ga?.shoe?.left !== false
      if (faceOn) {
        if (!doorL) faceOff(lp, FACE_HL)
        if (!doorR) faceOff(rp, FACE_HR)
        FACE_A.copy(L.position); FACE_B.copy(Rh.position)
      }
      L.position.lerp(lp, kL)
      Rh.position.lerp(rp, kR)
      // (item 1146: the hand on the door's pull itself while it slides, not easing after it: at 28 a second it was over a frame behind the
      // running pull, some 14 cm at its quickest)
      if (onPull && ga?.door && ga.door.k >= 0.999) { if (ga.door.left) Rh.position.copy(rp); else L.position.copy(lp) }
      if (faceOn) {
        const doorIn = FACE_D.x * FACE.ux + FACE_D.z * FACE.uz
        if (!doorL) { keepOut(L.position, FACE_A, lp); faceOff(L.position, FACE_HL, undefined, lp) }
        else if (shoeK < 1) faceOff(L.position, FACE_HL, Math.max(faceMost(L.position.y, FACE_HL.reach), doorIn), lp)
        if (!doorR) { keepOut(Rh.position, FACE_B, rp); faceOff(Rh.position, FACE_HR, undefined, rp) }
        else if (shoeK < 1) faceOff(Rh.position, FACE_HR, Math.max(faceMost(Rh.position.y, FACE_HR.reach), doorIn), rp)
        const was = (faceWas.current ??= { ok: false, L: new THREE.Vector3(), R: new THREE.Vector3() })
        fig.body.localToWorld(was.L.copy(L.position))
        fig.body.localToWorld(was.R.copy(Rh.position))
        was.ok = true
      } else if (faceWas.current) faceWas.current.ok = false
      // (item 1951: at their phone, each hand turned whole as it holds it and touches it; back from it the same way, till they're as they'd be without)
      if (pb) { L.quaternion.slerp(pp.tapQ, kL); Rh.quaternion.slerp(pp.holdQ, kR); phoneTurned.current = true }
      else if (phoneTurned.current) {
        L.quaternion.slerp(PH_TURN_Q.setFromEuler(PH_TURN_E.set(lr, 0, rollL)), kL)
        const off = L.quaternion.angleTo(PH_TURN_Q)
        Rh.quaternion.slerp(PH_TURN_Q.setFromEuler(PH_TURN_E.set(rr, yawR, rollR)), kR)
        if (off + Rh.quaternion.angleTo(PH_TURN_Q) < 0.03) { phoneTurned.current = false; L.rotation.y = 0 }
      } else {
        L.rotation.x += (lr - L.rotation.x) * kL
        Rh.rotation.x += (rr - Rh.rotation.x) * kR
      }
      // (item 1529: a hand rocked about its front (a wave), and back level after)
      if (!pb && !phoneTurned.current) {
        L.rotation.z += (rollL - L.rotation.z) * kL
        Rh.rotation.z += (rollR - Rh.rotation.z) * kR
        // (item 1600: the left turned about its own up for the palm on the cheek, and back after; item 1947: the right, a bottle's cap twisted off)
        Rh.rotation.y += (yawR - Rh.rotation.y) * kR
        L.rotation.y += (yawL - L.rotation.y) * kL
      }
      // (item 1827: their arms with what they're acting out, those that are free)
      if (showing) {
        laid.l.copy(L.position).negate(); laid.r.copy(Rh.position).negate()
        layHand(A.p, L, -1)
        layHand(A.p, Rh, 1)
        laid.l.add(L.position); laid.r.add(Rh.position)
      }
      // (item 1529: what their doing leaves free for an action asked of them (begun from the next frame): a hand not at a sip, the soup, their
      // phone or what they read, a reach, their rain things, a door; not holding what's showing in it (a drink back from the fridge, a bag);
      // the other not with a briefcase in it as they walk; sat at the bar; eating)
      const fr = motionFree.current
      const both = !sipping && !praying && !pb && !rb && !showPhone && !showRead && !gearOn && !poseNow && !(tk >= 0) && !chopMove
      fr.right = both && rk <= 0 && !(held && (heldShown ? heldShown() : true))
      fr.left = both && !((walking || ground) && spec.briefcase)
      fr.sat = !walking && !ground && seat === SEAT
      fr.eating = eating
      letGo(plays, fr, nowMs)
      takeAsks(id, nowMs, fr, plays)
      // (item 1529: and now and then, sat at the bar with nothing to eat: a yawn in the deep night if they're one who gets sleepy; waiting long
      // for their food and getting cross, up for a look over the bar for it (game/guests/motionCues), each at its time in its window)
      if (fr.sat && !eating) {
        if (LATE.on && hash(id, 31) < 0.45) {
          const at = idleAt(id, YAWN_SALT, YAWN_EVERY, t)
          if (t >= at && idleDone.current.yawn !== at) { idleDone.current.yawn = at; if (t - at < 2) askMotion(id, 'yawn', nowMs, 1500) }
        }
        const fm = fume?.() ?? 0
        if (fm >= CRANE_FUME[0] && fm < CRANE_FUME[1]) {
          const at = idleAt(id, CRANE_SALT, CRANE_EVERY, t)
          if (t >= at && idleDone.current.crane !== at) { idleDone.current.crane = at; if (t - at < 2) askMotion(id, 'crane', nowMs, 1500) }
        }
      }
      // (item 1332: what they read on the left hand, turned before them as the pose has it whatever the hand's own turn, its grip at the hand's
      // middle; its other half shut as far as it is, its leaf and the leaf's outer half turned, the front card over the ring)
      const th = rb && reading ? fig.read[reading] : null
      if (rb && reading && th) {
        const r = RD_POSE
        th.rotation.set(r.tilt - Rh.rotation.x, r.yaw, r.roll)
        th.position.copy(RD_GRIP[reading]).applyEuler(th.rotation).negate()
        // (item 1966: in the right hand yet, the left not on it: where that would have it, with the right as it is)
        if (r.free > 0) th.position.addScaledVector(RD_V.copy(RD_FREE).add(L.position).sub(lp).sub(Rh.position).applyQuaternion(RD_QT.copy(Rh.quaternion).invert()), r.free)
        if (reading === 'cards') {
          const c = fig.read.cardLeaf
          if (c) { cardHoleAt(c.position, r.card); c.rotation.x = r.card }
        } else {
          const half = reading === 'book' ? fig.read.bookR : reading === 'menu' ? fig.read.menuR : fig.read.paperR
          const leaf = reading === 'book' ? fig.read.bookLeaf : reading === 'menu' ? fig.read.menuLeaf : fig.read.paperLeaf
          const tip = reading === 'book' ? fig.read.bookTip : reading === 'menu' ? fig.read.menuTip : fig.read.paperTip
          if (half) half.rotation.y = -r.shut * (Math.PI - 2 * FOLD[reading].v)
          if (leaf) leaf.rotation.y = r.leaf
          if (tip) tip.rotation.y = r.tip
        }
      }
      // (item 1961: the pencil in it, pointing as it's held in the body's frame whatever the hand's own turn; its other end down to rub with)
      if (fig.pencil) {
        const show = !!wp && wp.pencil
        fig.pencil.scale.setScalar(show ? 1 : 0)
        if (show && wp) {
          PENCIL_Q.copy(L.quaternion).invert()
          fig.pencil.quaternion.setFromUnitVectors(UP, PENCIL_V.copy(wp.axis).multiplyScalar(wp.flip ? -1 : 1).applyQuaternion(PENCIL_Q))
          fig.pencil.position.copy(PENCIL_V).multiplyScalar(wp.flip ? -(PENCIL.l - 2 * PENCIL.hold) : 0)
        }
      }
      // (item 2012: after something, or only as they're posed)
      // (over the bar they're sat at, or the till's marble as they pay: how far off its edge is, how high its top, in their own measure)
      const atBar = !walking && !ground && seat === SEAT, own = fit * spec.size
      if (atBar) { overIt.bar.top = barNow; overIt.bar.edge = BAR_NEAR / own } else { overIt.till.top = TILL_OVER / own; overIt.till.edge = TILL_NEAR / own - payNearer(spec.size) / 1.3 / own }
      reachBy.current = onPull ? AT_THE_DOOR : coatUp > 0.02 || (ga?.shoe?.k ?? 0) > 0 ? AT_A_FRONT : fe ? (fe.take < 0.02 && !fe.has && !(fe.rise > 0) ? AT_THE_LEAF : spec.size < 0.85 ? CHILD_FETCHING : FETCHING) : rk > 0 || eating || sipping || souping || chopMove || dashNow || workNow || gearOn || rice.k > 0 || onPull || poseNow === 'Wipe' || pose === 'Wash' ? (atBar ? overIt.bar : reachEasy?.() ? overIt.till : pose === 'Wash' ? AT_WORK : REACHING) : POSED
      if (import.meta.env?.DEV) fig.body.userData.reachAct = fe ? 'fetch' : rk > 0 ? 'pay' : souping ? 'soup' : dashNow ? 'dash' : sipping ? 'sip' : chopMove ? 'chops' : workNow ? 'work' : onPull ? 'pull' : coatUp > 0.02 ? 'coat' : (ga?.shoe?.k ?? 0) > 0 ? 'shoe' : gearOn ? 'gear' : rice.k > 0 ? 'rice' : eating ? 'eat' : `as ${pose ?? '-'}`
      // (the bowl in their hands, from when they've hold of it till it's down again: midway between them, as they are, tipped with them)
      if (soupKey) {
        if (souping && soupK > 0.17 && soupK < 0.89) {
          BOWL_C.copy(L.position).sub(SOUP_GRIP_R).add(BOWL_SIDE.copy(Rh.position).sub(SOUP_GRIP_L)).multiplyScalar(0.5)
          const lifted = BOWL_LIFT.get(soupKey) ?? { p: new THREE.Vector3(), q: new THREE.Quaternion() }
          L.parent!.localToWorld(lifted.p.copy(BOWL_C)).add(BOWL_DOWN)
          b.getWorldQuaternion(lifted.q).multiply(BOWL_TIP.setFromAxisAngle(X_AXIS, L.rotation.x * 0.8))
          BOWL_LIFT.set(soupKey, lifted)
        } else BOWL_LIFT.delete(soupKey)
      }
      // (item 1947: their rice, in the other hand from when it has it till it's down again, upright as it stood)
      if (rice.key) {
        if (rice.k < RICE_REACH_K) BOWL_LIFT.delete(rice.key)
        else {
          let up = BOWL_LIFT.get(rice.key)
          if (!up) BOWL_LIFT.set(rice.key, (up = { p: new THREE.Vector3(), q: new THREE.Quaternion() }))
          L.parent!.localToWorld(up.p.copy(RICE_MID))
          up.q.copy(tips!.bowlQ)
          rice.top.copy(up.p).y += tips!.riceUp
        }
        if (rice.k <= 0) rice.key = ''
      }
    }
    // (item 623, part three: the umbrella in the right hand, as open as it is, turned over as it is; the clear one see-through while it's
    // open; hidden as it stands in the stand)
    {
      const showUmb = !!ga && ga.umb >= 0 && !ga.pose.inStand && faded.current > GEAR_SHOWN
      if (rain.root.visible !== showUmb) rain.root.visible = showUmb
      if (showUmb && ga) {
        const p = ga.pose, fl = p.flip * p.flip * (3 - 2 * p.flip), m = rainMats()
        rain.root.scale.setScalar(gearScale)
        // (upright again over the stand)
        rain.root.rotation.set((Math.PI + umbHeld.back * (1 - p.reach)) * fl + 0.12 * (1 - fl), 0, -0.32 * (1 - fl))
        // (item 1686: blown inside out: leant over the way it's pulled and shaken as its cloth flaps; its ribs swung over (canopyScale's bloom))
        if (p.pull > 0 || p.flutter > 0) {
          const w = blowIn(fig.body, ga.wind), k = BLOW_TILT * p.pull * (1 - fl), wob = BLOW_WOBBLE * p.flutter
          rain.root.rotation.x += w.z * k + wob * Math.sin(t * 13.3)
          rain.root.rotation.z += -w.x * k + wob * Math.sin(t * 11.1 + 2)
        }
        canopyScale(p.open, rain.pivot.scale, p.bloom, p.flutter, t)
        // (item 1821: the rain ends on it and runs off its rim, open and not blown inside out)
        if (p.open > 0.5 && p.bloom < 0.3) kasaUp(rain.pivot, faded.current)
        const mat = gearMat(ga.umb === VINYL && p.open > 0.3 ? m.vinylOpen : m.canopy[ga.umb]), rod = gearMat(m.rod)
        if (rain.canopy.material !== mat) rain.canopy.material = mat
        if (rain.rod.material !== rod) rain.rod.material = rod
      }
      // (the folded raincoat: between the hands as it's folded, then in the left hand while they walk, on the floor by the stool while they sit)
      const showCoat = !!ga && ga.coat >= 0 && ga.bundle > 0 && faded.current > GEAR_SHOWN
      if (rain.bundle.visible !== showCoat) rain.bundle.visible = showCoat
      if (showCoat && ga && L && Rh) {
        const m = rainMats(), kk = fit * spec.size
        const bm = gearMat(m.bundle[ga.coat])
        if (rain.bundle.material !== bm) rain.bundle.material = bm
        rain.bundle.scale.setScalar(gearScale)
        if ((away?.() ?? false) && left.hasBundle) {
          // (item 1138: up from their place a while: left lying by the stool where it lay, not in their hand to the washroom)
          fig.root.updateWorldMatrix(true, false)
          AWAY_M.copy(fig.root.matrixWorld).invert().multiply(left.bundle)
          AWAY_M.decompose(rain.bundle.position, rain.bundle.quaternion, rain.bundle.scale)
        } else if (ga.bundle === 1) {
          GEAR_V.copy(L.position).add(Rh.position).multiplyScalar(0.5)
          GEAR_V.z += 0.03
          fig.root.worldToLocal(fig.body.localToWorld(GEAR_V))
          rain.bundle.position.copy(GEAR_V)
          rain.bundle.rotation.set(0, 0, 0)
        } else if (walking) {
          GEAR_V.copy(Rh.position)
          GEAR_V.y -= 0.07
          GEAR_V.z += 0.02
          fig.root.worldToLocal(fig.body.localToWorld(GEAR_V))
          rain.bundle.position.copy(GEAR_V)
          rain.bundle.rotation.set(0, 0, Math.PI / 2)
        } else {
          const lift = lifted.current ?? (ground ? 0 : seat)
          rain.bundle.position.set(0.22 / kk, -lift / kk + 0.0225 * gearScale, 0.12 / kk)
          rain.bundle.rotation.set(0, 0.4, 0)
          // (item 1138: where it lies, kept for while they're up and away from it)
          rain.bundle.updateWorldMatrix(true, false)
          left.bundle.copy(rain.bundle.matrixWorld)
          left.hasBundle = true
        }
      }
      // (item 1688: the raincoat off in their hands, from the moment it's off their shoulders till it's on the hook (and back): its loop between
      // their hands as far up from them as its shoulders are while they hold it by them, at them as they hold it by its loop to the hook; its
      // back to them as they hold it up, turned as it hangs on the rack as they hang it)
      {
        const c = ga?.coatPose
        const showHeld = !!ga && ga.coat >= 0 && !!c && (c.held > 0.02 || (c.reach > 0.02 && !c.onHook)) && faded.current > GEAR_SHOWN
        if (rain.coat.visible !== showHeld) rain.coat.visible = showHeld
        if (showHeld && ga && c && L && Rh) {
          const m = rainMats()
          const cm = gearMat(m.bundle[ga.coat])
          if (rain.coat.material !== cm) rain.coat.material = cm
          rain.coat.scale.setScalar(gearScale)
          const byLoop = Math.min(1, c.reach)
          rain.coat.position.copy(L.position).add(Rh.position).multiplyScalar(0.5)
          rain.coat.position.y += COAT_SHOULDER * gearScale * (1 - byLoop)
          rain.coat.quaternion.copy(COAT_FACING)
          if (byLoop > 0 && ga.hookQ) {
            fig.body.getWorldQuaternion(BODY_Q).invert()
            rain.coat.quaternion.slerp(HOOK_Q.copy(BODY_Q).multiply(ga.hookQ), byLoop)
          }
          // (swung as it's shaken: its hem behind the snap)
          rain.coat.rotateX(0.18 * c.shake * (1 - byLoop))
        }
      }
      // (item 1823: its hood while it's on them, over their hair or their hat as it goes under it, or down on their shoulders; not a rider's, their helmet
      // on and their box on their back)
      if (rain.hood) {
        const up = ga && ga.coat >= 0 && ga.worn && !hat && ga.hood && ga.hood.t >= 0 ? ga.hood.up : -1
        const showHood = (up > 0.02 || (up >= 0 && hoodOver.lies)) && faded.current > GEAR_SHOWN
        if (rain.hood.visible !== showHood) rain.hood.visible = showHood
        if (showHood && ga) {
          if (rain.hood.material !== fig.mesh.material) rain.hood.material = fig.mesh.material
          const shape = rain.hoods![ga.coat]
          if (rain.hood.geometry !== shape) rain.hood.geometry = shape
          poseHood(rain.hood, up, hoodOver)
          // (down on their shoulders, it stays there as they turn their head)
          if (up < 1 && fig.head) {
            HOOK_Q.identity().slerp(BODY_Q.copy(fig.head.quaternion).invert(), 1 - up)
            rain.hood.quaternion.premultiply(HOOK_Q)
            rain.hood.position.applyQuaternion(HOOK_Q)
          }
          // (where it is on their head, for the head's bone to move it from: from its shape's points (up at their head) down to its own frame, posed, and
          // back up)
          rain.hood.updateMatrix()
          rain.hood.bindMatrix.multiplyMatrices(HOOD_TO, rain.hood.matrix).multiply(HOOD_FROM)
        }
      }
      // (the raincoat on: its picture over their clothes' while they wear it, and its vinyl's light (item 1856))
      const cl = clothes.current
      if (cl) {
        const want = ga && ga.coat >= 0 && ga.worn ? coatPictures()?.[ga.coat] ?? cl.outfit : cl.outfit
        if (want && cl.mat.map !== want) { cl.mat.map = want; cl.wear(wornFeel(spec.outfit, want !== cl.outfit)) }
        const under = want !== cl.outfit
        for (const o of [fig.pins, fig.trimL, fig.trimR]) o?.scale.setScalar(under ? 0 : 1)
        fig.tail?.scale.copy(under ? TAIL_TUCK : WHOLE)
        // (item 1929: the rain on whoever's out in it with no umbrella over them (guestbar/doorRain: it lands on them, and tells how wet their raincoat is);
        // wet themselves as the shop says they are, their hair sooner than their clothes; dry under a raincoat, which stands in beads a while after)
        const coatOn = !!ga && ga.coat >= 0 && ga.worn, wet = cl.soak.value
        const out = WET_STEP.falls && walking && fig.head && !(showUmb && ga!.pose.open > 0.5) ? headOut(fig.head, RAINED_MID, RAINED_ROUND, coatOn) : null
        wet.x = coatOn ? 0 : ga?.soak ?? 0
        wet.y = Math.min(1, wet.x * 1.6)
        wet.z = coatOn ? Math.min(1, Math.max(0, wet.z + (out && out.wet > 0.05 ? dt / COAT_BEADS_S : -dt / COAT_DRY_S))) : 0
        if (wet.z > 0) wet.w = t % 1000
      }
    }
    // (what's in their hands, shown by its part of the one mesh being its size, hidden by its being nothing)
    if (fig.chop) {
      // (item 1565: in the hand from the moment it's closed on them on the rest till they're laid back on it (chopHold's chopsUp); between
      // lying as they lay and held to eat with as they're taken up and laid down (pairIn))
      const tin = pairIn(hold)
      if (tin < 0 || !L) { fig.chop.scale.setScalar(0); chopSet.lie = false }
      else {
        // (the tips at the plate, or at the mouth: their way from the hand in the figure's frame, taken into the hand's (turned about x))
        const to = eatNow ? EAT_AIM : reach ?? CHOP_PLATE
        chopDir.copy(to).sub(L.position).normalize().applyAxisAngle(X_AXIS, -L.rotation.x)
        chopQ.setFromUnitVectors(UP, chopDir)
        if (tin >= 1 || !pm) {
          fig.chop.scale.setScalar(1)
          fig.chop.position.set(0, 0, 0)
          fig.chop.quaternion.slerp(chopQ, follow(dt, eatNow ? 26 : 14))
          chopSet.lie = false
        } else {
          // (the bar's pair as the hand's would lie there, in the hand's frame as it is this frame)
          L.updateWorldMatrix(true, false)
          CH_L.copy(L.matrixWorld).invert().multiply(lieMatrix(pm, CHOP_LEN, CH_W))
          CH_L.decompose(CH_P, CH_Q, CH_S)
          if (hold.beat === 'take') {
            // (taken up: as it lay when the hand closed on it, kept so in the hand as it's lifted, turned in from there; wanted again on the
            // way down to the rest with it, from as it is)
            if (!chopSet.lie) {
              if (fig.chop.scale.x > 0.01) { chopSet.p.copy(fig.chop.position); chopSet.q.copy(fig.chop.quaternion); chopSet.s.copy(fig.chop.scale) }
              else { chopSet.p.copy(CH_P); chopSet.q.copy(CH_Q); chopSet.s.copy(CH_S) }
              chopSet.lie = true
            }
            fig.chop.position.copy(chopSet.p).multiplyScalar(1 - tin)
            fig.chop.quaternion.copy(chopSet.q).slerp(chopQ, tin)
            fig.chop.scale.copy(chopSet.s).lerp(ONE3, tin)
          } else {
            // (laid down: from as it was held as the put began, turned out on the way to lie just where the bar's will, kept in the hand till the
            // hand's coming down onto the rest with it (barHands' pairLaid))
            if (!chopSet.lie) { chopSet.p.copy(fig.chop.position); chopSet.q.copy(fig.chop.quaternion); chopSet.s.copy(fig.chop.scale); chopSet.lie = true }
            const w = 1 - tin
            fig.chop.position.copy(chopSet.p).lerp(CH_P, pairLaid(hold))
            fig.chop.quaternion.copy(chopSet.q).slerp(CH_Q, w)
            fig.chop.scale.copy(chopSet.s).lerp(CH_S, w)
          }
        }
      }
      // (item 1947: open on the way to a piece, shut on it as wide as it is (roasting/morsel hangs it there))
      const out = eatNow && !inHand ? tipsApart(tips?.wide ?? 0) + TIPS_OPEN * eb.open : 0
      apart.current += (out - apart.current) * follow(dt, 30)
      if (fig.chopL) fig.chopL.rotation.z = apart.current
      if (fig.chopR) fig.chopR.rotation.z = -apart.current
    }
    // (item 1565: the tissue in the right hand, from the drawer (the drawer's sheet pulled out) through the wipe till it's put down by the
    // plate; cut short (up and off, a stretch), gone quickly rather than in a frame)
    if (fig.tissue) {
      const inHand = poseNow === 'Wipe' && wipeT >= WIPE_TISSUE_AT && wipeT < WIPE_END_MS - WIPE_PUT_MS * 0.15
      // (crumpled up in the hand on its way down to the plate, about the size of the one the bar leaves there as it lets go)
      const want = wipeT < WIPE_REACH_MS + WIPE_MOUTH_F ? 1 : 1 - 0.55 * THREE.MathUtils.smoothstep((wipeT - WIPE_REACH_MS - WIPE_MOUTH_F) / WIPE_PUT_MS, 0, 0.6)
      const was = tissueShown.current
      tissueShown.current = !inHand ? was * (1 - follow(dt, 16)) : was < want ? Math.min(want, was + dt / 0.12) : want
      if (tissueShown.current < 0.02) tissueShown.current = 0
      fig.tissue.scale.setScalar(tissueShown.current)
    }
    // (the phone: out of the pocket and back into it with the beats; taken from them part way (their food come, a word), put away quickly
    // rather than gone in a frame)
    phoneShown.current = pb ? pp.shown : stowed ? 0 : phoneShown.current * (1 - follow(dt, 14))
    if (phoneShown.current < 0.02) phoneShown.current = 0
    fig.phone?.scale.setScalar(phoneShown.current)
    // (item 1966: told of while it's in the hand: their food come, it's put away from there)
    if (fig.phone && !ground && !walking && phoneShown.current > PHONE_THERE && !gc) { if (PHONES_HELD.get(id) !== fig.phone) PHONES_HELD.set(id, fig.phone) } else if (PHONES_HELD.get(id) === fig.phone) PHONES_HELD.delete(id)
    // (item 1951: the finger for its screen, in the hand till the hand's nearly there; and what's on the screen, its light on their face, gone with it)
    pointShown.current = pb && !sipping ? pp.point : pointShown.current * (1 - follow(dt, 16))
    if (pointShown.current < 0.02) pointShown.current = 0
    fig.point?.scale.setScalar(pointShown.current)
    if (fig.screen) {
      if (pd) {
        showScreen(fig.screen, pd, t)
        screenGlow(pd, fig.screen.phoneGlow.value)
        fig.body.localToWorld(fig.screen.phoneFrom.value.copy(pp.screen))
      } else if (fig.screen.phoneGlow.value.x > 0) { if (fig.screen.phoneGlow.value.multiplyScalar(1 - follow(dt, 14)).lengthSq() < 1e-5) fig.screen.phoneGlow.value.setScalar(0) }
    }
    // (item 1332: what they read, the same way; the one they were at kept as it's put away)
    // (out of the hand as it's drawn out of the jacket, and into it as it goes in: as quick both ways)
    // (the menu: as it is there, one lying in the drawer and one in their hands the same: taken over at once)
    readShown.current = rb ? (reading === 'menu' ? RD_POSE.shown : readShown.current + Math.max(-dt / 0.1, Math.min(dt / 0.1, RD_POSE.shown - readShown.current))) : readShown.current * (1 - follow(dt, 14))
    if (readShown.current < 0.02) readShown.current = 0
    if (rb && reading) readThing.current = reading
    {
      const th = readThing.current, s = readShown.current
      if (rb && reading) fig.read[reading]?.position.multiplyScalar(s)
      fig.read.book?.scale.setScalar(th === 'book' ? s : 0)
      fig.read.cards?.scale.setScalar(th === 'cards' ? s : 0)
      fig.read.paper?.scale.setScalar(th === 'paper' ? s : 0)
      fig.read.menu?.scale.setScalar(th === 'menu' ? (rb ? s * RD_POSE.size : s) : 0)
    }
    // (item 1138: not while they're up from their place a while: it's lying by their stool)
    const isAway = away?.() ?? false
    // (item 1864: stood on the ground (`ground`), in the hand too, not by a stool there isn't)
    const afoot = walking || ground
    fig.carried?.scale.setScalar(spec.briefcase && afoot && !(isAway && (left.hasParked || spec.hold?.stow)) ? 1.4 : 0)
    // (item 1864: a shopping bag hanging straight down from the hand however it's turned, its mouth up, swinging behind it as they walk)
    if (spec.tote && fig.carried && Rh) {
      fig.carried.rotation.set(-Rh.rotation.x - (spec.hold?.still ? 0 : TOTE_SWING * walk * Math.sin(ph - 0.7)), 0, Math.PI)
      fig.carried.position.set(0, 0, 0.02)
      // (item 1946: a case on its wheels: on the floor under the hand wherever that's got to, up with it only over the door's steps)
      const rolls = !!spec.hold?.wheels && fig.carried.scale.x > 0
      fig.carried.matrixAutoUpdate = !rolls
      if (rolls) {
        fig.body.updateMatrix()
        Rh.updateMatrix()
        const at = DOWN_M.multiplyMatrices(fig.body.matrix, Rh.matrix).elements
        CASE_M.makeRotationZ(Math.PI).scale(CASE_K).setPosition(at[12], REST.R.y + TOTE_OVER * stance.up, at[14] + 0.02)
        fig.carried.matrix.copy(DOWN_M).invert().multiply(CASE_M)
        fig.carried.matrixWorldNeedsUpdate = true
      }
    }
    // (by the stool while they sit: in the figure's frame, which is scaled to their size and lifted to the seat)
    if (fig.parked) {
      // (on the floor by the stool, however far up onto the seat they've got)
      const kk = fit * spec.size, lift = lifted.current ?? (walking || ground ? 0 : seat)
      if (spec.briefcase && isAway && left.hasParked) {
        // (item 1138: up from their place a while: left lying by the stool where it lay, not in their hand to the washroom)
        fig.root.updateWorldMatrix(true, false)
        AWAY_M.copy(fig.root.matrixWorld).invert().multiply(left.parked)
        AWAY_M.decompose(fig.parked.position, fig.parked.quaternion, fig.parked.scale)
      } else if (spec.briefcase && !afoot && !spec.hold?.stow) {
        fig.parked.position.set((seat === BENCH_SEAT ? BY_BENCH.x : spec.tote ? -0.25 : -0.22) / kk, -lift / kk, (seat === BENCH_SEAT ? BY_BENCH.z : 0.12) / kk)
        fig.parked.rotation.set(0, 0.3, 0)
        fig.parked.scale.setScalar(spec.tote ? 1 : 1.4 / spec.size)
        // (item 1138: where it lies, kept for while they're up and away from it)
        fig.parked.updateWorldMatrix(true, false)
        left.parked.copy(fig.parked.matrixWorld)
        left.hasParked = true
      } else fig.parked.scale.setScalar(0)
    }
    // (item 1864: what's on their back put down there as they sit, its belts with nobody in them away; left there while they're up a while; on
    // again as they go)
    if (fig.down && fig.worn && fig.belts) {
      const put = !afoot || (isAway && left.hasParked)
      fig.belts.scale.setScalar(put ? 0 : 1)
      fig.worn.matrixAutoUpdate = !put
      if (put) {
        fig.root.updateWorldMatrix(true, false)
        fig.body.updateMatrix()
        if (afoot) DOWN_M.copy(fig.root.matrixWorld).invert().multiply(left.parked)
        else {
          const kk = fit * spec.size, lift = lifted.current ?? seat, bench = seat === BENCH_SEAT
          DOWN_M.makeTranslation((bench ? BY_BENCH.x : fig.down.x) / kk, -lift / kk, (bench ? BY_BENCH.z : fig.down.z) / kk).multiply(bench ? fig.down.bench : fig.down.stool)
          left.parked.multiplyMatrices(fig.root.matrixWorld, DOWN_M)
          left.hasParked = true
        }
        // (its part's in the body's, which breathes and leans: undone)
        fig.worn.matrix.copy(fig.body.matrix).invert().multiply(DOWN_M)
        fig.worn.matrixWorldNeedsUpdate = true
      } else {
        // (as it's made, on them)
        fig.worn.position.set(0, 0, fig.down.near); fig.worn.quaternion.identity(); fig.worn.scale.setScalar(1)
      }
    }
    // (the face: their mood; blinking now and then; delighted when the food's just come; chewing; talking)
    const delighted = since >= 0 && since < 1.2
    // (item 1855: a good meal's gladness comes and goes over the minute it's on them, the eyes open between)
    if (mood !== 'joy' && !delighted) gladAt.current = -1
    else if (gladAt.current < 0) gladAt.current = nowMs
    const joy = gladAt.current >= 0 && (!!ground || gladShows(id, (nowMs - gladAt.current) / 1000))
    // (a word of theirs up: said in phrases, a breath between (the mouth's syllables are the face's life's); and (item 1099) their own line
    // over their head as it's said, at their pace, the mouth still once it's out, as the staff's go with their words)
    // (item 1332: going over their word cards, mouthing the word to themselves as they look at it and as they look up from it to recall it)
    const murmur = !!rb && reading === 'cards' && ((rb.beat === 'read' && rb.k > 0.35) || rb.beat === 'up')
    // (item 1947: at their food, a word of theirs with nothing in their mouth, the tips held over the plate)
    const talking = eating ? saying && !chewing && between(mealNow) : saying || murmur || (!!talk && !hearing && turnTalk)
    // (the deep night: some, sat with nothing to do, sleepy (item 368))
    const sleepy = calm && !eating && LATE.on && hash(id, 31) < 0.45
    // (getting cross, sat waiting: the mark by the head and the frown together, the steam with the rage (item 347; item 1901: at the same marks as the face
    // over their head turns, game/guests/guestFace); walked out angry, all of it)
    const f = Math.max(fume?.() ?? 0, mood === 'mad' ? 1 : mood === 'cross' ? CROSS_FUME : 0)
    if (fig.head && fx.g.parent !== fig.head) fig.head.add(fx.g)
    fx.g.visible = f >= CROSS_FUME
    if (fx.g.visible) {
      // (the steam, past nine tenths (item 534, scene/angerPuffs): bursts of puffs out of the crown, more and oftener as they get crosser;
      // the mark beside the head swells just before each burst (the wind-up) and gives as it goes)
      fx.steam.update(t, f >= RAGE_FUME, Math.min(1, Math.max(0, (f - RAGE_FUME) / (1 - RAGE_FUME))))
      const beat = Math.max(0, Math.sin(t * (f >= RAGE_FUME ? 9 : 6)))
      fx.vein.scale.setScalar((0.1 + 0.08 * Math.min(1, (f - CROSS_FUME) / (1 - CROSS_FUME))) * (1 + 0.12 * beat + 0.22 * fx.steam.windUp(t) - 0.1 * fx.steam.give(t)))
    } else fx.steam.update(t, false, 0)
    // (their mood's face (the food just come, cross, sad, sleepy, chewing), through the face's life (game/faceLife, item 368): a blink at no
    // fixed beat that closes and opens, now and then twice; a new face through a blink; the mouth in syllables while a word's up, a laugh
    // between a delighted one's words; a glance aside now and then while they sit at ease, the eyes first where the head's turning)
    // (item 625: laughing at something on their phone, unless they're cross)
    // (item 1951: a smile at what's on it; a word into it)
    const phoneOk = !!pd && (!mood || mood === 'joy') && f < 0.55, phoneLaugh = phoneOk && pb?.beat === 'laugh' && pb.k < 0.8, phoneSmile = phoneOk && pd.smile > 0.5
    // (item 1529: an action's face over theirs while it's mostly in: eyes shut over their hands together, a laugh, a yawn's open mouth)
    const want: Expr = mx.face ?? (savour ? 'chew' : joy && !chewing ? 'happy' : phoneLaugh ? 'laugh' : phoneSmile ? 'happy' : mood === 'mad' || mood === 'cross' || (f >= CROSS_FUME && !eating) ? (faceOnly && mood === 'mad' ? 'rage' : 'mad')
      : mood === 'sad' || mood === 'glum' ? (faceOnly && mood === 'sad' ? 'cry' : 'sad') : sleepy ? 'tired' : 'idle')
    // (item 1855: by the faces' own clock, not the shop's: at x2 a blink was gone in two frames)
    const ways = (voice.current ??= guestVoice(id))
    const tf = clock ? faceTime() : (faceT.current += Math.min(0.1, delta)), fl = (life.current ??= newFaceLife(id * 1.618 + 0.5, want, tf, ways.blink))
    const yawNow = look.current.yaw
    const headTurn = dt > 0 ? (yawNow - headYaw.current) / dt : 0
    headYaw.current = yawNow
    // (item 1827: sat for a picture of one (FaceOnly), it's on them at once, the eyes open, no blink or glance due)
    if (faceOnly) holdFace(fl, tf, want)
    // (what they're acting out has its own face, at once; and the red, the blue, the pale of it over their head)
    // (item 1868: and their mouth with what they drink, at once, no blink between: pursed to it, full, a breath out after. Item 1947: and open for a bite as it comes
    // to their lips, shut on it as the teeth meet: the jaw's own from there)
    const sf = drinks > 0 || (sipping && !souping) ? sipFace(souping ? 0.42 + 0.24 * lips : pose === 'Gulp' ? 0.42 + 0.24 * lips : sipK, gulper, gulpNow) : null
    // (their sheet has no proud face: the crew's alone, in the character panel)
    if (showing && A.face && A.face !== 'proud') { holdFace(fl, tf, A.face); setExpr(A.face) } else if (eatNow && eb.gape && !mx.face) { holdFace(fl, tf, 'talk'); setExpr('talk') } else if (sf && !mx.face) { const f = sf === 'press' ? 'chew2' : sf; holdFace(fl, tf, f); setExpr(f) } else {
      const lifeNow = faceNow(fl, tf, want, { free: calm && !eating && !talking && want === 'idle', turn: headTurn, talk: talking,
        mouth: saying ? mouthAt(own.mouth, performance.now() - own.at) : undefined, rate: murmur ? 0.7 : ways.rate, loud: murmur ? 0 : ways.loud })
      setExpr(guestFrame(lifeNow.face as Expr, lifeNow, jaw, chewing))
    }
    washHead(skins.current, wash.current, showing ? A.s.mood : null, showing ? A.p.tint : 0)
    // (item 2012, last of all: their hands no further off than a short arm goes, their body after them)
    const got = ga?.fetch?.on && ga.fetch.has ? ga.fetch : null, gotIn = got && (got.left ? L : Rh)
    if (gotIn && fig.body) { fig.body.updateMatrix(); TAKEN_AT.copy(gotIn.position).applyMatrix4(fig.body.matrix) }
    reaching.into = gear?.()?.door?.into ?? null
    applyReach(reaching, dt, reachBy.current)
    // (item 1931: what they've taken at the fridge, in the hand that took it till it's across to their right)
    if (heldRef.current && L && Rh && (got || fetchHeld.current)) {
      if (gotIn && fig.body) { fig.body.updateMatrix(); TAKEN_AT.applyMatrix4(TAKEN_M.copy(fig.body.matrix).invert()).sub(gotIn.position); const { out, down } = offShelf(TAKEN_AT.length(), got!.take, TAKEN_BY); TAKEN_AT.set(TAKEN_AT.x * out, TAKEN_AT.y * down, TAKEN_AT.z * out) } else TAKEN_AT.set(0, 0, 0)
      const across = got && !got.left ? THREE.MathUtils.smoothstep(got.pass, 0.42, 0.58) : 1
      holdTaken(heldRef.current, L, Rh, across, FETCH_V.set(heldBy * heldSide.current * across, HELD_Y, 0.03), TAKEN_AT)
      fetchHeld.current = !!got
    }
    // (item 1133: where the reaching hand is now, for what's held in it)
    if (reachHand && fig.handL && (reachOut?.() ?? 0) > 0) reachHand(fig.handL.getWorldPosition(REACH_HAND))
  })

  const k = fit * spec.size
  return (
    // (sat, the round body sits on the stool's seat; standing or walking, on the floor: its height eased there each frame (lifted))
    <group ref={outer}>
      <group ref={inner} scale={k}>
        {/* (the chopsticks and their bite, the phone, the briefcase in hand and by the stool: parts of the one mesh) */}
        <primitive object={fig.root} />
        {/* a drink held in the right hand */}
        <group ref={heldRef} name="held" visible={!!held} position={[0, HELD_Y, 0.03]} scale={1.1}>{held}</group>
        {/* (item 1134) worn: a hat on the head, a pack on the back (put on their parts at their first frame at rest) */}
        {hat && <group ref={hatRef}>{hat}</group>}
        {pack && <group ref={packRef}>{pack}</group>}
      </group>
    </group>
  )
}
useGLTF.preload(URL)
// (and the pictures, from the start: a customer coming in never waits on them, so never holds up what's drawn round them)
if (typeof window !== 'undefined') useLoader.preload(THREE.TextureLoader, PICTURE_URLS)
