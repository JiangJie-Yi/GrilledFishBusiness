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
 * (Item 1615, the owner's 「貓咪躲雨應該是跑到階梯上，然後它應該是沿著邊邊走。」) Its dry spot is up on the way in's upper step at its ends
 * now (strayCats' dryWays): from the bins' end along the building's foot, under the menu board between its boards, round the stone lantern's
 * front and up onto the step's end in a leap from the gravel, turned along the step in the air; from the door's end along the bed's end and
 * the bamboo's pot to the step's other end, the same. Out again: its front turned out toward the step's edge about its hind paws (the step's
 * too narrow to turn round on), down onto the gravel in a leap, turned out to the street in the air. A hop (strayCats' hopAt: gathered, the
 * leap, landed, as up onto the dumpster's lids) on the way's own hops only, through it minding no one; its ground the steps' top where it's
 * on them (catFloor: the owner's way out to it keeps the street's, CAT_FEED.groundW). Up on the step the customers going in and out down its
 * middle come as near as under the eave before it's off (SHELTER_NEAR); someone closer, down off it and away (wayOff).
 * (Item 1367, the owner's 「貓咪走路太呆版有時候會跑、跳或是跳上垃圾桶上」「玩耍或是在地上打滾給老闆摸」: game/world/catPlay) Now and then a
 * stretch of its way at a run, up from its walk to a gallop and back down (catRomp: its legs' round of steps a gallop's, its body rocking,
 * off the ground between its strides); up onto the dumpster's lids (one of its stops at the bins): eyeing them, gathered, a leap near
 * straight up close before them and over onto them, turned round, sat up there a while looking out over the street, to their edge, a look
 * down and off again (its lowest point on the leap's arc, pitched as it goes; up there, all of it over the lids' top as it is under it,
 * beads and handles and all), off at once if someone comes close, it rains, or a lid's lifted (the lid waits for it: dumpster); a leaf blown
 * in along the earth, stalked, pounced on, batted on ahead, pounced on again till the wind takes it off (playAt; the leaf a few faces of its
 * own); a roll on its back in the dust (rollAt: the whole of it turned over about its length, its lowest point of all on the ground). Fed,
 * it rolls over for him once it's eaten, its belly up, and lies so till he's rubbed it (CAT_FEED.roll, belly, rubbed: staff/Boss).
 * (Item 2010, the owner's 「貓咪不會從側邊出現或消失，然後因為垃圾桶移到後方，所以有6成比例的活動地點都在後院，有時候會翻找廚餘桶，並窩在紙箱內or紙箱回收區。」:
 * game/world/catHome) It lives here now: at home in the yard behind (the yard's own street, all it's drawn in turned half round for as long as it's there: `goTo`),
 * one thing after another there (`nextThing`: asleep on the flat cardboard, in the box, in the food drum from the stack beside it, on the low wall, the dumpster's lids),
 * and round the house's side to the front and back again on its own feet (`legOver`: its visit there as ever), never faded in or out: out of sight only shut in the
 * big carton among the cardboard, its lid hung to behind it (`putAway`), where another of the four may come out in its place (`comeOut`).
 */
import { memo, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { CAT_COATS, HOP_LAND, OUT_PACE, SHAKE_S, SHELTER_NEAR, catWay, catWet, catYield, hopAt, hopGather, hopLeap, planCatVisit,
  planRainVisit, rainCover, RUN_NEAR, shelterMost, shelterNext, shelterYaw, stepTop, wayFromShelter, wayOff, type CatCoat, type CatHop, type CatPivot,
  type CatPoint, type CatStop, type CatStreet, type CatVisit, type ShelterStage, type Sheltered, BOARD_SHARE, wayToShelter } from '@/game/world/strayCats'
import { EAVE_STEPS } from '@/game/guests/eaveWait'
import { BEG_WAIT, BITE_REACH, BITE_TEAR, BITE_TUG, EAT_S, ROLL_FED, ROLL_FED_MOST, begNext, begSpot, begs, besideCat, biteDrawn, bitePull, biteShown, biteSide,
  biteTear, biteU, boutOf, meowGap, tugOf, tuftsClear, type BegStage } from '@/game/world/catFeed'
import { DOWN_TILT, PERCH, PLAY_RUN, ROLL_BEATS, ROLL_REACH, UP_REAR, catRomp, leapAt, leapDown, leapUp, lidOf, lidTop, playAt, rollAt, rollLen,
  rompPace, type Leap, type RollBeat } from '@/game/world/catPlay'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { paintable, thinWithFade } from '@/scene/people/rigidSkin'
import { gradientMap } from '@/scene/people/Person3D'
import { FIGURE_BOXES, GRABBING } from '@/scene/people/FigureHit'
import { BlobShadow } from '@/scene/effects/BlobShadow'
import { warmLater } from '@/scene/render/Prewarm'
import { tick } from '@/scene/kit/speed'
import { getClock } from '@/ui/kit/clockStore'
import { Html } from '@/scene/interact/Html'
import { HOVER, glowOff, glowOn } from '@/scene/interact/hoverGlow'
import { FIGURE_CURSOR, aimTip, setTip } from '@/scene/interact/hoverTip'
import { NO_POINTER, zr } from '@/scene/interact/htmlProps'
import { Glyph } from '@/ui/art/GameIcons'
import { glyphCursor, glyphPicture } from '@/ui/art/glyphs'
import { CAT_FEED, CAT_PET } from '@/shops/grill/bar'
import { PET_STAND, PET_WAIT_MOST, petLen, petSide } from '@/game/world/catPet'
import { SHOP } from '@/game/world/shopState'
import { getEdit } from '@/shops/grill/edit'
import { chirpSound, growlSound, meowSound } from '@/shops/grill/sounds/catSound'
import { FISH_HALF, FISH_K, FISH_URL, biteFish, makeCatFish, setCatFish } from './catFish'
import { MAX_BITES } from '@/shops/grill/roasting/pieceLook'
import { PLATE_FOOT_W, PLATE_R_W, PLATE_URL, fishOnPlate, makeCatPlate, placeIn, placePlate } from './catPlate'
import { PUDDLE_WADERS, TUFT_ROOTS, WATER_GROUND } from './ground'
import { CAT_HALF, WATER_KEEP, begDry, dodgeWay, dryVisit, nearWater } from '@/game/world/catPuddles'
import { turnedWater, type YardStreet } from '@/game/world/yardCats'
import { DEN_REST, DEN_SWAP, HOME_NEAR, JOG, RIM_REACH, RUM, RUM_S, denFlap, dryPlace, errandTo, fleeTo, goesOut, homeOn, homeTop, homeWay, homeYaw, inTheYard, jogAt, nextHome,
  rumAt, rumDeep, rumFrom, rumIn, rumLid, rumOff, tallyOn, tripSide, underRoof, type Errand, type HomeAt, type HomeMap, type HomePlace, type HomeTally, type RumAt,
  type RumStage } from '@/game/world/catHome'
import { isNight } from '@/game/world/clock'
import { HOLD_LOW, LIFT_ROOM, SWING_Z, besideRay, dropAt, holdAt, nearestSeen, onRay, rejoin, roomAt, swingStep, type CatRay, type HeldPoint, type Swing,
  type Unseen } from '@/game/world/catLift'
import { RAIN_NOW } from './shopFront'
import { catHurry, catStay } from '@/game/world/rainLook'
import { THUNDER_JOLT } from '@/scene/effects/lightning'
import { FRIGHT, frightAt, frightCalmIn, frightRuns, type Fright } from '@/game/world/catFright'
import { DUMPSTER_LIDS } from './dumpster'
import { FOOD_DRUM_LID } from './foodDrum'
import { CAT_DEN } from './paperArea'
// (item 1786: the cardboard box by the steps, a kitten's to play in now and then)
import { BOX, BOX_CLEAR, BOX_DUCK, BOX_IN, BOX_S, BOX_SPOT, boxBeatAt, boxHop, boxHopAt, boxLeave, boxLie, boxLine, boxOk, boxRejoin, boxSheltered, boxToFront,
  boxStay, boxTurnOff, duckDown, duckStep, headingOf, inBox, KICK, patDown, patsBy, perchStep, planBoxBeats, rockTilt, ROLL_MOST, rollMay,
  type BoxBeat, type BoxBeatAt, type BoxHop, type BoxHopAt, type BoxNow, type BoxPerch, type BoxPlan, type BoxStage, type BoxWhen,
  type PerchStage as BoxPerchStage, type RollNow } from '@/game/world/catBox'
import { CAT_BOX } from './catBox'
// (item 1851: its back's joint, each coat's way of going, over on its back, a stretch: guestbar/catMoves)
import { BACK, MANNER, SPINE, STRETCH_S, backWalk, overPose, overTurn, splitSpine, squint, stretchPose, type Manner, type Rubbed } from './catMoves'
import { boxPat, boxScratch, boxThump } from '@/shops/grill/sounds/cardboardSound'
import { VAN_NOW, alongVan } from './vanNow'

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
// (item 1851: a walk's round 0.26 m of the cat's, it was 0.19 (1.7 rounds a second, its legs hardly swung), a trot's 0.38, it was 0.3)
export const STRIDE = 0.26 * CAT_SCALE, TROT_STRIDE = 0.38 * CAT_SCALE
/** (item 1367) at a run now and then (catPlay's catRomp): its gallop's pace and how far a round of its steps carries it (a cat at a run, 2 m/s,
 * its round 0.6 m: three and a third rounds a second); creeping up on a leaf, its round (short: low and slow, its paws put down softly) */
export const GALLOP = 2.0 * CAT_SCALE, GALLOP_STRIDE = 0.6 * CAT_SCALE, CREEP_STRIDE = 0.12 * CAT_SCALE
/** (item 1281) hurrying through the rain: its trot (item 1240's: its diagonal pairs of legs together, its body a little down in front, its
 * head out, its tail low), quicker than one trotting off from someone (its legs' round as long, more of them a second: 3.3 to its 2.8) */
// (item 1821: by how hard it rains, game/world/rainLook's catHurry of it)
export const RAIN_TROT = 1.0 * CAT_SCALE
/** how far in from its way's ends at the front (round the corners there) nothing's begun: a run, the owner come out to stroke it */
const END_KEEP = 0.35
// (item 1744b: the front's straight, reused each frame)
const PET_ENDS: [number, number] = [0, 0]
/** the longest it waits for someone in its way before it turns back (s) */
const WAIT_MOST = 9
/** what it's called, by its coat */
export const COAT_NAME: Record<CatCoat, string> = { chatora: '茶虎', kijitora: '虎斑', mike: '三花', hachiware: '黑白賓士' }
export const CAT_TIP_TITLE = '野貓'
/** (item 2010) it lives behind the shop: at the front, passing or asking for a fish */
const catTipHint = (coat: CatCoat, beg = false) => (beg ? `後院的${COAT_NAME[coat]}貓，在門口討魚吃` : `後院的${COAT_NAME[coat]}貓，繞到店門口走走`)
/** about the yard; what it's at there: asleep on the flat cardboard, in the food drum, on the low wall, under the roof out of the rain */
const catTipYard = (coat: CatCoat) => `住在後院的${COAT_NAME[coat]}貓，正在巡地盤`
const catTipNap = (coat: CatCoat) => `後院的${COAT_NAME[coat]}貓，窩在紙箱堆上睡覺`
const catTipRummage = (coat: CatCoat) => `後院的${COAT_NAME[coat]}貓，在翻廚餘桶找吃的`
const catTipWall = (coat: CatCoat) => `後院的${COAT_NAME[coat]}貓，坐在矮牆上看巷子`
const catTipRoof = (coat: CatCoat) => `後院的${COAT_NAME[coat]}貓，在遮雨棚下躲雨`
/** what a visit's cat is called, about its way */
const catTipOf = (v: CatVisit) => (v.yard ? catTipYard(v.coat) : catTipHint(v.coat, !!v.beg))
/** (item 1281) under the eave, keeping out of the rain */
const catTipDry = (coat: CatCoat) => `後院的${COAT_NAME[coat]}貓，在屋簷下躲雨`
/** (item 1974) and one under the menu board */
const catTipBoard = (coat: CatCoat) => `後院的${COAT_NAME[coat]}貓，鑽到菜單看板下躲雨`
/** (item 1367) up on the dumpster's lids */
const catTipPerch = (coat: CatCoat) => `後院的${COAT_NAME[coat]}貓，跳到子母垃圾桶的蓋子上歇著`
/** (item 1786) at play in the cardboard box by the steps (a press on it there has it look out) */
const catTipBox = (coat: CatCoat) => `後院的${COAT_NAME[coat]}貓，鑽進後院的紙箱裡玩｜點一下，牠會探出頭來看你`
/** (item 1376, the owner's 「野貓可以手動拖曳，cursor會呈現手的符號」「就是另外設計過的那種」「可以把貓拎起來」) what its tag adds while it
 * can be taken up; the pointer's own pictures over it: the open hand, and closed on its scruff as it's held (the owner's hands, as over him:
 * ui/art/glyphs) */
const LIFT_HINT = '｜按住可以拎起來'
const CURSOR_GRAB = glyphCursor('handOpen', [8, 8])
/** (item 1376) while it's held, the closed hand drawn holding its scruff, the pointer's own picture hidden (none on the page: it can't hang
 * as low as the pointer can be put, on the ground at its feet, and the hand held below it read as not holding it at all: measured, a street
 * seen low, its scruff 280 px over the pointer): the closed hand's picture (glyphs' handFist, as the pointer's own is over the boss held), its
 * size, and the foot of the fist under its knuckles, the middle of its lower edge (px of it: 9.1 and 14.8 of its 16, a unit in from the
 * picture's edge), set where it holds it */
const HAND_PX = 32, HAND_FOOT_X = Math.round((10.1 * HAND_PX) / 18), HAND_FOOT_Y = Math.round((15.8 * HAND_PX) / 18)
let handPic: HTMLDivElement | null = null
/** the hand drawn on the page (made once, kept over a hot update: found again by its id), shown at a point of the page (px) or not */
function handAt(sx: number | null, sy = 0) {
  if (typeof document === 'undefined') return
  if (!handPic || !handPic.isConnected) handPic = document.getElementById('cat-hand') as HTMLDivElement | null
  if (!handPic) {
    if (sx === null) return
    handPic = document.createElement('div')
    handPic.id = 'cat-hand'
    handPic.style.cssText = `position:fixed;left:0;top:0;width:${HAND_PX}px;height:${HAND_PX}px;pointer-events:none;z-index:2147483000;`
      + `background:url("${glyphPicture('handFist', HAND_PX)}") no-repeat;display:none`
    document.body.appendChild(handPic)
  }
  if (sx === null) { handPic.style.display = 'none'; return }
  handPic.style.transform = `translate(${Math.round(sx - HAND_FOOT_X)}px,${Math.round(sy - HAND_FOOT_Y)}px)`
  handPic.style.display = 'block'
}
/** (item 1376) held up: its scruff this far over the ground where it was taken up (the floor's units: its paws well clear of the ground,
 * its tail's tip too); how long it's taken up for, its scruff brought under the pointer, and let down for (s, the hand's own time); put down, how long it takes its weight, and licks its
 * shoulder after its shake (s); taken up again within this long of being put down (ms), it's had enough: off out of the street once it's
 * down again */
const HOLD_UP = 0.62, UP_S = 0.3, GRIP_S = 0.45, DOWN_S = 0.36, LAND_S = 0.3, LICK_S = 2.2, LIFT_TIRED = 25000
/** (item 1376) hanging from its scruff: its pitch (its front up from level: its weight under the hand); taken up, its swing critically
 * damped (it's lifted, not dropped: its front comes up to hang without overshooting, 1.66 before), eased back to its swing's own damping
 * over this long (s) once it's up; how far behind its neck's pivot its scruff is (its model's metres: the loose skin there, behind its
 * head) */
const HANG_PITCH = 1.15, UP_EASE = 0.6, SCRUFF_BACK = 0.045
/** (item 1204) come to be fed: within this of him (the world's) as he comes out to it, it's up to meet him; how far from its spot to the fish
 * it steps once it's down (the street's units a second), and how far its mouth reaches before its feet as it eats (the fish's head end
 * there: measured, tests/e2e/_catfeed1204.mjs) */
const MEET_W = 2.6, STEP_V = 0.16, EAT_REACH = 0.16
/** (item 1465) how near him it can see him coming, out of the door (calling quicker, eagerly); and how far behind the shop's front the
 * view has to be to hear it through the wall, all of it (the world's units) */
const SEEN_W = 4.5, WALL_FADE = 0.6
/** how long its head's up for a meow (s) */
const MEOW_UP = 0.75
/** (items 1226, 1306) how long it pushes its head up into his stroking hand, rubbing it (s); how far over its crown its hearts start (the
 * world's); the hearts (their order, for their stagger) */
const BUNT_S = 1.5, LOVE_UP = 0.1, LOVE_BITS = [0, 1, 2, 3] as const
/** (item 1222) its parts, in the order its model's skin weighs them (scripts/stray-cat.mjs's PARTS): its body, its head, its tail's first
 * three, its legs' upper and lower parts; its neck (half its head's turn), its tail's tip, its forepaws, its hind legs' hocks and paws */
const BONES = ['Body', 'Head', 'Tail1', 'Tail2', 'Tail3', 'FL1', 'FL2', 'FR1', 'FR2', 'BL1', 'BL2', 'BR1', 'BR2', 'Neck', 'Tail4', 'FL3', 'FR3', 'BL3', 'BR3', 'BL4',
  'BR4', 'Chest'] as const
/** (item 1851) its model's own parts: all but its shoulders' half, made as it's loaded (catMoves' splitSpine: `Body` its hips' half) */
const MODEL_BONES = BONES.slice(0, -1)
export type BoneName = (typeof BONES)[number]
const PARENT: Record<BoneName, BoneName | null> = { Body: null, Chest: 'Body', Neck: 'Chest', Head: 'Neck', Tail1: 'Body', Tail2: 'Tail1', Tail3: 'Tail2', Tail4: 'Tail3',
  FL1: 'Chest', FL2: 'FL1', FL3: 'FL2', FR1: 'Chest', FR2: 'FR1', FR3: 'FR2', BL1: 'Body', BL2: 'BL1', BL3: 'BL2', BL4: 'BL3', BR1: 'Body', BR2: 'BR1', BR3: 'BR2',
  BR4: 'BR3' }
/** its paws: each leg's last part, what it stands on */
const PAWS = ['FL3', 'FR3', 'BL4', 'BR4'] as const satisfies readonly BoneName[]
const PAW_TURNS = [1, 2, 3, 4, 5, 6, 7].map((k) => (k * Math.PI) / 4)
/** (item 1222) what else of it can come down to the ground, and at what pitches of that part (its own frame's turn about its side-to-side,
 * + its front down): its rump as it sits (its body pitched up) and its chest as it crouches (down), its hocks as it sits on them (its foot
 * from its hock laid along the ground) */
const LOWS: [BoneName, number[]][] = [['Body', [-0.75, -0.5, -0.25, 0.25, 0.5]], ['BL3', [-1.6, -1.2]], ['BR3', [-1.6, -1.2]],
  // (item 1367: and its forepaws turned at its wrist any way at all, as it lies down and gets up again, folds them under it and rolls over:
  // the furthest of each every eighth of a turn round, no toe, heel or knuckle into the ground)
  ['FL3', PAW_TURNS], ['FR3', PAW_TURNS]]

/** its pose: (no longer used: its lowest paw's always on the ground, posed) its hips' rise; its body's pitch (+ its front down) and roll,
 * its head's pitch (+ down) and turn (+ to its left), its tail's three (pitch + up, turn), its legs' upper and lower (+ back), (item 1222) its
 * hind legs' hocks (+ back: its metatarsus from its hock down to its paw); (item 1208) its fur on end (0..1: its body and its tail puffed up,
 * squaring up to another); (item 1222) its neck stretched down (+: its neck's own pitch, its head turned back up as much, so its face is
 * where `hx` says: its mouth down at what's on the ground; its model's neck is short, its head turned about the top of it); (item 1240) its
 * paws' own turn as it steps, on top of being laid flat (+: a forepaw curled back, a hind paw's toes hanging down), and how far its legs keep
 * to its round of steps (`gk`, 0..1: walking 1, else 0; eased, so its legs come onto their steps from whatever they were doing); (item 1377)
 * its legs splayed out from its shoulders and its hips (`fsp`, `bsp`); (item 1385) its right upper foreleg turned in toward its middle
 * (`frz`, +: grooming, its paw before its mouth); (item 1851) its hips over to its left (`px`, the model's units) and turned (`by`), its
 * shoulders' half's own pitch, turn and roll on them (`sx`, `sy`, `sz`), its head tilted (`hz`), its shoulder blades' ride up (`shl`, `shr`, the
 * model's units), each leg's own turn out or in at its root (`flz`, `blz`, `brz`; `frz` as before), its paws hanging loose, not laid flat
 * (`loose`), its toes spread (`toe`), its breath (`br`) */
export type Pose = { lift: number; bx: number; bz: number; hx: number; hy: number; t1x: number; t1y: number; t2x: number; t2y: number; t3x: number; t3y: number
  fl1: number; fl2: number; fr1: number; fr2: number; bl1: number; bl2: number; br1: number; br2: number; bl3: number; br3: number; puff: number; nx: number
  fl3: number; fr3: number; bl4: number; br4: number; gk: number; fsp: number; bsp: number; frz: number
  px: number; by: number; sx: number; sy: number; sz: number; hz: number; shl: number; shr: number; flz: number; blz: number; brz: number; loose: number; toe: number; br: number }
export const KEYS = ['lift', 'bx', 'bz', 'hx', 'hy', 't1x', 't1y', 't2x', 't2y', 't3x', 't3y', 'fl1', 'fl2', 'fr1', 'fr2', 'bl1', 'bl2', 'br1', 'br2', 'bl3', 'br3',
  'puff', 'nx', 'fl3', 'fr3', 'bl4', 'br4', 'gk', 'fsp', 'bsp', 'frz'] as const
/** (item 1851) all of them: KEYS (the fight's, catFight) and those only the street's cats use */
const ALL_KEYS = [...KEYS, 'px', 'by', 'sx', 'sy', 'sz', 'hz', 'shl', 'shr', 'flz', 'blz', 'brz', 'loose', 'toe', 'br'] as const
/** (item 1851) the hips and the back under its legs: walking, held to their round with its legs (its legs are worked out from them) */
const TRUNK_KEYS = new Set<keyof Pose>(['bx', 'bz', 'px', 'by', 'sx', 'sy', 'sz', 'shl', 'shr'])
/** the slow ones (sitting down and getting up: its hips, its body, its hind legs folding, its tail laid round): how fast each eases (/s) */
export const SLOW = new Set<keyof Pose>(['lift', 'bx', 'bl1', 'bl2', 'br1', 'br2', 'bl3', 'br3', 't1y', 't2y', 't3y', 'puff', 'gk'])
/** (item 1240) its legs' parts and its paws: walking, held to their round of steps (easePose) */
const LEG_KEYS = new Set<keyof Pose>(['fl1', 'fl2', 'fr1', 'fr2', 'bl1', 'bl2', 'br1', 'br2', 'bl3', 'br3', 'fl3', 'fr3', 'bl4', 'br4', 'fsp', 'bsp', 'frz', 'flz', 'blz', 'brz'])
export const zero = (): Pose => ({ lift: 0, bx: 0, bz: 0, hx: 0, hy: 0, t1x: 0, t1y: 0, t2x: 0, t2y: 0, t3x: 0, t3y: 0, fl1: 0, fl2: 0, fr1: 0, fr2: 0, bl1: 0, bl2: 0,
  br1: 0, br2: 0, bl3: 0, br3: 0, puff: 0, nx: 0, fl3: 0, fr3: 0, bl4: 0, br4: 0, gk: 0, fsp: 0, bsp: 0, frz: 0,
  px: 0, by: 0, sx: 0, sy: 0, sz: 0, hz: 0, shl: 0, shr: 0, flz: 0, blz: 0, brz: 0, loose: 0, toe: 0, br: 0 })
/** (item 1240) how fast its legs keep to their round of steps once it's under way (/s): near at once (eased as the slow ones are, at 5, its
 * hind legs trailed a third of a round behind and swung less than half as far, its paws sliding along the ground, 150 mm a step; at 60, a
 * frame behind, trotting, each paw skidded 10 mm as it was put down; at 120, under 6) */
const STEP_RATE = 300
/** its pose eased toward what it's doing (/s: the slow ones at `slow`, the rest at 14); (item 1240) walking, its legs held to their steps
 * (as fast as STEP_RATE, as far as `gk` says: the one it's doing and the one it's come to) */
export function easePose(cur: Pose, p: Pose, dt: number, slow = 5) {
  const hold = p.gk * cur.gk
  for (const k of ALL_KEYS) {
    const base = SLOW.has(k) ? slow : 14
    cur[k] += (p[k] - cur[k]) * (1 - Math.exp(-dt * (LEG_KEYS.has(k) || TRUNK_KEYS.has(k) ? base + (STEP_RATE - base) * hold : base)))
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
 * one does, two to a round). (Item 1367) A gallop: its hind paws put down one just after the other, then its fore (each down less than a
 * third of its round, so between them it's off the ground), its body pitched front up as its hind legs drive it and front down as its
 * forelegs take it (`pitch` either way, about `pitchAt` of its round), its legs reaching far fore and aft and its paws carried high; a creep:
 * low on its legs (bent well under it), slow, its paws barely lifted */
const STEP = {
  // (item 1851: down longer, three of its paws at a time most of the way)
  walk: { st: 0.66, low: 0.012, bx: 0.04, rock: 0.014, pitch: 0, pitchAt: 0, lift: 0.03, on: 0.1, off: -0.45, droop: 0.35, curl: 0.9, o: [0.75, 0.25, 0, 0.5] },
  trot: { st: 0.45, low: 0.01, bx: 0.06, rock: 0, pitch: 0, pitchAt: 0, lift: 0.04, on: 0.1, off: -0.5, droop: 0.45, curl: 1.2, o: [0.5, 0, 0, 0.5] },
  gallop: { st: 0.3, low: 0.024, bx: 0.03, rock: 0, pitch: 0.13, pitchAt: 0.4, lift: 0.055, on: 0.15, off: -0.7, droop: 0.6, curl: 1.4,
    o: [0.55, 0.47, 0, 0.92] },
  creep: { st: 0.7, low: 0.05, bx: 0.1, rock: 0.006, pitch: 0, pitchAt: 0, lift: 0.018, on: 0.05, off: -0.3, droop: 0.25, curl: 0.6, o: [0.75, 0.25, 0, 0.5] },
} as const
/** (item 1322) walking, its head carried low and forward (its head had been held up over its back, its neck upright): its neck stretched on
 * down from its shoulders (`nx`, its face kept as it was by its head), its face a little down (`hx`), nodding (`nod`) as each forepaw's put
 * down, a little after it takes its weight (at a quarter and three quarters of its round); its tail low, out behind it and dropping a
 * little, its tip turned up (it had been up and back, hooked over forward at its tip, a cat's greeting more than its walk), its tip
 * lifting and dropping a little through its round as it sways */
const WALK_LOOK = { nx: 0.26, hx: 0.12, nod: 0.06, at: 0.3, t1x: -0.12, t2x: -0.22, t3x: 0.45, t3w: 0.08 }
/** (item 1240) where a hind paw's base (a forepaw's wrist) is halfway through its time down: how far behind its hip (its shoulder) */
const HIND_MID = -0.02, FORE_MID = -0.005
/** (item 1851) how far to its side a paw's put down (its model's units: a cat walks nearly in one line, its hind paw in its forepaw's print), and
 * how much further out it's carried round the other leg */
const TRACK = { fore: 0.021, hind: 0.03, round: 0.01 }
/** (item 1851) scratch: its hips' and its shoulders' frames in its root's this step of its round, and the way back from each */
const G_B = new THREE.Matrix4(), G_C = new THREE.Matrix4(), G_BI = new THREE.Matrix4(), G_CI = new THREE.Matrix4(), G_E = new THREE.Euler(), G_Q = new THREE.Quaternion()
const G_V = new THREE.Vector3(), G_ONE = new THREE.Vector3(1, 1, 1), LIMB = [0, 0, 0]
/** (item 1851) a leg's upper two parts put to (tx, ty, tz) from its root (its half of its back's frame): its joints at rest (`o` its root, `m` its
 * elbow or knee, `e` its wrist or hock), its joint's way (reach's `bend`), its rest turns; its root's turn (+ back), its joint's, and its root's turn out
 * to its side (about its length), left in LIMB */
function limbTo(tx: number, ty: number, tz: number, o: THREE.Vector3, m: THREE.Vector3, e: THREE.Vector3, bend: 1 | -1, ra: number, rb: number) {
  const ux = e.x - o.x, uy = m.y - o.y, uz = m.z - o.z, wy = e.y - m.y, wz = e.z - m.z, a = Math.hypot(uy, uz), b = Math.hypot(wy, wz)
  const d = Math.sqrt(Math.max(1e-6, tx * tx + ty * ty + tz * tz - ux * ux))
  reach(0, 0, -d, 0, a, b, bend)
  const t2 = rb - ra - (REACH[1] - REACH[0]), c = Math.cos(t2), s = Math.sin(t2)
  // (where its end is with its joint so, its root unturned; turned out to its side till it's as far across as it's to be, then back or forward)
  const qy = uy + wy * c - wz * s, qz = uz + wy * s + wz * c, rho = Math.hypot(ux, qy)
  const out = -Math.acos(Math.max(-1, Math.min(1, tx / rho))) - Math.atan2(qy, ux), y1 = ux * Math.sin(out) + qy * Math.cos(out)
  LIMB[0] = Math.atan2(tz, ty) - Math.atan2(qz, y1)
  if (LIMB[0] > Math.PI) LIMB[0] -= 2 * Math.PI
  if (LIMB[0] < -Math.PI) LIMB[0] += 2 * Math.PI
  LIMB[1] = t2
  LIMB[2] = out
}
/** (item 1851) its joints at rest (shapeOf's: its model's, once it's loaded) */
const JOINTS = { rest: null as Record<BoneName, THREE.Vector3> | null }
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
/** (item 1367) how far its lowest paw was off the ground as gait last put its legs (the model's units): galloping, between its strides it's off
 * the ground altogether (posed puts its lowest paw on it: raised again by this) */
export const GAIT = { air: 0 }
/** walking, trotting (true), (item 1367) galloping or creeping */
export type GaitKind = boolean | 'gallop' | 'creep'
/** walking (a cat's walk) or trotting off (a trot): (item 1240) each paw where it's to be through its round of steps (down, it stays where it
 * was put as its body goes on over it, a round carrying it `stride` (the world's: STRIDE walking, TROT_STRIDE trotting); lifted, carried
 * forward low, a hind paw's heel up and its toes hanging, a forepaw curled back), its legs' turns found to put it there (reach); its body's
 * roll (and walking, its rock), its head (walking: low and nodding, item 1322's WALK_LOOK; trotting: level) and its tail (walking: low, its
 * tip up; trotting: out) swaying. Its fur on end (`puff`) set before, if it's to be. (Item 1367) Galloping, its head carried level and
 * forward, held steady as its body rocks under it, its tail streaming out behind; creeping, its head out low and level before it, its eyes
 * on what it's after, its tail low, its tip twitching */
export function gait(p: Pose, ph: number, trot: GaitKind, t: number,
  stride = trot === 'gallop' ? GALLOP_STRIDE : trot === 'creep' ? CREEP_STRIDE : trot ? TROT_STRIDE : STRIDE, m?: Manner, turn = 0, arc = 0) {
  const g = trot === 'gallop' ? STEP.gallop : trot === 'creep' ? STEP.creep : trot ? STEP.trot : STEP.walk
  // (how far a paw down goes back under it, the model's units, in its body's own size (its fur on end, set before: its legs a size up with
  // its body); a little bob, two to a round)
  const E = (g.st * stride) / CAT_SCALE / (1 + PUFF_BODY * p.puff), bob = 0.0015 * Math.cos(4 * Math.PI * ph)
  // (its body's pitch, rocking (item 1322): its front down most a little after each forepaw's put down, at a quarter and three quarters)
  const bx = g.bx + g.rock * Math.cos(4 * Math.PI * (ph - WALK_LOOK.at)) + g.pitch * Math.sin(2 * Math.PI * (ph - g.pitchAt))
  // (its shoulders where its body's pitch takes them, about its body's pivot)
  const c = Math.cos(bx), s = Math.sin(bx), sy = LEG.fy - LEG.by, sz = LEG.fz - LEG.bz
  const fy = LEG.by + sy * c - sz * s, fz = LEG.bz + sy * s + sz * c
  // (item 1851: its back through its round, in its coat's way (none given: its back still, as before); its legs then put to where its paws
  // are to be from where its hips and its shoulders have come to: its paws down stay put however its back goes)
  const J = JOINTS.rest, full = !!m && !!J, high = m?.step ?? 1
  p.bx = bx
  p.bz = (trot === 'gallop' ? 0.012 : trot === 'creep' ? 0.02 : 0.03) * Math.sin(2 * Math.PI * ph)
  p.px = 0; p.by = 0; p.sx = 0; p.sy = 0; p.sz = 0; p.hz = 0; p.shl = 0; p.shr = 0; p.flz = 0; p.frz = 0; p.blz = 0; p.brz = 0; p.fsp = 0; p.bsp = 0; p.loose = 0; p.toe = 0; p.br = 0
  p.hy = 0
  if (full) {
    backWalk(p, trot === 'gallop' ? BACK.gallop : trot === 'creep' ? BACK.creep : trot ? BACK.trot : BACK.walk, ph, m, turn)
    G_B.compose(G_V.set(J.Body.x + p.px - J.Body.y * Math.sin(p.bz), J.Body.y, J.Body.z), G_Q.setFromEuler(G_E.set(p.bx, p.by, p.bz)), G_ONE)
    G_C.compose(G_V.copy(J.Chest).sub(J.Body), G_Q.setFromEuler(G_E.set(p.sx, p.sy, p.sz)), G_ONE).premultiply(G_B)
    G_BI.copy(G_B).invert(); G_CI.copy(G_C).invert()
  }
  // (item 1367: how far its lowest paw's lifted: none while one's down)
  let air = Infinity
  for (let k = 0; k < 4; k++) {
    const q = (ph + g.o[k]) % 1, hind = k >= 2
    const mid = hind ? LEG.hz + HIND_MID : fz + FORE_MID
    let y = (hind ? LEG.hpy : LEG.fpy) + g.low + bob, z: number, lean: number, hang = 0, swung = 0
    if (q < g.st) {
      const u = q / g.st
      z = mid + E * (0.5 - u)
      lean = g.on + (g.off - g.on) * u * u
      air = 0
    } else {
      // (carried forward, its way's middle the quickest; off the ground and onto it going back under it as fast as it went down (as still as
      // the ground: not slid at either end, its legs' easing smoothing a stop into a skid))
      const u = (q - g.st) / (1 - g.st), w = Math.min(1, u / 0.85), m = (-E * (1 - g.st)) / g.st
      z = mid - E / 2 + E * u * u * (3 - 2 * u) + m * u * (2 * u - 1) * (u - 1)
      const up = g.lift * high * Math.sin(Math.PI * Math.pow(u, 0.8))
      y += up; swung = Math.sin(Math.PI * u)
      air = Math.min(air, up)
      lean = g.off + (g.on - g.off) * w * w * (3 - 2 * w)
      // (curled or hung once it's off the ground: at once, its toes dipped and scraped back along it)
      hang = Math.sin(Math.PI * Math.min(1, Math.max(0, (u - 0.1) / 0.6)))
    }
    if (full) {
      const sd = k % 2 ? -1 : 1
      let x = sd * ((hind ? TRACK.hind : TRACK.fore) + TRACK.round * swung)
      // (its way over the ground, not its nose's: its body still coming round to it (`turn`), its paws go back under it that way)
      if (turn && E > 0.02) { const by = Math.max(-1.2, Math.min(1.2, turn)), off = z - mid; x += off * Math.sin(by); z = mid + off * Math.cos(by) }
      // (turning `arc` radians a round, + to its left: a paw down kept where it's put as it turns over it, brought round as it's carried)
      if (arc) {
        const s = q < g.st ? q / g.st : 1 - ease01((q - g.st) / (1 - g.st)), a = arc * g.st * (s - 0.5), ca = Math.cos(a), sa = Math.sin(a), x0 = x
        x = x0 * ca - z * sa; z = x0 * sa + z * ca
      }
      if (hind) {
        const [o, kn, hk] = sd > 0 ? [J.BL1, J.BL2, J.BL3] : [J.BR1, J.BR2, J.BR3]
        // (twice: its hock as far in as its foot leans out to its side with its leg, for its paw to be there)
        const up = LEG.hc * Math.cos(lean), ft = sd > 0 ? J.BL4 : J.BR4
        for (let n = 0, over = 0; n < 3; n++) {
          G_V.set(x - over, y + up, z - LEG.hc * Math.sin(lean)).applyMatrix4(G_BI).add(J.Body).sub(o)
          limbTo(G_V.x, G_V.y, G_V.z, o, kn, hk, 1, LEG.hra, LEG.hrb)
          const a = LEG.hrc - lean - bx - LIMB[0], fy = (ft.y - hk.y) * Math.cos(a) - (ft.z - hk.z) * Math.sin(a)
          over = (ft.x - hk.x) * Math.cos(LIMB[2]) - fy * Math.sin(LIMB[2]) + up * Math.sin(p.bz)
        }
        // (its foot leant so over the ground, whatever its leg's turns; its toes hung as they're carried)
        const t3 = LEG.hrc - lean - bx - LIMB[0] - LIMB[1]
        if (sd > 0) { p.bl1 = LIMB[0]; p.bl2 = LIMB[1]; p.bl3 = t3; p.bl4 = g.droop * hang; p.blz = LIMB[2] }
        else { p.br1 = LIMB[0]; p.br2 = LIMB[1]; p.br3 = t3; p.br4 = g.droop * hang; p.brz = LIMB[2] }
      } else {
        const [o, el, wr] = sd > 0 ? [J.FL1, J.FL2, J.FL3] : [J.FR1, J.FR2, J.FR3]
        G_V.set(x, y, z).applyMatrix4(G_CI).add(J.Chest).sub(o)
        limbTo(G_V.x, G_V.y - (sd > 0 ? p.shl : p.shr), G_V.z, o, el, wr, -1, LEG.fra, LEG.frb)
        if (sd > 0) { p.fl1 = LIMB[0]; p.fl2 = LIMB[1]; p.fl3 = g.curl * hang; p.flz = LIMB[2] } else { p.fr1 = LIMB[0]; p.fr2 = LIMB[1]; p.fr3 = g.curl * hang; p.frz = LIMB[2] }
      }
    } else if (hind) {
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
  GAIT.air = Number.isFinite(air) ? air : 0
  p.gk = 1
  p.lift = 0
  if (trot === 'gallop') {
    p.nx = 0.12; p.hx = -0.05 - 0.9 * (bx - g.bx) - 0.8 * p.sx
    p.t1x = 0.3 + 0.12 * Math.sin(2 * Math.PI * (ph - g.pitchAt) + 1); p.t2x = -0.08; p.t3x = 0.12
    p.t1y = 0.05 * Math.sin(2 * Math.PI * ph); p.t2y = 0.06 * Math.sin(2 * Math.PI * ph - 0.6); p.t3y = 0.08 * Math.sin(2 * Math.PI * ph - 1.2)
    return
  }
  if (trot === 'creep') {
    p.nx = 0.32; p.hx = -0.12
    p.t1x = -0.05; p.t2x = 0.02; p.t3x = 0.15
    p.t1y = 0.03 * Math.sin(2 * Math.PI * ph); p.t2y = 0; p.t3y = 0.3 * Math.sin(t * 6) * Math.max(0, Math.sin(t * 1.7))
    return
  }
  // (trotting off, its head as level as it was, its tail out; walking (item 1322), as WALK_LOOK has them)
  // (item 1851: its head kept level as its front dips (it nodded with it), carried as its coat does; its tail its coat's, swung slowly the other
  // way from its hips to keep it straight, a wave down it to its tip, round the way it's turning)
  const W = WALK_LOOK, [ta, tb, tc] = m?.tail ?? [0, 0, 0], sw = m?.swing ?? 1, tr = trot ? 0.5 : 1
  p.nx = (trot ? 0 : W.nx) + (m?.head ?? 0) * tr
  p.hx = trot ? 0.04 + 0.02 * Math.sin(4 * Math.PI * ph + 1) : full ? W.hx + 0.02 - (bx - g.bx) : W.hx + W.nod * Math.cos(4 * Math.PI * (ph - W.at))
  p.t1x = (trot ? 0.3 : W.t1x) + ta * tr; p.t2x = (trot ? 0 : W.t2x) + tb * tr; p.t3x = (trot ? 0.1 : W.t3x + W.t3w * Math.sin(2 * Math.PI * ph - 2)) + tc * tr
  const lead = Math.max(-0.35, Math.min(0.35, 0.3 * turn))
  p.t1y = sw * 0.12 * Math.sin(2 * Math.PI * ph) - lead; p.t2y = sw * 0.18 * Math.sin(2 * Math.PI * ph - 0.6) - lead
  p.t3y = sw * 0.25 * Math.sin(2 * Math.PI * ph - 1.2) + 0.05 * Math.sin(t * 3)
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
/** grooming: sat, its right forepaw up at its mouth, licked, its head bent to it; (item 1385, the owner's 「貓手抬起來權重沒畫好」) as a cat
 * licks its paw: its upper foreleg hardly forward of where it is sitting (29° on from straight down), its elbow bent up (its forearm up
 * before its chest), its paw drawn in toward its middle (`frz`), before its chin, a little up and down as it licks. Before, its upper
 * foreleg was out level before it (83° forward) and its forearm on up from there, its paw out 14 cm before its nose at its own side, as if
 * waving: its chest's skin round its elbow drawn out after it, 7.7 cm (tests/e2e/_cat1385pose.mjs) */
const GROOM = { fr1: 0, fr2: -2.0, frz: 0.3, sway: 0.03 }
export function groom(p: Pose, t: number) {
  sit(p, 0, t)
  const lick = Math.sin(t * 8)
  p.fr1 = GROOM.fr1 + GROOM.sway * Math.sin(t * 2)
  p.fr2 = GROOM.fr2
  p.frz = GROOM.frz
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

/** (item 1367) gathered to spring up onto something (`k` 0..1 through it): crouched on its hind legs, its forelegs under its chest, its eyes on
 * where it's going (its head up), its rump shimmying as it sets its feet, its tail out low behind, its tip twitching */
export function gather(p: Pose, k: number, t: number) {
  Object.assign(p, zero())
  crouch(p)
  p.bx = 0.05
  p.fl1 = p.fr1 = 0.45; p.fl2 = p.fr2 = -1.2
  p.hx = -0.5; p.nx = -0.05
  p.bz = 0.05 * Math.sin(t * 15) * Math.sin(Math.PI * Math.min(1, Math.max(0, (k - 0.2) / 0.6)))
  p.t1x = 0.15; p.t2x = -0.1; p.t3x = 0.25; p.t3y = 0.35 * Math.sin(t * 9)
}
/** (item 1367) in a leap (catPlay's leapAt: `u` 0..1 through it; `up` leaping up, else down; its pitch the root's): leaping up, its hind legs out
 * straight behind it as they push off, then drawn up under it as it comes over the edge, its forelegs reaching up ahead of it and then down
 * onto what it lands on; leaping down, its forelegs reaching down before it, its hind legs pushed off out behind and drawn under it as it
 * comes down; its tail out behind it (a counterweight), its head up at where it's going */
export function leapPose(p: Pose, u: number, up: boolean) {
  Object.assign(p, zero())
  const sm = (a: number, b: number) => ease01((u - a) / (b - a))
  const push = up ? 1 - sm(0.12, 0.4) : 1 - sm(0.05, 0.35), tuck = up ? sm(0.3, 0.7) : sm(0.55, 0.9)
  p.bl1 = p.br1 = 0.95 * push - 1.0 * tuck; p.bl2 = p.br2 = -0.35 * push + 1.5 * tuck; p.bl3 = p.br3 = 0.55 * push - 0.9 * tuck
  if (up) {
    const down = sm(0.5, 0.9)
    p.fl1 = p.fr1 = -1.35 + 1.05 * down; p.fl2 = p.fr2 = 0.25 - 0.25 * down
    p.hx = -0.45 + 0.4 * down
  } else {
    p.fl1 = p.fr1 = -0.75 + 0.3 * sm(0.6, 1); p.fl2 = p.fr2 = 0.15
    p.hx = 0.25
  }
  p.t1x = 0.9; p.t2x = -0.2; p.t3x = 0.1
}
/** (item 1367) come down from a leap (`k` 0..1 through it): its legs giving under it as it takes its weight, and straightening */
export function landPose(p: Pose, k: number, t: number) {
  stand(p, 0, t)
  const d = Math.sin(Math.PI * Math.min(1, k * 1.3))
  p.fl1 = p.fr1 = 0.35 * d; p.fl2 = p.fr2 = -0.9 * d
  p.bl1 = p.br1 = -0.5 * d; p.bl2 = p.br2 = 0.75 * d; p.bl3 = p.br3 = -0.45 * d
  p.hx = 0.1
  p.t1x = 0.7; p.t2x = 0; p.t3x = -0.1
}
/** (item 1376) held up by its scruff (its root pitched up to hang: its body nearly straight down under the hand, `hang` that pitch): its
 * forelegs hanging loose before its chest, bent at the elbows, its paws curled; its hind legs drawn up under its belly (as a kitten's, carried
 * by its mother); its tail down between them, its tip curled up and flicking; its head turned down as far as it hangs, to look level, round
 * at `look` (radians from ahead: whoever has it); just taken up, kicking a moment (`kick` 1..0: its legs paddling, its fur up, its tail
 * lashing); its legs and its tail swinging after its body as it swings (`lag`, radians: + back) */
function scruffed(p: Pose, t: number, kick: number, lag: number, look: number, hang: number) {
  Object.assign(p, zero())
  p.fl1 = p.fr1 = 0.95 + lag; p.fl2 = p.fr2 = -0.45
  p.bl1 = p.br1 = -1.05 + 0.6 * lag; p.bl2 = p.br2 = 1.35; p.bl3 = p.br3 = -0.7
  p.t1x = -0.95 + 1.2 * lag; p.t2x = -0.35; p.t3x = 0.55; p.t3y = 0.3 * Math.sin(t * 4.2)
  p.hx = 0.85 * hang + 0.05 * Math.sin(t * 1.3); p.hy = look
  if (kick <= 0) return
  p.fl1 += 0.55 * kick * Math.sin(t * 15); p.fr1 += 0.55 * kick * Math.sin(t * 15 + Math.PI)
  p.bl1 += 0.5 * kick * Math.sin(t * 13 + 0.7); p.br1 += 0.5 * kick * Math.sin(t * 13 + 0.7 + Math.PI)
  p.bl2 += 0.4 * kick * Math.sin(t * 13 + 2); p.br2 += 0.4 * kick * Math.sin(t * 13 + 2 + Math.PI)
  p.bz = 0.12 * kick * Math.sin(t * 9)
  p.puff = 0.5 * kick
  p.t1y = 0.4 * kick * Math.sin(t * 10)
}
/** (item 1367) at the edge of something, looking down off it before it jumps (`k` 0..1 through it): its front low, its head down over the
 * edge, its weight shifting as it picks its spot */
export function peerPose(p: Pose, k: number, t: number) {
  Object.assign(p, zero())
  crouch(p)
  p.bx = 0.2
  p.hx = 0.55 + 0.05 * Math.sin(t * 5); p.nx = 0.15
  p.t1x = 0.4; p.t3y = 0.25 * Math.sin(t * 6)
  p.bz = 0.03 * Math.sin(t * 13) * k
}
/** (item 1367) crouched low, its rump wiggled side to side as its hind feet tread, about to pounce (`k` 0..1 through it), its eyes on it */
export function wiggle(p: Pose, k: number, t: number) {
  Object.assign(p, zero())
  crouch(p)
  p.bx = 0.22
  const w = Math.sin(t * 17)
  p.bz = 0.07 * w * Math.sin(Math.PI * k)
  p.bl1 += 0.06 * w; p.br1 -= 0.06 * w
  p.hx = -0.05; p.nx = 0.3
  p.t1x = -0.05; p.t3y = 0.4 * Math.sin(t * 10)
}
/** (item 1367) a pounce (`k` 0..1 through it; its hop the root's: catPlay's playAt): from crouched, pushed off on its hind legs, stretched out
 * over it, its forelegs reaching, and down crouched over it on its forepaws */
const CROUCHED = { bx: 0.15, f1: 0.75, f2: -2.0, b1: -0.791, b2: 1.101, b3: -0.837 }, STRETCHED = { bx: -0.12, f1: -0.95, f2: 0.25, b1: 0.75, b2: -0.25, b3: 0.45 }
export function pouncePose(p: Pose, k: number) {
  Object.assign(p, zero())
  const w = k < 0.3 ? ease01((k - 0.02) / 0.28) : 1 - ease01((k - 0.62) / 0.3)
  const C = CROUCHED, S = STRETCHED, at = (a: number, b: number) => a + (b - a) * w
  p.bx = at(C.bx, S.bx)
  p.fl1 = p.fr1 = at(C.f1, S.f1); p.fl2 = p.fr2 = at(C.f2, S.f2)
  p.bl1 = p.br1 = at(C.b1, S.b1); p.bl2 = p.br2 = at(C.b2, S.b2); p.bl3 = p.br3 = at(C.b3, S.b3)
  p.hx = 0.45 - 0.35 * w; p.nx = 0.2
  p.t1x = 0.1 + 0.25 * w; p.t3x = 0.2
}
/** (item 1367) crouched over something, batting at it (`k` 0..1 through it): its right forepaw up and swiped down onto it, then its left (the
 * second flicking it on ahead: catPlay's LEAF.swipe), its head down at it, its tail's tip lashing */
export function batPose(p: Pose, k: number, t: number) {
  Object.assign(p, zero())
  crouch(p)
  const swipe = (a: number, b: number) => { const u = (k - a) / (b - a); return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u) }
  const r = swipe(0.12, 0.38), l = swipe(0.52, 0.78)
  p.fr1 = 0.75 - 1.45 * r; p.fr2 = -2.0 + 1.5 * r
  p.fl1 = 0.75 - 1.45 * l; p.fl2 = -2.0 + 1.5 * l
  p.hx = 0.45; p.nx = 0.2
  p.bz = 0.04 * (r - l)
  p.t1x = 0.1; p.t3y = 0.35 * Math.sin(t * 7)
}
/** (item 1367) rolling over (catPlay's rollAt; the whole of it turned over itself about its length is the root's: rollTurn): down onto its
 * chest, its legs folded under it; over onto its side, its legs loose; onto its back, its forepaws curled up to its chest and its hind legs
 * bent out (as a cat lies belly up), wriggling there (`wig` 0..1: its paws batting the air, its head rolling, its tail sweeping), its head
 * tipped back; back onto its side, up (crouched first) and a shake (shakeOver, laid over it) */
// (item 1377, the owner's 「然後貓咪翻肚有點怪、注意權重」: on its back its four legs stood straight up side by side, its shoulders swung
// 83° forward and its hips 60°, so the skin weighted to them folded over its chest and pinched in at its groin. Now (as a cat lies belly
// up) its forelegs hardly forward, bent at the elbow, their paws curled over its chest, and its hind legs splayed out from its hips (fsp,
// bsp: posed's turn of the upper leg out to its side), their knees bent: no joint turned past where its weights hold the skin)
const LIE = {
  stand: { bx: 0, f1: 0, f2: 0, b1: 0, b2: 0, b3: 0, hx: -0.08, t1x: 0.55, fsp: 0, bsp: 0, fp: 0 },
  crouch: { bx: 0.15, f1: 0.75, f2: -2.0, b1: -0.791, b2: 1.101, b3: -0.837, hx: 0, t1x: 0.1, fsp: 0, bsp: 0, fp: 0 },
  loaf: { bx: 0.04, f1: 1.2, f2: -2.45, b1: -1.0, b2: 1.95, b3: -1.3, hx: 0.12, t1x: -0.2, fsp: 0, bsp: 0, fp: 0 },
  side: { bx: 0, f1: -0.25, f2: 0.35, b1: -0.35, b2: 0.55, b3: -0.1, hx: 0.25, t1x: 0.05, fsp: 0.05, bsp: 0.1, fp: 0.2 },
  belly: { bx: 0, f1: -0.5, f2: 1.6, b1: -0.55, b2: 1.25, b3: -0.45, hx: -0.35, t1x: 0.1, fsp: 0.3, bsp: 0.6, fp: 0.8 },
}
type Lie = (typeof LIE)['stand']
function lieAt(p: Pose, a: Lie, b: Lie, w: number) {
  const at = (x: number, y: number) => x + (y - x) * w
  p.bx = at(a.bx, b.bx)
  p.fl1 = p.fr1 = at(a.f1, b.f1); p.fl2 = p.fr2 = at(a.f2, b.f2)
  p.bl1 = p.br1 = at(a.b1, b.b1); p.bl2 = p.br2 = at(a.b2, b.b2); p.bl3 = p.br3 = at(a.b3, b.b3)
  p.hx = at(a.hx, b.hx); p.t1x = at(a.t1x, b.t1x)
  p.fsp = at(a.fsp, b.fsp); p.bsp = at(a.bsp, b.bsp); p.fl3 = p.fr3 = at(a.fp, b.fp)
}
export function rollPose(p: Pose, beat: RollBeat, k: number, t: number, wig: number) {
  Object.assign(p, zero())
  const e = ease01(k)
  if (beat === 'down') lieAt(p, LIE.stand, LIE.loaf, e)
  else if (beat === 'flop') lieAt(p, LIE.loaf, LIE.side, e)
  else if (beat === 'over') lieAt(p, LIE.side, LIE.belly, e)
  else if (beat === 'wriggle') {
    lieAt(p, LIE.belly, LIE.belly, 1)
    p.fl1 += 0.35 * wig * Math.sin(t * 9); p.fr1 += 0.35 * wig * Math.sin(t * 9 + 2)
    p.fl2 += 0.25 * wig * Math.sin(t * 9 + 1); p.fr2 += 0.25 * wig * Math.sin(t * 9 + 3)
    p.bl1 += 0.2 * wig * Math.sin(t * 4); p.br1 += 0.2 * wig * Math.sin(t * 4 + 2)
    p.hy = 0.3 * wig * Math.sin(t * 2.6)
    p.t1y = 0.5 * wig * Math.sin(t * 3.1); p.t3y = 0.4 * Math.sin(t * 5)
  } else if (beat === 'back') lieAt(p, LIE.belly, LIE.side, e)
  else if (beat === 'up') { if (k < 0.5) lieAt(p, LIE.side, LIE.crouch, ease01(k / 0.5)); else lieAt(p, LIE.crouch, LIE.stand, ease01((k - 0.5) / 0.5)) }
  else stand(p, 0, t)
}
/** (item 1367) on its back, how far it's turned over from its feet (radians, about its length): the most of it (a little to its side, as a
 * cat lies belly up), and wriggling there a little either way */
const ROLL_BACK = 0.85 * Math.PI
/** (item 1367) how far over (radians) it is at its roll's beat (`k` 0..1 through it; wriggling `tw` s into it, `wl` long) */
export function rollTurn(beat: RollBeat, k: number, tw: number, wl: number) {
  const e = ease01(k)
  if (beat === 'flop') return (Math.PI / 2) * e
  if (beat === 'over') return Math.PI / 2 + (ROLL_BACK - Math.PI / 2) * e
  if (beat === 'wriggle') return ROLL_BACK + 0.22 * Math.sin(tw * 5.2) * Math.max(0, Math.min(1, tw / 0.35, (wl - tw) / 0.35))
  if (beat === 'back') return ROLL_BACK + (Math.PI / 2 - ROLL_BACK) * e
  if (beat === 'up') return (Math.PI / 2) * (1 - e)
  return 0
}
/** (item 1367) how long into a roll it's on its back (s): down, over onto its side, onto its back */
const ROLL_IN = ROLL_BEATS.down + ROLL_BEATS.flop + ROLL_BEATS.over
/** (item 1367) how high its body's middle is lain on its side (the model's units): turned over about that, not about its feet (it rolls in its
 * place, not round a point under it) */
const ROLL_MID = 0.1
/** (item 1367) fed, how far it steps back off the plate as it lies down to roll over for him (the floor's units) */
const ROLL_STEP = 0.06

/** (item 1786) at play in the cardboard box by the steps (game/world/catBox): the numbers that put its ears just over the rim crouched low
 * (`hideUp`: how far from a loaf toward a crouch, past 1 on toward standing; its head's pitch and its neck's), its body sat in it (`sitBx`:
 * more upright than on the street, its paws still under it), its head over the rim sat up (`peekHx`; `lookHx` more, looking out at a poke),
 * crouched with its tail up (`tailHx`), up as it gathers to spring out (`gatherHx`: down, its chin went over the front wall's top as it
 * turned to go); its tail in the box (strayCat.glb's tail is 15 cm, the box 38 by 30 inside): `wrap` curled round its flank lain in it (t1x
 * t1y t2x t2y t3x t3y), `sitTail` tucked round its feet sat, `up` held up out over the rim (t1x t2x t3x), and kept in after (keepTailIn);
 * sat up on its hind legs at the front for its paw beat (`perch`: its body's pitch, its head's (`patHx` looking down at its paw), its
 * forepaws curled at its chest, the right one raised to pat, and on the rim: fl1 fl2 each); stepping round on the spot sat as it turns
 * (`shuffle`: how far its elbow bends as a forepaw's lifted, steps a second); its forepaws tucked up at its chest as it springs out
 * (`tuck`: till how far through its hop, let go over how much more of it). Worked out from its bones' turns and measured on its skin
 * through whole visits (item 1786: its skin as the game skins it, every frame, against the box's walls and floor). In development,
 * __cats.boxPose: tried there live */
export const BOX_POSE = {
  hideUp: 1.4, hideHx: 0, hideNx: -0.1, sitBx: -0.6, peekHx: 0.15, lookHx: -0.15, tailHx: 0.55, gatherHx: -1.0,
  wrap: [-0.9, -0.5, 0.2, -1.4, 0.2, -1.2], sitTail: [-0.45, -1.1, 0.8, -1.4, 0.6, -0.9], up: [1.75, 0.15, -0.2],
  perch: { bx: -1.2, hx: 1.25, patHx: 1.45, nx: 0.1, curl: [0.4, -1.6], raised: [-0.8, -0.2], rim: [-0.4, 0] },
  shuffle: { lift: 0.5, hz: 2.2 }, tuck: { fl1: -0.4, fl2: -2.2, from: 0.55, till: 0.25, over: 0.2 },
}
/** its tail's turns from a set (t1x t1y t2x t2y t3x t3y), its yaws to `side` (1 round to its left, -1 its right) */
function tailTo(p: Pose, t: readonly number[], side: number) {
  p.t1x = t[0]; p.t1y = side * t[1]; p.t2x = t[2]; p.t2y = side * t[3]; p.t3x = t[4]; p.t3y = side * t[5]
}
/** its tail held up out of the box, still (BOX_POSE.up) */
function tailUp(p: Pose) {
  const u = BOX_POSE.up
  p.t1x = u[0]; p.t2x = u[1]; p.t3x = u[2]; p.t1y = p.t2y = p.t3y = 0
}
/** sat in it: sit's, its body more upright (BOX_POSE.sitBx), its forelegs back as much (its paws where they were, under it) */
function boxSit(p: Pose, look: number, t: number) {
  sit(p, look, t)
  const d = BOX_POSE.sitBx + 0.5
  p.bx += d; p.fl1 -= d; p.fr1 -= d
}
/** crouched low in it, its ears about all that shows over the rim, its head turned a little now and then, its tail curled round its flank
 * on `side`; `low` 1 pressed down into a loaf out of sight (someone near, or startled) */
function boxHide(p: Pose, t: number, low: number, side: number) {
  Object.assign(p, zero())
  const up = BOX_POSE.hideUp * (1 - low)
  if (up <= 1) lieAt(p, LIE.loaf, LIE.crouch, up)
  else lieAt(p, LIE.crouch, LIE.stand, up - 1)
  p.hx = BOX_POSE.hideHx + 0.45 * low; p.nx = BOX_POSE.hideNx + 0.15 * low
  p.hy = (1 - low) * (0.3 * Math.sin(t * 0.55) + 0.1 * Math.sin(t * 1.7))
  tailTo(p, BOX_POSE.wrap, side)
  p.t3y += side * 0.15 * Math.sin(t * 1.3)
}
/** (item 1974) lain under the menu board out of the rain, `s` s now: its paws under it, its tail round its flank on the street's side, its head turned slowly out to the rain; every so
 * often up on its elbows, its neck stretched out past the board's end, looking up at it (`every` how often, `out` how long, s), and back in; and its ears flicked at the drops
 * (boardEars: how far back they are, faceOn's) */
const BOARD_LOOK = { every: 9.5, out: 3.4, first: 2.5 } as const
export function boardLie(p: Pose, s: number, t: number, face: 1 | -1) {
  const u = s < BOARD_LOOK.first ? BOARD_LOOK.every : (s - BOARD_LOOK.first) % BOARD_LOOK.every, k = ease01(Math.min(u / 0.7, (BOARD_LOOK.out - u) / 0.6))
  Object.assign(p, zero())
  lieAt(p, LIE.loaf, LIE.crouch, 0.15 + 0.75 * k)
  p.hx = 0.1 - 0.62 * k
  p.nx = 0.3 * k
  p.hy = -face * (0.35 + 0.3 * Math.sin(t * 0.4) * (1 - k) + k * 0.45 * Math.sin((u / BOARD_LOOK.out) * Math.PI * 2))
  tailTo(p, BOX_POSE.wrap, -face)
  p.t3y += -face * 0.2 * Math.sin(t * 1.3)
}
/** (item 2010) on the flat cardboard to sleep, `s` s now: a sniff at it, trodden down with its forepaws by turns, down on it, its paws under it, its chin down on them, its tail
 * round its flank (`side` 1 round to its left), breathing slowly */
const NAP = { sniff: 1.1, tread: 4.2 } as const
function napPose(p: Pose, s: number, t: number, side: 1 | -1) {
  if (s < NAP.sniff) { sniff(p, t); return }
  if (s < NAP.tread) {
    const w = Math.sin(t * 7)
    Object.assign(p, zero())
    lieAt(p, LIE.crouch, LIE.stand, 0.55)
    p.fl2 -= 0.7 * Math.max(0, w); p.fl1 += 0.3 * Math.max(0, w); p.fr2 -= 0.7 * Math.max(0, -w); p.fr1 += 0.3 * Math.max(0, -w)
    p.hx = 0.35; p.nx = 0.2; p.t1x = 0.5
    return
  }
  Object.assign(p, zero())
  lieAt(p, LIE.loaf, LIE.crouch, 0)
  p.hx = 0.42; p.nx = 0.8; p.hy = 0.18 * side
  p.br = Math.sin(t * 1.5)
  tailTo(p, BOX_POSE.wrap, side)
  p.t3y += side * 0.08 * Math.sin(t * 0.7)
}
/** (item 2010) sat on the low wall along it, looking out over the lane and round: its tail along its top behind it, its tip stirring (sat's lies round it, over the wall's edge) */
function wallSit(p: Pose, t: number) {
  sit(p, 0.75 * Math.sin(t * 0.33) + 0.2 * Math.sin(t * 1.1), t)
  p.t1x = 0.2; p.t1y = 0; p.t2x = 0.02; p.t2y = 0.12 * Math.sin(t * 0.8); p.t3x = 0.15; p.t3y = 0.4 * Math.sin(t * 1.3)
}
export function boardEars(t: number) {
  const u = t % 3.7, a = u < 0.16 ? Math.sin((u / 0.16) * Math.PI) : 0, b = u > 0.24 && u < 0.38 ? Math.sin(((u - 0.24) / 0.14) * Math.PI) : 0
  return 0.6 * Math.max(a, b)
}
/** sat up in it looking out over the front's rim (`k` 0..1 through it): its head turned one way and held there, the other and held, and back */
function boxPeek(p: Pose, k: number, t: number, side: number) {
  const L = 0.85, e = (a: number, b: number) => ease01((k - a) / (b - a))
  boxSit(p, k < 0.4 ? L * e(0, 0.12) : k < 0.85 ? L - 2 * L * e(0.4, 0.52) : -L * (1 - e(0.85, 0.97)), t)
  p.hx = BOX_POSE.peekHx
  tailTo(p, BOX_POSE.sitTail, side); p.t3y += side * 0.1 * Math.sin(t * 1.1)
}
/** sat up on its hind legs at the front, as its paw beat's stage has it (catBox's perchStep): rising and coming down its forepaws curled at
 * its chest; reaching, its left one onto the rim and its right up; patting, its right one down on the rim's fold (`pat` 1) and up again,
 * its eyes down on it; `look` its head round at who poked it (or null), both its paws on the rim. Its tail's tip lashing */
function boxPerch(p: Pose, st: BoxPerchStage, pat: number, t: number, side: number, look: number | null) {
  const Q = BOX_POSE.perch, curled = st === 'rise' || st === 'letgo' || st === 'back', mine = st === 'pat' && look === null
  sit(p, 0, t)
  p.bx = Q.bx
  const l = curled ? Q.curl : Q.rim
  p.fl1 = l[0]; p.fl2 = l[1]
  if (curled) { p.fr1 = Q.curl[0]; p.fr2 = Q.curl[1] }
  else if (look !== null) { p.fr1 = Q.rim[0]; p.fr2 = Q.rim[1] }
  else if (st === 'reach') { p.fr1 = Q.raised[0]; p.fr2 = Q.raised[1] }
  else { p.fr1 = Q.raised[0] + (Q.rim[0] - Q.raised[0]) * pat; p.fr2 = Q.raised[1] + (Q.rim[1] - Q.raised[1]) * pat }
  p.hx = mine ? Q.patHx : Q.hx; p.nx = Q.nx; p.hy = look ?? 0
  tailTo(p, BOX_POSE.sitTail, side); p.t3y += side * 0.3 * Math.sin(t * 6)
}
/** (item 2010, the owner's 「有時候會翻找廚餘桶」) at the food drum (catHome's beats, `k` through this one): reared up at it from the stack beside it, its forepaws onto its rim, a sniff
 * round it, its right paw under the lid's lip; in over the rim to its waist (its hips put there as it's drawn), its head down in it, its forepaws digging by turns, its hind
 * legs hung outside, kicking, its tail up, lashing (`in`: worked out from its skin, its belly clear of the rim); out, and down on the stack */
const RUM_POSE = { bx: 0.75, hx: 0.5, nx: 0.2, fl1: -0.65, fl2: -0.2, fr1: -1.05, fr2: 0.1, bl1: -0.4, bl2: 0.2, bl3: 0.1, br1: -0.65, br2: 0.35, br3: -0.1, t1x: 1.1, t2x: 0.2, t3x: 0.3,
  t1y: 0, t2y: 0, t3y: 0, hy: 0 } as const
const RUM_NOW: RumAt = { stage: 'rise', k: 0, t: 0 }, RUM_IN = { y: 0, a: 0, b: 0 }
function rummagePose(p: Pose, { stage, k }: RumAt, t: number) {
  if (stage === 'down') { landPose(p, k, t); return }
  if (stage === 'turn') { stand(p, 0, t); p.hx = 0.12; return }
  if (stage === 'eat') { eat(p, t); return }
  if (stage === 'lick') { groom(p, t); return }
  boxPerch(p, stage === 'rise' && k < 0.5 ? 'rise' : stage === 'look' && k > 0.5 ? 'reach' : 'pat', 1, t, 1, stage === 'look' && k > 0.5 ? null : 0.3 * Math.sin(t * 2.6))
  if (stage === 'look') { p.nx += 0.12 * Math.sin(t * 9); if (k > 0.5) p.hx = 0.85 }
  const w = rumIn(stage, k, RUM_IN).b
  if (w <= 0) return
  const D = RUM_POSE
  for (const q of Object.keys(D) as (keyof typeof D)[]) p[q] += (D[q] - p[q]) * w
  const dig = Math.sin(t * 8.5), kick = Math.sin(t * 6.1)
  p.fl1 += 0.38 * w * dig; p.fr1 -= 0.38 * w * dig; p.fl2 -= 0.3 * w * Math.max(0, -dig); p.fr2 -= 0.3 * w * Math.max(0, dig)
  p.hx += 0.14 * w * Math.sin(t * 5.3); p.hy += 0.32 * w * Math.sin(t * 2.7)
  p.bl1 += 0.32 * w * Math.max(0, kick); p.bl2 -= 0.25 * w * Math.max(0, kick); p.br1 += 0.32 * w * Math.max(0, -kick); p.br2 -= 0.25 * w * Math.max(0, -kick)
  p.bz += 0.05 * w * dig
  p.t1y += 0.35 * w * Math.sin(t * 3.4); p.t2y += 0.35 * w * Math.sin(t * 3.4 - 0.7); p.t3y += 0.5 * w * Math.sin(t * 3.4 - 1.4)
}
/** crouched in it nosing about its floor, its tail up out over the rim (lain, its tail's root is too low for more than its tip to show),
 * swung slowly and its tip flicking */
function boxTail(p: Pose, t: number) {
  Object.assign(p, zero())
  lieAt(p, LIE.crouch, LIE.crouch, 1)
  p.hx = BOX_POSE.tailHx; p.nx = 0.15
  const u = BOX_POSE.up
  p.t1x = u[0]; p.t2x = u[1] + 0.25 * Math.sin(t * 2.1); p.t3x = u[2]
  p.t1y = 0.25 * Math.sin(t * 1.9); p.t2y = 0.35 * Math.sin(t * 1.9 - 0.5); p.t3y = 0.6 * Math.sin(t * 6.5)
}
/** rolling over in it (s): over onto its side, onto its back and wriggling there (the rest of it), back onto its side, and down into a loaf */
const BOX_ROLL = { flop: 0.5, over: 0.45, back: 0.45, up: 0.6 }
/** where it's at `tt` s into a roll `secs` long: its beat (rollPose's), how far through it, how long into its wriggling and how long that is */
const ROLL_AT = { beat: 'flop' as RollBeat, k: 0, tw: 0, wl: 0 }
function boxRollAt(tt: number, secs: number) {
  const R = BOX_ROLL, o = ROLL_AT, wl = Math.max(0.6, secs - R.flop - R.over - R.back - R.up), w0 = R.flop + R.over
  o.tw = 0; o.wl = wl
  if (tt < R.flop) { o.beat = 'flop'; o.k = tt / R.flop }
  else if (tt < w0) { o.beat = 'over'; o.k = (tt - R.flop) / R.over }
  else if (tt < w0 + wl) { o.beat = 'wriggle'; o.k = (tt - w0) / wl; o.tw = tt - w0 }
  else if (tt < w0 + wl + R.back) { o.beat = 'back'; o.k = (tt - w0 - wl) / R.back }
  else { o.beat = 'up'; o.k = Math.min(1, (tt - w0 - wl - R.back) / R.up) }
  return o
}
/** posed rolling over in it (rollPose's, but up off its side into a loaf again, not onto its feet), its tail curled round its flank on
 * `side` (straight out behind it, it went through the box's end) */
function boxRoll(p: Pose, a: { beat: RollBeat; k: number }, t: number, side: number) {
  if (a.beat === 'up') { Object.assign(p, zero()); lieAt(p, LIE.side, LIE.loaf, ease01(a.k)) }
  else rollPose(p, a.beat, a.k, t, 1)
  tailTo(p, BOX_POSE.wrap, side); p.t3y += side * 0.2 * Math.sin(t * 5)
}
/** sprung out of it (`u` 0..1 through its hop): a leap up, but its forepaws tucked up at its chest till its front's over the rim
 * (BOX_POSE.tuck: reaching on ahead of it from the first, as a leap onto the lids has them, they went through the front wall as it sprang),
 * reaching on down to land from there */
function boxLeapOut(p: Pose, u: number) {
  leapPose(p, u, true)
  const T = BOX_POSE.tuck, k = 1 - ease01((u - T.till) / T.over)
  p.fl1 += (T.fl1 - p.fl1) * k; p.fr1 += (T.fl1 - p.fr1) * k
  p.fl2 += (T.fl2 - p.fl2) * k; p.fr2 += (T.fl2 - p.fr2) * k
}
/** crouched to hop in, its rump wiggled twice as its hind feet tread (`k` 0..1 through it), its eyes on the box */
function boxWiggle(p: Pose, k: number, t: number) {
  gather(p, 0.5, t)
  const w = Math.sin(4 * Math.PI * k) * Math.sin(Math.PI * k)
  p.bz = 0.08 * w
  p.bl1 += 0.07 * w; p.br1 -= 0.07 * w
  p.t3y = 0.45 * Math.sin(t * 9)
}
/** out of it, a stretch (`k` 0..1): its front down and its forelegs out before it, its rump up (a bow); then forward over its forepaws, a hind
 * leg out straight behind it */
function boxStretch(p: Pose, k: number, t: number) {
  Object.assign(p, zero())
  const bow = Math.sin(Math.PI * Math.min(1, k / 0.6)), back = k < 0.5 ? 0 : Math.sin((Math.PI * (k - 0.5)) / 0.5)
  p.bx = 0.32 * bow - 0.06 * back
  p.fl1 = p.fr1 = -0.95 * bow + 0.15 * back; p.fl2 = p.fr2 = 0.35 * bow
  p.bl1 = 0.7 * back; p.bl2 = -0.25 * back; p.bl3 = 0.2 * back
  p.hx = -0.3 * bow + 0.15 * back
  p.t1x = 0.6 + 0.5 * bow; p.t3y = 0.2 * Math.sin(t * 2)
}

/** the cat's figure: its parts' bones under a root (its feet's middle at the origin, its nose along +z), one skinned mesh and its ink, its
 * own material (its coat's offset, its fade); (item 1222) what of it can touch the ground (its paws' soles, its rump, chest and hocks: each in
 * its part's frame; the lowest is grounded), the top of its head (in its head's frame) and of its back (its body's), where he strokes it */
export type Figure = { face: FaceMoves | null; root: THREE.Group; bones: Record<BoneName, THREE.Object3D>; rest: Record<BoneName, THREE.Vector3>; mat: THREE.MeshToonMaterial
  ink: THREE.Mesh | null; hit: THREE.Mesh; blob: THREE.Group; soles: { bone: BoneName; at: THREE.Vector3 }[]
  /** (item 2010) its mouth (its head's own frame) */
  mouth: THREE.Vector3; crown: THREE.Vector3; back: THREE.Vector3
  /** (item 1367) what of its body and head can come down to the ground turned over or pitched (each in its part's frame), and the middle of
   * its belly (its body's), where he rubs it */
  hull: { bone: BoneName; at: THREE.Vector3 }[]; belly: THREE.Vector3
  /** (item 1376) its scruff (the top of its neck behind its head, in its neck's frame: where the player's hand takes it up), and its own
   * skinned mesh (lit under the pointer) */
  scruff: THREE.Vector3; body: THREE.SkinnedMesh
  /** (item 1504) the underside of its paws, skinned as it's drawn (Pads), and where posed has put each of them (its root's frame: x y z) */
  pads: Pads; padsNow: Float32Array
  /** (item 1786) its tail's hull, skinned as it's drawn (TailHull): kept in the box as it plays in it (keepTailIn) */
  tail: TailHull }
/** (item 1504) the vertices of the underside of its paws (each paw's, within PAD_BAND of its lowest at rest, PAD_WEIGHT of it or more on
 * that paw): for each, its four parts (`bone`, BONES' order; -1 none), how much of it each carries (`w`, summed to 1) and where it is from
 * each one's pivot at rest (`at`, x y z each): what posed grounds, put where its skin puts it (a sole's heel and toe moved with its paw's
 * part alone sat up to 1.2 cm over where the skin, blending its paw with its leg's, drew them: its paws in the gravel) */
type Pads = { n: number; bone: Int8Array; w: Float32Array; at: Float32Array
  /** which paw each is under (PAWS' order: its forepaws 0 and 1, its hind ones 2 and 3) */
  paw: Int8Array }
const PAD_BAND = 0.04, PAD_WEIGHT = 0.15

/** (item 1786) the vertices of its tail that can come out of the box: for each of its tail's parts (TAIL_PARTS), those mostly its that are
 * furthest from its pivot each of 26 ways (the six along its frame's axes and the twenty between), each as Pads has them (its four parts,
 * how much of it each carries, where it is from each one's pivot at rest); and for each part the ones it keeps in (`by` from `from` to
 * `to`): its own, and its next part's within TAIL_JOINT of that one's pivot (the joint between them is this part's to keep in) */
type TailHull = { n: number; bone: Int8Array; w: Float32Array; at: Float32Array; by: Int16Array; from: Int16Array; to: Int16Array }
const TAIL_PARTS = ['Tail1', 'Tail2', 'Tail3', 'Tail4'] as const satisfies readonly BoneName[]
const TAIL_JOINT = 0.035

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
type Shape = { face: FaceShape | null; geo: THREE.BufferGeometry; ink: THREE.BufferGeometry; coat: THREE.Texture | null; rest: Record<BoneName, THREE.Vector3>
  soles: { bone: BoneName; at: THREE.Vector3 }[]; mouth: THREE.Vector3; crown: THREE.Vector3; back: THREE.Vector3; box: THREE.Box3
  hull: { bone: BoneName; at: THREE.Vector3 }[]; belly: THREE.Vector3; scruff: THREE.Vector3; pads: Pads; tail: TailHull }
/**
 * (item 1720) its ears laid flat back and its blink (the model's own morph targets, kept by scripts/stray-cat.mjs), moved here on each cat's
 * own copy of its vertices (faceOn) rather than drawn as morph targets: drawn so, its program would be another (its morphs in it); this way
 * the cat's program is the one it was. The vertices they move (`moved`: 503 its ears, 403 its eyelids), each one's move for each (its
 * ears', its blink's: x, y, z), and its ink's vertices that are at one of them (`ink`: the ink's vertex, then which of `moved`)
 */
type FaceShape = { moved: Int32Array; ears: Float32Array; blink: Float32Array; ink: Int32Array }
/** (item 1720) a cat's own: its vertices and its ink's (each its own copy of the shape's), as they are at rest, and how far back its ears
 * are and its eyes shut as they're drawn now */
type FaceMoves = { shape: FaceShape; pos: THREE.BufferAttribute; rest: ArrayLike<number>; inkPos: THREE.BufferAttribute; inkRest: ArrayLike<number>
  ears: number; blink: number }
function faceShape(cat: THREE.SkinnedMesh, g: THREE.BufferGeometry, ink: THREE.BufferGeometry): FaceShape | null {
  const dict = cat.morphTargetDictionary, mp = g.morphAttributes.position
  if (!dict || !mp || dict.ears === undefined || dict.blink === undefined) return null
  const e = mp[dict.ears].array, b = mp[dict.blink].array, n = g.getAttribute('position').count
  const moved: number[] = []
  for (let i = 0; i < n; i++) if (Math.abs(e[i * 3]) + Math.abs(e[i * 3 + 1]) + Math.abs(e[i * 3 + 2]) + Math.abs(b[i * 3]) + Math.abs(b[i * 3 + 1]) + Math.abs(b[i * 3 + 2]) > 1e-7) moved.push(i)
  const ears = new Float32Array(moved.length * 3), blink = new Float32Array(moved.length * 3)
  const pos = g.getAttribute('position'), key = (x: number, y: number, z: number) => `${Math.round(x * 1e4)},${Math.round(y * 1e4)},${Math.round(z * 1e4)}`
  const at = new Map<string, number>()
  moved.forEach((i, k) => {
    for (let c = 0; c < 3; c++) { ears[k * 3 + c] = e[i * 3 + c]; blink[k * 3 + c] = b[i * 3 + c] }
    at.set(key(pos.getX(i), pos.getY(i), pos.getZ(i)), k)
  })
  // (its ink welded from its body's vertices: each of its at the place of one that moves, moved as that one is)
  const ip = ink.getAttribute('position'), pairs: number[] = []
  for (let j = 0; j < ip.count; j++) { const k = at.get(key(ip.getX(j), ip.getY(j), ip.getZ(j))); if (k !== undefined) pairs.push(j, k) }
  return { moved: Int32Array.from(moved), ears, blink, ink: Int32Array.from(pairs) }
}
/** (item 1720) a geometry of its own for one cat: the shape's, its vertices' places its own copy (the rest shared) */
function ownCopy(g: THREE.BufferGeometry) {
  const o = new THREE.BufferGeometry()
  for (const k in g.attributes) o.setAttribute(k, k === 'position' ? (g.attributes[k] as THREE.BufferAttribute).clone() : g.attributes[k])
  o.setIndex(g.getIndex())
  return o
}
/** (item 1720) its ears `ears` of the way laid back and its eyes `blink` of the way shut (0..1 each): its vertices moved so, only as they
 * change (none while they're as they were) */
export function faceOn(fig: Figure, ears: number, blink: number) {
  const f = fig.face
  if (!f) return
  if (ears < 0.003) ears = 0
  if (blink < 0.003) blink = 0
  if (Math.abs(ears - f.ears) < 0.003 && Math.abs(blink - f.blink) < 0.003 && (ears > 0 || f.ears === 0) && (blink > 0 || f.blink === 0)) return
  f.ears = ears; f.blink = blink
  const S = f.shape, m = S.moved, out = f.pos.array as Float32Array, rest = f.rest
  for (let k = 0; k < m.length; k++) {
    const i = m[k] * 3, j = k * 3
    out[i] = rest[i] + ears * S.ears[j] + blink * S.blink[j]
    out[i + 1] = rest[i + 1] + ears * S.ears[j + 1] + blink * S.blink[j + 1]
    out[i + 2] = rest[i + 2] + ears * S.ears[j + 2] + blink * S.blink[j + 2]
  }
  f.pos.needsUpdate = true
  const io = f.inkPos.array as Float32Array, ir = f.inkRest
  for (let q = 0; q < S.ink.length; q += 2) {
    const i = S.ink[q] * 3, j = S.ink[q + 1] * 3
    io[i] = ir[i] + ears * S.ears[j] + blink * S.blink[j]
    io[i + 1] = ir[i + 1] + ears * S.ears[j + 1] + blink * S.blink[j + 1]
    io[i + 2] = ir[i + 2] + ears * S.ears[j + 2] + blink * S.blink[j + 2]
  }
  f.inkPos.needsUpdate = true
}
/** (item 1720) a cat's own geometries let go (the shape's shared ones kept) */
export function dropFace(fig: Figure) {
  if (!fig.face) return
  fig.body.geometry.dispose()
  fig.ink?.geometry.dispose()
}
/** (item 1720) crouched low, frightened: its body down on its legs bent under it (as crouch), its head drawn in low over its forepaws */
const LOW = { bx: 0.12, f1: 0.75, f2: -2.0, b1: -0.791, b2: 1.101, b3: -0.837, hx: 0.3, t1x: -0.75, t2x: 0.1, t3x: 0.15 }
/**
 * (item 1720) frightened by thunder, laid over what it's doing: its fur on end; down low (its legs under it, not as it runs: its run's own),
 * its head drawn in low and its tail down close behind it, as far as it's pressed down (`f.low`)
 */
export function frightOver(p: Pose, f: Fright, legs: boolean) {
  p.puff = Math.max(p.puff, f.puff)
  const k = f.low
  if (k <= 0) return
  const mix = (a: number, b: number) => a + (b - a) * k
  if (legs) {
    p.bx = mix(p.bx, LOW.bx)
    p.fl1 = mix(p.fl1, LOW.f1); p.fr1 = mix(p.fr1, LOW.f1); p.fl2 = mix(p.fl2, LOW.f2); p.fr2 = mix(p.fr2, LOW.f2)
    p.bl1 = mix(p.bl1, LOW.b1); p.br1 = mix(p.br1, LOW.b1); p.bl2 = mix(p.bl2, LOW.b2); p.br2 = mix(p.br2, LOW.b2)
    p.bl3 = mix(p.bl3, LOW.b3); p.br3 = mix(p.br3, LOW.b3)
    p.frz = mix(p.frz, 0)
  }
  p.hx = mix(p.hx, LOW.hx); p.nx = mix(p.nx, 0)
  p.t1x = mix(p.t1x, LOW.t1x); p.t2x = mix(p.t2x, LOW.t2x); p.t3x = mix(p.t3x, LOW.t3x)
}
/** (item 1720) how high it jumps at the crack (the floor's units: a quarter of its height) */
const FRIGHT_HOP = 0.09 * CAT_SCALE
const SHAPES = new WeakMap<THREE.Object3D, Shape>()
function shapeOf(src: THREE.Group): Shape {
  const had = SHAPES.get(src)
  if (had) return had
  src.updateMatrixWorld(true)
  const at = (n: string) => src.getObjectByName(n)?.getWorldPosition(new THREE.Vector3()) ?? new THREE.Vector3()
  const cat = src.getObjectByName('Cat') as THREE.SkinnedMesh
  const g = cat.geometry
  if (import.meta.env.DEV && String(cat.userData.parts) !== MODEL_BONES.join(',')) console.warn('strayCat: its model\'s parts are not these', cat.userData.parts)
  const geo = new THREE.BufferGeometry()
  // (item 1851: its body's skin shared between its hips' half and its shoulders')
  const split = splitSpine(g.getAttribute('position'), g.getAttribute('skinIndex'), g.getAttribute('skinWeight'), BONES.indexOf('Body'), BONES.indexOf('Chest'))
  const attr = (k: string) => (k === 'skinIndex' || k === 'skinWeight' ? split[k] : g.getAttribute(k))
  for (const k of ['position', 'normal', 'uv', 'skinIndex', 'skinWeight']) geo.setAttribute(k, attr(k))
  geo.setAttribute('paint', g.getAttribute('_paint'))
  geo.setIndex(g.getIndex())
  // (its body's ink: its own vertices only (its eyes and whiskers after them), welded)
  const n = cat.userData.inkVerts as number, tris = cat.userData.inkTris as number
  const cut = (k: string) => { const a = attr(k) as THREE.BufferAttribute; return new THREE.BufferAttribute(a.array.slice(0, n * a.itemSize), a.itemSize, a.normalized) }
  const body = new THREE.BufferGeometry()
  for (const k of ['position', 'skinIndex', 'skinWeight']) body.setAttribute(k, cut(k))
  body.setIndex(new THREE.BufferAttribute(g.getIndex()!.array.slice(0, tris * 3), 1))
  const ink = mergeVertices(body, 1e-5)
  ink.computeVertexNormals()
  body.dispose()
  const face = faceShape(cat, g, ink)
  const rest = {} as Record<BoneName, THREE.Vector3>
  for (const b of MODEL_BONES) rest[b] = at(`Pivot${b}`)
  rest.Chest = new THREE.Vector3(0, SPINE.y, SPINE.z)
  measureLegs(rest)
  JOINTS.rest = rest
  const pos = g.getAttribute('position'), si = g.getAttribute('skinIndex'), sw = g.getAttribute('skinWeight')
  const s2 = split.skinIndex, w2 = split.skinWeight
  // (item 1851: a vertex of its body: whichever of its two halves has the more of it)
  const halfOf = (part: BoneName, i: number): BoneName => (part === 'Body' && pos.getZ(i) > SPINE.z ? 'Chest' : part)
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
  // (item 1504: the underside of each paw, as its skin has it)
  const padOf: number[] = [], padPaw: number[] = []
  PAWS.forEach((paw, pi) => {
    const bi = BONES.indexOf(paw)
    let lo = Infinity
    for (let i = 0; i < n; i++) if (weightOf(i, bi) > 0.5) lo = Math.min(lo, pos.getY(i))
    for (let i = 0; i < n; i++) if (pos.getY(i) <= lo + PAD_BAND && weightOf(i, bi) >= PAD_WEIGHT && !padOf.includes(i)) { padOf.push(i); padPaw.push(pi) }
  })
  const pads: Pads = { n: padOf.length, bone: new Int8Array(4 * padOf.length).fill(-1), w: new Float32Array(4 * padOf.length),
    at: new Float32Array(12 * padOf.length), paw: Int8Array.from(padPaw) }
  padOf.forEach((i, k) => {
    let sum = 0
    for (let q = 0; q < 4; q++) sum += w2.getComponent(i, q)
    for (let q = 0; q < 4; q++) {
      const w = w2.getComponent(i, q), b = BONES[s2.getComponent(i, q)]
      if (!(w > 0) || !b) continue
      pads.bone[4 * k + q] = s2.getComponent(i, q)
      pads.w[4 * k + q] = w / sum
      pads.at[12 * k + 3 * q] = pos.getX(i) - rest[b].x
      pads.at[12 * k + 3 * q + 1] = pos.getY(i) - rest[b].y
      pads.at[12 * k + 3 * q + 2] = pos.getZ(i) - rest[b].z
    }
  })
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
      if (best >= 0) { const b = halfOf(part, best); soles.push({ bone: b, at: new THREE.Vector3().fromBufferAttribute(pos, best).sub(rest[b]) }) }
    }
  }
  // (item 1367: turned over or pitched, what of its body and head comes down to the ground: for each of HULL_TURNS ways round its length the
  // vertex furthest that way, in each of HULL_BANDS lengths of its body (its head one); its belly's middle, the lowest of its body along its
  // middle between its legs)
  const hull: Shape['hull'] = [], crownY = at('CatCrown').y
  const furthest = (part: BoneName, turns: number, bands: number) => {
    const bi = BONES.indexOf(part), o = rest[part], mine: number[] = []
    let z0 = Infinity, z1 = -Infinity
    // (item 1851: not its ears: soft, they fold under its head laid down; they'd held it up off the ground on their tips)
    for (let i = 0; i < n; i++) if (weightOf(i, bi) >= 0.6 && !(part === 'Head' && pos.getY(i) > crownY + 0.004)) { mine.push(i); z0 = Math.min(z0, pos.getZ(i)); z1 = Math.max(z1, pos.getZ(i)) }
    for (let band = 0; band < bands; band++) {
      const lo = z0 + ((z1 - z0) * band) / bands, hi = z0 + ((z1 - z0) * (band + 1)) / bands
      for (let a = 0; a < turns; a++) {
        const sx = Math.sin((2 * Math.PI * a) / turns), sy = -Math.cos((2 * Math.PI * a) / turns)
        let best = -1, far = -Infinity
        for (const i of mine) {
          const z = pos.getZ(i)
          if (z < lo || z > hi) continue
          const d = (pos.getX(i) - o.x) * sx + (pos.getY(i) - o.y) * sy
          if (d > far) { far = d; best = i }
        }
        if (best >= 0) { const b = halfOf(part, best); hull.push({ bone: b, at: new THREE.Vector3().fromBufferAttribute(pos, best).sub(rest[b]) }) }
      }
    }
  }
  furthest('Body', 16, 6)
  furthest('Head', 8, 1)
  // (and its paws, rolled onto its side: the outside of each, not only its sole, its toes and its heel)
  for (const paw of PAWS) furthest(paw, 8, 2)
  const belly = new THREE.Vector3(), bodyI = BONES.indexOf('Body')
  let bellyY = Infinity
  for (let i = 0; i < n; i++) {
    if (weightOf(i, bodyI) < 0.6 || Math.abs(pos.getX(i)) > 0.015 || Math.abs(pos.getZ(i) - 0.05) > 0.03 || pos.getY(i) >= bellyY) continue
    bellyY = pos.getY(i); belly.fromBufferAttribute(pos, i)
  }
  // (item 1851: under its ribs, on its shoulders' half: what's rubbed, and what its forepaws reach round)
  belly.sub(rest.Chest)
  const box = new THREE.Box3(), v = new THREE.Vector3()
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(pos, i); if (v.z > -0.21) box.expandByPoint(v) }
  // (item 1376: its scruff: the top of its fur along its middle, SCRUFF_BACK behind its neck's pivot, in its neck's frame)
  const scruff = new THREE.Vector3(0, -Infinity, 0)
  for (let i = 0; i < n; i++) {
    if (Math.abs(pos.getX(i)) > 0.012 || Math.abs(pos.getZ(i) - (rest.Neck.z - SCRUFF_BACK)) > 0.012 || pos.getY(i) <= scruff.y) continue
    scruff.fromBufferAttribute(pos, i)
  }
  if (!Number.isFinite(scruff.y)) scruff.copy(rest.Neck)
  scruff.sub(rest.Neck)
  // (item 1786: its tail's hull, kept in the box as it plays in it)
  const tailOf: number[] = [], tailPart: number[] = []
  TAIL_PARTS.forEach((part, j) => {
    const bi = BONES.indexOf(part), o = rest[part], mine: number[] = []
    for (let i = 0; i < n; i++) {
      let most = 0, mb = -1
      for (let q = 0; q < 4; q++) if (sw.getComponent(i, q) > most) { most = sw.getComponent(i, q); mb = si.getComponent(i, q) }
      if (mb === bi) mine.push(i)
    }
    const pick = new Set<number>()
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
      if (!a && !b && !c) continue
      let far = -Infinity, best = -1
      for (const i of mine) { const d = (pos.getX(i) - o.x) * a + (pos.getY(i) - o.y) * b + (pos.getZ(i) - o.z) * c; if (d > far) { far = d; best = i } }
      if (best >= 0) pick.add(best)
    }
    for (const i of pick) { tailOf.push(i); tailPart.push(j) }
  })
  const tn = tailOf.length, by: number[] = []
  const tail: TailHull = { n: tn, bone: new Int8Array(4 * tn).fill(-1), w: new Float32Array(4 * tn), at: new Float32Array(12 * tn), by: new Int16Array(0),
    from: new Int16Array(TAIL_PARTS.length), to: new Int16Array(TAIL_PARTS.length) }
  tailOf.forEach((i, k) => {
    let sum = 0
    for (let q = 0; q < 4; q++) sum += sw.getComponent(i, q)
    for (let q = 0; q < 4; q++) {
      const w = sw.getComponent(i, q), b = BONES[si.getComponent(i, q)]
      if (!(w > 0) || !b) continue
      tail.bone[4 * k + q] = si.getComponent(i, q)
      tail.w[4 * k + q] = w / sum
      tail.at[12 * k + 3 * q] = pos.getX(i) - rest[b].x
      tail.at[12 * k + 3 * q + 1] = pos.getY(i) - rest[b].y
      tail.at[12 * k + 3 * q + 2] = pos.getZ(i) - rest[b].z
    }
  })
  TAIL_PARTS.forEach((_, j) => {
    tail.from[j] = by.length
    const next = TAIL_PARTS[j + 1], o = next ? rest[next] : null
    for (let k = 0; k < tn; k++) {
      const i = tailOf[k]
      if (tailPart[k] === j || (o && tailPart[k] === j + 1 && Math.hypot(pos.getX(i) - o.x, pos.getY(i) - o.y, pos.getZ(i) - o.z) < TAIL_JOINT)) by.push(k)
    }
    tail.to[j] = by.length
  })
  tail.by = Int16Array.from(by)
  const coat = (cat.material as THREE.MeshStandardMaterial).map
  // (item 2010: its mouth, where what it's carrying in it is (its head's own frame): the front of its muzzle, under its nose)
  const shape = { face, geo, ink, coat, rest, soles, mouth: new THREE.Vector3(0, 0.262, 0.287).sub(rest.Head), crown: at('CatCrown').sub(rest.Head), back: at('CatBack').sub(rest.Body), box, hull, belly, scruff,
    pads, tail }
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
  // (item 1720: its own vertices (its ears and eyes moved on them: faceOn), the rest shared with the shape)
  const geo = shape.face ? ownCopy(shape.geo) : shape.geo, inkGeo = shape.face ? ownCopy(shape.ink) : shape.ink
  const face: FaceMoves | null = shape.face ? { shape: shape.face, pos: geo.getAttribute('position') as THREE.BufferAttribute,
    rest: shape.geo.getAttribute('position').array, inkPos: inkGeo.getAttribute('position') as THREE.BufferAttribute,
    inkRest: shape.ink.getAttribute('position').array, ears: 0, blink: 0 } : null
  const mesh = new THREE.SkinnedMesh(geo, mat)
  mesh.raycast = () => {}
  mesh.castShadow = false
  root.add(mesh)
  const ink = new THREE.SkinnedMesh(inkGeo, catHull())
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
  hit.geometry.computeBoundingBox()
  hit.visible = false
  // (no pointer on it till it's out: hidden at its parent's middle, it'd catch the pointer there; shown, it's given back its raycast)
  hit.raycast = () => {}
  hit.position.copy(mid)
  root.add(hit)
  const blob = new THREE.Group()
  root.add(blob)
  root.scale.setScalar(CAT_SCALE)
  // (item 1367: turned to its heading first, then pitched (a leap), then over about its length (a roll))
  root.rotation.order = 'YXZ'
  root.visible = false
  return { face, root, bones, rest, mat, ink, hit, blob, soles: shape.soles, mouth: shape.mouth, crown: shape.crown, back: shape.back, hull: shape.hull, belly: shape.belly,
    scruff: shape.scruff, body: mesh, pads: shape.pads, padsNow: new Float32Array(3 * shape.pads.n), tail: shape.tail }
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
  // (item 1974: `board`: under the menu board)
  shelter: { stage: ShelterStage; t: number; most: number; face: 1 | -1; yaw: number; board: boolean } | null
  /** (item 1281) hurrying through the rain at its trot, all the way (never slowing to a walk; startled, its dash first all the same); how
   * long since someone close last turned it in the rain (s); its walk's pace (OUT_PACE coming out from under the eave, back up to its own);
   * whether its way's whole from the corner it came round (turned back along it; not one made again from where it was), and whether it ends round one (not under the eave) */
  hurry: boolean; bolt: number; pace: number; whole: boolean; leaves: boolean
  /** (item 1367) the stretch of its way it runs (catRomp), and the round of steps it's walking with (up to its gallop and down), since when (s) */
  romp: [number, number] | null; gk: GaitKind; gkT: number
  /** (item 1367) up onto the dumpster's lids (at its stop there): how it's going */
  perch: Perch | null
  /** (item 1367) playing with a leaf (at its stop for it): how far along its way it was as it began, and as it last went on */
  play: { s0: number; went: number } | null
  /** (item 1367) how far it's turned over about its length (radians: rolling), and its pitch (a leap), as they're drawn; which way it rolls */
  turnZ: number; pitch: number; rollSide: 1 | -1
  /** (item 1376) taken up by the player's hand: how it's going (null while it isn't) */
  lift: Lift | null
  /** (item 1615) the hops on its way (up and down the way in's steps: their lengths along it as it's walked, round the puddles), the next
   * it'll come to, and the one it's at: gathered, in the air (its leap, and its lowest point's height and its pitch as it goes) or landed,
   * and how long it's been at that (s), how long it gathers itself (s), its pitch as it landed, how far through its leap it is (0..1) and
   * its heading as it sprang; null while it isn't; where on its way it turns on the spot up on the step (its front turned out toward its
   * edge to jump down, its hind paws where they are) */
  hops: CatHop[]; hopNext: number
  hop: { h: CatHop; stage: 'gather' | 'air' | 'land'; t: number; leap: Leap; y: number; th: number; g: number; th0: number; u: number; yaw0: number } | null
  pivots: CatPivot[]
  /** (item 1680) the owner come out to stroke it (CAT_PET.coming): how long it's waited for him and been stroked (s), which way along the
   * strip he crouches (+1 its +x side), how long since it last pushed its head up into his hand (s), the stroke it last saw begun, its chirp's
   * pitch; null while he isn't */
  pet: { t: number; k: 1 | -1; bunt: number; seen: number; pitch: number } | null
  /** (item 1720) frightened by a near clap of thunder: when it heard it (performance.now(), ms: a moment after the crack, its own), whether
   * it's run for cover yet; null when it isn't */
  fright: { at: number; ran: boolean } | null
  /** (item 1786) off its way to play in the cardboard box by the steps: how it's going (null while it isn't); and where along its way it
   * turns off to it (planned as its visit begins; null, it won't) */
  box: BoxRun | null; boxAt: number | null
  /** (item 1851) its pace as it's shown (eased up from a stop and down to one), its round of steps as it goes: how much ground it covers a round
   * and how far it turns in one, eased; this frame's way on along its way; stepping round where it stands (0..1); the hand on its belly as it lies on
   * its back for him; its eyes narrowed */
  vel: number; gs: number; ga: number; went: number; spin: number; rub: Rubbed; squint: number
  /** (item 2010) how far round its head and its back are to where it's off to, from its heading (radians, + to its left): coming round to it */
  lead: number
  /** (item 2010) at home in the yard: what it's off to or at (null at the front), the stretches of its way there it trots along (the house's sides), which way along the back it
   * lies or sits; how fast asleep it is (0..1: its eyes shut); at the food drum, the beat it last saw begun, how long till it scrabbles again (s), its hips' height as it stands up
   * at it; what it's pulled out of it (how much of the fish there is none of; null, nothing); getting out of it before it's done; how long the rain's kept it where it is (s) */
  home: Errand | null; jogs: [number, number][]; along: 1 | -1; sleep: number; rum: RumStage | null; dug: number; hip: number; food: number | null; quit: boolean; held: number }
/** (item 2010) how it's lived so far: how long in the yard and away (catHome's tally), its own clock (s of the game's pace), the last thing it did, how long since each and since
 * it was last round at the front (that clock's) */
type HomeState = { tally: HomeTally; t: number; last: HomePlace | null; since: Partial<Record<HomePlace, number>>; trip: number }
/** how long it stays on where it's dry while it goes on raining, at the most (s); how low it goes in at the big carton's mouth, from how far before it */
const RAIN_SIT = 150
export const DEN_DUCK = 0.2
/** the food drum's rim over the flat cardboard's top beside it */
const RIM_UP = 0.188
/** scratch for whether it's in the view at all */
const EYE = { f: new THREE.Frustum(), m: new THREE.Matrix4(), s: new THREE.Sphere(undefined, 1) }
/**
 * (item 1786) off its way to play in the cardboard box by the steps (game/world/catBox, guestbar/catBox): what it's at and for how long (s);
 * how far along its way it turned off, and where it comes back onto it; its walk off its way and back (the floor's frame, and how far along
 * it); where it is (the floor's frame; in the box, the box's too, its heading there); its hop in or out (the box's frame), its lowest
 * point's height on it (the floor's) and how far through it; its pitch and roll in the box (the box's rock and its own roll); its play (the
 * beats, how long, how far into it: held while it's ducked or looking out) and which way it lies (+1 facing the box's +x), which way it rolls;
 * how far it's ducked down (0..1: someone near, or startled), its look out at a poke (s left, and its head's turn) and the poke it last saw;
 * where it's to sit to be fed after (he's come free to feed it: a visit made over), whether he was free last it looked; whether it's been
 * called off (back onto its way at a trot); what it's done to the box this stage (its pushes, counted); its beat, how far through it and
 * how long it is; whether it's turning on the spot; its paw beat up at the rim (catBox's perchStep), its paw's pat (0..1 down on the rim)
 * and its pats counted; its roll (how far over, as drawn; whether it's rolling; its own clock (s, -1 none), how long it is, the beat it was
 * in); whether it's in its place and turned its way, as near as makes no odds; how long it sits on before it turns round (s)
 */
type BoxRun = { stage: BoxStage; t: number; s0: number; s1: number; walk: THREE.Vector2[]; wcum: number[]; went: number; x: number; z: number
  xb: number; zb: number; yawb: number; hop: BoxHop | null; y: number; u: number; th: number; tz: number; plan: BoxPlan; stay: number; play: number
  lie: 1 | -1; side: 1 | -1; duck: number; poke: number; look: number; pokeSeen: number; beg: CatVisit | null; free: boolean; quit: boolean
  /** (s) sat up looking to the door before it hops out to be fed (he's come free) */
  heard: number
  kicked: number; beat: BoxBeat | null; bk: number; bs: number; turning: boolean; pat: number
  perch: BoxPerch; pats: number; roll: number; rolling: boolean; rollT: number; rollLen: number; rollOf: number; there: boolean; turnHold: number }
/** (item 1786) scratch for the box: its frame in the floor's as it stands (`m`, and back `mi`) and as it's rocked (`ms`: its floor's plane, a
 * point on it `p0` and its up `n`), the floor's frame from the world's (`inv`), its heading and its foot's height in the floor's, points */
const BX = { m: new THREE.Matrix4(), mi: new THREE.Matrix4(), ms: new THREE.Matrix4(), inv: new THREE.Matrix4(), p0: new THREE.Vector3(), n: new THREE.Vector3(),
  v: new THREE.Vector3(), w: new THREE.Vector3(), s: new THREE.Vector3(), a: new THREE.Vector2(), b: new THREE.Vector2(), yaw: 0, baseY: 0 }
/** (item 2010; development only) come round to the front to be fed the next time, whatever it'd have drawn */
const HOME_DEV = { beg: false }
/** (item 1786, in development: __cats.box) a visit to the box asked for: sent to it whatever the draw says, its play's beats if given, and
 * (`hold`) kept at play there whatever goes on round it (its poses measured one by one) */
const BOX_DEV = { plan: null as BoxPlan | null, hold: false }
/** a walk's lengths to each of its points */
const cumOf = (pts: THREE.Vector2[]) => { const c = [0]; for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + pts[i].distanceTo(pts[i - 1])); return c }
/** (item 1786) how long it looks out at a poke (s); whether its pose is eased quickly at a stage (springing, landing, patting, rolling) */
const POKE_S = 2.6
/** (item 1786) how long it looks to the door, sat up, before it hops out to be fed (s) */
const HEARD_S = 0.8
/** (item 1786) in the box: how far its body's middle goes toward the front as it's over on its side (lain along it facing -x, on its left
 * side (`side` 1) its back's toward the front; over, it went through the back wall), how quickly a roll cut short is eased back over (/s),
 * how long it sits on where it is before it turns round (s: turned as it stood up from lying, its rump swung through the wall) */
const BOX_MOVE = { rollShift: 0.055, rollBack: 6, turnHold: 0.4 }
/** (item 1786) scratch, each frame's: where it's at in its play and its hop; what's going on as it plays in the box (catBox's boxLeave), as
 * its roll might begin (rollMay) */
const BEAT_AT: BoxBeatAt = { i: 0, beat: 'settle', k: 0, at: 0 }, HOP_AT: BoxHopAt = { x: 0, z: 0, y: 0, th: 0, u: 0 }
const BOX_NOW: BoxNow = { t: 0, stay: 0, wet: false, sheltered: false, near: false, fright: false, free: false, freeBefore: false }
const ROLL_NOW: RollNow = { beat: 'settle', duck: false, poke: false, perched: false, turning: false, there: false, over: false, rolled: false, left: 0 }
const boxQuick = (bx: BoxRun) => bx.stage === 'leap' || bx.stage === 'leapOut' || bx.stage === 'land' || bx.stage === 'land2' || bx.stage === 'gather'
  || bx.stage === 'wiggle' || (bx.stage === 'play' && (bx.perch.st !== 'no' || bx.rollT >= 0))
/** (item 1786) its pose at the box, stage by stage (and beat by beat at play in it) */
function boxPoseOf(p: Pose, bx: BoxRun, ph: number, t: number) {
  const k = (s: number) => Math.min(1, bx.t / s), st = bx.stage, side = bx.side
  if (st === 'to' || st === 'pace' || st === 'back') gait(p, ph, st === 'back' && bx.quit, t)
  else if (st === 'sniff') sniff(p, t)
  else if (st === 'crouch') gather(p, 0.5 * k(BOX_S.crouch), t)
  else if (st === 'wiggle') boxWiggle(p, k(BOX_S.wiggle), t)
  else if (st === 'leap') leapPose(p, bx.u, true)
  else if (st === 'leapOut') boxLeapOut(p, bx.u)
  else if (st === 'land') { landPose(p, k(BOX_S.land), t); tailUp(p) }
  else if (st === 'land2') landPose(p, k(BOX_S.land2), t)
  else if (st === 'stretch') boxStretch(p, k(BOX_S.stretch), t)
  else if (st === 'gather') {
    gather(p, k(BOX_S.gather), t); tailUp(p); p.hx = BOX_POSE.gatherHx
    // (its eyes on where it's going: its head round to it ahead of its body (its head turned with its body, its chin went over the front
    // wall's top as it turned to go))
    let a = headingOf(BOX_SPOT.gather, BOX_SPOT.out) - bx.yawb
    while (a > Math.PI) a -= 2 * Math.PI
    while (a < -Math.PI) a += 2 * Math.PI
    p.hy = Math.max(-1.1, Math.min(1.1, a))
    // (its forepaws up off the floor and folded at its chest before it springs (on through the first of its hop, boxLeapOut): reaching out
    // as they were, the right one went 3 mm through the front wall as it sprang)
    const T = BOX_POSE.tuck, f = ease01((k(BOX_S.gather) - T.from) / (1 - T.from))
    p.fl1 += (T.fl1 - p.fl1) * f; p.fr1 += (T.fl1 - p.fr1) * f
    p.fl2 += (T.fl2 - p.fl2) * f; p.fr2 += (T.fl2 - p.fr2) * f
  }
  // (over on its side still from a roll cut short: low, till it's back onto its belly)
  else if (!bx.rolling && Math.abs(bx.roll) > 0.3) boxHide(p, t, 1, side)
  else if (bx.perch.st !== 'no') boxPerch(p, bx.perch.st, bx.pat, t, side, bx.poke > 0 || bx.heard > 0 ? bx.look : null)
  else if (bx.turning) {
    // (stepping round on the spot, sat: its forepaws lifted and put down by turns)
    boxSit(p, 0, t); tailTo(p, BOX_POSE.sitTail, side)
    const S = BOX_POSE.shuffle, w = Math.sin(t * S.hz * 2 * Math.PI)
    p.fl2 -= S.lift * Math.max(0, w); p.fr2 -= S.lift * Math.max(0, -w)
  }
  else if (bx.poke > 0 || bx.heard > 0) { boxSit(p, bx.look, t); p.hx = BOX_POSE.peekHx + BOX_POSE.lookHx; tailTo(p, BOX_POSE.sitTail, side) }
  else if (duckDown(bx.duck)) boxHide(p, t, 1, side)
  else if (bx.beat === 'settle' && bx.bk < 0.5) { Object.assign(p, zero()); lieAt(p, LIE.stand, LIE.stand, 1); tailUp(p) }
  else if (bx.beat === 'settle' || bx.beat === 'hide') boxHide(p, t, 0, side)
  else if (bx.beat === 'peek') boxPeek(p, bx.bk, t, side)
  // (its paw beat, sat waiting to be up at the rim or come down off it)
  else if (bx.beat === 'paw') { boxSit(p, 0, t); tailTo(p, BOX_POSE.sitTail, side) }
  else if (bx.beat === 'roll') { if (bx.rollT >= 0) boxRoll(p, boxRollAt(bx.rollT, bx.rollLen), t, side); else boxHide(p, t, 0, side) }
  else if (bx.beat === 'tail') boxTail(p, t)
  else { boxSit(p, 0.35 * Math.sin(t * 0.8), t); p.hx = BOX_POSE.peekHx; tailTo(p, BOX_POSE.sitTail, side) }
}
/** (item 1376) taken up by its scruff in the player's hand, carried hanging from it and let down again: what's going on and how long it's
 * been (s: taken up and held, from its taking up, and let down, by the hand's own time; landed, its shake and its lick at its shoulder by
 * its own); the pointer held down still and where it is (the page's px); the height the hand moves at (the floor's frame) and its scruff's
 * height where it's to be held (`tgtY`: the hand's, or along the pointer's ray, or the lowest it can hang); where the
 * pointer has the hand on it (`want`), where it's held (`held`: with room round it, game/world/catLift's holdAt), its scruff where it's
 * drawn (`at`) and a frame ago (`was`), its speed then and the hand's acceleration (eased); how far where it's held is from the pointer on
 * that plane (`grip`: the pointer pressed on it lower down, eased away to nothing as it's taken up, its scruff then under the pointer; NaN
 * till the first frame); its swing, pitch (from level, + its front up) and roll (+ its hanging body to its left), its heading as it hangs,
 * and its roll in the dust it's taken out of; where it's coming down (its feet's middle), and its root, pitch and roll as it was let go;
 * whether it's had enough (taken up again soon), it was going back the way it came, the first of its visit's stops still ahead (the one it
 * was at done) and how far along its way it was; its voice
 */
type Lift = { stage: 'up' | 'hold' | 'down' | 'land' | 'shake' | 'lick'; t: number; on: boolean; px: number; py: number; plane: number; tgtY: number
  want: THREE.Vector2; held: THREE.Vector2; at: THREE.Vector3; was: THREE.Vector3; vel: THREE.Vector2; acc: THREE.Vector2; grip: THREE.Vector2
  pitch: Swing; roll: Swing; yaw: number; turn: number
  drop: CatPoint | null; rel: THREE.Vector3; relPitch: number; relRoll: number
  tired: boolean; back: boolean; next: number; s: number; voice: number }
/** (item 1367) up onto the dumpster's lids: what it's at and for how long (s), where along the front, which lid, its leap (up or down), where it
 * is out from the building (z, the floor's frame) and the leap's lowest point's height, its pitch (+ its front up), the way it turns round up
 * there, whether it's been sent off it (DUMPSTER_LIDS.shoo), how long it sits */
type Perch = { stage: PerchStage; t: number; x: number; lid: 0 | 1; leap: Leap | null; z: number; y: number; th: number; turn: 1 | -1; shoo: boolean
  sit: number }
/** (item 1204) one come to be fed, sat at the door: what it's at (game/world/catFeed's stages) and that stage's clock; how long it's called;
 * when its next meow is and how far through the last one it is; how far it's stepped toward the fish and how far it steps (the street's
 * units, `k` the way: toward the door's way); its legs' round as it steps; how much of the fish is gone, how long it's licked itself; its
 * voice's pitch */
type Beg = { stage: BegStage; t: number; waited: number; nextMeow: number; left: number; meowT: number; step: number; stepTo: number; k: 1 | -1; ph: number
  eaten: number; licked: number; pitch: number
  /** (items 1226, 1306) his last fond word it's answered (CAT_FEED.petAt); how long since it pushed its head into his hand, and since it
   * meowed its thanks, fed (s) */
  petSeen: number; bunt: number; thank: number
  /** (item 1367) whether it rolls over for him once it's eaten (catFeed's ROLL_FED); its roll's clock (s), how long it lies wriggling on its back
   * (held till he's rubbed it: then a little longer), whether he has, where it stepped back from (its step), whether it's up again */
  rolls: boolean; rollT: number; wriggle: number; rubSeen: boolean; back0: number; rolled: boolean }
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
/** (item 1504) its parts, each after its parent; and scratch for each one's frame in its root's */
const BONE_DOWN = (() => { const out: BoneName[] = []; const add = (b: BoneName) => { if (out.includes(b)) return; const p = PARENT[b]; if (p) add(p); out.push(b) }
  for (const b of BONES) add(b); return out })()
const BONE_IN_ROOT = BONES.map(() => new THREE.Matrix4())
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
  B.Body.rotation.set(cur.bx, cur.by, cur.bz)
  // (item 1851: its shoulders' half on its hips'; its ribs out and in as it breathes; its shoulder blades up over the leg it's on)
  B.Chest.rotation.set(cur.sx, cur.sy, cur.sz)
  B.Chest.scale.set(1 + 0.022 * cur.br, 1 + 0.03 * cur.br, 1)
  B.FL1.position.y = fig.rest.FL1.y - fig.rest.Chest.y + cur.shl; B.FR1.position.y = fig.rest.FR1.y - fig.rest.Chest.y + cur.shr
  // (item 1240: walking, its roll about the ground under it, not its hips: its body moved across as far as the roll takes its paws the other
  // way (its legs swing fore and aft only: its paws down slid across 8 mm a step as it swayed))
  B.Body.position.x = fig.rest.Body.x + cur.px - cur.gk * B.Body.position.y * Math.sin(cur.bz)
  B.Neck.rotation.set(cur.hx * NECK_SHARE + cur.nx, cur.hy * NECK_SHARE, cur.hz * NECK_SHARE)
  B.Head.rotation.set(cur.hx * (1 - NECK_SHARE) - cur.nx, cur.hy * (1 - NECK_SHARE), cur.hz * (1 - NECK_SHARE))
  B.Tail1.rotation.set(cur.t1x + TAIL_LIFT, cur.t1y, 0)
  B.Tail2.rotation.set(cur.t2x, cur.t2y, 0)
  B.Tail3.rotation.set(cur.t3x, cur.t3y, 0)
  B.Tail4.rotation.set(cur.t3x * 0.6, cur.t3y * 0.6, 0)
  B.FL1.rotation.x = cur.fl1; B.FL2.rotation.x = cur.fl2
  B.FR1.rotation.x = cur.fr1; B.FR2.rotation.x = cur.fr2
  B.BL1.rotation.x = cur.bl1; B.BL2.rotation.x = cur.bl2; B.BL3.rotation.x = cur.bl3
  B.BR1.rotation.x = cur.br1; B.BR2.rotation.x = cur.br2; B.BR3.rotation.x = cur.br3
  // (item 1377: its legs splayed out from its shoulders and hips, either side (its left ones on its +x), as it lies on its back)
  B.FL1.rotation.z = cur.fsp + cur.flz; B.FR1.rotation.z = -cur.fsp + cur.frz
  B.BL1.rotation.z = cur.bsp + cur.blz; B.BR1.rotation.z = -cur.bsp + cur.brz
  // (item 1240: walking, a forepaw's curl its round of steps' own (fl3), not its elbow's bend's; each paw's own turn on top of its lying flat)
  const curl = PAW_CURL * (1 - cur.gk)
  // (item 1851: off the ground on its back, hung loose: only their own turn; their toes spread, a paw a little wider)
  const fb = cur.bx + cur.sx, held = 1 - cur.loose, wide = 1 + 0.2 * cur.toe
  B.FL3.rotation.x = held * flat(-(fb + cur.fl1 + cur.fl2) + curl * Math.max(0, cur.fl2 - 0.08)) + cur.fl3
  B.FR3.rotation.x = held * flat(-(fb + cur.fr1 + cur.fr2) + curl * Math.max(0, cur.fr2 - 0.08)) + cur.fr3
  B.BL4.rotation.x = held * flat(-(cur.bx + cur.bl1 + cur.bl2 + cur.bl3), FOOT_FLAT) + cur.bl4
  B.BR4.rotation.x = held * flat(-(cur.bx + cur.br1 + cur.br2 + cur.br3), FOOT_FLAT) + cur.br4
  for (const b of PAWS) B[b].scale.x = wide
  // (and level across however its legs lean out or in under it)
  const lf = held * cur.gk
  B.FL3.rotation.z = -lf * (cur.bz + cur.sz + cur.flz); B.FR3.rotation.z = -lf * (cur.bz + cur.sz + cur.frz)
  B.BL4.rotation.z = -lf * (cur.bz + cur.blz); B.BR4.rotation.z = -lf * (cur.bz + cur.brz)
  let low = Infinity
  for (const b of BONES) B[b].updateMatrix()
  // (item 1504: its paws' undersides where its skin draws them: each part's frame in its root's (parents first), each vertex its parts' blend)
  for (const b of BONE_DOWN) {
    const k = BONES.indexOf(b), par = PARENT[b]
    if (par) BONE_IN_ROOT[k].multiplyMatrices(BONE_IN_ROOT[BONES.indexOf(par)], B[b].matrix)
    else BONE_IN_ROOT[k].copy(B[b].matrix)
  }
  const P = fig.pads, at = fig.padsNow
  for (let k = 0; k < P.n; k++) {
    let x = 0, y = 0, z = 0
    for (let q = 0; q < 4; q++) {
      const bi = P.bone[4 * k + q]
      if (bi < 0) continue
      const e = BONE_IN_ROOT[bi].elements, o = 12 * k + 3 * q, w = P.w[4 * k + q], ax = P.at[o], ay = P.at[o + 1], az = P.at[o + 2]
      x += w * (e[0] * ax + e[4] * ay + e[8] * az + e[12])
      y += w * (e[1] * ax + e[5] * ay + e[9] * az + e[13])
      z += w * (e[2] * ax + e[6] * ay + e[10] * az + e[14])
    }
    at[3 * k] = x; at[3 * k + 1] = y; at[3 * k + 2] = z
    if (y < low) low = y
  }
  for (const s of fig.soles) {
    // (a paw's own grounded by its pads, above, when it has them)
    if (P.n && (PAWS as readonly BoneName[]).includes(s.bone)) continue
    sole.copy(s.at)
    for (let b: BoneName | null = s.bone; b; b = PARENT[b]) sole.applyMatrix4(B[b].matrix)
    if (sole.y < low) low = sole.y
  }
  if (Number.isFinite(low)) {
    B.Body.position.y -= low; B.Body.updateMatrix()
    for (let k = 0; k < P.n; k++) at[3 * k + 1] -= low
    // (item 1786: and its parts' frames in its root's with it: keepTailIn's)
    for (const m of BONE_IN_ROOT) m.elements[13] -= low
  }
}
/** (item 1786) its tail kept in the box: how far in from its walls' inner faces and over its floor (the box's units), how near a part's pivot a
 * point's left to its pose (its rump's, its joint's), how many times over a part's fitted (each for the next worst of it), how far round a
 * part's turned at the most in one fit (rad) */
const TAIL_IN = { m: 0.004, floor: 0.003, near: 0.02, iters: 4, most: 1.4 }
const TAIL_I = TAIL_PARTS.map((b) => BONES.indexOf(b)), TAIL_PAR = TAIL_PARTS.map((b) => BONES.indexOf(PARENT[b]!))
/** scratch for keepTailIn: its root's frame in the box's, a part's parent's there, a pivot, a point, the way to it and the way it's to be, the
 * turn between, its parent's way round; nearestIn's (x y z each) */
const TI = { br: new THREE.Matrix4(), m: new THREE.Matrix4(), p: new THREE.Vector3(), x: new THREE.Vector3(), d: new THREE.Vector3(), d2: new THREE.Vector3(),
  q: new THREE.Quaternion(), qp: new THREE.Quaternion(), qpi: new THREE.Quaternion(), one: new THREE.Quaternion(), pos: new THREE.Vector3(), sc: new THREE.Vector3() }
const ND = new Float64Array(3), NP = new Float64Array(3), NC = new Float64Array(3)
/** where a point of its tail's hull is as posed has put its parts (its root's frame, the model's units: its parts' frames' blend) */
function tailPoint(H: TailHull, h: number, out: THREE.Vector3) {
  let x = 0, y = 0, z = 0
  for (let q = 0; q < 4; q++) {
    const bi = H.bone[4 * h + q]
    if (bi < 0) continue
    const e = BONE_IN_ROOT[bi].elements, o = 12 * h + 3 * q, w = H.w[4 * h + q], ax = H.at[o], ay = H.at[o + 1], az = H.at[o + 2]
    x += w * (e[0] * ax + e[4] * ay + e[8] * az + e[12])
    y += w * (e[1] * ax + e[5] * ay + e[9] * az + e[13])
    z += w * (e[2] * ax + e[6] * ay + e[10] * az + e[14])
  }
  return out.set(x, y, z)
}
/** the nearest point to ND (from NP) on the sphere of radius `r` round NP with NP + it in the box's inside (|x| to `xm`, |z| to `zm`, y from
 * `ym`), into `out` (from NP): each way of holding one, two or all of x, y and z at the face it's past (or the way it's going), the rest of
 * its reach kept as it was (or toward the middle, if it had none), the closest of those that are in; false if there's none */
function nearestIn(r: number, xm: number, zm: number, ym: number, out: THREE.Vector3) {
  let best = Infinity
  for (let mask = 1; mask < 8; mask++) {
    let sum = 0, f2 = 0, nf = 0
    for (let i = 0; i < 3; i++) {
      if (mask & (1 << i)) {
        const lim = i === 0 ? xm : zm
        NC[i] = i === 1 ? ym - NP[1] : (ND[i] + NP[i] >= 0 ? lim : -lim) - NP[i]
        sum += NC[i] * NC[i]
      } else { f2 += ND[i] * ND[i]; nf++ }
    }
    const left = r * r - sum
    if (left < 0 || (nf === 0 && left > 1e-8)) continue
    for (let i = 0; i < 3; i++) {
      if (mask & (1 << i)) continue
      if (f2 > 1e-10) NC[i] = ND[i] * Math.sqrt(left / f2)
      else { const each = Math.sqrt(left / nf); NC[i] = i === 1 ? each : NP[i] > 0 ? -each : each }
    }
    if (Math.abs(NC[0] + NP[0]) > xm + 1e-6 || Math.abs(NC[2] + NP[2]) > zm + 1e-6 || NC[1] + NP[1] < ym - 1e-6) continue
    const dd = (NC[0] - ND[0]) ** 2 + (NC[1] - ND[1]) ** 2 + (NC[2] - ND[2]) ** 2
    if (dd < best) { best = dd; out.set(NC[0], NC[1], NC[2]) }
  }
  return best < Infinity
}
/**
 * (item 1786) its tail kept in the box (`box`: its frame, BOX's) as it plays in it, its root put where it's drawn this frame: part by part
 * from its root, the point of that part furthest out of the box's inside (TAIL_IN in from its walls' inner faces, over its floor; up over
 * the rim's no matter), and that part turned about its pivot the least that brings that point in (onto the sphere it's on round the pivot,
 * the nearest of it that's in), a few times over for the next worst. Nothing kept from one frame to the next: its pose is its pose, and
 * this its fit to the box (its tail as its poses have it went 9 cm out through the box's end lain in it, through the back sat, a few cm
 * as it turned or rolled)
 */
function keepTailIn(fig: Figure, root: THREE.Object3D, box: THREE.Object3D) {
  const H = fig.tail, B = fig.bones
  if (!H.n || !root.parent) return
  root.updateMatrix()
  box.updateWorldMatrix(true, false)
  TI.br.copy(box.matrixWorld).invert().multiply(root.parent.matrixWorld).multiply(root.matrix)
  const xm = BOX_IN.x - TAIL_IN.m, zm = BOX_IN.z - TAIL_IN.m, ym = BOX.T + TAIL_IN.floor
  for (let j = 0; j < TAIL_PARTS.length; j++) {
    const k = TAIL_I[j], bone = B[TAIL_PARTS[j]]
    for (let it = 0; it < TAIL_IN.iters; it++) {
      const e = BONE_IN_ROOT[k].elements
      TI.p.set(e[12], e[13], e[14]).applyMatrix4(TI.br)
      let worst = 0, wx = 0, wy = 0, wz = 0
      for (let h = H.from[j]; h < H.to[j]; h++) {
        tailPoint(H, H.by[h], TI.x).applyMatrix4(TI.br)
        const out = Math.max(0, Math.abs(TI.x.x) - xm) + Math.max(0, Math.abs(TI.x.z) - zm) + Math.max(0, ym - TI.x.y)
        if (out <= worst || TI.x.distanceTo(TI.p) < TAIL_IN.near) continue
        worst = out; wx = TI.x.x; wy = TI.x.y; wz = TI.x.z
      }
      if (worst < 1e-4) break
      ND[0] = wx - TI.p.x; ND[1] = wy - TI.p.y; ND[2] = wz - TI.p.z
      NP[0] = TI.p.x; NP[1] = TI.p.y; NP[2] = TI.p.z
      if (!nearestIn(Math.hypot(ND[0], ND[1], ND[2]), xm, zm, ym, TI.d2)) break
      TI.d.set(ND[0], ND[1], ND[2]).normalize(); TI.d2.normalize()
      const ang = TI.d.angleTo(TI.d2)
      if (ang < 1e-5) break
      TI.q.setFromUnitVectors(TI.d, TI.d2)
      if (ang > TAIL_IN.most) TI.q.slerp(TI.one, 1 - TAIL_IN.most / ang)
      // (its turn in the box's frame put into its part's own: its parent's way round taken off and put back)
      TI.m.multiplyMatrices(TI.br, BONE_IN_ROOT[TAIL_PAR[j]]).decompose(TI.pos, TI.qp, TI.sc)
      TI.q.premultiply(TI.qpi.copy(TI.qp).invert()).multiply(TI.qp)
      bone.quaternion.premultiply(TI.q)
      bone.updateMatrix()
      // (it and the parts after it in its root's frame again)
      for (let jj = j; jj < TAIL_PARTS.length; jj++) BONE_IN_ROOT[TAIL_I[jj]].multiplyMatrices(BONE_IN_ROOT[TAIL_PAR[jj]], B[TAIL_PARTS[jj]].matrix)
    }
  }
}
/** (item 1504) how far over its lowest a paw's underside may be and still be stood on (the model's units: one lifted in its step, or to
 * lick, is off the ground); how far it pitches at the most to the ground under its paws (rad) */
const PAD_TOUCH = 0.012, SLOPE_MAX = 0.35
/** (item 1504) under this much (the floor's units) between the ground under its fore and its hind paws, it's level */
const SLOPE_FLAT = 0.002
/**
 * (item 1504) how far it's to pitch (+ its front up) for its paws stood on the ground to be on the ground under each (`under`'s): its
 * forepaws up on the stepping stone's rim, its hind ones on the earth behind it (stood level, those on the lower side were 5 cm over it).
 * From the highest ground under its fore and its hind paws on the ground, and how far apart they are; level with none of either down,
 * or on level ground
 */
function padsPitch(fig: Figure, x: number, z: number, yaw: number, under: (x: number, z: number) => number) {
  const at = fig.padsNow, P = fig.pads, c = Math.cos(yaw), s = Math.sin(yaw)
  let gf = -Infinity, gb = -Infinity, zf = 0, zb = 0, nf = 0, nb = 0
  for (let k = 0; k < P.n; k++) {
    const vy = at[3 * k + 1]
    if (vy > PAD_TOUCH) continue
    const vx = at[3 * k], vz = at[3 * k + 2], g = under(x + CAT_SCALE * (vx * c + vz * s), z + CAT_SCALE * (-vx * s + vz * c))
    if (P.paw[k] < 2) { gf = Math.max(gf, g); zf += vz; nf++ } else { gb = Math.max(gb, g); zb += vz; nb++ }
  }
  if (!nf || !nb) return 0
  const run = CAT_SCALE * (zf / nf - zb / nb)
  // (level ground level: its pitch as it was, eased back to none)
  return run > 1e-4 && Math.abs(gf - gb) > SLOPE_FLAT ? Math.max(-SLOPE_MAX, Math.min(SLOPE_MAX, Math.atan2(gf - gb, run))) : 0
}
/**
 * (item 1504) how high its root's to be (the floor's frame), stood upright at (x, z) turned `yaw` and pitched `th` (padsPitch's), for none of its paws on the ground to be
 * in it: the ground under each of them (`under`'s), not under its middle only (stood across the curb's edge or the stepping stone's rim, the
 * paws on the higher side were in it), nor one lifted in its step (swung over the stone's rim, it went through it); the highest of them on
 * its ground, the rest on theirs or a little over. And not lower than it stood before (its lowest on the ground under its middle): sat or
 * lying, its lowest is its rump or its chest, there
 */
function padsStand(fig: Figure, x: number, z: number, yaw: number, th: number, under: (x: number, z: number) => number) {
  const at = fig.padsNow, n = fig.pads.n, c = Math.cos(yaw), s = Math.sin(yaw), ct = Math.cos(th), st = Math.sin(th)
  let y = under(x, z)
  for (let k = 0; k < n; k++) {
    // (pitched about its root's side to side first, + its front up: as its root's turned, YXZ, -th about its x)
    const vx = at[3 * k], vy = at[3 * k + 1] * ct + at[3 * k + 2] * st, vz = at[3 * k + 2] * ct - at[3 * k + 1] * st
    y = Math.max(y, under(x + CAT_SCALE * (vx * c + vz * s), z + CAT_SCALE * (-vx * s + vz * c)) - CAT_SCALE * vy)
  }
  return y
}
/** (item 1367) scratch for lowest and standOn */
const PT = new THREE.Vector3(), RQ = new THREE.Quaternion(), RE = new THREE.Euler(0, 0, 0, 'YXZ')
/** (item 1376) scratch for the hand that takes it up: the floor's frame from the world, the eye, its scruff, a point of the world's (its
 * head; where it was taken up, seen), turns */
const L_INV = new THREE.Matrix4(), L_EYE = new THREE.Vector3(), L_S = new THREE.Vector3(), L_W = new THREE.Vector3(), L_C = new THREE.Vector3()
const L_Q = new THREE.Quaternion(), Q_T = new THREE.Quaternion()
const AX_X = new THREE.Vector3(1, 0, 0), AX_Y = new THREE.Vector3(0, 1, 0), AX_Z = new THREE.Vector3(0, 0, 1)
/** (item 1376) how it's looked at as it's carried this frame (unseenAt's): the camera, the canvas's box on the page, the floor's frame from
 * the world, the hand's height; and its scratch */
const LIFT_VIEW = { cam: null as THREE.Camera | null, rect: null as DOMRect | null, inv: new THREE.Matrix4(), plane: 0 }
const U_NDC = new THREE.Vector2(), U_RAY = new THREE.Raycaster(), U_PLANE = new THREE.Plane(), U_HIT = new THREE.Vector3()
/** (item 1376) how far from the eye a place under the pointer can be, for it to be held there (the floor's units: the street seen low, the
 * hand's height under the pointer runs off toward the horizon) */
const HAND_FAR = 60
/** (item 1376) the pointer's ray through a point of the page, in the floor's frame, as it's looked at this frame: into U_RAY (false: no
 * view) */
function pointRay(sx: number, sy: number) {
  const V = LIFT_VIEW, r = V.rect
  if (!r || !V.cam || r.width <= 0 || r.height <= 0) return false
  U_NDC.set(((sx - r.left) / r.width) * 2 - 1, -((sy - r.top) / r.height) * 2 + 1)
  U_RAY.setFromCamera(U_NDC, V.cam)
  U_RAY.ray.applyMatrix4(V.inv)
  return true
}
/** (item 1376) the place under a point of the page at the hand's height, as it's looked at this frame (game/world/catLift's Unseen) */
const unseenAt: Unseen = (sx, sy, out) => {
  if (!pointRay(sx, sy) || !U_RAY.ray.intersectPlane(U_PLANE.set(AX_Y, -LIFT_VIEW.plane), U_HIT) || U_HIT.distanceTo(U_RAY.ray.origin) > HAND_FAR) {
    return false
  }
  out.x = U_HIT.x; out.z = U_HIT.z
  return true
}
/** (item 1376) where the pointer has the hand (the page's pixels); where it's to be held, from where, and on to where (the floor's frame) */
const L_AIM: [number, number] = [0, 0], L_TO = { x: 0, z: 0 }, L_FROM = { x: 0, z: 0 }, L_GO = { x: 0, z: 0 }
/** (item 1376) the pointer's ray (the floor's frame) and where along it, or beside it, it's held */
const L_RAY: CatRay = { ox: 0, oy: 0, oz: 0, dx: 0, dy: 0, dz: -1 }, L_HP: HeldPoint = { x: 0, y: 0, z: 0 }
/** (item 1376) the pointer still over it: its ray in its box's frame */
const P_RAY = new THREE.Raycaster(), P_INV = new THREE.Matrix4()
/** (item 1376) its heading held: this far round from facing whoever has it (three-quarters on to them) */
const TURN_OFF = 0.9
/** (item 1851) how fast it turns where it stands or as it walks (rad/s, at the most), and how far round one round of its steps takes it (rad) */
const TURN_V = 3.4, TURN_ARC = 0.95
const wrapPi = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
/** (item 1376) its root's turn hanging from the hand: to its heading, its hanging body swung to its side (`roll`), its front up (`pitch`),
 * and over about its own length as it was rolling in the dust (`turn`, eased out of as it's taken up) */
function turnAs(q: THREE.Quaternion, yaw: number, roll: number, pitch: number, turn: number) {
  q.setFromAxisAngle(AX_Y, yaw).multiply(Q_T.setFromAxisAngle(AX_Z, roll))
  q.multiply(Q_T.setFromAxisAngle(AX_X, -pitch)).multiply(Q_T.setFromAxisAngle(AX_Z, turn))
}
/** (item 1376) held a while, now and then a wriggle to be let down (0..0.7: its legs paddling, as when it's just taken up) */
const wriggleAt = (t: number) => { const u = (t % 4.6) - 3.9; return u > 0 && u < 0.7 ? 0.7 * Math.sin((Math.PI * u) / 0.7) : 0 }
/** (item 1367) each point of it that can touch what's under it (its soles, its body's and head's hull) as posed has put its parts, pitched
 * (`th`, + its front up) and rolled over (`roll`) as its root is: in its root's frame (the model's units), given to `each`; the lowest's
 * height back */
function turnedPoints(fig: Figure, th: number, roll: number, each?: (v: THREE.Vector3) => void) {
  RQ.setFromEuler(RE.set(-th, 0, roll, 'YXZ'))
  let low = Infinity
  for (const list of [fig.soles, fig.hull]) for (const s of list) {
    PT.copy(s.at)
    for (let b: BoneName | null = s.bone; b; b = PARENT[b]) PT.applyMatrix4(fig.bones[b].matrix)
    PT.applyQuaternion(RQ)
    if (PT.y < low) low = PT.y
    each?.(PT)
  }
  return low
}
/** (item 1367) how high its root's to be (the floor's frame) for none of it to be in what's under it (`under`'s height at a point, the floor's
 * frame) and the lowest of it on it, its root at (x, z), turned `yaw`, pitched and rolled so */
export function standOn(fig: Figure, th: number, roll: number, x: number, z: number, yaw: number, under: (x: number, z: number) => number) {
  const c = Math.cos(yaw), s = Math.sin(yaw)
  let y = -Infinity
  turnedPoints(fig, th, roll, (v) => {
    const wx = x + CAT_SCALE * (v.x * c + v.z * s), wz = z + CAT_SCALE * (-v.x * s + v.z * c)
    y = Math.max(y, under(wx, wz) - CAT_SCALE * v.y)
  })
  return y
}
/** (item 1851) lying turned over (`roll`), the lowest of its head (`head`) or of its back's two halves over its root (its model's units) */
function lowestOf(fig: Figure, roll: number, head: boolean) {
  const s = Math.sin(roll), c = Math.cos(roll)
  let low = Infinity
  for (const q of fig.hull) {
    if (head ? q.bone !== 'Head' : q.bone !== 'Body' && q.bone !== 'Chest') continue
    PT.copy(q.at)
    for (let b: BoneName | null = q.bone; b; b = PARENT[b]) PT.applyMatrix4(fig.bones[b].matrix)
    low = Math.min(low, PT.x * s + PT.y * c)
  }
  return low
}
/**
 * (item 1851, the owner's cat on its back with its shadow under it: it lay on the back of its head, its body 7 cm up off the ground) Its head brought up
 * till it's no lower than its back, lying turned over: its neck turned up from the ground, whichever way over it is. Its back is what lies on the
 * ground, its head laid on it
 */
export function headLaid(fig: Figure, roll: number) {
  const N = fig.bones.Neck, back = lowestOf(fig, roll, false)
  let by = 0
  for (let k = 0; k < 4; k++) {
    const under = back - lowestOf(fig, roll, true)
    if (under < 0.0005 && by === 0) return
    const step = Math.max(-0.4, Math.min(0.4, -under / 0.13))
    by += step
    if (by > 0) { N.quaternion.premultiply(Q_T.setFromAxisAngle(L_C.set(Math.cos(roll), -Math.sin(roll), 0), step - by)); N.updateMatrix(); return }
    N.quaternion.premultiply(Q_T.setFromAxisAngle(L_C.set(Math.cos(roll), -Math.sin(roll), 0), step))
    N.updateMatrix()
  }
}
/** (item 1376) the lowest of it (its soles, its body's and head's hull, as posed has put its parts) turned as `q` turns its root: its
 * height in its root's frame (the model's units) */
function lowestTurned(fig: Figure, q: THREE.Quaternion) {
  let low = Infinity
  for (const list of [fig.soles, fig.hull]) for (const s of list) {
    PT.copy(s.at)
    for (let b: BoneName | null = s.bone; b; b = PARENT[b]) PT.applyMatrix4(fig.bones[b].matrix)
    PT.applyQuaternion(q)
    if (PT.y < low) low = PT.y
  }
  return low
}
/** (item 1376) its scruff where its parts have it now (its root's frame, the model's units) */
function scruffNow(fig: Figure, out: THREE.Vector3) {
  out.copy(fig.scruff)
  for (let b: BoneName | null = 'Neck'; b; b = PARENT[b]) out.applyMatrix4(fig.bones[b].matrix)
  return out
}
/** (item 1367) the leaf a cat plays with now and then: a dry one fallen and blown along the earth (a cherry's: the street's trees), 9 cm long
 * at the cat's size; along its x (its stalk toward -x), lying on y, a strip down either side of its midrib, its edges curled up a little
 * off it, a stub of stalk: 13 faces, drawn both sides (it's turned over as it tumbles), its program the cat's toon one made as the shop
 * loads; dithered out as the wind takes it (alphaHash, as the cat fades) */
const LEAF_LEN = 0.09 * CAT_SCALE, LEAF_HALF = [0.26, 0.34, 0.2] as const, LEAF_AT = [-0.3, 0.02, 0.3] as const, LEAF_CURL = 0.18
/** (item 1367) its widest half width and how high its edges are there (the floor's units), and how far over the ground it's laid */
const LEAF_W = LEAF_HALF[1] * LEAF_LEN, LEAF_H = LEAF_CURL * LEAF_W, LEAF_UP = 0.002
function makeLeaf() {
  const L = LEAF_LEN, pts: number[] = [-0.5 * L, 0, 0, 0.5 * L, 0, 0]
  for (const a of LEAF_AT) pts.push(a * L, 0, 0)
  for (const sg of [1, -1]) LEAF_AT.forEach((a, i) => pts.push(a * L, LEAF_CURL * LEAF_HALF[i] * L, sg * LEAF_HALF[i] * L))
  pts.push(-0.64 * L, 0.003 * L, 0, -0.5 * L, 0, 0.03 * L)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
  // (base 0, tip 1, its midrib 2-4, its edges 5-7 and 8-10, its stalk 11-12)
  g.setIndex([0, 5, 2, 2, 5, 6, 2, 6, 3, 3, 6, 7, 3, 7, 4, 4, 7, 1, 0, 2, 8, 2, 9, 8, 2, 3, 9, 3, 10, 9, 3, 4, 10, 4, 1, 10, 0, 11, 12])
  g.computeVertexNormals()
  const m = new THREE.MeshToonMaterial({ color: '#b06a35', gradientMap, side: THREE.DoubleSide, alphaHash: true })
  m.name = 'StrayCatLeaf'
  const leaf = new THREE.Mesh(g, m)
  leaf.name = 'stray-cat-leaf'
  leaf.rotation.order = 'YXZ'
  leaf.castShadow = false
  leaf.raycast = () => {}
  leaf.visible = false
  return leaf
}
/** (item 1367) of a stop at `at` along its way, the stretch of it taken up (from where it begins on what it does there to where it goes on
 * from it): in to the bins and back out, its play's run up to where it stops, its roll's reach either side; no run there (catRomp) */
const stopSpan = (kind: CatStop['kind'] | undefined, at: number): [number, number] =>
  kind === 'play' ? [at - PLAY_RUN, at] : kind === 'roll' ? [at - ROLL_REACH, at + ROLL_REACH] : kind === 'sniff' || kind === 'perch' ? [at - 0.35, at + 0.35]
    : [at, at]
/** (item 1367) up onto the dumpster's lids: its beats there (s; up there sat for its stop's secs) */
type PerchStage = 'eye' | 'gather' | 'up' | 'land' | 'turn' | 'perch' | 'edge' | 'peer' | 'down' | 'land2'
const PERCH_S = { eye: 0.6, gather: 0.55, land: 0.3, turn: 0.9, edge: 0.6, peer: 0.5, land2: 0.35 }
/** (item 1367) how near someone comes before it's off the lids (the floor's units, flat); how far the lids' hinge may be from where the
 * street has it (moved in the shop's editor) for it to go up there; how far a lid's up for it to be open */
const PERCH_NEAR = 0.5, LID_TRUST = 0.02, LID_OPEN = 0.02
const onLids = (s: PerchStage) => s === 'land' || s === 'turn' || s === 'perch' || s === 'edge' || s === 'peer'

/** (item 1208) one thing at a time on the street: the cat that lives here out (`visit`: not shut in its carton), or two fighting (`fight`: guestbar/catFight, once it's in: `wanted`);
 * not out again till `quiet` (the game's minutes: a while after a fight); (item 1976) `yard`: up and about in the yard behind */
export const CATS_OUT = { visit: false, fight: false, quiet: 0, yard: false, wanted: false }

export const StrayCat = memo(function StrayCat({ street: front, yard, home, ground, stone, bed }: { street: CatStreet; yard?: YardStreet | null; home?: HomeMap | null; ground: number;
  stone: CatStone; bed?: CatBed }) {
  // (item 1976) the street it's on: the front's lines, or the yard's behind the shop (one object, written over: every part of it below goes by it), and the group it's drawn
  // in, turned half round there
  const inYard = useRef(false)
  const street = useMemo<CatStreet>(() => ({ ...(inYard.current && yard ? yard : front) }), [front, yard])
  const holder = useRef<THREE.Group>(null)
  const goTo = (back: boolean) => {
    const to = back && yard ? yard : front
    inYard.current = to !== front
    Object.assign(street, { steps: null, dry: null, lid: null, doorWay: undefined, front: undefined, ground: undefined, walkable: undefined, board: undefined, boards: null }, to)
    const h = holder.current
    if (h) { h.rotation.y = inYard.current ? Math.PI : 0; h.updateWorldMatrix(true, false) }
  }
  /** the puddles' water as the street it's on has it */
  const waterNow = () => (inYard.current ? turnedWater(WATER_GROUND.water) : WATER_GROUND.water)
  const gltf = useGLTF(CAT_URL) as unknown as { scene: THREE.Group }
  const fig = useMemo(() => makeFigure(gltf), [gltf])
  // (item 1204: the sardine it's given, on the street before it (the dish's model, shared with his copy in his hand: guestbar/catFish))
  const fishGltf = useGLTF(FISH_URL) as unknown as { scene: THREE.Group }
  const fish = useMemo(() => makeCatFish(fishGltf.scene), [fishGltf])
  // (item 1225: the plate it's on (one of the shop's round ones, shared with his copy in his hands: guestbar/catPlate))
  const plateGltf = useGLTF(PLATE_URL) as unknown as { scene: THREE.Group }
  const plate = useMemo(() => makeCatPlate(plateGltf.scene), [plateGltf])
  // (item 1367: the leaf it plays with now and then, made as the shop loads (its program then, with the cat's) and let go of with it)
  const leaf = useMemo(() => makeLeaf(), [])
  useEffect(() => { warmLater(leaf); return () => { leaf.geometry.dispose(); (leaf.material as THREE.Material).dispose() } }, [leaf])
  const lay = useRef<Lay>({ set: false, k: 1, drawn: 0 })
  // (how the fish lies on the plate as it's eaten, worked out now as the shop loads: catPlate's fishOnPlate)
  useMemo(() => fishOnPlate(fishGltf.scene, 0, new THREE.Vector3(), new THREE.Quaternion()), [fishGltf])
  // (made as the shop loads: its program then, not when the first one comes by)
  useEffect(() => { warmLater(fig.root) }, [fig])
  useEffect(() => () => { fig.mat.dispose(); fig.mat.map?.dispose(); fig.hit.geometry.dispose(); dropFace(fig); CATS_OUT.visit = CATS_OUT.yard = false; CAT_DEN.push[0] = 0; FOOD_DRUM_LID.nose?.(null) }, [fig])
  // (item 1720: the last near clap of thunder it's heard (scene/effects/lightning's THUNDER_JOLT.n): none from before it came); its fright now)
  const joltSeen = useRef(THUNDER_JOLT.n)
  const fright = useRef<Fright>(frightAt(-1))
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
  // (what its tag says, put up as the pointer comes over it (a thing only named, no glow: scene/interact's nameOver); item 1376: with what
  // to do with it while it can be taken up)
  const hint = useRef(catTipHint('chatora'))
  // (item 1376: the pointer over it (where: its hand's pictures go on that); whether its glow and the open hand are up just now; a press on it
  // to be taken up, for the frame; the hand held down (where the pointer is, and the press's own plumbing, to let go of it); when it was last
  // put down (performance.now()); how faded in it's drawn)
  const pointed = useRef(false)
  const overEl = useRef<HTMLElement | null>(null)
  const shownGrab = useRef(false)
  // (item 1376: its tag up (put up as the pointer came over it; taken down as it walked out from under it, the pointer held still, and as
  // it's taken up))
  const tagUp = useRef(false)
  const took = useRef(false)
  const hand = useRef<{ on: boolean; px: number; py: number; el: HTMLElement | null; off: (() => void) | null }>(
    { on: false, px: 0, py: 0, el: null, off: null })
  const lastDrop = useRef(-1e9)
  // (item 2010: which of the four's living here just now; how it's lived so far (as if it had been at home and away in their shares: round to the front before long); its pose
  // put on at once, not eased into (drawn again after a while out of the view); the drum's lid up on its nose)
  const coat = useRef<CatCoat>(CAT_COATS[Math.floor(Math.random() * CAT_COATS.length)])
  const hm = useRef<HomeState>({ tally: { yard: 360, away: 240 }, t: 0, last: null, since: {}, trip: -1e9 })
  const snap = useRef(true)
  const nosing = useRef(false)
  const loaded = useRef(0)
  const get = useThree((s) => s.get)
  /** (item 1376) whether it can be taken up just now: on the ground or up on the lids (not in a leap, nor head down in the food drum), not with the owner out to it with its fish, nothing else in hand (the owner carried), not in the shop's editor */
  const canLift = (r: Run | null) => !!r && !r.lift && !GRABBING.on && !getEdit().on && !HOVER.paused && !HOVER.carry
    && !(r.beg && CAT_FEED.coming) && !(r.perch && (r.perch.stage === 'up' || r.perch.stage === 'down')) && r.hop?.stage !== 'air' && !r.box
    && !(r.stop?.kind === 'rummage' && r.doing === 'stop' && rumDeep(RUM_NOW.stage)) && r.stop?.kind !== 'den'
  /** (item 1376) whether the pointer's still over it (its unseen box round its body; the pointer where it last was on the canvas) */
  const underPointer = (cam: THREE.Camera, ndc: THREE.Vector2) => {
    const box = fig.hit.geometry.boundingBox
    if (!box) return true
    P_RAY.setFromCamera(ndc, cam)
    P_INV.copy(fig.hit.matrixWorld).invert()
    return P_RAY.ray.applyMatrix4(P_INV).intersectsBox(box)
  }
  /** (item 1376) its glow and the open hand over it, up or down (the owner's: a glow and a hand say it can be taken up) */
  const grab = (on: boolean) => {
    shownGrab.current = on
    const el = overEl.current
    if (on) {
      glowOn(fig.body)
      if (el?.style) { el.style.cursor = CURSOR_GRAB; FIGURE_CURSOR.cursor = CURSOR_GRAB }
    } else {
      glowOff(fig.body)
      if (el?.style && el.style.cursor === CURSOR_GRAB) el.style.cursor = ''
      if (FIGURE_CURSOR.cursor === CURSOR_GRAB) FIGURE_CURSOR.cursor = ''
    }
  }
  const handlers = useMemo(() => ({
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation()
      if (HOVER.paused) return
      pointed.current = true
      overEl.current = (e.nativeEvent?.target as HTMLElement | null) ?? null
      if (GRABBING.on) return
      aimTip(e)
      setTip({ title: CAT_TIP_TITLE, hint: hint.current + (canLift(run.current) ? LIFT_HINT : '') })
      tagUp.current = true
    },
    onPointerOut: () => {
      pointed.current = false
      tagUp.current = false
      if (HOVER.paused || GRABBING.on) return
      setTip(null)
    },
    // (item 1376: pressed on, taken up by its scruff: the hand closed on it, the view held still, nothing else lit or named, till the press
    // is let go of anywhere (or lost: the page left); the frame takes it up (takeUp) and carries it (liftOn))
    onPointerDown: (e: ThreeEvent<PointerEvent>) => {
      const ne = e.nativeEvent
      // (item 1786: in the box, a press on it has it look out at you, as one on the box does)
      if (ne.button === 0 && run.current?.box?.stage === 'play' && !getEdit().on) { e.stopPropagation(); CAT_BOX.poke = performance.now(); return }
      if (ne.button !== 0 || !canLift(run.current)) return
      e.stopPropagation()
      const h = hand.current, el = (ne.target as HTMLElement | null) ?? null
      h.on = true; h.px = ne.clientX; h.py = ne.clientY; h.el = el
      took.current = true
      setTip(null)
      tagUp.current = false
      HOVER.carry = true
      GRABBING.on = true
      const ctl = get().controls as unknown as { enabled: boolean } | null
      if (ctl) ctl.enabled = false
      // (the pointer's own picture hidden while it's held: the closed hand drawn on its scruff instead (handAt, liftOn), first where it's
      // pressed)
      FIGURE_CURSOR.cursor = 'none'
      if (el?.style) el.style.cursor = 'none'
      document.body.style.cursor = 'none'
      handAt(ne.clientX, ne.clientY)
      const move = (ev: PointerEvent) => { h.px = ev.clientX; h.py = ev.clientY }
      const up = () => h.off?.()
      h.off = () => {
        window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up)
        window.removeEventListener('pointercancel', up); window.removeEventListener('blur', up)
        h.off = null; h.on = false
        const c = get().controls as unknown as { enabled: boolean } | null
        if (c) c.enabled = true
        GRABBING.on = false
        HOVER.carry = false
        // (let go: the hand drawn on it gone, the pointer's own back where the pointer is)
        handAt(null)
        document.body.style.cursor = ''
        if (h.el?.style && h.el.style.cursor === 'none') h.el.style.cursor = ''
        if (FIGURE_CURSOR.cursor === 'none') FIGURE_CURSOR.cursor = ''
      }
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', up)
      window.addEventListener('pointercancel', up); window.addEventListener('blur', up)
    },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [fig])
  // (item 1376: gone with its hand still on it: let go of)
  useEffect(() => { const h = hand.current; return () => { h.off?.() } }, [])
  const tmp = useMemo(() => ({ v: new THREE.Vector3(), inv: new THREE.Matrix4(), a: new THREE.Vector2(), d: new THREE.Vector2(), w: new THREE.Vector3(),
    m: new THREE.Matrix4(), q: new THREE.Quaternion(), s: new THREE.Vector3(), x: new THREE.Vector3(), y: new THREE.Vector3(), z: new THREE.Vector3(),
    boss: new THREE.Vector3(), q2: new THREE.Quaternion(), up: new THREE.Vector3(0, 1, 0), fp: new THREE.Vector3(), fq: new THREE.Quaternion(), lw: new THREE.Vector3(),
    a2: new THREE.Vector2(), d2: new THREE.Vector2(), ear: new THREE.Vector3(), ha: new THREE.Vector2(), hd: new THREE.Vector2() }), [])
  // (item 1204: the earth's height under a point of the world's, for his way out over it (the stepping stone's where it's on it); item 1500:
  // and on the gravel bed, over its curb, as the cat has it (catGround): out along the bed to the stone lantern, past the way in's width
  // (bar's genkanY has the bed only that wide), he walked on the earth under it, his bottom 0.85 below the gravel and 1.2 below where he'd
  // walked on it just before)
  useEffect(() => {
    const at = new THREE.Vector3()
    CAT_FEED.groundW = (w) => {
      const par = fig.root.parent
      if (!par) return w.y
      par.updateWorldMatrix(true, false)
      par.worldToLocal(at.copy(w))
      // (item 1976: the front's ground, with the cat in the yard behind and its group turned round for it too)
      const k = inYard.current ? -1 : 1
      at.y = groundUnder(stone, ground, k * at.x, k * at.z, bed)
      return par.localToWorld(at).y
    }
    return () => { CAT_FEED.groundW = null; CAT_FEED.call = false; CAT_PET.ok = CAT_PET.guestOk = false }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fig])

  /** the ground's height under a point (the floor's frame): the earth's, or up on the stepping stone (for him going out over it too) */
  const groundAt = (x: number, z: number) => groundUnder(stone, ground, x, z)
  /** (item 1281) the ground under the cat itself: as groundAt, and in on the gravel bed before the door, over its curb; (item 1976) in the yard,
   * its concrete and the earth past it */
  const catGround = (x: number, z: number) => (street.ground ? street.ground(x, z) : groundUnder(stone, ground, x, z, bed))
  /** (item 1615) what it stands on: as catGround, and up on the way in's steps where it's on them (taken up off them, carried out over them,
   * and its shadow there too: its hanging body kept clear of them; the owner's way out to it, the leaf it plays with, the hand's height:
   * the street's, catGround) */
  const catFloor = (x: number, z: number) => {
    const g = catGround(x, z)
    // (item 2010: up on the flat cardboard, on the low wall)
    if (inYard.current && home) return homeTop(home, x, z) ?? g
    return street.steps ? Math.max(g, stepTop(street.steps, x, z)) : g
  }
  /** (item 1367) by the dumpster (up onto its lids and down again): the lids' top (lidTop) over them, else the ground before them as
   * catGround has it (the bed reaches from the dumpster's far end: the curb along its front, the gravel inside it) */
  const binsUnder = (x: number, z: number) => {
    const y = street.lid ? lidTop(street.lid, x, z) : -Infinity
    return y > -Infinity ? y : catGround(x, z)
  }
  /** (item 1281) its way (made again): its points (the floor's frame) and the length to each, from its start (each stop at its length);
   * whether it's whole from the corner it came round, and whether it ends round one; (item 1615) the hops on it (each where it springs and lands
   * along it), and where it turns on the spot on it; (item 2010) the stretches of it at a trot */
  const setWay = (r: Run, way: readonly CatPoint[], whole: boolean, leaves: boolean, stops: number[] = [], hops: readonly CatHop[] = [],
    pivots: readonly CatPivot[] = [], jogs: readonly (readonly [number, number])[] = []) => {
    // (item 1341: round the puddles on it where there's earth to walk on, its stops where they were on it: catPuddles' dodgeWay; item 1615:
    // its hops' ends too, and where it turns on the spot, each a point of it)
    const ends = [...hops.flatMap((h) => [h.at, h.to]), ...pivots.flatMap((v) => [v.at, v.to]), ...jogs.flat()]
    const { pts, stopAt } = dodgeWay(way, [...stops, ...ends], waterNow(), street.walkable ?? WATER_GROUND.walkable ?? undefined)
    r.pts = pts.map((p) => new THREE.Vector2(p.x, p.z))
    r.cum = [0]
    for (let i = 1; i < r.pts.length; i++) r.cum.push(r.cum[i - 1] + r.pts[i].distanceTo(r.pts[i - 1]))
    r.total = r.cum[r.cum.length - 1]
    r.stopAt = stopAt.slice(0, stops.length); r.next = 0; r.s = 0; r.dir = 1; r.off = 0
    r.hops = hops.map((h, i) => ({ ...h, at: stopAt[stops.length + 2 * i], to: stopAt[stops.length + 2 * i + 1] }))
    const k = stops.length + 2 * hops.length
    r.pivots = pivots.map((v, i) => ({ ...v, at: stopAt[k + 2 * i], to: stopAt[k + 2 * i + 1] }))
    r.hopNext = 0; r.hop = null
    r.jogs = jogs.map((_, i) => [stopAt[k + 2 * pivots.length + 2 * i], stopAt[k + 2 * pivots.length + 2 * i + 1]])
    r.whole = whole; r.leaves = leaves
    r.perch = null; r.play = null; r.romp = null
    // (item 1786: nor off it to the box)
    if (r.box) CAT_BOX.cat = CAT_BOX.inside = false
    r.box = null; r.boxAt = null
  }
  /** (item 1281) under the eave at the end of its way: its sitting out the rain there (how long at most (item 1821: the longer the harder it
   * rains), which way it sits: along the steps, facing on the way it came in along them, turned out a little) */
  // (item 1974: or lain under the menu board, along it)
  const shelterOf = (w: Pick<Sheltered, 'face' | 'board' | 'yaw'>) => ({ stage: 'go' as ShelterStage, t: 0, most: shelterMost(Math.random) * catStay(RAIN_NOW.k), face: w.face,
    yaw: w.board ? w.yaw! : shelterYaw(w.face), board: !!w.board })
  /** (item 1974, the owner's 「貓咪除了會在階梯以外也會在菜單勘板下避雨」) whether it makes for the menu board this time: as likely as the steps; someone stood on them out of the rain, always */
  const toBoard = () => !!street.boards?.length && (EAVE_STEPS.n > 0 || Math.random() < BOARD_SHARE)
  /** (item 1292) whether the plate could go down at x on the strip's line (the floor's frame) with its rim clear of the tufts there (none
   * known yet: anywhere) */
  const plateClear = () => {
    const par = fig.root.parent
    if (!par) return undefined
    const R = PLATE_R_W / (par.getWorldScale(tmp.s).x || 1)
    return (x: number) => tuftsClear(TUFT_ROOTS, x, street.laneZ, R)
  }
  /** (item 1465, the owner's 「沒見貓咪卻一直有喵喵叫的聲音」) how far behind the shop's front the view is (0 out on the street, 1 inside):
   * its calls heard through the wall then (sounds/catSound's THROUGH); the street's frame as it was last looked (tmp.inv) */
  const wallTo = (cam: THREE.Camera) => {
    if (street.front === undefined) return 0
    cam.getWorldPosition(tmp.ear).applyMatrix4(tmp.inv)
    return Math.min(1, Math.max(0, (street.front - tmp.ear.z) / WALL_FADE))
  }
  // ---- (item 2010) at home in the yard, round to the front, and home again

  /** what it's at at home, as a visit of its (its one stop, if it has one): nowhere it comes in from or goes out by */
  const homeVisit = (coat: CatCoat, stops: CatStop[] = []): CatVisit => ({ coat, from: 0, to: 1, stops, turn: null, beg: false, yard: true })
  /** a cat with nothing under way yet: come out of the big carton, or there as the shop's loaded */
  const fresh = (coat: CatCoat): Run => ({ v: homeVisit(coat), pts: [], cum: [], total: 0, stopAt: [], next: 0, s: 0, dir: 1, doing: 'walk', stop: null, t: 0, waited: 0, trotT: 0, yaw: 0, ph: 0,
    lookAt: null, beg: null, off: 0, shelter: null, hurry: false, bolt: 9, pace: 1, whole: false, leaves: false, romp: null, gk: false, gkT: 9, perch: null, play: null, turnZ: 0, pitch: 0,
    rollSide: 1, lift: null, hops: [], hopNext: 0, hop: null, pivots: [], pet: null, fright: null, box: null, boxAt: null, vel: 0, gs: STRIDE, ga: 0, went: 0, spin: 0, rub: { k: 0, t: 0 },
    squint: 0, lead: 0, home: null, jogs: [], along: 1, sleep: 0, rum: null, dug: 0, hip: RUM.hip, food: null, quit: false, held: 0 })
  /** where it is at home, and what it's on there */
  const hereNow = (r: Run): HomeAt => { const p = whereNow(r); return { ...p, on: homeOn(home!, p.x, p.z), face: r.along } }
  /** whether anyone's within `d` of a point (the floor's frame) */
  const crowded = (x: number, z: number, d: number) => people.current.some((q) => Math.hypot(q.x - x, q.z - z) < d)
  /** whether the cardboard's corner stands where the yard's plan has it (moved in the shop's editor: it keeps off it) */
  const denThere = () => {
    const par = fig.root.parent
    if (!par || !home || !CAT_DEN.mouth) return false
    par.updateWorldMatrix(true, false)
    const at = par.worldToLocal(CAT_DEN.mouth(tmp.w))
    return Math.hypot(at.x - home.den.x, at.z - home.den.mouth) < 0.04
  }
  /** and the food drum, its lid down on it and free */
  const drumThere = () => {
    const par = fig.root.parent
    if (!par || !home || !FOOD_DRUM_LID.nose || !FOOD_DRUM_LID.mid || FOOD_DRUM_LID.up() > LID_OPEN || !FOOD_DRUM_LID.mid(tmp.w)) return false
    const at = par.worldToLocal(tmp.w)
    return Math.hypot(at.x - home.drum.x, at.z - home.drum.z) < 0.05
  }
  /** whether it can be off to a place now: there, no one right by it, its box not just played in, no fish of its own on the ground at the front (it's the one in its mouth too) */
  const placeOk = (r: Run, p: HomePlace) => {
    const m = home!
    switch (p) {
      case 'den': return denThere() && !crowded(m.den.x, m.den.mouth, 0.6)
      case 'pile': return denThere() && !crowded(m.pile.nest.x, m.pile.nest.z, 0.6)
      case 'rummage': return denThere() && drumThere() && !crowded(m.rim.x, m.rim.z, 1.3) && !CAT_FEED.down && !CAT_FEED.coming
      case 'box': return boxFrame() && boxOk(boxWhen(r, crowded(m.box, m.lane, BOX_CLEAR)))
      default: return true
    }
  }
  /**
   * off to a place (catHome's errandTo, homeWay), from where it is (`from`, given): at its walk, at its dash (`dash`), at its trot in the rain; `side`, which side of the house it's round by to the
   * front; `at`, a spot along the lane to look about from (how long there), or to eat what it's got in its mouth
   */
  const offTo = (r: Run, place: HomePlace, o: { from?: HomeAt; dash?: boolean; side?: 0 | 1; at?: { x?: number; secs: number } } = {}) => {
    const m = home!, wetNow = wet.current.on, from = o.from ?? hereNow(r)
    let e = errandTo(Math.random, m, place, o.side ?? tripSide(Math.random))
    if (o.at) e = { ...e, kind: 'look', secs: o.at.secs, ...(o.at.x === undefined ? {} : { x: o.at.x, z: m.lane }) }
    const w = homeWay(m, from, e)
    // (no room for its run up to where it'd stop with a leaf: its fur instead)
    if (e.kind === 'play' && w.stop < PLAY_RUN + 0.25) e = { ...e, kind: 'groom', secs: 7 }
    r.v = homeVisit(r.v.coat, place === 'front' || place === 'box' ? [] : [{ kind: e.kind, x: e.x, secs: e.secs }])
    setWay(r, w.pts, false, false, r.v.stops.length ? [w.stop] : [], w.hops, [], w.jogs)
    r.home = e; r.stop = null; r.shelter = null; r.quit = false; r.held = 0; r.pace = 1; r.hurry = wetNow
    if (!o.at) r.lookAt = null
    r.doing = wetNow || o.dash ? 'trot' : 'walk'; r.trotT = o.dash ? 2.0 : 0
    // (item 1786: its way goes on by the box: off it to it from there)
    if (place === 'box') r.boxAt = boxPlanned(r)
    // (item 1367: now and then a stretch at a run, clear of what it's off to and of its hops)
    if (r.doing === 'walk' && r.food === null && r.boxAt === null) {
      r.romp = catRomp(Math.random, r.total, [...r.stopAt.map((s) => stopSpan(e.kind, s)), ...r.hops.map((h): [number, number] => [h.at - 0.2, h.to + 0.2])], END_KEEP)
    }
    hint.current = catTipYard(r.v.coat)
  }
  /** on to the next thing, done with the last (catHome's goesOut, nextHome): round to the front once the yard's had its share, if there's nothing against it out there (the plate still down, a
   * truck, two to fight: into the carton for that); what it has in its mouth eaten first, a little way off */
  const nextThing = (r: Run, o: { from?: HomeAt; dash?: boolean } = {}) => {
    const h = hm.current, was = r.home?.place, raining = wet.current.on
    if (was) { h.last = was; h.since[was] = h.t }
    if (r.food !== null) {
      if (raining) offTo(r, 'under', { ...o, at: { secs: RUM_S.eat } })
      else offTo(r, 'slab', { ...o, at: { x: slabSpot(hereNow(r).x), secs: RUM_S.eat } })
      return
    }
    const out = !CATS_OUT.wanted && !CAT_FEED.down && !VAN_NOW.on && !r.fright && goesOut(h.tally, { wet: raining, free: CAT_FEED.free, since: h.t - h.trip })
    offTo(r, out ? 'front' : nextHome(Math.random, { day: !isNight(getClock().minute), wet: raining, last: h.last, since: (p) => h.t - (h.since[p] ?? -1e9),
      ok: (p) => placeOk(r, p), den: CATS_OUT.wanted }), o)
  }
  /** a spot along the lane a little way off `x`, on the slab clear of the corners: on the side there's the more room */
  const slabSpot = (x: number, by = 0.9) => {
    const m = home!, lo = m.sides[0] + m.round + 0.3, hi = m.sides[1] - m.round - 0.3
    return Math.min(hi, Math.max(lo, hi - x > x - lo ? x + by : x - by))
  }
  /** round the corner from the one street to the other, the floor's frame turned half round with the group it's drawn in: the same spot in the world, facing the same way in it */
  const turnOver = (r: Run, back: boolean) => {
    goTo(back)
    r.yaw = wrapPi(r.yaw + Math.PI)
    for (const q of people.current) { q.x = -q.x; q.z = -q.z }
    if (fig.root.parent) tmp.inv.copy(fig.root.parent.matrixWorld).invert()
  }
  /** its way's end come to, or what it was at there over: shut in the carton (false: put away); round the corner to the front, what it does there; round it again, home; else its next thing */
  const legOver = (r: Run) => {
    if (r.home?.place === 'den') { hm.current.last = 'den'; hm.current.since.den = hm.current.t; putAway(); return false }
    if (r.home && r.home.place !== 'front') { nextThing(r); return true }
    const p = whereNow(r), at = { x: -p.x, z: -p.z }
    if (r.home) {
      const from: 0 | 1 = r.home.side === 1 ? 0 : 1
      turnOver(r, false)
      visit(r, from, { at })
      return true
    }
    if (r.beg) begOver(r)
    if (r.pet || CAT_PET.coming) { r.pet = null; CAT_PET.gone = true }
    CAT_PET.ok = CAT_PET.guestOk = false
    CAT_FEED.sat = 0
    turnOver(r, true)
    hm.current.trip = hm.current.t
    nextThing(r, { from: { ...at, on: 'ground' } })
    return true
  }
  /** round at the front (`from` the side it's come round by, `at` where it is): what it does there on its way along it, as ever, till it's round a corner of it again (in development, any of its
   * plan given) */
  const visit = (r: Run, from: 0 | 1, { at, over }: { at?: CatPoint; over?: Partial<CatVisit> } = {}) => {
    const raining = wet.current.on && !over?.beg
    // (item 1204: come to be fed only while he's free to come out to it, half of those (in development, asked for: `come({ beg: true })`); (item 1281) none in the rain
    const beg = over?.beg ?? (!raining && (HOME_DEV.beg || begs(CAT_FEED.free, Math.random())))
    HOME_DEV.beg = false
    // (item 1292, the owner's 「花草穿過盤子?」: sat to be fed where the plate's to go down on clear ground, its rim clear of the tufts' blades
    // out there (catFeed's begSpot: moved along from its usual spot, the plate nearer it or further, as little as will do))
    const clear = beg ? plateClear() : undefined
    // (item 1341: not sat by the door to be fed while the ground's wet there, his way out to it, where he'd crouch, the plate's and its
    // own (catPuddles' begDry): come by as one not fed, till it's dried (in development, asked for: fed as asked))
    const water = waterNow(), wayX = (street.door[0] + street.door[1]) / 2
    const plan1 = () => {
      const p = planCatVisit(Math.random, street, beg, clear)
      return !p.beg || over?.beg || begDry(water, street.laneZ, p.stops[0].x, wayX) ? p : planCatVisit(Math.random, street, false)
    }
    let plan = plan1()
    // (item 1281: one coming by in the rain: no stops on the way, in at its trot straight to the eave)
    const board = raining && toBoard()
    let wetWay = raining ? planRainVisit(Math.random, street, board) : null
    for (let i = 0; i < 60 && (wetWay ? wetWay.v.from : plan.from) !== from; i++) {
      if (wetWay) wetWay = planRainVisit(Math.random, street, board)
      else plan = plan1()
    }
    // (item 1341: its stops on dry ground, moved along to the nearest or left out: catPuddles' dryVisit)
    const v0: CatVisit = { ...(wetWay ? wetWay.v : plan), ...over, from, coat: r.v.coat, yard: false }
    const v = wetWay ? v0 : dryVisit(v0, street, water)
    const way = wetWay ? { pts: wetWay.pts, stopAt: [], hops: wetWay.hops, pivots: wetWay.pivots } : { ...catWay(v, street), hops: [], pivots: [] }
    // (from where it is, right by where the front's way begins round its corner)
    const lead = at ? Math.hypot(way.pts[0].x - at.x, way.pts[0].z - at.z) : 0
    const pts = at && lead > 1e-3 ? [at, ...way.pts] : way.pts, on = pts === way.pts ? 0 : lead
    r.v = v; r.home = null; r.stop = null; r.lookAt = null; r.quit = false; r.pace = 1; r.trotT = 0
    setWay(r, pts, true, !wetWay?.under, way.stopAt.map((s) => s + on), way.hops.map((h) => ({ ...h, at: h.at + on, to: h.to + on })), way.pivots.map((q) => ({ ...q, at: q.at + on, to: q.to + on })))
    r.doing = wetWay ? 'trot' : 'walk'; r.hurry = !!wetWay
    r.shelter = wetWay?.under ? shelterOf(wetWay) : null
    // (item 1367: now and then a stretch of its way at a run, clear of its stops (catPlay's catRomp); none hurrying through the rain)
    if (!wetWay) r.romp = catRomp(Math.random, r.total, r.stopAt.map((s, i) => stopSpan(r.v.stops[i]?.kind, s)), END_KEEP)
    // (item 1354: this visit's number, for the owner's word seeing it sat by the door)
    CAT_FEED.visits += 1
    hint.current = catTipOf(v)
  }
  /** out of the big carton, its lid pushed out before it: the one that went in, or another of the four in its place */
  const comeOut = () => {
    goTo(true)
    const r = fresh(coat.current)
    coatOn(fig, r.v.coat)
    pointed.current = false
    run.current = r
    Object.assign(pose.current, zero())
    snap.current = true
    nextThing(r, { from: { x: home!.den.x, z: home!.den.deep, on: 'den' } })
  }
  /** as the shop's loaded: there already, asleep on the flat cardboard (none there to lie on: at its fur on the slab) */
  const settle = () => {
    goTo(true)
    const m = home!, r = fresh(coat.current), bed = denThere()
    const e = bed ? { ...errandTo(Math.random, m, 'pile'), secs: 26 + 16 * Math.random() } : { ...errandTo(Math.random, m, 'slab'), x: (m.sides[0] + m.steps[0]) / 2, kind: 'groom' as const, secs: 14 }
    coatOn(fig, r.v.coat)
    run.current = r
    r.v = homeVisit(r.v.coat, [{ kind: e.kind, x: e.x, secs: e.secs }])
    r.yaw = Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2
    setWay(r, [{ x: e.x - 0.02, z: e.z }, { x: e.x, z: e.z }], false, false, [0.02])
    r.home = e; r.s = r.stopAt[0]; r.doing = 'stop'; r.stop = r.v.stops[0]
    arrive(r)
    r.t = bed ? 12 : 1
    if (bed) r.yaw = homeYaw('pile', r.along)!
    r.sleep = bed ? 1 : 0
    snap.current = true
  }
  /** in the big carton, its lid hung to behind it: out of sight, for a while; another of the four as like as not the next one out of it */
  const putAway = () => {
    const ck = getClock(), at = CAT_COATS.indexOf(coat.current)
    run.current = null
    nextAt.current = ck.day * 1440 + ck.minute + DEN_REST[0] + Math.random() * (DEN_REST[1] - DEN_REST[0])
    if (Math.random() < DEN_SWAP) coat.current = CAT_COATS[(at + 1 + Math.floor(Math.random() * (CAT_COATS.length - 1))) % CAT_COATS.length]
    CATS_OUT.visit = CATS_OUT.yard = false
    CAT_DEN.push[0] = 0
    DUMPSTER_LIDS.perch = -1
    CAT_BOX.cat = CAT_BOX.inside = false
    letLid()
    leaf.visible = false
    if (fish && !CAT_FEED.down) fish.visible = false
    fig.root.visible = false
    fig.hit.raycast = () => {}
    // (item 1376: not under the pointer any more)
    pointed.current = false
    if (tagUp.current) { tagUp.current = false; setTip(null) }
    if (shownGrab.current) grab(false)
  }
  /** come to where it's off to at home: which way along the back it lies or sits there (as it came; down off the lane, either), what it's called at it; the wet shaken off first, in out of the
   * rain to lie or sit it out */
  const arrive = (r: Run) => {
    const e = r.home!, c = r.v.coat, sx = Math.sin(r.yaw), lies = e.kind === 'nap' || e.kind === 'watch'
    r.along = Math.abs(sx) > 0.35 ? (sx > 0 ? 1 : -1) : Math.random() < 0.5 ? 1 : -1
    r.rum = null; r.held = 0; r.quit = false
    if (e.kind === 'rummage') rumAt(0, RUM_NOW)
    if (wet.current.on && lies) r.t = -SHAKE_S
    hint.current = e.place === 'pile' ? catTipNap(c) : e.place === 'rummage' ? catTipRummage(c) : e.place === 'wall' ? catTipWall(c)
      : wet.current.on && underRoof(home!, e.x, e.z) ? catTipRoof(c) : catTipYard(c)
  }
  /** caught in the rain at home: under the roof (or in its box, its carton) at its trot; there already, it stays; on its way round the side to the front, on along it (the eave there's as near) */
  const coverHome = (r: Run) => {
    const e = r.home!, going = r.doing !== 'stop'
    r.hurry = true
    if (dryPlace(e.place) || (going && e.place === 'front' && whereNow(r).z < home!.lane - home!.round - 0.3)) { if (going) { r.doing = 'trot'; r.trotT = 0 } return }
    if (r.home) { hm.current.last = e.place; hm.current.since[e.place] = hm.current.t }
    offTo(r, nextHome(Math.random, { day: true, wet: true, last: e.place, since: () => 1e9, ok: (p) => placeOk(r, p), den: CATS_OUT.wanted }))
  }
  /** someone come too near it at home: out of the food drum first (`rumLeave`), then off at its dash: into the carton, or a good way along the lane from them, turned to look at them, or round
   * the house's side */
  const fleeHome = (r: Run, near: CatPoint) => {
    const m = home!, e = r.home!
    if (e.place === 'den') { if (r.doing !== 'stop') { r.doing = 'trot'; r.trotT = 2.0; r.bolt = 0 } return }
    if (r.doing === 'stop' && r.stop?.kind === 'rummage' && rumLeave(r)) return
    const at = hereNow(r), to = fleeTo(m, at, near, placeOk(r, 'den')), x = at.x + (near.x > at.x ? -1.8 : 1.8)
    r.bolt = 0
    hm.current.last = e.place; hm.current.since[e.place] = hm.current.t
    if (to === 'den' && Math.random() < 0.6) offTo(r, 'den', { dash: true })
    else if (x > m.sides[0] + m.round + 0.25 && x < m.sides[1] - m.round - 0.25) { offTo(r, 'slab', { dash: true, at: { x, secs: r.food === null ? 3 + 3 * Math.random() : RUM_S.eat } }); r.lookAt = new THREE.Vector2(near.x, near.z) }
    else if (to !== 'den' && r.food === null && !CAT_FEED.down && !VAN_NOW.on) offTo(r, 'front', { dash: true, side: to })
    else offTo(r, denThere() ? 'den' : 'slab', { dash: true })
  }
  /** (item 1720) a near clap of thunder at home: lain or sat in the dry, it stays there, pressed low; out of the food drum, off anything else, into the carton at its dash */
  const frightHome = (r: Run) => {
    const e = r.home!
    if (r.doing === 'stop' && ((r.stop?.kind === 'nap' || r.stop?.kind === 'watch' || r.stop?.kind === 'den') && dryPlace(e.place))) return
    if (r.doing === 'stop' && r.stop?.kind === 'rummage' && rumLeave(r)) return
    r.bolt = 0
    if (e.place === 'den' || !placeOk(r, 'den')) { if (r.doing === 'stop') nextThing(r, { dash: true }); else { r.doing = 'trot'; r.trotT = 2.0 } }
    else offTo(r, 'den', { dash: true })
  }
  /** the food drum's lid let go of, if it's up on it: it falls shut */
  const letLid = () => { if (nosing.current) { nosing.current = false; FOOD_DRUM_LID.nose?.(null) } }
  /** out of the food drum before it's done (someone near, a fright, its lid opened over it), out over the rim and down: true if it's to get out first, false if it's off it already */
  const rumLeave = (r: Run) => {
    const { stage, k } = RUM_NOW
    if (stage === 'rise' || stage === 'turn' || stage === 'eat' || stage === 'lick') return false
    if (r.quit) return true
    r.quit = true
    if (stage === 'look') r.t = rumFrom('down')
    else if (stage === 'in' || stage === 'dig') r.t = rumFrom('out') + (stage === 'in' ? (1 - k) * RUM_S.out : 0)
    return true
  }
  /** at the food drum, beat by beat (catHome's rumAt): the lid up on its paw and then its back, its scrabbling, what it pulls out (what's left of a grilled fish), eaten; got out before it was done,
   * off it goes once it's down */
  const rummageOn = (r: Run, dt: number, wall: number) => {
    let a = rumAt(r.t, RUM_NOW)
    const up = rumLid(a.stage, a.k, a.t)
    if (up === null) letLid()
    else if (FOOD_DRUM_LID.nose?.(up)) nosing.current = true
    else if (nosing.current || a.stage !== 'look') { nosing.current = false; if (rumLeave(r)) a = rumAt(r.t, RUM_NOW) }
    if (a.stage !== r.rum) {
      // (long enough at it to have found something)
      if (a.stage === 'out' && r.dug > 3 && !CAT_FEED.down && !CAT_FEED.coming) { setCatFish(fishGltf.scene, 'Saury', 1); r.food = RUM.fish }
      if (a.stage === 'lick') r.food = null
      if (a.stage === 'dig') r.dug = 0
      r.rum = a.stage
    }
    if (a.stage === 'dig') {
      if (Math.floor((r.dug + dt) / 0.55) > Math.floor(r.dug / 0.55)) boxScratch(fig.bones.Head.getWorldPosition(BX.s), wall)
      r.dug += dt
    } else if (a.stage === 'eat' && r.food !== null) r.food = RUM.fish + (1 - RUM.fish) * a.k
    if (r.quit && a.stage === 'turn') {
      const p = whereNow(r)
      r.bolt = 9
      if (!crowded(p.x, p.z, HOME_NEAR.rummage!)) nextThing(r, { dash: true })
    }
  }
  /** at its stop at home (false: put away): kept where it's dry while it goes on raining; two to fight, up from its sleep or its seat for that; over, on to the next thing */
  const homeStop = (r: Run, dt: number, wall: number) => {
    const e = r.home!, s = r.stop!, lies = s.kind === 'nap' || s.kind === 'watch'
    if (s.kind === 'rummage') { rummageOn(r, dt, wall); if (r.home !== e || r.doing !== 'stop') return true }
    if (lies && wet.current.on && dryPlace(e.place) && r.held < RAIN_SIT && r.t > s.secs - STRETCH_S - 0.5) { s.secs += dt; r.held += dt }
    if (lies && CATS_OUT.wanted) s.secs = Math.min(s.secs, Math.max(r.t, 0) + STRETCH_S)
    if (s.kind === 'look' && r.food !== null) r.food = RUM.fish + (1 - RUM.fish) * Math.min(1, r.t / s.secs)
    if (r.t < s.secs) return true
    r.food = null
    return legOver(r)
  }
  /** (item 1281) where it is now (the floor's frame): along its way, and off it as far as it's stepped up to the fish */
  const whereNow = (r: Run): CatPoint => {
    pointAt(r, Math.min(r.total, Math.max(0, r.s)), tmp.a, tmp.d)
    // (item 2010: and up to the food drum's rim, and back from it)
    const up = r.doing === 'stop' && r.stop?.kind === 'rummage' ? rumOff(RUM_NOW.stage, RUM_NOW.k) : 0
    return { x: tmp.a.x + up + (r.doing === 'stop' && r.beg ? r.beg.k * r.beg.step : r.off), z: tmp.a.y }
  }
  /** (item 1281) caught out in the rain: off at its trot to the nearest cover (strayCats' rainCover: under the eave, or round a corner and
   * away); being fed, called off (it's still calling: he's not out yet) */
  const takeCover = (r: Run) => {
    if (r.home) { coverHome(r); return }
    const at = whereNow(r)
    if (r.beg) begOver(r)
    const c = rainCover(street, at, r.yaw, toBoard())
    setWay(r, c.pts, false, !c.under, [], c.hops, c.pivots)
    r.hurry = true; r.doing = 'trot'; r.stop = null; r.pace = 1
    r.shelter = c.under ? shelterOf(c) : null
  }
  /** (item 1974) someone coming up onto the steps out of the rain, where it is or is off to: down off them and under the menu board */
  const giveSteps = (r: Run) => {
    const c = wayToShelter(street, whereNow(r), true, r.yaw)
    if (!c?.board) return
    setWay(r, c.pts, false, false, [], c.hops, c.pivots)
    r.hurry = true; r.doing = 'trot'; r.stop = null; r.pace = 1
    r.shelter = shelterOf(c)
    hint.current = catTipHint(r.v.coat)
  }
  /** (item 1281) someone close as it's out in the rain, under the eave, or on its way out from under it: off the other way from them and
   * round that corner, at its dash and its trot (in the rain, its trot all the way after; else its walk); (item 1615) up on the step, turned
   * out to its edge and down off it first; on its way there over the gravel, back or on along it to where it can go out (strayCats' wayOff) */
  const boltFrom = (r: Run, near: CatPoint) => {
    const at = whereNow(r)
    if (r.beg) begOver(r)
    const w = wayOff(street, at, near.x > at.x ? 0 : 1, r.yaw)
    setWay(r, w.pts, false, true, [], w.hops, w.pivots)
    r.hurry = wet.current.on; r.doing = 'trot'; r.trotT = 2.0; r.stop = null; r.shelter = null; r.bolt = 0; r.pace = 1
    hint.current = catTipOf({ ...r.v, beg: false })
  }
  /** (item 1367) whether the dumpster's lids are as a cat would go up onto them at `x`: there, that one shut, its hinge where the street has it
   * (the dumpster moved in the shop's editor: not) */
  const lidReady = (x: number) => {
    const lid = street.lid, par = fig.root.parent
    if (!lid || !par || !DUMPSTER_LIDS.at) return false
    const i = lidOf(lid, x)
    if (DUMPSTER_LIDS.up(i) > LID_OPEN) return false
    par.updateWorldMatrix(true, false)
    const h = par.worldToLocal(DUMPSTER_LIDS.at(i, tmp.w))
    return Math.hypot(h.x - lid.handles[i].x, h.y - lid.hinge, h.z - lid.back) < LID_TRUST
  }
  /** (item 1367) at its stop by the bins to go up onto the lids: eyeing them first; not to be gone up onto, a sniff at them instead */
  const perchStart = (r: Run) => {
    const s = r.stop!, lid = street.lid
    if (!lid || !lidReady(s.x)) { r.stop = { ...s, secs: Math.min(s.secs, 3 + Math.random() * 3) }; return }
    r.perch = { stage: 'eye', t: 0, x: s.x, lid: lidOf(lid, s.x), leap: null, z: lid.front + PERCH.from, y: 0, th: 0, turn: s.x < lid.mid ? -1 : 1,
      shoo: false, sit: s.secs }
  }
  /** (item 1367) up onto the dumpster's lids and down again, beat by beat: eyeing them, gathered (its front lifting off last), the leap up
   * (DUMPSTER_LIDS.perch: a lid lifted meanwhile waits for it), landed, turned round to face out (its head round the dumpster's middle's
   * way), sat a while, to their edge, a look down, the leap down, landed; off at once from where it is up there if someone comes near, it
   * rains, or its lid's lifted (DUMPSTER_LIDS.shoo); its lid lifted as it's about to spring, a sniff at them instead */
  const perchOn = (r: Run, pc: Perch, dt: number) => {
    const lid = street.lid
    if (!lid) { r.perch = null; return }
    pc.t += dt
    const go = (stage: PerchStage) => { pc.stage = stage; pc.t = 0 }
    const foot = binsUnder(pc.x, lid.front + PERCH.from)
    if (onLids(pc.stage) && (pc.shoo || wet.current.on || DUMPSTER_LIDS.up(pc.lid) > LID_OPEN
      || people.current.some((q) => Math.hypot(q.x - pc.x, q.z - pc.z) < PERCH_NEAR))) {
      pc.shoo = true; pc.leap = leapDown(lid, pc.x, foot, pc.z); go('down')
    }
    if (pc.stage === 'eye') { if (pc.t >= PERCH_S.eye) go('gather') }
    else if (pc.stage === 'gather') {
      pc.th = UP_REAR * ease01((pc.t / PERCH_S.gather - 0.7) / 0.3)
      if (pc.t >= PERCH_S.gather) {
        if (!lidReady(pc.x)) { r.perch = null; r.stop = { ...r.stop!, secs: r.t + 1.5 }; return }
        pc.leap = leapUp(lid, pc.x, foot); go('up')
        // (item 1976: from the first frame of it where it springs from: it was up level with the shop's floor for one)
        const from = leapAt(pc.leap, 0)
        pc.z = from.z; pc.y = from.y; pc.th = from.th
        DUMPSTER_LIDS.perch = pc.lid
        hint.current = catTipPerch(r.v.coat)
      }
    } else if (pc.stage === 'up' || pc.stage === 'down') {
      const a = leapAt(pc.leap!, pc.t)
      pc.z = a.z; pc.y = a.y; pc.th = a.th
      if (pc.t >= pc.leap!.T) go(pc.stage === 'up' ? 'land' : 'land2')
    } else if (pc.stage === 'land') { pc.th = 0; if (pc.t >= PERCH_S.land) go('turn') }
    else if (pc.stage === 'turn') {
      const e = ease01(pc.t / PERCH_S.turn)
      pc.z = lid.front - PERCH.land - (PERCH.sit - PERCH.land) * e
      r.yaw = Math.PI + pc.turn * Math.PI * e
      r.ph = (r.ph + dt * 1.6) % 1
      if (pc.t >= PERCH_S.turn) { r.yaw = 0; go('perch') }
    } else if (pc.stage === 'perch') { if (pc.t >= pc.sit) go('edge') }
    else if (pc.stage === 'edge') {
      const was = pc.z
      pc.z = lid.front - PERCH.sit + (PERCH.sit - PERCH.edge) * ease01(pc.t / PERCH_S.edge)
      r.ph = (r.ph + (pc.z - was) / STRIDE) % 1
      if (pc.t >= PERCH_S.edge) go('peer')
    } else if (pc.stage === 'peer') {
      if (pc.t >= PERCH_S.peer) { pc.leap = leapDown(lid, pc.x, foot, pc.z); go('down') }
    } else if (pc.stage === 'land2') {
      pc.th = -DOWN_TILT * (1 - ease01(pc.t / PERCH_S.land2))
      if (pc.t >= PERCH_S.land2) {
        DUMPSTER_LIDS.perch = -1
        r.perch = null; r.doing = 'walk'; r.stop = null; r.next++
        hint.current = catTipOf(r.v)
      }
    }
  }
  // (item 1367: a lid lifted with it up on them: off it goes (the lid waits a moment for it: dumpster))
  useEffect(() => {
    DUMPSTER_LIDS.shoo = () => { const pc = run.current?.perch; if (pc) pc.shoo = true }
    return () => { DUMPSTER_LIDS.shoo = null; DUMPSTER_LIDS.perch = -1 }
  }, [])

  // ---- (item 1786) the cardboard box by the steps: now and then off its way to it, a hop in, a while at play in it, out and on its way

  /** the box's frame in the floor's, as it stands and as it's rocked (BX); false if it isn't there */
  const boxFrame = () => {
    const base = CAT_BOX.base, sway = CAT_BOX.sway, par = fig.root.parent
    if (!base || !sway || !par) return false
    sway.updateWorldMatrix(true, false)
    BX.inv.copy(par.matrixWorld).invert()
    BX.m.multiplyMatrices(BX.inv, base.matrixWorld)
    BX.mi.copy(BX.m).invert()
    BX.ms.multiplyMatrices(BX.inv, sway.matrixWorld)
    BX.p0.set(0, BOX.T, 0).applyMatrix4(BX.ms)
    BX.n.setFromMatrixColumn(BX.ms, 1).normalize()
    const e = BX.m.elements
    BX.yaw = Math.atan2(e[8], e[10]); BX.baseY = e[13]
    return true
  }
  /** a point of the box's frame (on its foot's plane) in the floor's */
  const boxToFloor = (x: number, z: number, out: THREE.Vector2) => { BX.v.set(x, 0, z).applyMatrix4(BX.m); return out.set(BX.v.x, BX.v.z) }
  /** what's under a point (the floor's frame) with the cat in the box or hopping over its rim: the box's floor (as it's rocked) over its
   * foot, else the street */
  const boxUnder = (x: number, z: number) => {
    BX.w.set(x, BX.p0.y, z).applyMatrix4(BX.mi)
    if (Math.abs(BX.w.x) > BOX.L / 2 || Math.abs(BX.w.z) > BOX.D / 2) return catFloor(x, z)
    return BX.p0.y - (BX.n.x * (x - BX.p0.x) + BX.n.z * (z - BX.p0.z)) / BX.n.y
  }
  /** what rules a visit to the box in or out just now (game/world/catBox's boxOk) */
  const boxWhen = (r: Run, near: boolean): BoxWhen => {
    const ck = getClock()
    boxToFloor(0, 0, BX.a)
    return { beg: !!r.v.beg, wet: wet.current.on, sheltered: boxSheltered(BX.a.x, BX.a.y, CAT_BOX.eave), shutting: SHOP.closing || SHOP.leaving,
      plate: CAT_FEED.down, petting: CAT_PET.coming, since: ck.day * 1440 + ck.minute - CAT_BOX.last, near }
  }
  /** off to the box (item 2010: its next thing at home): where it turns off its way to it (null: it's not to be gone to) */
  const boxPlanned = (r: Run) => {
    if (!boxFrame() || !boxOk(boxWhen(r, false))) return null
    boxToFloor(BOX_SPOT.sniff.x, BOX_SPOT.sniff.z, BX.a)
    return boxTurnOff(r.pts.map((q) => ({ x: q.x, z: q.y })), { x: BX.a.x, z: BX.a.y }, boxLine(BX.yaw, street.laneZ, street.sideX), r.stopAt, 0)
  }
  /** come to where it turns off its way: off to the box, if all's as it should be still (no one at it, no rain on it, ...) */
  const boxStart = (r: Run, s: number) => {
    if (!boxFrame()) return false
    boxToFloor(0, 0, BX.a)
    const near = people.current.some((q) => Math.hypot(q.x - BX.a.x, q.z - BX.a.y) < BOX_CLEAR)
    if (!boxOk(boxWhen(r, near))) return false
    pointAt(r, s, tmp.a, tmp.d)
    const walk = [new THREE.Vector2(tmp.a.x, tmp.a.y), boxToFloor(BOX_SPOT.sniff.x, BOX_SPOT.sniff.z, new THREE.Vector2())]
    r.box = { stage: 'to', t: 0, s0: s, s1: s, walk, wcum: cumOf(walk), went: 0, x: tmp.a.x, z: tmp.a.y, xb: 0, zb: 0, yawb: 0, hop: null, y: 0, u: 0, th: 0,
      tz: 0, plan: [], stay: 0, play: 0, lie: -1, side: Math.random() < 0.5 ? 1 : -1, duck: 0, poke: 0, look: 0, pokeSeen: CAT_BOX.poke, beg: null,
      free: CAT_FEED.free, quit: false, kicked: 0, beat: null, bk: 0, bs: 1, turning: false, pat: 0, heard: 0, perch: { st: 'no', t: 0 }, pats: 0,
      roll: 0, rolling: false, rollT: -1, rollLen: 0, rollOf: -1, there: false, turnHold: 0 }
    r.doing = 'stop'; r.stop = { kind: 'look', x: tmp.a.x, secs: 1e9 }; r.t = 0
    CAT_BOX.cat = true
    return true
  }
  /** turned toward a heading (the floor's frame) at `rate` (/s) */
  const boxTurn = (r: Run, to: number, rate: number, dt: number) => {
    let d = to - r.yaw
    while (d > Math.PI) d -= 2 * Math.PI
    while (d < -Math.PI) d += 2 * Math.PI
    r.yaw += d * (1 - Math.exp(-dt * rate))
  }
  /** on along its walk off its way or back onto it (at `v`): where it is, its heading, its legs' round; true once it's there */
  const boxWalk = (r: Run, bx: BoxRun, v: number, dt: number) => {
    const total = bx.wcum[bx.wcum.length - 1], was = bx.went
    bx.went = Math.min(total, bx.went + v * dt)
    let i = 1
    while (i < bx.walk.length - 1 && bx.wcum[i] < bx.went) i++
    const a = bx.walk[i - 1], b = bx.walk[i], len = bx.wcum[i] - bx.wcum[i - 1]
    const k = len > 1e-6 ? Math.min(1, Math.max(0, (bx.went - bx.wcum[i - 1]) / len)) : 1
    bx.x = a.x + (b.x - a.x) * k; bx.z = a.y + (b.y - a.y) * k
    if (len > 1e-6) boxTurn(r, Math.atan2(b.x - a.x, b.y - a.y), 7, dt)
    r.ph = (r.ph + (bx.went - was) / (v > WALK * 1.5 ? TROT_STRIDE : STRIDE)) % 1
    return bx.went >= total - 1e-6
  }
  /** out of the box to be fed (he's come free): sat by the door on the box's side of it, where its plate's ground is clear (catFeed's
   * begSpot) and dry (catPuddles' begDry), turning back the way it came after; null where it can't be */
  const boxBegVisit = (r: Run): CatVisit | null => {
    // (item 2011: the box in the yard: the door's round the house's other side)
    if (inYard.current) return null
    boxToFloor(0, 0, BX.a)
    const wayX = (street.door[0] + street.door[1]) / 2, side: 0 | 1 = BX.a.x > wayX ? 1 : 0
    const { cat: { x }, gap } = begSpot(street.door, street.laneZ, side, Math.random(), [street.sideX[0] + street.round, street.sideX[1] - street.round],
      plateClear())
    if (CAT_FEED.down || !begDry(WATER_GROUND.water, street.laneZ, x, wayX)) return null
    return { coat: r.v.coat, from: side, to: side, stops: [{ kind: 'beg', x, secs: BEG_WAIT, gap }], turn: x, beg: true }
  }
  /** off back onto its way from where it is: to where it'll come back onto it (on along it from where it left it), or to where it's to sit
   * to be fed; called off, at a trot */
  const boxBack = (r: Run, bx: BoxRun, quit: boolean) => {
    const here = new THREE.Vector2(bx.x, bx.z)
    if (bx.beg) bx.walk = boxToFront({ x: bx.x, z: bx.z }, { x: bx.beg.stops[0].x, z: street.laneZ }, boxLine(BX.yaw, street.laneZ, street.sideX), street.laneZ, street.round)
      .map((q) => new THREE.Vector2(q.x, q.z))
    else {
      bx.s1 = boxRejoin(r.pts.map((q) => ({ x: q.x, z: q.y })), bx.s0, { x: bx.x, z: bx.z })
      pointAt(r, bx.s1, tmp.a, tmp.d)
      bx.walk = [here, new THREE.Vector2(tmp.a.x, tmp.a.y)]
    }
    bx.wcum = cumOf(bx.walk); bx.went = 0; bx.quit = quit
    bx.stage = 'back'; bx.t = 0
    CAT_BOX.inside = false
  }
  /** back on its way: on along it from where it's come back onto it (its stops passed meanwhile left out); come out to be fed, sat calling by
   * the door there instead (its visit made over into one come to be fed, from the box's side of the door) */
  const boxDone = (r: Run, bx: BoxRun) => {
    const v = bx.beg
    // (come to where it was to be fed and he's not free now after all (or the plate's down, or it's called already): back onto its way from
    // there, on along it)
    if (v && !(CAT_FEED.free && !CAT_FEED.down && !CAT_FEED.call)) { bx.beg = null; boxBack(r, bx, bx.quit); return }
    r.box = null; r.stop = null
    CAT_BOX.cat = CAT_BOX.inside = false
    hint.current = catTipOf(r.v)
    if (v) {
      const way = catWay(v, street)
      setWay(r, way.pts, true, true, way.stopAt)
      r.v = v; r.s = r.stopAt[0] ?? 0; r.next = 0; r.doing = 'stop'; r.stop = v.stops[0]; r.t = 0
      begStart(r, v.stops[0].x, v.stops[0].gap)
      hint.current = catTipHint(v.coat, true)
      return
    }
    r.s = bx.s1; r.off = 0
    r.doing = bx.quit ? 'trot' : 'walk'
    if (bx.quit) r.trotT = 1.2
    while (r.next < r.stopAt.length && r.stopAt[r.next] < bx.s1 + 1e-6) r.next++
    while (r.hopNext < r.hops.length && r.hops[r.hopNext].at < bx.s1) r.hopNext++
  }
  /**
   * (item 1786) at the box, beat by beat: to its front, a sniff at its flap, round to its corner, crouched, its rump wiggled twice, the hop in
   * over the front (its flap brushed), landed (the box squashed under it and rocked, its flaps shaken, a thud), at play (boxInside), gathered,
   * the hop out, landed, a stretch, and back onto its way. Called off on its way to it (someone close, the rain on it, a fright): back onto
   * its way at a trot
   */
  const boxOn = (r: Run, bx: BoxRun, dt: number, ft: number, cam: THREE.Camera, wall: number) => {
    if (!boxFrame()) { bx.quit = true; boxDone(r, bx); return }
    bx.t += dt
    const go = (st: BoxStage) => { bx.stage = st; bx.t = 0; bx.kicked = 0 }
    const K = CAT_BOX.kick, mid = boxToFloor(0, 0, BX.a)
    const near = people.current.some((q) => Math.hypot(q.x - mid.x, q.z - mid.y) < BOX_DUCK)
    const close = people.current.some((q) => Math.hypot(q.x - bx.x, q.z - bx.z) < RUN_NEAR)
    const sheltered = boxSheltered(mid.x, mid.y, CAT_BOX.eave), wetOut = wet.current.on && !sheltered
    const scared = !!r.fright && ft >= 0 && ft < FRIGHT.calm
    const heard = () => CAT_BOX.base?.getWorldPosition(BX.s) ?? BX.s
    const st = bx.stage
    const before = st === 'to' || st === 'sniff' || st === 'pace' || st === 'crouch' || st === 'wiggle'
    if (before && (close || wetOut || scared)) { boxBack(r, bx, true); return }
    // (he's come free to feed it before it's in: off to the door to be fed, not into the box and straight out again)
    if (before && CAT_FEED.free && !bx.free) {
      bx.free = true
      const v = boxBegVisit(r)
      if (v) { bx.beg = v; boxBack(r, bx, false); return }
    }
    if (st === 'to') { if (boxWalk(r, bx, WALK, dt)) go('sniff') }
    else if (st === 'sniff') {
      // (its nose at the front flap, facing the box)
      boxTurn(r, Math.PI + BX.yaw, 5, dt)
      if (bx.t >= BOX_S.sniff) {
        bx.walk = [new THREE.Vector2(bx.x, bx.z), boxToFloor(BOX_SPOT.pace.x, BOX_SPOT.pace.z, new THREE.Vector2()),
          boxToFloor(BOX_SPOT.from.x, BOX_SPOT.from.z, new THREE.Vector2())]
        bx.wcum = cumOf(bx.walk); bx.went = 0
        go('pace')
      }
    } else if (st === 'pace') { if (boxWalk(r, bx, WALK, dt)) go('crouch') }
    else if (st === 'crouch' || st === 'wiggle') {
      // (squared up to where it'll land, its eyes on it)
      boxTurn(r, headingOf(BOX_SPOT.from, BOX_SPOT.land) + BX.yaw, 6, dt)
      if (st === 'crouch' && bx.t >= BOX_S.crouch) go('wiggle')
      else if (st === 'wiggle' && bx.t >= BOX_S.wiggle) {
        bx.hop = boxHop(BOX_SPOT.from, BOX_SPOT.land, catFloor(bx.x, bx.z) - BX.baseY, BOX.T)
        r.yaw = headingOf(BOX_SPOT.from, BOX_SPOT.land) + BX.yaw
        go('leap')
        // (item 2010: from the first frame of it where it springs from: it was up level with the shop's floor for one)
        bx.y = boxUnder(bx.x, bx.z)
      }
    } else if (st === 'leap' || st === 'leapOut') {
      const h = bx.hop!, a = boxHopAt(h, bx.t, HOP_AT)
      boxToFloor(a.x, a.z, BX.b); bx.x = BX.b.x; bx.z = BX.b.y; bx.xb = a.x; bx.zb = a.z
      BX.v.set(a.x, a.y, a.z).applyMatrix4(BX.m); bx.y = BX.v.y
      bx.th = a.th; bx.tz = 0; bx.u = a.u
      // (over the front's rim: the front flap brushed by its hind legs as they go over it)
      if (!bx.kicked && a.u > (st === 'leap' ? 0.45 : 0.4)) { bx.kicked = 1; K.front += 0.5 * KICK.hop.flap; K.flaps += 0.5 }
      if (bx.t >= h.T) {
        const d = Math.hypot(h.b.x - h.a.x, h.b.z - h.a.z) || 1, dx = (h.b.x - h.a.x) / d, dz = (h.b.z - h.a.z) / d
        if (st === 'leap') {
          // (landed in it: the box squashed under it and rocked on the way it came, its flaps shaken; a thud)
          K.squash += KICK.land.squash; K.rockX += KICK.land.rock * dz; K.rockZ -= KICK.land.rock * dx; K.flaps += KICK.land.flaps
          boxThump(heard(), 1, wall)
          CAT_BOX.inside = true
          bx.yawb = headingOf(h.a, h.b)
          bx.lie = Math.sin(bx.yawb) >= 0 ? 1 : -1
          hint.current = catTipBox(r.v.coat)
          go('land')
        } else {
          const ck = getClock()
          CAT_BOX.last = ck.day * 1440 + ck.minute
          go('land2')
        }
      }
    } else if (st === 'land' || st === 'play' || st === 'gather') boxInside(r, bx, dt, near, sheltered, scared, cam, wall)
    // (out: a stretch, unless someone's close, it's raining on it or it's startled (back onto its way at a trot), or it's to be fed (off to the door))
    else if (st === 'land2') { if (bx.t >= BOX_S.land2) { const off = close || wetOut || scared; if (off || bx.beg) boxBack(r, bx, off); else go('stretch') } }
    else if (st === 'stretch') { const off = close || wetOut || scared; if (off || bx.t >= BOX_S.stretch) boxBack(r, bx, off) }
    else if (boxWalk(r, bx, bx.quit ? TROT : WALK, dt)) boxDone(r, bx)
  }
  /**
   * (item 1786) in the box: landed; at play, its beats one after another (catBox's planBoxBeats: settled down in it, hidden low with its ears
   * over the rim, sat up peeking out one way and the other, up on its hind legs at the front with its forepaws on the rim patting the front
   * flap, rolled over (the box rocked side to side), its tail up out of it flicking, a last look out), its while's clock held while it's
   * looking out at a poke or turning round, at half pace ducked down (anyone near, a fright); out (catBox's boxLeave) when its while's up,
   * the rain's on the box, or he's come free to feed it (it looks to the door a moment first): down off the rim first, if it's up at it, and
   * gathered to hop out. Where it is eased there in the box's frame, its heading turned on the spot (sat up where it is first, then round,
   * stepping), tipped as the box rocks under it
   */
  const boxInside = (r: Run, bx: BoxRun, dt: number, near: boolean, sheltered: boolean, scared: boolean, cam: THREE.Camera, wall: number) => {
    const K = CAT_BOX.kick, sw = CAT_BOX.sway, E = (rate: number) => 1 - Math.exp(-dt * rate)
    const go = (st: BoxStage) => { bx.stage = st; bx.t = 0; bx.kicked = 0 }
    const heard = () => CAT_BOX.base?.getWorldPosition(BX.s) ?? BX.s
    let tx = bx.xb, tz = bx.zb, th = bx.yawb, rate = 5, roll = 0, rolling = false
    if (bx.stage === 'land') {
      if (bx.t >= BOX_S.land) {
        bx.plan = BOX_DEV.plan ?? planBoxBeats(Math.random, boxStay(Math.random()))
        bx.stay = bx.plan.reduce((a, b) => a + b.secs, 0)
        BOX_DEV.plan = null
        go('play')
      }
    } else if (bx.stage === 'play') {
      // (its while's clock at half pace while it's ducked down: with the door busy (each one going up or down the steps has it duck), out no
      // later than half as long again and half a minute)
      const N = BOX_NOW
      N.t = bx.play; N.stay = bx.stay; N.wet = wet.current.on; N.sheltered = sheltered; N.near = near; N.fright = scared; N.free = CAT_FEED.free
      N.freeBefore = bx.free
      const lv0 = BOX_DEV.hold ? 'play' : boxLeave(N)
      const lv = !BOX_DEV.hold && (lv0 === 'play' || lv0 === 'duck') && bx.t > 1.5 * bx.stay + 30 ? 'out' : lv0
      bx.free = CAT_FEED.free
      // (he's come free to feed it: it sits up and looks to the door a moment (it's heard him), then out (the anticipation before it goes))
      const beg = lv === 'beg' && !bx.beg ? boxBegVisit(r) : null
      if (beg) { bx.beg = beg; bx.heard = HEARD_S; bx.duck = 0; bx.poke = 0 }
      // (a poke (the player's, at the box or at it): it sits up and looks out at who poked it, a chirp; not as it's off to be fed)
      if (CAT_BOX.poke !== bx.pokeSeen) {
        bx.pokeSeen = CAT_BOX.poke
        if (!bx.beg) { bx.poke = POKE_S; chirpSound(heard(), 1.08, wall) }
      }
      const out = lv === 'out' || (!!bx.beg && bx.heard <= 0), P = bx.perch
      if (out) bx.poke = 0
      const duck = lv === 'duck' && bx.poke <= 0 && !bx.beg
      // (down in it as it's down (its pose's too, boxPoseOf): its spot, its way round, its play; someone going by only a moment, on as it was)
      bx.duck = duckStep(bx.duck, duck, dt)
      const low = duckDown(bx.duck)
      bx.poke = Math.max(0, bx.poke - dt)
      // (its look to the door once it's sat facing out: not while it's turning to it, nor coming down off the rim)
      if (bx.beg && bx.heard > 0 && !bx.turning && P.st === 'no') bx.heard = Math.max(0, bx.heard - dt)
      if (out && P.st === 'no') { bx.duck = 0; go('gather') }
      else {
        if (bx.poke <= 0 && !bx.turning && !out && !bx.beg) bx.play += low ? dt / 2 : dt
        const b = boxBeatAt(bx.plan, Math.min(bx.play, bx.stay - 1e-6), BEAT_AT), secs = bx.plan[b.i]?.secs ?? 1, tt = b.k * secs
        bx.beat = b.beat; bx.bk = b.k; bx.bs = secs
        // (its paw beat: up on its hind legs at the front with its forepaws on the rim, once it's sat round facing out; down again before
        // anything else (a duck, its leaving): its paws never left in the air)
        perchStep(P, b.beat === 'paw' && !low && !out && !bx.beg && (P.st !== 'no' || !bx.turning), tt, secs, dt)
        const ps = P.st, lieH = bx.lie > 0 ? Math.PI / 2 : -Math.PI / 2, lie = boxLie(bx.lie)
        if (ps !== 'no') { tx = BOX_SPOT.perch.x; tz = ps === 'back' ? BOX_SPOT.sit.z : BOX_SPOT.perch.z; th = 0 }
        else if (bx.poke > 0 || bx.beg || ((b.beat === 'peek' || b.beat === 'paw' || b.beat === 'look') && !low)) { tx = BOX_SPOT.sit.x; tz = BOX_SPOT.sit.z; th = 0 }
        else if (b.beat === 'settle' && b.k < 0.5) { const e = ease01(b.k / 0.5); tx = BOX_SPOT.land.x + (lie.x - BOX_SPOT.land.x) * e; tz = BOX_SPOT.land.z + (lie.z - BOX_SPOT.land.z) * e; th = lieH }
        else { tx = lie.x; tz = lie.z; th = lieH }
        if (bx.poke > 0) {
          // (its head turned to the view, as far round as it turns)
          cam.getWorldPosition(BX.w).applyMatrix4(BX.inv)
          let a = Math.atan2(BX.w.x - bx.x, BX.w.z - bx.z) - r.yaw
          while (a > Math.PI) a -= 2 * Math.PI
          while (a < -Math.PI) a += 2 * Math.PI
          bx.look += (Math.max(-1.1, Math.min(1.1, a)) - bx.look) * E(6)
        } else if (bx.beg && bx.heard > 0) {
          // (its head turned to the door)
          let a = Math.atan2(bx.beg.stops[0].x - bx.x, street.laneZ - bx.z) - r.yaw
          while (a > Math.PI) a -= 2 * Math.PI
          while (a < -Math.PI) a += 2 * Math.PI
          bx.look += (Math.max(-1.1, Math.min(1.1, a)) - bx.look) * E(6)
        }
        // (its right paw down on the rim's fold, patting: each time it comes down the front flap's swung out from it, a pat; held while it
        // looks out at a poke, its pats not made up after)
        if (ps === 'pat' && bx.poke <= 0) {
          bx.pat = patDown(P.t)
          const n = patsBy(P.t)
          if (n > bx.pats) { bx.pats = n; K.front += KICK.paw.flap; boxPat(heard(), wall) }
        } else { bx.pat = 0; bx.pats = ps === 'pat' ? patsBy(P.t) : 0 }
        // (rolled over in it: begun once it's lain in its place and turned its way at the roll's beat (time enough left), on its own clock
        // from there; cut short by a poke or a duck (eased back over), and not begun again in that beat. The box rocked side to side as it
        // goes over and as it wriggles on its back, its claws on the cardboard)
        const R = ROLL_NOW
        R.beat = b.beat; R.duck = low; R.poke = bx.poke > 0; R.perched = ps !== 'no'; R.turning = bx.turning; R.there = bx.there
        R.over = Math.abs(bx.roll) >= 0.05; R.rolled = bx.rollOf === b.i; R.left = secs - tt
        if (bx.rollT < 0 && rollMay(R)) { bx.rollT = 0; bx.rollLen = Math.min(ROLL_MOST, secs - tt); bx.rollOf = b.i; bx.kicked = 0 }
        if (bx.rollT >= 0) {
          if (b.beat !== 'roll' || low || bx.poke > 0 || bx.turning || bx.rollT >= bx.rollLen) bx.rollT = -1
          else {
            const a = boxRollAt(bx.rollT, bx.rollLen)
            roll = bx.side * rollTurn(a.beat, a.k, a.tw, a.wl); rolling = true
            const n = a.beat === 'flop' ? 1 : a.beat === 'over' ? 2 : a.beat === 'wriggle' ? 3 + Math.floor(a.tw / 0.45) : a.beat === 'back' ? 100 : 101
            if (n > bx.kicked) {
              bx.kicked = n
              const sgn = n >= 3 && n < 100 ? (n % 2 ? 1 : -1) : bx.side
              K.rockZ += KICK.roll.rock * sgn * (n === 1 || n === 100 ? 0.7 : 0.4) * (n === 101 ? 0.5 : 1)
              K.rockX += 0.25 * KICK.roll.rock * (n % 2 ? 1 : -1)
              if (n === 1 || n === 2) boxThump(heard(), 0.35, wall)
              else if (n < 100) boxScratch(heard(), wall)
            }
            bx.rollT += dt
          }
        }
      }
    } else {
      // (gathered to hop out the way it came in: turned to it on the spot, crouched; sprung)
      tx = BOX_SPOT.gather.x; tz = BOX_SPOT.gather.z; th = headingOf(BOX_SPOT.gather, BOX_SPOT.out); rate = 9
      if (bx.t >= BOX_S.gather) {
        const out = boxToFloor(BOX_SPOT.out.x, BOX_SPOT.out.z, BX.b)
        bx.hop = boxHop({ x: bx.xb, z: bx.zb }, BOX_SPOT.out, BOX.T, catFloor(out.x, out.y) - BX.baseY)
        const d = headingOf({ x: bx.xb, z: bx.zb }, BOX_SPOT.out), dx = Math.sin(d), dz = Math.cos(d)
        bx.yawb = d; r.yaw = d + BX.yaw
        // (sprung off its floor: the box pushed back the other way, its flaps shaken)
        K.rockX -= 0.6 * KICK.land.rock * dz; K.rockZ += 0.6 * KICK.land.rock * dx; K.flaps += 0.6 * KICK.land.flaps
        boxThump(heard(), 0.45, wall)
        CAT_BOX.inside = false
        hint.current = catTipOf(r.v)
        go('leapOut')
        bx.y = boxUnder(bx.x, bx.z)
        return
      }
    }
    // (eased to where it's to be in the box's frame and turned to its heading on the spot: sat up where it is first, then round, stepping
    // (its play's clock held meanwhile); over on its side, its body kept off the walls, and back onto its belly before it turns; tipped with
    // the box as it rocks, and turned over as it rolls (a roll cut short eased back over))
    const tz0 = tz
    bx.roll = rolling ? roll : bx.roll * Math.exp(-dt * BOX_MOVE.rollBack)
    bx.rolling = rolling
    tz += bx.side * BOX_MOVE.rollShift * Math.sin(Math.abs(bx.roll))
    let d = th - bx.yawb
    while (d > Math.PI) d -= 2 * Math.PI
    while (d < -Math.PI) d += 2 * Math.PI
    if (!rolling && Math.abs(bx.roll) > 0.3) { tx = bx.xb; tz = bx.zb; d = 0 }
    const turn = Math.abs(d) > 0.3 && bx.stage === 'play'
    if (turn && !bx.turning) bx.turnHold = BOX_MOVE.turnHold
    bx.turning = turn
    if (bx.turnHold > 0) bx.turnHold -= dt
    else {
      const e = E(bx.stage === 'gather' ? 10 : 4)
      bx.xb += (tx - bx.xb) * e; bx.zb += (tz - bx.zb) * e
      bx.yawb += d * E(rate)
    }
    bx.there = Math.abs(d) < 0.15 && Math.hypot(tx - bx.xb, tz0 - bx.zb) < 0.015
    boxToFloor(bx.xb, bx.zb, BX.b); bx.x = BX.b.x; bx.z = BX.b.y
    r.yaw = bx.yawb + BX.yaw
    const rt = rockTilt(sw?.rotation.x ?? 0, sw?.rotation.z ?? 0, bx.yawb)
    bx.th = rt.th; bx.tz = rt.tz + bx.roll
  }
  // (item 1257: in development a hot update makes it again (its useMemo run again) while its visit goes on (a ref, kept, and what it's
  // called by): its new picture the whole of it, all four coats' pieces at once, till its coat's put on again, here)
  useEffect(() => { if (run.current) coatOn(fig, run.current.v.coat) }, [fig])
  // (item 1709: the cat for the puddles out front: it keeps its paws out of them (game/world/catPuddles), but one it's put through splashes)
  useEffect(() => { PUDDLE_WADERS.more.add(fig.root); return () => { PUDDLE_WADERS.more.delete(fig.root) } }, [fig])
  // (in development: one called now, and how it's going, for the probes)
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const w = window as unknown as { __cats?: unknown }
    /** (item 2010) let go of what it's at, wherever it is */
    const free = () => {
      if (!run.current) { if (!home) return null; comeOut() }
      const r = run.current!
      if (r.beg) begOver(r)
      r.pet = null; r.hop = null; r.food = null; r.stop = null; r.doing = 'walk'
      letLid()
      return r
    }
    /** put at home, off to `place` from where it is there (at the front, from before its carton) or from `from` */
    const homeTo = (place: HomePlace, o?: { from?: HomeAt; side?: 0 | 1 }) => {
      const r = free()
      if (!r) return null
      const from = o?.from ?? (inYard.current ? undefined : { x: home!.den.x, z: home!.den.mouth + 0.3, on: 'ground' as const })
      if (!inYard.current) turnOver(r, true)
      offTo(r, place, { from, side: o?.side })
      return r
    }
    w.__cats = { come: (over?: Partial<CatVisit>) => {
      if (over?.yard) return homeTo('slab')
      const r = free()
      if (!r) return null
      if (inYard.current) turnOver(r, false)
      visit(r, over?.from ?? 0, { over })
      return r
    }, home: homeTo, get tally() { return hm.current }, get map() { return home }, rum: RUM_NOW, den: CAT_DEN, dev: HOME_DEV, away: () => putAway(),
      get run() { return run.current }, get nextAt() { return nextAt.current }, set nextAt(v) { nextAt.current = v }, root: fig.root,
      street, stone, fish, plate, bones: fig.bones, get wet() { return wet.current }, get people() { return people.current }, tufts: TUFT_ROOTS,
      ground: WATER_GROUND, get lid() { return street.lid }, get inYard() { return inYard.current }, leaf, lids: DUMPSTER_LIDS, under: (x: number, z: number) => binsUnder(x, z), lie: LIE,
      body: fig.body, crown: fig.crown, groundAt: (x: number, z: number) => catGround(x, z), floorAt: (x: number, z: number) => catFloor(x, z),
      // (item 1786: one called now to play in the box (its beats as given, `from` the side it comes by), how it's going there, its pose's numbers)
      box: (o?: { plan?: BoxPlan; hold?: boolean }) => {
        BOX_DEV.plan = o?.plan ?? null; BOX_DEV.hold = !!o?.hold; CAT_BOX.last = -1e9
        return homeTo('box')?.boxAt ?? null
      }, get boxRun() { return run.current?.box ?? null }, boxPose: BOX_POSE, boxDev: BOX_DEV, feed: CAT_FEED, boxFrame: () => (boxFrame() ? BX : null) }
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
    // (item 1893: and the way out to the street, for which of his hands strokes it)
    par.localToWorld(CAT_FEED.street.set(x, 0, street.laneZ + 1)).sub(par.localToWorld(tmp.lw.set(x, 0, street.laneZ))).setY(0).normalize()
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
    r.beg = { stage: 'call', t: 0, waited: 0, nextMeow: 0.6 + Math.random() * 0.8, left: boutOf(Math.random()), meowT: 9, step: 0, stepTo, k, ph: 0, eaten: 0, licked: 0,
      pitch: 0.9 + Math.random() * 0.22, petSeen: CAT_FEED.petAt, bunt: 9, thank: 9, rolls: Math.random() < ROLL_FED, rollT: 0, wriggle: ROLL_FED_MOST,
      rubSeen: false, back0: 0, rolled: false }
    // (item 1367: whether it'll roll over for him once it's eaten (he waits for it then), and he hasn't rubbed its belly yet)
    CAT_FEED.roll = r.beg.rolls ? 'coming' : 'no'
    CAT_FEED.rubbed = false
  }
  /** (item 1204) its being fed over (fed, given up, gone off): he's free of it; (item 1225) the plate where it is (taken up by him, or left
   * there with what's left of the fish on it till he comes out for it) */
  const begOver = (r: Run) => {
    // (item 1292: the fish as it's left, drawn in no further than what's gone of it: a tug it was in let go of)
    lay.current.drawn = CAT_FEED.eaten
    CAT_FEED.call = false
    CAT_FEED.gone = true
    CAT_FEED.roll = 'no'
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

  /** (item 1376) whether a cat can stand at a point (the floor's frame): on the earth it walks on (guestbar/ground's WATER_GROUND.walkable:
   * clear of the building, the gravel bed and its curb, the basin and the pot) and out of the puddles; none known yet, the front's strip of
   * earth past the curb, and along the side strips */
  const standable = (x: number, z: number) => {
    // (item 1976: in the yard, its own ground (its puddles in the floor's frame, the yard's turned half round); at the front, not round behind the
    // house, among the bins)
    // (item 2010: and up on the flat cardboard and the low wall)
    if (street.walkable) return (street.walkable(x, z) || (!!home && homeTop(home, x, z) !== null)) && !nearWater(WATER_GROUND.water, -x, -z, CAT_HALF + WATER_KEEP)
    if (yard?.front !== undefined && z < -yard.front) return false
    const w = WATER_GROUND.walkable
    if (w) return w(x, z) && !nearWater(WATER_GROUND.water, x, z, CAT_HALF + WATER_KEEP)
    const outer = 2 * street.laneZ - street.curbZ, side = Math.min(Math.abs(x - street.sideX[0]), Math.abs(x - street.sideX[1]))
    return z <= outer && ((z >= street.curbZ && x >= street.sideX[0] - 0.2 && x <= street.sideX[1] + 0.2) || (z >= street.backZ && side < 0.2))
  }
  /** (item 1376) taken up by the press on it (its plumbing set up as it was pressed: onPointerDown): what it was doing called off (being
   * fed, up on the lids, at play, sat out of the rain), up from where its scruff is (over the nearest place it can stand, taken up where it
   * can't: off the lids, from under the eave), a short protesting mew (a low growl, taken up again so soon) */
  const takeUp = (r: Run, cam: THREE.Camera) => {
    const root = fig.root
    if (!root.parent) return
    root.updateMatrix()
    scruffNow(fig, L_S).applyMatrix4(root.matrix)
    const tired = performance.now() - lastDrop.current < LIFT_TIRED
    const next = r.doing === 'stop' ? r.next + 1 : r.next
    if (r.beg) begOver(r)
    if (r.perch) DUMPSTER_LIDS.perch = -1
    r.perch = null; r.play = null; r.stop = null; r.shelter = null; r.romp = null; r.hop = null
    CAT_FEED.sat = 0
    leaf.visible = false
    const start = dropAt(standable, { x: L_S.x, z: L_S.z }) ?? { x: L_S.x, z: L_S.z }
    const h = hand.current
    const plane = catGround(root.position.x, root.position.z) + HOLD_UP
    const l: Lift = { stage: 'up', t: 0, on: true, px: h.px, py: h.py, plane, tgtY: plane,
      want: new THREE.Vector2(start.x, start.z), held: new THREE.Vector2(start.x, start.z), at: L_S.clone(), was: L_S.clone(),
      vel: new THREE.Vector2(), acc: new THREE.Vector2(), grip: new THREE.Vector2(NaN, NaN), pitch: { a: r.pitch, v: 0 }, roll: { a: 0, v: 0 },
      yaw: r.yaw, turn: r.turnZ, drop: null,
      rel: new THREE.Vector3(), relPitch: 0, relRoll: 0, tired, back: r.dir === -1, next, s: r.s, voice: 0.92 + 0.06 * CAT_COATS.indexOf(r.v.coat) }
    r.lift = l
    fig.bones.Head.getWorldPosition(L_W)
    if (tired) growlSound(L_W, l.voice, 0.7)
    else meowSound(L_W, l.voice, 0.2, false, wallTo(cam))
  }
  /** (item 1376) let go: down onto where it's over (its feet's middle under it as it'll stand there: its scruff's that far ahead of them), or
   * the nearest place round there it can stand (catLift's dropAt), from where it's drawn; its turn to and fro kept as it's drawn */
  const letDown = (l: Lift) => {
    l.yaw += 0.18 * Math.sin(l.t * 1.1)
    const ahead = CAT_SCALE * (fig.rest.Neck.z + fig.scruff.z)
    const want = { x: l.at.x - Math.sin(l.yaw) * ahead, z: l.at.z - Math.cos(l.yaw) * ahead }
    l.drop = dropAt(standable, want) ?? dropAt(standable, { x: l.held.x, z: l.held.y }) ?? { x: l.held.x, z: l.held.y }
    l.rel.copy(fig.root.position)
    l.relPitch = l.pitch.a; l.relRoll = l.roll.a
    l.stage = 'down'; l.t = 0
  }
  /** (item 1376) down and on its way again: in the rain, off to the nearest cover; had enough (taken up again so soon), going back the way it
   * came, or its way's end under the eave: off out of the street (by the nearer side, the way it came, or the way it was going); else back onto
   * its own way where it's nearest (catLift's rejoin), its stops still ahead kept, slowly at first */
  const resume = (r: Run, l: Lift) => {
    const at = l.drop!
    r.lift = null
    r.yaw = l.yaw; r.pitch = 0; r.turnZ = 0; r.stop = null; r.perch = null; r.play = null; r.off = 0; r.t = 0; r.bolt = 9; r.lookAt = null
    lastDrop.current = performance.now()
    // (item 2010: put down at home, on to the next thing from there; had enough of it, into its carton)
    if (inYard.current) {
      const from: HomeAt = { ...at, on: homeOn(home!, at.x, at.z), face: Math.sin(r.yaw) >= 0 ? 1 : -1 }
      if (l.tired && placeOk(r, 'den')) offTo(r, 'den', { from, dash: true })
      else nextThing(r, { from, dash: l.tired })
      return
    }
    if (wet.current.on) {
      const c = rainCover(street, at, r.yaw, toBoard())
      setWay(r, c.pts, false, !c.under, [], c.hops, c.pivots)
      r.hurry = true; r.doing = 'trot'; r.trotT = 0; r.pace = 1
      r.shelter = c.under ? shelterOf(c) : null
    } else if (l.tired || l.back || !r.leaves || r.hops.length) {
      // (item 1615: taken up on its way out from the dry spot on the steps: off out of the street the way it was going, not back onto that)
      const side: 0 | 1 = l.tired ? (Math.abs(at.x - street.sideX[0]) <= Math.abs(at.x - street.sideX[1]) ? 0 : 1) : l.back ? r.v.from : r.v.to
      const w = wayOff(street, at, side, r.yaw)
      setWay(r, w.pts, false, true, [], w.hops, w.pivots)
      r.hurry = false; r.shelter = null; r.doing = l.tired ? 'trot' : 'walk'; r.trotT = l.tired ? 1.6 : 0; r.pace = l.tired ? 1 : OUT_PACE
    } else {
      const w = rejoin(r.pts.map((q) => ({ x: q.x, z: q.y })), l.s, r.stopAt, l.next, at, standable)
      r.v = { ...r.v, stops: r.v.stops.slice(w.first) }
      setWay(r, w.pts, false, r.leaves, w.stopAt)
      r.hurry = false; r.shelter = null; r.doing = 'walk'; r.pace = OUT_PACE
    }
    hint.current = catTipOf({ ...r.v, beg: false })
  }
  /**
   * (item 1376) taken up by its scruff in the player's hand (game/world/catLift): up off the ground to the hand's height, carried after the
   * pointer over the earth it walks on (stopped at its edge and slid along it: holdAt), hanging from the hand and swinging as the hand
   * speeds up and slows (a pendulum from its scruff: swingStep), turned slowly about it three-quarters on to whoever has it, its head round
   * at them, its legs drawn up, a wriggle now and then; let go, let down onto where it was let go over (or the nearest place it can stand:
   * dropAt), its front brought down level as it comes down onto its feet, its weight taken, a shake, a lick at its shoulder, and on its way
   * (resume). The hand's own time (`dtH`) while it's in the hand, its own (`dt`, the game's) once it's down
   */
  const liftOn = (r: Run, l: Lift, dtH: number, dt: number, cam: THREE.Camera, canvas: HTMLElement) => {
    const root = fig.root, par = root.parent!, p = want.current, cur = pose.current, h = hand.current
    const inHand = l.stage === 'up' || l.stage === 'hold'
    l.t += inHand || l.stage === 'down' ? dtH : dt
    par.updateWorldMatrix(true, false)
    L_INV.copy(par.matrixWorld).invert()
    cam.getWorldPosition(L_EYE).applyMatrix4(L_INV)
    let yaw = l.yaw
    if (inHand) {
      // (the hand at the pointer (pressed on it lower down: its scruff where it was taken up, seen at the hand's height, brought under the
      // pointer over GRIP_S, smoothly: no jolt as it's taken up); where it's held, the first of (game/world/catLift): there at the hand's
      // height, if it can be held there; on along the pointer's ray, its scruff at a height it can hang at over ground it can be held
      // over, the nearest such to where it's held (onRay: the street seen low, the hand's height under the pointer far out over the
      // road; 313 px between the pointer and its scruff before, the pointer on its body); kept as far off as it's held at the lowest it
      // can hang, the pointer under that (besideRay: pressed on its body near the ground); the nearest to the pointer on the screen at the
      // hand's height (nearestSeen: along the edge after the pointer). Carried on to it over the ground (holdAt: stopped at the edge of
      // the earth and slid along it, never across what it can't be held over))
      l.on = h.on; l.px = h.px; l.py = h.py
      const V = LIFT_VIEW, rect = canvas.getBoundingClientRect()
      V.cam = cam; V.rect = rect; V.inv.copy(L_INV); V.plane = l.plane
      if (Number.isNaN(l.grip.x)) {
        L_W.set(l.held.x, l.plane, l.held.y).applyMatrix4(par.matrixWorld).project(cam)
        l.grip.set(rect.left + ((L_W.x + 1) / 2) * rect.width - h.px, rect.top + ((1 - L_W.y) / 2) * rect.height - h.py)
      }
      const g = 1 - ease01(l.t / GRIP_S)
      L_AIM[0] = h.px + l.grip.x * g; L_AIM[1] = h.py + l.grip.y * g
      L_FROM.x = l.held.x; L_FROM.z = l.held.y
      let ty = NaN
      if (unseenAt(L_AIM[0], L_AIM[1], L_TO) && roomAt(standable, L_TO)) ty = l.plane
      else if (pointRay(L_AIM[0], L_AIM[1])) {
        const o = U_RAY.ray.origin, d = U_RAY.ray.direction
        L_RAY.ox = o.x; L_RAY.oy = o.y; L_RAY.oz = o.z; L_RAY.dx = d.x; L_RAY.dy = d.y; L_RAY.dz = d.z
        if (onRay(standable, catGround, L_RAY, L_FROM, L_HP) || besideRay(standable, catGround, L_RAY, L_FROM, L_HP)) {
          L_TO.x = L_HP.x; L_TO.z = L_HP.z; ty = L_HP.y
        }
      }
      if (Number.isNaN(ty) && nearestSeen(standable, L_AIM, unseenAt, L_TO)) ty = l.plane
      if (!Number.isNaN(ty)) {
        l.want.set(L_TO.x, L_TO.z)
        holdAt(standable, L_FROM, L_TO, LIFT_ROOM, L_GO)
        l.held.set(L_GO.x, L_GO.z)
        // (stopped short of it at an edge: no lower over where it is than it can hang there)
        l.tgtY = Math.max(ty, catGround(L_GO.x, L_GO.z) + HOLD_LOW)
      }
      V.cam = null; V.rect = null
      // (its scruff after it, quickly (it's in the hand), up to the hand's height as it's taken up)
      l.was.copy(l.at)
      const k = 1 - Math.exp(-dtH * 22), ky = 1 - Math.exp(-dtH * (l.stage === 'up' ? 14 : 22))
      l.at.x += (l.held.x - l.at.x) * k; l.at.z += (l.held.y - l.at.z) * k; l.at.y += (l.tgtY - l.at.y) * ky
      // (the closed hand drawn holding it: the foot of the fist over its scruff, as high as its crown where that's higher, the loose skin of
      // its neck held from above (on the scruff itself, seen from in front, its head's before it and the fist sat on its mouth))
      if (l.on) {
        L_W.set(l.at.x, l.at.y, l.at.z).applyMatrix4(par.matrixWorld)
        fig.bones.Head.localToWorld(L_C.copy(fig.crown))
        if (L_C.y > L_W.y) L_W.y = L_C.y
        L_W.project(cam)
        handAt(rect.left + ((L_W.x + 1) / 2) * rect.width, rect.top + ((1 - L_W.y) / 2) * rect.height)
      }
      // (the hand's speed and its acceleration, eased: the pointer's steps are a frame's)
      const inv = 1 / Math.max(dtH, 1e-3), vx = (l.at.x - l.was.x) * inv, vz = (l.at.z - l.was.z) * inv, ka = 1 - Math.exp(-dtH * 18)
      l.acc.x += ((vx - l.vel.x) * inv - l.acc.x) * ka; l.acc.y += ((vz - l.vel.y) * inv - l.acc.y) * ka
      l.vel.set(vx, vz)
      // (turned slowly about the hand, three-quarters on to whoever has it, a little to and fro on top of that)
      l.yaw += wrapPi(Math.atan2(L_EYE.x - l.at.x, L_EYE.z - l.at.z) - TURN_OFF - l.yaw) * (1 - Math.exp(-dtH * 1.4))
      yaw = l.yaw + 0.18 * Math.sin(l.t * 1.1)
      // (its swing: hanging back from the hand speeding on ahead of it, out to its side from the hand going the other way)
      const fx = Math.sin(yaw), fz = Math.cos(yaw)
      swingStep(l.pitch, l.acc.x * fx + l.acc.y * fz, dtH, HANG_PITCH, undefined, 1 - (1 - SWING_Z) * ease01((l.t - UP_S) / UP_EASE))
      swingStep(l.roll, l.acc.x * fz - l.acc.y * fx, dtH, 0)
      l.turn *= Math.exp(-dtH * 12)
      // (its time kept on from its taking up: its turn to and fro, its tail's sway, no jump)
      if (l.stage === 'up' && l.t >= UP_S) l.stage = 'hold'
      if (!h.on) { letDown(l); yaw = l.yaw }
    }
    if (l.stage === 'up' || l.stage === 'hold') {
      // (hanging from its scruff under the hand: none of it in the ground)
      const look = Math.max(-1.1, Math.min(1.1, wrapPi(Math.atan2(L_EYE.x - l.at.x, L_EYE.z - l.at.z) - yaw)))
      const kick = l.stage === 'up' ? 1 : Math.max(Math.max(0, 1 - (l.t - UP_S) / 0.6), wriggleAt(l.t - UP_S))
      scruffed(p, l.t, kick, Math.max(-0.35, Math.min(0.35, -0.06 * l.pitch.v)), look, l.pitch.a)
      easePose(cur, p, dtH, 14)
      posed(fig, cur)
      turnAs(root.quaternion, yaw, l.roll.a, l.pitch.a, l.turn)
      scruffNow(fig, L_S).applyQuaternion(root.quaternion).multiplyScalar(CAT_SCALE)
      root.position.copy(l.at).sub(L_S)
      const low = root.position.y + CAT_SCALE * lowestTurned(fig, root.quaternion)
      const g = Math.max(catFloor(root.position.x, root.position.z), catFloor(l.at.x, l.at.z)) + 0.01
      if (low < g) root.position.y += g - low
    } else if (l.stage === 'down') {
      // (let down: its front brought down level, its swing out of it, onto its feet where it's to stand)
      const u = Math.min(1, l.t / DOWN_S), e = ease01(u), d = l.drop!
      stand(p, 0, l.t)
      p.fl1 = p.fr1 = -0.1; p.bl1 = p.br1 = -0.15
      easePose(cur, p, dtH, 12)
      posed(fig, cur)
      turnAs(root.quaternion, yaw, l.relRoll * (1 - e), l.relPitch * (1 - e), 0)
      const x = l.rel.x + (d.x - l.rel.x) * e, z = l.rel.z + (d.z - l.rel.z) * e
      const stood = catFloor(x, z) - CAT_SCALE * lowestTurned(fig, root.quaternion)
      root.position.set(x, Math.max(stood, l.rel.y + (stood - l.rel.y) * e), z)
      if (u >= 1) { l.stage = 'land'; l.t = 0 }
    } else {
      // (down: its weight taken, a shake, a lick at its shoulder (had enough, or wet: not), and on its way)
      const d = l.drop!
      if (l.stage === 'land') { landPose(p, Math.min(1, l.t / LAND_S), r.t); if (l.t >= LAND_S) { l.stage = 'shake'; l.t = 0 } }
      else if (l.stage === 'shake') {
        stand(p, 0, r.t)
        p.t1x = 1.25; p.t2x = 0.15; p.t3x = -0.25
        if (l.t >= SHAKE_S) { if (l.tired || wet.current.on) resume(r, l); else { l.stage = 'lick'; l.t = 0 } }
      } else {
        groom(p, r.t)
        if (l.t >= LICK_S) resume(r, l)
      }
      easePose(cur, p, dt, l.stage === 'land' ? 16 : 6)
      if (l.stage === 'shake') {
        const sp = Object.assign(shown.current, cur)
        shakeOver(sp, Math.min(1, l.t / SHAKE_S), l.t)
        posed(fig, sp)
      } else posed(fig, cur)
      root.quaternion.setFromAxisAngle(AX_Y, yaw)
      root.position.set(d.x, catFloor(d.x, d.z), d.z)
    }
    // (its shadow flat on the ground under it (under its scruff, as it hangs), smaller the higher it is; shown whole; no leaf)
    const cx = inHand && l.stage !== 'down' ? l.at.x : root.position.x, cz = inHand && l.stage !== 'down' ? l.at.z : root.position.z
    const gy = catFloor(cx, cz), lowW = root.position.y + CAT_SCALE * lowestTurned(fig, root.quaternion)
    const bl = fig.blob
    L_Q.copy(root.quaternion).invert()
    bl.quaternion.copy(L_Q)
    bl.position.set((cx - root.position.x) / CAT_SCALE, (gy - root.position.y) / CAT_SCALE, (cz - root.position.z) / CAT_SCALE).applyQuaternion(L_Q)
    bl.scale.setScalar(1 / (1 + 5 * Math.max(0, lowW - gy)))
    leaf.visible = false
    CAT_FEED.sat = 0
  }
  /** where the people about are (every few frames): their boxes' middles, in the floor's frame as it's drawn in; a truck coming in as many people stood along it (item 1977) */
  const lookRound = (r: Run | null, dt0: number) => {
    looked.current -= dt0
    if (looked.current > 0) return
    looked.current = 0.12
    tmp.inv.copy(fig.root.parent!.matrixWorld).invert()
    people.current.length = 0
    // (item 1204: not the owner out to feed it: it waits for him, and he comes right up to it)
    // (item 1680: nor the owner come out to stroke it)
    const him = r?.beg && CAT_FEED.coming ? tmp.boss.copy(CAT_FEED.boss).applyMatrix4(tmp.inv) : r?.pet ? tmp.boss.copy(CAT_PET.boss).applyMatrix4(tmp.inv) : null
    for (const b of FIGURE_BOXES) {
      if (!b.userData.on) continue
      b.getWorldPosition(tmp.v).applyMatrix4(tmp.inv)
      if (him && Math.hypot(tmp.v.x - him.x, tmp.v.z - him.z) < 0.35) continue
      people.current.push({ x: tmp.v.x, z: tmp.v.z })
    }
    const k = inYard.current ? -1 : 1
    alongVan((x, z) => people.current.push({ x: k * x, z: k * z }))
  }
  useFrame((three, dt0) => {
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
      // (item 2010: what it has in its mouth, out of the food drum: put there as it's posed)
      if (show || !run.current || run.current.food === null) fish.visible = show
    }
    // (item 1281: raining, for a cat: on once it's as hard as the customers have their umbrellas up, off only once it's eased well off; how
    // long it hasn't been)
    const wt = wet.current
    wt.on = catWet(RAIN_NOW.k, wt.on)
    wt.dry = wt.on ? 0 : wt.dry + dt
    // (item 1376: the pointer over it: lit, and the open hand, while it can be taken up (not in a leap, nor with the owner out to it); pressed
    // on and held, kept lit till it's let go. A press on it with its visit over: let go of)
    if (!took.current && (!GRABBING.on || !run.current?.lift)) {
      // (walked out from under the pointer held still (it's looked under again only as the pointer moves): its glow, the hand and its tag
      // down till it's back under it)
      const under = pointed.current && underPointer(three.camera, three.pointer)
      const on = under && canLift(run.current)
      if (on !== shownGrab.current) grab(on)
      if (pointed.current && !GRABBING.on && under !== tagUp.current) {
        tagUp.current = under
        if (under) {
          aimTip({ eventObject: fig.hit, camera: three.camera, nativeEvent: { target: overEl.current } as unknown as Event })
          setTip({ title: CAT_TIP_TITLE, hint: hint.current + (canLift(run.current) ? LIFT_HINT : '') })
        } else setTip(null)
      }
    }
    if (took.current && !run.current) { took.current = false; hand.current.off?.() }
    const root = fig.root, h = hm.current
    if (!root.parent || !yard || !home) return
    h.t += dt
    if (!run.current) {
      CAT_PET.ok = CAT_PET.guestOk = false
      if (CAT_PET.coming) CAT_PET.gone = true
      // (item 2010: shut in its carton, at home; as the shop's loaded, there already once the cardboard's in (or it isn't coming))
      if (nextAt.current === null) {
        loaded.current += dt0
        if (!CAT_DEN.mouth && loaded.current < 6) return
        nextAt.current = now
        settle()
      } else {
        if (!CATS_OUT.fight) tallyOn(h.tally, true, dt)
        // (the clock set back: not in there a day)
        if (nextAt.current > now + 60) nextAt.current = now + DEN_REST[1]
        // (item 1208: not while two are fighting out there or to come out of there for it, nor for a while after)
        if (now < nextAt.current || CATS_OUT.fight || CATS_OUT.wanted || now < CATS_OUT.quiet) return
        lookRound(null, dt0)
        if (crowded(home.den.x, home.den.mouth, 0.7)) return
        comeOut()
      }
    }
    const r = run.current!
    // (item 2010: how much of its time it's in the yard: catHome's tally; asleep there, no odds to the rat)
    tallyOn(h.tally, inYard.current && inTheYard(yard, root.position.z), dt)
    CATS_OUT.visit = true
    CATS_OUT.yard = inYard.current && !(r.stop?.kind === 'nap' && r.sleep > 0.5)
    r.t += dt
    r.bolt += dt
    r.gkT += dt
    // (item 1720: a near clap of thunder: it jumps at it a moment after, whatever it's doing (taken up, being fed, stroked: its ears, eyes and
    // fur, there); a while after, over)
    const nowMs = performance.now()
    if (THUNDER_JOLT.n !== joltSeen.current) {
      joltSeen.current = THUNDER_JOLT.n
      if (nowMs < THUNDER_JOLT.at + 500) r.fright = { at: THUNDER_JOLT.at + 60 + Math.random() * 120, ran: false }
    }
    const ft = r.fright ? (nowMs - r.fright.at) / 1000 : -1
    if (r.fright && ft > FRIGHT.calm + 2) r.fright = null
    const fr = frightAt(ft, fright.current)
    // (item 1974: lain under the menu board, its ears flicked at the drops)
    faceOn(fig, r.doing === 'shelter' && r.shelter?.board && r.shelter.stage === 'sit' ? Math.max(fr.ears, boardEars(r.t)) : fr.ears, Math.max(fr.blink, r.squint, r.sleep))
    r.went = 0
    // (item 1376: taken up in the player's hand: that, and nothing else, till it's down and on its way again (let go before the frame came,
    // not taken up))
    if (took.current && !r.lift) { took.current = false; if (hand.current.on) takeUp(r, three.camera) }
    if (r.lift) {
      // (item 1680: taken up while he was coming to stroke it: he goes on with his round)
      CAT_PET.ok = CAT_PET.guestOk = false
      if (r.pet) { r.pet = null; CAT_PET.gone = true }
      liftOn(r, r.lift, Math.min(dt0, 0.05), dt, three.camera, three.gl.domElement); return
    }
    // (where the people about are)
    lookRound(r, dt0)
    // (item 1367: up on the dumpster's lids, or in the air to or from them: through that first, minding no one and nothing else (off the lids
    // at once: perchOn); item 1615: so too a hop up or down the steps, gathered to it and landed)
    // (item 1786: so too off its way at the box, through all of it (boxOn: called off on its way there; in it, down out of sight))
    const aloft = (r.doing === 'stop' && !!r.perch && r.perch.stage !== 'eye' && r.perch.stage !== 'gather') || !!r.hop || !!r.box
    // (item 1281: caught out in the rain: off at its trot to the nearest cover; not while it's being fed (through that first, once begun))
    // (item 1680: nor while he's come out to stroke it: it waits for that)
    if (wt.on && !aloft && !r.hurry && !r.shelter && !(r.beg && r.beg.stage !== 'call') && !r.pet) takeCover(r)
    // (item 1974: the steps wanted by one waiting out there in the rain: left to them)
    if (EAVE_STEPS.n > 0 && !aloft && !r.pet && r.shelter && !r.shelter.board && street.boards?.length) giveSteps(r)
    // (item 1720: frightened, a moment after the crack: off at its dash to the nearest cover (the eave, or round a corner and away); up on the
    // dumpster, off it first; already on its way there or under the eave, a dash on / pressed low there; being fed or stroked, it stays by him
    // (off once he's done, if it's still frightened)
    if (r.fright && !r.fright.ran && frightRuns(ft)) {
      if (aloft) { if (r.perch) r.perch.shoo = true }
      // (item 2010: at home: into its carton, or pressed low where it lies in the dry)
      else if (r.home) { r.fright.ran = true; frightHome(r) }
      else if (r.shelter || r.hurry) { r.fright.ran = true; if (r.doing === 'trot') r.trotT = 2.0 }
      else if (!r.pet && !(r.beg && r.beg.stage !== 'call')) { r.fright.ran = true; takeCover(r); r.trotT = 2.0; r.bolt = 0; r.perch = null; r.play = null }
    }
    pointAt(r, r.s, tmp.a, tmp.d)
    // (item 2010: in at the big carton's mouth, or out of it: low under its lid)
    const ducks = !!r.home && Math.abs(tmp.a.x - home.den.x) < 0.1 && tmp.a.y < home.den.mouth + DEN_DUCK
    const heading = { x: tmp.d.x * r.dir, z: tmp.d.y * r.dir }
    // (item 1680: the owner come out to stroke it, this visit: it stops where it is, turned to where he'll crouch, and waits for him, minding no
    // one else; he's done, or not there in PET_WAIT_MOST (called back in), on its way again)
    // (item 1786: not while it's at the box: one coming to it goes back)
    if (r.box && CAT_PET.coming && CAT_PET.visit === CAT_FEED.visits) CAT_PET.gone = true
    if (!r.pet && !r.box && CAT_PET.coming && !CAT_PET.gone && CAT_PET.visit === CAT_FEED.visits && root.parent) {
      root.parent.updateWorldMatrix(true, false)
      const sx = root.parent.worldToLocal(tmp.v.copy(CAT_PET.stand)).x
      r.pet = { t: 0, k: sx >= tmp.a.x ? 1 : -1, bunt: 9, seen: CAT_PET.petAt, pitch: 0.9 + Math.random() * 0.22 }
      if (r.doing === 'trot' || r.doing === 'wait') r.doing = 'walk'
    }
    if (r.pet) {
      r.pet.t += dt
      r.pet.bunt += dt
      if (!CAT_PET.coming || CAT_PET.gone) r.pet = null
      else if (r.pet.t > PET_WAIT_MOST + petLen()) { r.pet = null; CAT_PET.gone = true }
    }
    // (item 1281: sat out of the rain under the eave, it lets them come nearer before it runs out into it; item 1615: and up on the way in's
    // step, on its way to its spot there or out from it, the customers going in and out down the middle of it)
    const upOn = !!street.steps && stepTop(street.steps, tmp.a.x, tmp.a.y) > -Infinity
    const yieldTo0 = aloft ? 'go' : catYield({ x: tmp.a.x, z: tmp.a.y }, heading, people.current,
      r.home && r.doing === 'stop' ? HOME_NEAR[r.home.place] : r.doing === 'shelter' || upOn ? SHELTER_NEAR : undefined)
    // (item 1204: up to him and at the fish, it minds no one else)
    const yieldTo = (r.beg && r.beg.stage !== 'call') || r.pet ? 'go' : yieldTo0
    // (someone close: off with a dash, on its way, or back the way it came if they're ahead of it (or level with it, crossing the strip);
    // trotting, someone close again turns it again (a second at least between))
    // (item 1281: in the rain, under the eave, or on a way made again from where it was (no way back off the street from there): off the
    // other way from them, round that corner)
    if (yieldTo === 'run' && (r.hurry || r.shelter || !r.whole)) {
      // (item 2010: at home, off from them there)
      if (r.bolt > 1.0) (r.home ? fleeHome : boltFrom)(r, people.current.reduce((b, p) => (Math.hypot(p.x - tmp.a.x, p.z - tmp.a.y) < Math.hypot(b.x - tmp.a.x, b.z - tmp.a.y) ? p : b)))
    } else if (yieldTo === 'run' && (r.doing !== 'trot' || r.trotT < 1.0)) {
      const near = people.current.reduce((b, p) => (Math.hypot(p.x - tmp.a.x, p.z - tmp.a.y) < Math.hypot(b.x - tmp.a.x, b.z - tmp.a.y) ? p : b))
      if ((near.x - tmp.a.x) * heading.x + (near.z - tmp.a.y) * heading.z > -0.05) r.dir = r.dir === 1 ? -1 : 1
      if (r.doing === 'stop') r.next++
      if (r.beg) begOver(r)
      r.doing = 'trot'; r.trotT = 2.0; r.stop = null; r.perch = null; r.play = null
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
        // (item 2010: at home, something else instead)
        if (r.waited > WAIT_MOST && r.home) nextThing(r)
        else if (r.waited > WAIT_MOST && !r.whole) {
          const w = wayOff(street, whereNow(r), heading.x > 0 ? 0 : 1, r.yaw)
          setWay(r, w.pts, false, true, [], w.hops, w.pivots); r.doing = 'walk'
        }
        else if (r.waited > WAIT_MOST) { r.dir = r.dir === 1 ? -1 : 1; r.doing = 'walk' }
      } else if (r.doing === 'wait') r.doing = 'walk'
    }
    if (r.doing === 'stop' && r.beg) {
      // (item 1204: called to be fed: calling till he's near, up to meet him, stepped up to the fish once it's down, eating, licking itself;
      // done, or given up, on its way (from where it's stepped to))
      const b = r.beg
      b.t += dt
      b.meowT += dt
      const wall = wallTo(three.camera)
      const near = CAT_FEED.coming && CAT_FEED.boss.distanceTo(CAT_FEED.at) < MEET_W
      if (b.stage === 'call' || b.stage === 'greet') b.waited += dt
      if (b.stage === 'step') { const was = b.step; b.step = Math.min(b.stepTo, b.step + STEP_V * dt); b.ph = (b.ph + (b.step - was) / STRIDE) % 1 }
      // (item 1292: held while it pushes its head up into his hand)
      if (b.stage === 'eat' && !(b.bunt >= 0 && b.bunt < BUNT_S)) b.eaten = Math.min(1, b.eaten + dt / EAT_S)
      if (b.stage === 'lick') b.licked += dt
      // (item 1367: rolled over for him once it's eaten: stepped back off the plate a little as it lies down, over onto its back, its belly
      // up for him (CAT_FEED.roll) and lain so till he's rubbed it (CAT_FEED.rubbed: then a little longer), it's lain there long enough
      // (ROLL_FED_MOST) or he's gone in; back over, up and a shake)
      if (b.stage === 'roll') {
        b.rollT += dt
        const tw = b.rollT - ROLL_IN
        if (!b.rubSeen && tw > 0 && (CAT_FEED.rubbed || !CAT_FEED.coming)) { b.rubSeen = true; b.wriggle = Math.max(0.8, tw + 0.6) }
        const beat = rollAt(b.rollT, b.wriggle).beat
        if (beat === 'down') b.step = Math.max(0, b.back0 - ROLL_STEP * ease01(b.rollT / ROLL_BEATS.down))
        CAT_FEED.roll = beat === 'down' || beat === 'flop' || beat === 'over' ? 'coming' : beat === 'wriggle' ? 'belly' : 'no'
        b.rolled = b.rollT >= rollLen(b.wriggle)
      }
      // (items 1226, 1306, the owner's 「貓也回應」「冒愛心」: stroked as he says his fond word, it pushes its head up into his hand and rubs it,
      // a little chirp, its hearts up; fed, it looks up at him and meows its thanks, its hearts up again)
      b.bunt += dt; b.thank += dt
      if (CAT_FEED.petAt !== b.petSeen) {
        b.petSeen = CAT_FEED.petAt
        if (b.stage === 'step' || b.stage === 'eat') {
          // (item 1292: a tug it's in finished first, its head up into his hand after it)
          const u = biteU(b.eaten, MAX_BITES), tug = b.stage === 'eat' && u > BITE_REACH && u < BITE_REACH + BITE_TUG
          b.bunt = tug ? -(1 - tugOf(u)) * BITE_TUG * (EAT_S / MAX_BITES) : 0
          chirpSound(CAT_FEED.head, b.pitch, wall); setLove((v) => v + 1)
        } else if (b.stage === 'roll') { chirpSound(CAT_FEED.head, b.pitch, wall); setLove((v) => v + 1) }
      }
      const next = begNext(b.stage, { waited: b.waited, near, coming: CAT_FEED.coming, down: CAT_FEED.down, stepped: b.step >= b.stepTo - 1e-4 && b.t > 0.35,
        eaten: b.eaten, licked: b.licked, rolls: b.rolls && CAT_FEED.coming, rolled: b.rolled, free: CAT_FEED.free })
      if (next !== b.stage) {
        if (next === 'greet') { chirpSound(CAT_FEED.at, b.pitch, wall); b.nextMeow = 1.2 + Math.random() * 0.6 }
        if (next === 'eat') { b.eaten = 0 }
        // (item 1851: over with its belly to the street, where it's seen from)
        if (next === 'roll') { b.rollT = 0; b.back0 = b.step; b.wriggle = ROLL_FED_MOST; b.rubSeen = false; b.rolled = false; r.rollSide = Math.sin(r.yaw) > 0 ? -1 : 1 }
        if (next === 'lick') CAT_FEED.roll = 'no'
        if (next === 'lick' && CAT_FEED.coming) { b.thank = 0; meowSound(CAT_FEED.head, b.pitch, 0.35, false, wall); setLove((v) => v + 1) }
        b.stage = next; b.t = 0
      }
      // (item 1292: a bite at a time: the fish drawn after its mouth through its tug, the bite gone into its mouth as it comes, torn off)
      const gone = biteShown(b.eaten, MAX_BITES)
      CAT_FEED.eaten = gone
      ly.drawn = Math.max(gone, biteDrawn(b.eaten, MAX_BITES))
      biteFish(fishGltf.scene, gone)
      // (sat calling: two or three meows a few seconds apart, then quiet a while looking at the door (item 1465: it was one every 2.6 to 4.8 s
      // for as long as it waited); quicker, eager, once it sees him coming out (catFeed's meowGap))
      if (b.stage === 'call' || b.stage === 'greet') {
        b.nextMeow -= dt
        if (b.nextMeow <= 0) {
          const seen = CAT_FEED.coming && CAT_FEED.boss.distanceTo(CAT_FEED.at) < SEEN_W
          if (b.left <= 0) b.left = boutOf(Math.random())
          meowSound(CAT_FEED.head, b.pitch, Math.random(), seen, wall)
          b.meowT = 0
          b.left--
          b.nextMeow = meowGap(seen, Math.random(), b.left)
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
    } else if (r.doing === 'stop' && r.box) {
      // (item 1786: at play in the cardboard box by the steps, and to it and back)
      boxOn(r, r.box, dt, ft, three.camera, wallTo(three.camera))
    } else if (r.doing === 'stop' && r.perch) {
      // (item 1367: up onto the dumpster's lids, a while up there, and down again)
      perchOn(r, r.perch, dt)
    } else if (r.doing === 'stop') {
      // (item 1367: playing with a leaf: on along its way as its play has it)
      if (r.play) { const go = playAt(r.t).go; r.s = r.play.s0 + go; r.ph = (r.ph + (go - r.play.went) / CREEP_STRIDE) % 1; r.play.went = go }
      // (item 2010: at home: what it does there, and on to the next thing)
      if (r.home) { if (!homeStop(r, dt, wallTo(three.camera))) return }
      else if (r.t >= (r.stop?.secs ?? 0)) { r.doing = 'walk'; r.stop = null; r.next++; r.play = null }
    } else if (r.doing === 'shelter' && r.shelter) {
      // (item 1281: under the eave: turned to sit along the steps (stepping round), the wet shaken off, sat watching it come down; a while
      // after it's stopped, up and a look round, and out slowly on the way it's facing; had enough of it and it's still coming down, on through
      // it at its trot)
      const sh = r.shelter
      sh.t += dt
      if (sh.stage === 'turn') r.ph = (r.ph + dt * 1.6) % 1
      const next = shelterNext(sh.stage, { t: sh.t, there: true, wet: wt.on, dryFor: wt.dry, most: sh.most, calm: r.fright ? frightCalmIn(ft) : 0 })
      if (next === 'out' || next === 'leave') {
        const w = wayFromShelter(street, sh.face, whereNow(r), r.yaw)
        setWay(r, w.pts, false, true, [], w.hops, w.pivots)
        r.shelter = null; r.hurry = next === 'leave'; r.doing = r.hurry ? 'trot' : 'walk'; r.pace = r.hurry ? 1 : OUT_PACE
        hint.current = catTipHint(r.v.coat)
      } else if (next !== sh.stage) { sh.stage = next; sh.t = 0 }
    }
    // (on along its way, at its pace; at a stop (going its first way), stopped there)
    if (!r.pet && (r.doing === 'walk' || r.doing === 'trot') && Math.abs(r.off) > 1e-5) {
      // (item 1204: stepped off its way up to the fish, turning back: back onto its way first, at its pace)
      const v = r.doing === 'trot' ? TROT : WALK, back = Math.min(Math.abs(r.off), v * dt)
      r.off -= Math.sign(r.off) * back
      r.went = back
      r.ph = (r.ph + back / (r.doing === 'trot' ? TROT_STRIDE : STRIDE * MANNER[r.v.coat].stride)) % 1
    } else if ((r.doing === 'walk' || r.doing === 'trot') && r.hop) {
      // (item 1615: a hop up or down a step on its way: gathered, a look down first going down (not hurrying), sprung, in the air along its
      // way on its leap's arc, landed, its front levelled as its legs take its weight; on along its way after)
      const hp = r.hop
      hp.t += dt
      if (hp.stage === 'gather') {
        const k = Math.min(1, hp.t / hp.g)
        hp.th = hp.h.y1 > hp.h.y0 ? 0.5 * UP_REAR * ease01((k - 0.55) / 0.45) : -0.12 * ease01(k / 0.5)
        if (hp.t >= hp.g) { hp.stage = 'air'; hp.t = 0; hp.yaw0 = r.yaw }
      } else if (hp.stage === 'air') {
        const a = hopAt(hp.leap, hp.t)
        r.s = a.s; hp.y = a.y; hp.th = a.th; hp.u = a.u
        if (hp.t >= hp.leap.T) { r.s = hp.h.to; hp.stage = 'land'; hp.t = 0; hp.th0 = hp.th; hp.u = 1 }
      } else {
        hp.th = hp.th0 * (1 - ease01(hp.t / HOP_LAND))
        // (on from just past where it landed: headed along its way on from there, as it was landing. Left right on it, its way's heading
        // there was its leap's (pointAt: the stretch to it), and for a frame it was turned back toward that: up onto the step, toward the door,
        // its head in the doorway and its chin in the genkan's riser (tests/e2e/_steps1615a.mjs: 4.2 cm past the door's line, 2.5 cm in))
        if (hp.t >= HOP_LAND) { r.hop = null; r.hopNext++; r.s = Math.min(r.total, hp.h.to + 1e-4) }
      }
    } else if (!r.pet && (r.doing === 'walk' || r.doing === 'trot')) {
      // (item 1281: hurrying through the rain at its own trot; coming out from under the eave slowly, back up to its walk's pace)
      const trot = r.doing === 'trot'
      const dash = TROT + (DASH - TROT) * Math.min(1, Math.max(0, (r.trotT - (2.0 - DASH_S)) / 0.25))
      // (item 1367: now and then a stretch at a run, going on along its way with no one about: up from its walk through a trot to its gallop
      // and back down (catPlay's rompPace))
      // (item 2010: and at a jog along the house's long sides)
      const rush = !trot && r.dir === 1 && !r.hurry && yieldTo === 'go' ? Math.max(rompPace(r.romp, r.s), JOG.pace * jogAt(r.jogs, r.s)) : 0
      const mn = MANNER[r.v.coat], gait0 = WALK * mn.pace * r.pace
      const v0 = ducks ? WALK * (trot ? 1.3 : 0.75) : trot ? (r.hurry ? Math.max(RAIN_TROT * catHurry(RAIN_NOW.k), dash) : dash) : gait0 + (GALLOP - gait0) * rush
      const gk: GaitKind = ducks ? 'creep' : trot ? true : rush > 0.45 ? 'gallop' : rush > 0.15
      if (gk !== r.gk) { r.gk = gk; r.gkT = 0 }
      if (!trot && r.pace < 1) r.pace = Math.min(1, r.pace + dt * 0.15)
      // (item 1851: into its pace and out of it, not at it at once: slowed as it comes to where it'll stop, held back while it's still to turn the
      // way it's going (stepping round to it, not off sideways))
      const stopNear = (!trot || r.home) && r.dir === 1 && r.next < r.stopAt.length ? r.stopAt[r.next] - (r.v.stops[r.next]?.kind === 'play' ? PLAY_RUN : 0) - r.s : Infinity
      const facing = trot ? 1 : Math.max(0.06, Math.cos(Math.min(Math.PI / 2, 1.15 * Math.abs(wrapPi(Math.atan2(tmp.d.x * r.dir, tmp.d.y * r.dir) - r.yaw)))))
      const vTo = Math.min(v0 * facing, stopNear < Infinity ? 0.05 + Math.sqrt((trot ? 2 : 0.5) * Math.max(0, stopNear)) : Infinity)
      r.vel += (vTo - r.vel) * (1 - Math.exp(-dt * (trot ? 14 : rush > 0 ? 9 : 5)))
      const v = r.vel
      let s = r.s + v * dt * r.dir
      // (item 1615: come to where it springs up or down a step: stopped there, gathered to it)
      const nh = r.dir === 1 ? r.hops[r.hopNext] : undefined
      if (nh && s >= nh.at) {
        s = nh.at
        r.hop = { h: nh, stage: 'gather', t: 0, leap: hopLeap(nh), y: nh.y0, th: 0, g: hopGather(nh, r.hurry), th0: 0, u: 0, yaw0: r.yaw }
      }
      // (item 1367: a play's run up to its stop begun short of it)
      const lead = r.v.stops[r.next]?.kind === 'play' ? PLAY_RUN : 0
      if ((r.doing === 'walk' || r.home) && r.dir === 1 && r.next < r.stopAt.length && s >= r.stopAt[r.next] - lead) {
        s = r.stopAt[r.next] - lead
        r.doing = 'stop'; r.stop = r.v.stops[r.next]; r.t = 0
        if (r.home) arrive(r)
        if (r.stop?.kind === 'beg') begStart(r, r.stop.x, r.stop.gap)
        // (item 1367: up onto the dumpster's lids; a leaf to play with; a roll in the dust, this way or that)
        if (r.stop?.kind === 'perch') perchStart(r)
        if (r.stop?.kind === 'play') r.play = { s0: s, went: 0 }
        if (r.stop?.kind === 'roll') r.rollSide = Math.sin(r.yaw) > 0 ? -1 : 1
      }
      // (item 1786: come to where it turns off its way to the box by the steps: off to it, if all's still as it should be; gone on past it
      // (trotting, turned back) or not to go after all, on its way)
      if (r.boxAt !== null && r.dir === 1 && s >= r.boxAt) {
        if (((r.doing === 'walk' && !r.hurry) || r.home) && boxStart(r, r.boxAt)) s = r.boxAt
        r.boxAt = null
      }
      // (item 1281: there, under the eave: stopped, to turn round and sit it out)
      if (r.shelter?.stage === 'go' && s >= r.total) {
        s = r.total
        r.doing = 'shelter'; r.shelter.stage = 'turn'; r.shelter.t = 0
        hint.current = r.shelter.board ? catTipBoard(r.v.coat) : catTipDry(r.v.coat)
      }
      r.s = s
      r.went = v * dt
      r.ph = (r.ph + (v * dt) / (gk === 'gallop' ? GALLOP_STRIDE : gk === 'creep' ? CREEP_STRIDE : gk ? TROT_STRIDE : STRIDE * mn.stride)) % 1
    }
    // (item 2010: its way's end: round the corner to the front, or home from it; its next thing at home)
    if (r.doing !== 'shelter' && r.doing !== 'stop' && ((r.dir === 1 && r.s >= r.total) || (r.dir === -1 && r.s <= 0)) && !legOver(r)) return
    pointAt(r, Math.min(r.total, Math.max(0, r.s)), tmp.a, tmp.d)
    // (item 1354: sat by the door looking in (not one come to be fed: he goes out to that one): which visit, how far from the door's middle,
    // for the owner at his place to say something seeing it)
    const looksIn = r.doing === 'stop' && r.stop?.kind === 'sit' && !r.v.beg && !r.v.yard
    CAT_FEED.sat = looksIn ? CAT_FEED.visits : 0
    if (looksIn) CAT_FEED.satFrom = Math.abs(r.stop!.x - (street.door[0] + street.door[1]) / 2)
    // (item 1680: whether it may be stroked just now: on the front's strip (not round its corners), shown all of it, on its feet walking, waiting
    // or stopped to sit, sniff or groom (not fed, taken up, up on the dumpster, playing, rolling, in the rain or out of it, startled off); and
    // where he'd crouch beside it, on the side he's coming from, out of the door's way (game/world/catPet's petSide); kept as it was while he's
    // on his way to it)
    if (!CAT_PET.coming) {
      const stopOk = r.doing !== 'stop' || r.stop?.kind === 'sit' || r.stop?.kind === 'sniff' || r.stop?.kind === 'groom'
      const along = !r.v.yard && Math.abs(tmp.a.y - street.laneZ) < 0.02 && tmp.a.x >= street.sideX[0] + street.round && tmp.a.x <= street.sideX[1] - street.round
      let ok = along && stopOk && r.doing !== 'trot' && r.doing !== 'shelter' && !r.beg && !r.perch && !r.play && !r.shelter && !r.hurry && !wt.on && !r.fright
        && Math.abs(r.off) < 1e-5 && r.s > END_KEEP && r.total - r.s > END_KEEP && !CAT_FEED.call && !CAT_FEED.down
      let guestOk = false
      if (ok && root.parent) {
        root.parent.updateWorldMatrix(true, false)
        // (he comes out onto the strip over the stepping stone before the door: its middle (floors' CatStone), the door's lane)
        PET_ENDS[0] = street.sideX[0] + street.round; PET_ENDS[1] = street.sideX[1] - street.round
        const k0 = petSide(tmp.a.x, stone.x, street.door, PET_ENDS, !SHOP.open)
        // (item 1744b: a customer may stand in the door's way, so long as no one's coming in (game/guests/catPet's inWay))
        const k = k0 ?? petSide(tmp.a.x, stone.x, street.door, PET_ENDS, true)
        guestOk = k !== null
        if (k0 === null) ok = false
        if (k !== null) {
          const sx = tmp.a.x + k * PET_STAND
          root.parent.localToWorld(CAT_PET.at.set(tmp.a.x, groundAt(tmp.a.x, tmp.a.y), tmp.a.y))
          root.parent.localToWorld(CAT_PET.stand.set(sx, groundAt(sx, tmp.a.y), tmp.a.y))
        }
      }
      CAT_PET.ok = ok
      CAT_PET.guestOk = guestOk
      CAT_PET.visit = CAT_FEED.visits
    }
    // (its heading: along its way (the way it's going), or at a stop: sat by the door facing the shop, sniffing facing what it sniffs)
    let yawTo = Math.atan2(tmp.d.x * r.dir, tmp.d.y * r.dir)
    if (r.doing === 'stop' && r.stop?.kind === 'sit') yawTo = Math.PI
    // (item 1367: up onto the dumpster: facing it, then (turned round up there: perchOn) out over the street; sniffing at it instead, facing it)
    const pc = r.doing === 'stop' ? r.perch : null
    // (item 1786: at the box: its heading its own (boxOn))
    const bx = r.doing === 'stop' ? r.box : null
    if (r.doing === 'stop' && r.stop?.kind === 'perch') yawTo = !pc || pc.stage === 'eye' || pc.stage === 'gather' || pc.stage === 'up' || pc.stage === 'land' ? Math.PI : 0
    // (item 2010: at home: along the flat cardboard, the wall or under the roof as it lies or sits there; at the food drum, then half round to the lane; to who had it off)
    const hs = r.doing === 'stop' && r.home && !r.box && !r.perch ? r.stop : null
    const rummages = hs?.kind === 'rummage'
    if (hs) {
      if (rummages) yawTo = Math.PI / 2 - (RUM_NOW.stage === 'turn' || RUM_NOW.stage === 'eat' || RUM_NOW.stage === 'lick' ? RUM.turn : 0)
      else if (r.home!.place === 'wall') yawTo = (r.along * Math.PI) / 2
      else if (hs.kind === 'look' && r.lookAt) yawTo = Math.atan2(r.lookAt.x - tmp.a.x, r.lookAt.y - tmp.a.y)
      else yawTo = homeYaw(r.home!.place, r.along) ?? yawTo
    }
    // (item 1281: under the eave, along the steps, turned out a little)
    if (r.doing === 'shelter' && r.shelter) yawTo = r.shelter.yaw
    // (item 1615: at a hop up, squared up to it as it gathers itself: facing along it from where it springs to where it lands; at one down off
    // the step, as it's turned out to it (no room to turn up there); in the air, turned round to its way on from where it lands, landed
    // along it (up onto the step, along the step: a cat 0.23 long, the step 0.2 deep))
    const hq = r.hop
    if (hq) {
      pointAt(r, hq.stage === 'gather' ? (hq.h.at + hq.h.to) / 2 : Math.min(r.total, hq.h.to + 0.02), tmp.ha, tmp.hd)
      const on = Math.atan2(tmp.hd.x, tmp.hd.y)
      if (hq.stage === 'gather') yawTo = hq.h.y1 > hq.h.y0 ? on : r.yaw
      else if (hq.stage === 'land') yawTo = on
      else {
        let d = on - hq.yaw0
        while (d > Math.PI) d -= 2 * Math.PI
        while (d < -Math.PI) d += 2 * Math.PI
        yawTo = hq.yaw0 + d * ease01(hq.u)
      }
    }
    // (item 1615: turned on the spot up on the step, its front out toward its edge: facing away from its hind paws where they stay)
    const pv = !hq && (r.doing === 'walk' || r.doing === 'trot') ? r.pivots.find((v) => r.s >= v.at - 1e-4 && r.s <= v.to + 1e-4) : undefined
    if (pv) yawTo = Math.atan2(tmp.a.x - pv.hind.x, tmp.a.y - pv.hind.z)
    // (item 1204: called to be fed: facing the shop as it calls; turned along the strip to him once he's out, and to the fish; walked back
    // onto its way, facing the way it's going)
    const bg = r.doing === 'stop' ? r.beg : null
    if (bg) yawTo = bg.stage === 'call' ? Math.PI : Math.atan2(bg.k, 0)
    else if (Math.abs(r.off) > 1e-5) yawTo = Math.atan2(-Math.sign(r.off), 0)
    // (item 1680: turned along the strip to where he crouches)
    if (r.pet) yawTo = Math.atan2(r.pet.k, 0)
    if (bx) yawTo = r.yaw
    let dy = yawTo - r.yaw
    while (dy > Math.PI) dy -= 2 * Math.PI
    while (dy < -Math.PI) dy += 2 * Math.PI
    if (r.doing !== 'walk' && r.doing !== 'trot') r.vel = 0
    // (item 1851: on its feet, turned at the rate a cat steps round, its paws stepped round with it (spin: standing where it is; walking, its round
    // of steps the shorter and the quicker for it), not spun on the spot with its legs still)
    const afoot = !pc && !bx && !r.hop && !pv && !(r.doing === 'stop' && (r.play || r.stop?.kind === 'roll' || bg?.stage === 'roll' || bg?.stage === 'eat'))
      && !(r.doing === 'shelter' && r.shelter?.stage === 'turn') && !(hs && (hs.kind === 'den' || (hs.kind === 'nap' && r.t > NAP.tread) || (rummages && RUM_NOW.stage !== 'turn')))
    if (pc?.stage !== 'turn') {
      const by = dy * (1 - Math.exp(-dt * (pv ? 40 : r.hop ? 14 : r.doing === 'trot' || pc?.shoo ? 10 : 5)))
      // (item 2010: startled round, quick, not all but at once: half a turn in a quarter of a second)
      const most = afoot && r.doing !== 'trot' ? TURN_V * dt : r.doing === 'trot' && !r.hop ? 13 * dt : Infinity, d = Math.max(-most, Math.min(most, by))
      r.yaw += d
      // (item 2010: its head and its back come round to where it's off to over a moment, at a corner of its way or as it stops: they were there in one frame)
      r.lead += (Math.max(-1.2, Math.min(1.2, dy)) - r.lead) * (1 - Math.exp(-dt * 9))
      const still = afoot && r.doing !== 'walk' && r.doing !== 'trot', walking = afoot && r.doing === 'walk' && !r.gk
      r.spin += ((still && Math.abs(dy) > (r.spin > 0.5 ? 0.06 : 0.16) ? 1 : 0) - r.spin) * (1 - Math.exp(-dt * 14))
      if (r.spin > 0.02 || walking) {
        const on = walking ? r.went / (STRIDE * MANNER[r.v.coat].stride) : 0, round = Math.abs(d) / TURN_ARC, all = on + round, w = 1 - Math.exp(-dt * 10)
        r.ph = (r.ph + round) % 1
        if (all > 1e-6) { r.gs += (r.went / all - r.gs) * w; r.ga += (d / all - r.ga) * w }
      } else { r.gs = STRIDE * MANNER[r.v.coat].stride; r.ga = 0 }
    }
    // (item 2010: in over the food drum's rim: its middle on as far as takes its hips over it)
    if (rummages) rumIn(RUM_NOW.stage, RUM_NOW.k, RUM_IN)
    const over = rummages ? RUM_IN.a * (RIM_REACH - RUM.short - CAT_SCALE * fig.rest.Body.z) : 0
    const offX = bg ? bg.k * bg.step : rummages ? rumOff(RUM_NOW.stage, RUM_NOW.k) + over : r.off
    if (bx) root.position.set(bx.x, 0, bx.z)
    else if (pc) root.position.set(pc.x, binsUnder(pc.x, pc.z), pc.z)
    else root.position.set(tmp.a.x + offX, catFloor(tmp.a.x + offX, tmp.a.y), tmp.a.y)
    root.rotation.y = r.yaw
    // (item 2010: the big carton's lid pushed up before it as it goes in or comes out)
    const pushed = CAT_DEN.push[0]
    CAT_DEN.push[0] = ducks || hs?.kind === 'den' ? denFlap(home.den.mouth - root.position.z, Math.cos(r.yaw) < 0 ? 1 : -1) : 0
    if ((pushed === 0) !== (CAT_DEN.push[0] === 0)) boxPat(root.getWorldPosition(BX.s), wallTo(three.camera))
    // (item 2010: asleep, in view or not: the rat comes out only then)
    r.sleep += ((hs?.kind === 'nap' && r.t > NAP.tread + 4 && r.t < hs.secs - STRETCH_S - 1.5 ? 1 : 0) - r.sleep) * (1 - Math.exp(-dt * 1.5))
    // (item 2010: out of the view altogether at home (behind the house, with the view in the shop, all day long): not drawn nor posed, till it's in it again: as it is then, at once)
    if (inYard.current) {
      const cam = three.camera
      cam.updateMatrixWorld()
      root.getWorldPosition(EYE.s.center)
      EYE.s.radius = 1.6
      if (!EYE.f.setFromProjectionMatrix(EYE.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).intersectsSphere(EYE.s)) {
        root.visible = false
        leaf.visible = false
        if (fish && r.food !== null) fish.visible = false
        snap.current = true
        return
      }
    }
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
    // (item 1367: playing with a leaf: its beat, and the leaf where it has it (the floor's frame: along its way from where its play began, out
    // toward the street): tmp.a2)
    const pl = r.doing === 'stop' && r.play ? playAt(r.t) : null
    if (pl) { pointAt(r, Math.min(r.total, r.play!.s0 + pl.leaf.d), tmp.a2, tmp.d2); tmp.a2.y += pl.leaf.c }
    // (item 1367: rolling over, in the dust (its stop) or for him once it's eaten: its beat, how far through it, how long into its wriggling
    // and how long that is)
    let rl: { beat: RollBeat; k: number; tw: number; wl: number } | null = null
    const mn = MANNER[r.v.coat]
    // (item 1851: his hand on its belly: how much, and how long)
    const rubs = bg?.stage === 'roll' && CAT_FEED.rubbing
    r.rub.k += ((rubs ? 1 : 0) - r.rub.k) * (1 - Math.exp(-dt * 6))
    r.rub.t = rubs ? r.rub.t + dt : r.rub.k < 0.02 ? 0 : r.rub.t
    if (bg?.stage === 'roll') { const a = rollAt(bg.rollT, bg.wriggle); rl = { beat: a.beat, k: a.k, tw: bg.rollT - ROLL_IN, wl: bg.wriggle } }
    else if (!bg && r.doing === 'stop' && r.stop?.kind === 'roll') {
      const wl = Math.max(0.8, r.stop.secs - rollLen(0)), a = rollAt(r.t, wl)
      rl = { beat: a.beat, k: a.k, tw: r.t - ROLL_IN, wl }
    }
    const pt = r.pet
    if (pt) {
      // (item 1680: stood up to meet him, its tail up, looking up at him; stroked, it pushes its head up into his hand and rubs it (a chirp,
      // its hearts up: each time he begins a stroke, CAT_PET.petAt))
      if (CAT_PET.petAt !== pt.seen) {
        pt.seen = CAT_PET.petAt
        pt.bunt = 0
        chirpSound(CAT_PET.head, pt.pitch, wallTo(three.camera)); setLove((v) => v + 1)
      }
      greet(p, 0, r.t)
      p.hx -= 0.15
      if (pt.bunt < BUNT_S) buntUp(p, pt.bunt / BUNT_S, r.t)
    } else if (bg) {
      // (item 1204: sat calling, a meow now and then (its head up); up to meet him, its tail up; stepping up to the fish; eating; licking itself)
      if (bg.stage === 'call') sit(p, 0.15 * Math.sin(r.t * 0.5), r.t)
      else if (bg.stage === 'greet') greet(p, 0, r.t)
      else if (bg.stage === 'step') gait(p, bg.ph, false, r.t, STRIDE, mn)
      else if (bg.stage === 'eat') eat(p, r.t)
      else if (bg.stage === 'roll' && rl) overPose(p, rl.beat, rl.k, r.t, r.rollSide, r.rub)
      else groom(p, r.t)
      if (bg.stage === 'call' || bg.stage === 'greet') meowUp(p, bg.meowT / MEOW_UP)
      if (bg.bunt < BUNT_S && bg.stage !== 'roll') buntUp(p, bg.bunt / BUNT_S, r.t)
      if (bg.thank < MEOW_UP) meowUp(p, bg.thank / MEOW_UP)
    } else if (r.doing === 'shelter' && r.shelter) {
      // (item 1281: under the eave: stepping round to sit along the steps; standing, shaking the wet off (laid over it below); sat watching
      // the rain, its head turned out to it and turning slowly, a while licking the wet off its fur, its tail laid round on the street's side
      // (sit's lies round to its left: facing the door's end, the steps are on its left, its tail laid round its right); the rain over, stood
      // looking round, its nose up, out more than in)
      const sh = r.shelter
      if (sh.stage === 'turn') gait(p, r.ph, false, r.t, STRIDE, mn, dy)
      else if (sh.stage === 'sit' && sh.board) boardLie(p, sh.t, r.t, sh.face)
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
    } else if (bx) {
      // (item 1786: at the box, as boxOn has it)
      boxPoseOf(p, bx, r.ph, r.t)
    } else if (pc) {
      // (item 1367: up onto the dumpster's lids and down again, as perchOn has it)
      const k = (s: number) => Math.min(1, pc.t / s)
      if (pc.stage === 'eye') { stand(p, 0, r.t); p.hx = -0.4 }
      else if (pc.stage === 'gather') gather(p, k(PERCH_S.gather), r.t)
      else if (pc.stage === 'up' || pc.stage === 'down') leapPose(p, pc.leap ? Math.min(1, pc.t / pc.leap.T) : 1, pc.stage === 'up')
      else if (pc.stage === 'land') landPose(p, k(PERCH_S.land), r.t)
      else if (pc.stage === 'land2') landPose(p, k(PERCH_S.land2), r.t)
      else if (pc.stage === 'turn' || pc.stage === 'edge') gait(p, r.ph, false, r.t)
      else if (pc.stage === 'peer') peerPose(p, k(PERCH_S.peer), r.t)
      else {
        // (sat up there looking out over the street, a while licking itself; its tail up off the lids' slope behind it)
        if (pc.sit > 12 && pc.t > 5 && pc.t < 8.5) groom(p, r.t)
        else sit(p, 0.7 * Math.sin(r.t * 0.4) + 0.2 * Math.sin(r.t * 1.3), r.t)
        p.t1x += 0.2
      }
    } else if (r.hop) {
      // (item 1615: a hop up or down a step: gathered to spring up (crouched, its eyes on the step), or looking down off the edge; the leap;
      // landed)
      const hp = r.hop, up = hp.h.y1 > hp.h.y0, k = Math.min(1, hp.t / Math.max(1e-3, hp.g))
      if (hp.stage === 'gather') { if (up) gather(p, k, r.t); else peerPose(p, k, r.t) }
      else if (hp.stage === 'air') leapPose(p, Math.min(1, hp.t / hp.leap.T), up)
      else landPose(p, Math.min(1, hp.t / HOP_LAND), r.t)
    } else if (r.doing === 'walk' || r.doing === 'trot') {
      const quickly: GaitKind = r.doing === 'trot' ? true : r.gk
      // (item 2010: low under the carton's lid)
      if (ducks) gait(p, r.ph, 'creep', r.t)
      else if (quickly) gait(p, r.ph, quickly, r.t, undefined, mn, pv ? 0 : r.lead)
      else gait(p, r.ph, false, r.t, pv ? STRIDE * mn.stride : r.gs, mn, pv ? 0 : r.lead, pv ? 0 : r.ga)
      // (item 1367: from one round of steps to another (its walk, trot, gallop), its legs eased over to it, not snapped)
      if (r.doing === 'walk' && r.gkT < 0.15) p.gk = 0
      // (item 1615: turning out on the spot up on the step, its tail up as it stands there, hooked over at its tip, hardly swinging: its walk's
      // hung low and swung wide, and swung round behind it as it turned its tip went into the genkan's riser behind (1.8 cm))
      if (pv) { p.t1x = 1.25; p.t2x = 0.15; p.t3x = -0.25; p.t1y *= 0.3; p.t2y *= 0.3; p.t3y *= 0.3 }
    } else if (r.doing === 'wait') stand(p, lookYaw(r.lookAt), r.t)
    else if (pl) {
      // (item 1367: playing with the leaf, its eyes on it all the while, as playAt has it)
      const look = lookYaw(tmp.a2)
      if (pl.beat === 'spot') { stand(p, look, r.t); p.hx = 0.25 }
      else if (pl.beat === 'stalk' || pl.beat === 'stalk2') { gait(p, r.ph, 'creep', r.t); p.hy = 0.6 * look }
      else if (pl.beat === 'wiggle') wiggle(p, pl.k, r.t)
      else if (pl.beat === 'pounce' || pl.beat === 'pounce2') pouncePose(p, pl.k)
      else if (pl.beat === 'bat') batPose(p, pl.k, r.t)
      else { sit(p, look, r.t); p.t3y += 0.3 * Math.sin(r.t * 4) }
    } else if (rl) overPose(p, rl.beat, rl.k, r.t, r.rollSide, r.rub)
    // (item 2010: at home: the wet shaken off first (laid over it below); with what it's come off with, eaten; asleep on the flat cardboard; sat on the wall, or under the roof along the
    // bins, its head out to the rain, a while at its fur; at the food drum; low in the carton)
    else if (hs && r.t < 0) { stand(p, 0, r.t); p.t1x = 1.25; p.t2x = 0.15; p.t3x = -0.25 }
    else if (hs?.kind === 'look' && r.food !== null) eat(p, r.t)
    else if (hs?.kind === 'nap' && r.t < hs.secs - STRETCH_S) napPose(p, r.t, r.t, r.rollSide)
    else if (hs?.kind === 'watch' && (r.home!.place === 'wall' || !mn.stretch || r.t < hs.secs - STRETCH_S)) {
      if (r.home!.place === 'wall') wallSit(p, r.t)
      else if (r.t > 6 && r.t < 11) groom(p, r.t)
      else {
        sit(p, -r.along * (0.6 + 0.35 * Math.sin(r.t * 0.35)), r.t)
        if (r.along === 1) { p.t1y = -p.t1y; p.t2y = -p.t2y; p.t3y = -p.t3y }
      }
    }
    else if (rummages) rummagePose(p, RUM_NOW, r.t)
    else if (hs?.kind === 'den') { Object.assign(p, zero()); crouch(p); p.hx = 0.3 }
    else if (hs?.kind === 'nap' || hs?.kind === 'watch') { Object.assign(p, zero()); stretchPose(p, (r.t - hs.secs + STRETCH_S) / STRETCH_S, r.t) }
    // (item 1851: sat a while, a stretch as it gets up, before it goes on)
    else if (mn.stretch && (r.stop?.kind === 'sit' || r.stop?.kind === 'groom') && r.stop.secs > STRETCH_S + 3 && r.t > r.stop.secs - STRETCH_S) {
      Object.assign(p, zero())
      stretchPose(p, (r.t - r.stop.secs + STRETCH_S) / STRETCH_S, r.t)
    }
    else if (r.stop?.kind === 'sniff' || r.stop?.kind === 'perch') sniff(p, r.t)
    else if (r.stop?.kind === 'groom') groom(p, r.t)
    else if (r.stop?.kind === 'sit') sit(p, 0.25 * Math.sin(r.t * 0.5), r.t)
    else stand(p, lookYaw(null), r.t)
    // (item 1851: stepping round where it stands, before it sits, sniffs or waits)
    if (r.spin > 0.4 && afoot && r.doing !== 'walk' && r.doing !== 'trot') { const { hx, t1x, t2x, t3x } = p; gait(p, r.ph, false, r.t, r.gs, mn, r.lead, r.ga); if (pt || bg) { p.hx = hx; p.t1x = t1x; p.t2x = t2x; p.t3x = t3x } }
    r.squint += ((rl ? squint(rl.beat, r.t, r.rub) : 0) - r.squint) * (1 - Math.exp(-dt * 8))
    // (item 1720: frightened: pressed low, its fur on end, laid over what it's doing (its legs too, but not running, rolling or on the dumpster))
    if (fr.low > 0 || fr.puff > 0) frightOver(p, fr, !(r.doing === 'walk' || r.doing === 'trot') && !rl && !pc)
    const cur = pose.current
    // (item 1367: leaping, landing, pouncing, batting, rolling: quick, its legs and hips too (eased as slowly as sitting down, they lagged it))
    const quick = (!!pc && pc.stage !== 'perch' && pc.stage !== 'eye') || (!!pl && pl.beat !== 'spot' && pl.beat !== 'watch') || !!rl || !!r.hop
      || (!!bx && boxQuick(bx)) || (rummages && RUM_NOW.stage !== 'eat' && RUM_NOW.stage !== 'lick')
    // (item 2010: into the view: as it is, not eased into it)
    const snapped = snap.current
    snap.current = false
    if (snapped) Object.assign(cur, p)
    else easePose(cur, p, dt, !quick ? 5 : rummages && (RUM_NOW.stage === 'rise' || RUM_NOW.stage === 'down') ? 8 : 16)
    // (item 1720: its fur up at once at the crack (eased slowly as it goes down again))
    if (fr.puff > cur.puff) cur.puff = fr.puff
    // (item 1281: shaking the wet off: the shake laid over the pose it's eased to)
    if (r.doing === 'shelter' && r.shelter?.stage === 'shake') {
      const sp = Object.assign(shown.current, cur)
      shakeOver(sp, r.shelter.t / SHAKE_S, r.shelter.t)
      posed(fig, sp)
    } else if (hs && r.t < 0) {
      const sp = Object.assign(shown.current, cur)
      shakeOver(sp, 1 + r.t / SHAKE_S, r.t + SHAKE_S)
      posed(fig, sp)
    } else if (bg?.stage === 'eat') {
      // (item 1292: eating, each bite laid over the pose it's eased to; none of it as it pushes its head up into his hand)
      const sp = Object.assign(shown.current, cur)
      const bunt = bg.bunt >= 0 && bg.bunt < BUNT_S ? Math.sin((Math.PI * bg.bunt) / BUNT_S) : 0
      biteOver(sp, biteU(bg.eaten, MAX_BITES), r.t, biteSide(bg.eaten, MAX_BITES), 1 - bunt)
      posed(fig, sp)
    } else if (rl?.beat === 'shake') {
      // (item 1367: up from its roll, the dust shaken off: the shake laid over the pose it's eased to)
      const sp = Object.assign(shown.current, cur)
      shakeOver(sp, rl.k, r.t)
      posed(fig, sp)
    } else posed(fig, cur)
    // (item 1367: pitched in a leap, turned over rolling, up on the dumpster's lids: all of it over what's under it, the lowest of it on it (in a
    // leap, the lowest of it on the leap's arc); galloping, off the ground between its strides; pouncing, its hop. Its shadow flat on the
    // ground under it, smaller the higher it is)
    // (item 1786: in the box or in the air over its rim, pitched and rolled as boxOn has it (the box's rock, its own roll, its hop))
    const boxIn = !!bx && inBox(bx.stage)
    r.turnZ = boxIn ? bx!.tz : rl ? r.rollSide * overTurn(rl.beat, rl.k, rl.tw, rl.wl, r.rub) : r.turnZ * Math.exp(-dt * 10)
    // (item 1504: upright on the street, pitched as the ground under its paws has it: up onto the stepping stone with its forepaws)
    // (item 2010: level up on the flat cardboard and on the wall, whichever of its paws is past the edge)
    const onTop = inYard.current ? homeTop(home, root.position.x, root.position.z) : null, topY = rummages ? home.pile.top : onTop
    const slope = !pc && !rl && !r.hop && !boxIn && topY === null ? padsPitch(fig, root.position.x, root.position.z, r.yaw, inYard.current ? catGround : catFloor) : 0
    r.pitch = boxIn ? bx!.th : pc ? pc.th : r.hop ? r.hop.th : slope + (snapped ? 0 : (r.pitch - slope) * Math.exp(-dt * 10))
    const th = r.pitch, tz = r.turnZ, turned = Math.abs(th) > 1e-4 || Math.abs(tz) > 1e-4
    root.rotation.set(-th, r.yaw, tz)
    if (rl && Math.abs(tz) > 0.5) headLaid(fig, tz)
    if (Math.abs(tz) > 1e-4) {
      // (rolled over in its place: about its body's middle, not its feet)
      const o = CAT_SCALE * ROLL_MID * Math.sin(tz)
      root.position.x += o * Math.cos(r.yaw); root.position.z -= o * Math.sin(r.yaw)
    }
    // (item 2010: its paws on the ground it's on, not up on what it's facing or springing onto: the wall, the flat cardboard, the steps at the door)
    const hu = r.hop, level = hu ? hu.h.y1 > hu.h.y0 && (hu.stage === 'gather' || (hu.stage === 'air' && hu.u <= 0.5)) : inYard.current
    const px = root.position.x, pz = root.position.z, under = pc ? binsUnder : boxIn ? boxUnder : level ? catGround : catFloor, gy = topY ?? under(px, pz)
    // (item 1615: a hop up or down a step in the air: on its arc as a leap onto the lids, over the steps' top all the same)
    // (item 1786: so too its hop into the box and out)
    const hopY = r.hop?.stage === 'air' ? r.hop.y : bx && (bx.stage === 'leap' || bx.stage === 'leapOut') ? bx.y : null
    const flying = (!!pc && (pc.stage === 'up' || pc.stage === 'down')) || hopY !== null
    const low = turned || flying ? CAT_SCALE * turnedPoints(fig, th, tz) : 0
    if (flying) root.position.y = Math.max((pc ? pc.y : hopY!) - low, standOn(fig, th, tz, px, pz, r.yaw, under))
    else if ((pc && onLids(pc.stage)) || (turned && (!!pc || Math.abs(tz) > 1e-4))) root.position.y = standOn(fig, th, tz, px, pz, r.yaw, under)
    // (item 1504: on its feet on the street (pitched or not), each paw on the ground under it)
    else if (!pc) root.position.y = padsStand(fig, px, pz, r.yaw, th, topY === null ? under : () => topY)
    // (item 2010: in over the food drum's rim: its hips up from where they were as it stood at it, over the rim)
    if (rummages) {
      if (RUM_NOW.stage === 'look') r.hip = root.position.y + CAT_SCALE * fig.bones.Body.position.y - home.pile.top
      else if (rumDeep(RUM_NOW.stage)) root.position.y = home.pile.top + r.hip + (RIM_UP + RUM.over - r.hip) * RUM_IN.y - CAT_SCALE * fig.bones.Body.position.y
    }
    if (pl) root.position.y += pl.air
    if (r.doing === 'walk' && r.gk === 'gallop') root.position.y += CAT_SCALE * GAIT.air
    // (item 1720: its jump at the crack)
    if (fr.hop > 0 && !turned && !flying) root.position.y += FRIGHT_HOP * fr.hop
    // (item 1786: in the box, its tail kept in it)
    if (bx && (bx.stage === 'land' || bx.stage === 'play' || bx.stage === 'gather') && CAT_BOX.sway) keepTailIn(fig, root, CAT_BOX.sway)
    const bl = fig.blob
    RQ.setFromEuler(RE.set(-th, 0, tz, 'YXZ')).invert()
    bl.quaternion.copy(RQ)
    // (item 1851: turned over, under its body where it lies (its root's moved off to its side for it: above), and as long as it is, not round)
    const lain = Math.min(1, Math.abs(Math.sin(tz / 2)) * 1.6)
    bl.position.set(-ROLL_MID * Math.sin(tz), (gy - root.position.y) / CAT_SCALE, 0.02 * lain).applyQuaternion(RQ)
    bl.scale.setScalar(1 / (1 + 5 * Math.max(0, root.position.y + low - gy)))
    bl.scale.x *= 1 - 0.3 * lain; bl.scale.z *= 1 + 0.15 * lain
    // (item 1367: the leaf, where its play has it: laid on the earth there, its edges clear of it however it's turned over; dithered in as it's
    // blown in, out as it's blown off)
    if (pl && leaf.parent) {
      const L = pl.leaf, lx = tmp.a2.x, lz = tmp.a2.y
      const lift = Math.max(0, LEAF_W * Math.abs(Math.sin(L.flip)) - LEAF_H * Math.cos(L.flip))
      leaf.position.set(lx, catGround(lx, lz) + LEAF_UP + L.up + lift, lz)
      leaf.rotation.set(L.flip, Math.atan2(-tmp.d2.y, tmp.d2.x) + L.spin, 0)
      ;(leaf.material as THREE.MeshToonMaterial).opacity = L.show
      leaf.visible = L.show > 0.02
    } else leaf.visible = false
    const B = fig.bones
    // (item 2010: what it's pulled out of the food drum, held across its mouth by where it's bitten off)
    if (r.food !== null && fish?.parent && !down) {
      root.updateMatrixWorld(true)
      B.Head.getWorldQuaternion(tmp.fq)
      B.Head.localToWorld(tmp.fp.copy(fig.mouth)).add(tmp.x.set(FISH_HALF * FISH_K * r.food, 0, 0).applyQuaternion(tmp.fq))
      biteFish(fishGltf.scene, r.food)
      placeIn(fish, fish.parent, tmp.fp, tmp.fq, FISH_K, FISH_K, FISH_K)
      fish.visible = true
    }
    // (item 1204: the top of its head and of its back, the world's, for his hand stroking it (staff/Boss): its crown as it moves its head over
    // the fish, its back between its shoulders)
    if (r.beg) {
      root.updateMatrixWorld(true)
      B.Head.localToWorld(CAT_FEED.head.copy(fig.crown))
      B.Body.localToWorld(CAT_FEED.back.copy(fig.back))
      // (item 1367: its belly's middle, for his hand rubbing it as it lies on its back for him)
      B.Chest.localToWorld(CAT_FEED.belly.copy(fig.belly))
      // (its hearts over its crown, where it is)
      const la = loveAt.current
      if (la?.parent) la.position.copy(la.parent.worldToLocal(tmp.lw.copy(CAT_FEED.head).setY(CAT_FEED.head.y + LOVE_UP)))
    } else if (r.pet || CAT_PET.ok) {
      // (item 1680: the tops of its head and its back for his hand stroking it; its hearts over its crown)
      root.updateMatrixWorld(true)
      B.Head.localToWorld(CAT_PET.head.copy(fig.crown))
      B.Body.localToWorld(CAT_PET.back.copy(fig.back))
      const la = loveAt.current
      if (r.pet && la?.parent) la.position.copy(la.parent.worldToLocal(tmp.lw.copy(CAT_PET.head).setY(CAT_PET.head.y + LOVE_UP)))
    }
  })
  return (
    <>
      <group ref={holder}>
        <primitive object={fig.root}>
          <primitive object={fig.hit} {...handlers} />
          <primitive object={fig.blob}><BlobShadow r={0.17} /></primitive>
        </primitive>
        {/* (item 1367: the leaf it plays with now and then) */}
        <primitive object={leaf} />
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
      </group>
      {/* (item 2010: the plate and the fish on it stay where he put them down, the cat gone home) */}
      {fish && <primitive object={fish} />}
      {plate && <primitive object={plate} />}
    </>
  )
})
