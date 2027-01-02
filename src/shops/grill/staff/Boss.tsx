import { Suspense, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type SetStateAction } from 'react'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { Html } from '@/scene/interact/Html'
import { edgeAnchor, stayShown } from '@/scene/interact/edgeAnchor'
import { Hung } from '@/scene/interact/Hung'
import * as THREE from 'three'
import { bakeable } from '@/scene/render/StaticBatch'
import { OUTFIT_DEFAULT, colourOf, getOutfit, nightwearPixels, outfitKey, recolourPixels, subscribeOutfit, type Dye, type Outfit } from '@/game/staff/bossOutfit'
import { OUTFIT_PARTS, type OutfitPart } from '@/data/bossOutfit'
import { atlasModel, FIGURE_SHEET, repaintPatch } from '@/scene/render/atlasMerge'
import { SPECS_FOLDS, hingeSpecs, putSpecs, specsAway, specsState, stepSpecs } from './specsAside'
import { bareOf, type SpecsSay } from '@/game/staff/specsAside'
import { airbrush, gradientMap } from '@/scene/people/Person3D'
import { cloneFigure, growParts, HAND_BIG, paintable, releaseFigure, rigidFigure, type SkinPiece } from '@/scene/people/rigidSkin'
import { HeldUmbrella, type Carrier } from '@/scene/people/heldUmbrella'
import { joinFigures } from '@/scene/people/figureCarry'
import { OUT_RAIN } from '@/game/staff/rainTrip'
import { getEdit } from '@/shops/grill/edit'
import type { Lang } from '@/data/i18n'
import { BOSS_LINES, bedLineText, doesLineDue, bossLineText, cashLineText, grillLineText, catFightLineText, catGoLineText, catMealText, catSeenText, catTalkText, drinkLineText, lineIn, PRAYERS, munchLineText, phoneLine, nextBossLine, tasteLineText, tasteVerdict, verdictLineText, type BossNow, type BossSituation } from '@/data/bossLines'
import { nodDip } from '@/game/staff/romance'
import { bossSituation } from '@/game/staff/talkTime'
import { staffIn } from '@/game/staff/hearers'
import { BOSS_MOVED } from '@/data/bossMoved'
import { TO_SIGHT } from '@/data/moodActs'
import { MOVED_QUIET_S, movedKey, movedLine, movedRun, type MovedFrom } from '@/game/staff/bossMoved'
import { CARRY_HOLD, carriedTo, heldUp, mayGoOver } from '@/game/staff/bossCarry'
import { getClock, minutesNow } from '@/ui/kit/clockStore'
import { wallHolds } from '@/ui/kit/wallFameStore'
import { OWNER_BATH, bathOf, bathedTonight, bookBath, rebookBath } from '@/game/staff/dormBath'
import { dateAt, skyAt } from '@/game/world/clock'
import { getLights } from '@/scene/render/lightsStore'
import { BOARD_CLEAN_S, boardDirt, fireAct, shutAct } from '@/game/staff/bossChores'
import { DrinkBottle } from '@/shops/grill/dining/bottles'
import { STAFF_W } from '@/shops/grill/dining/staffDoor'
import { atStair, carryTiltAt, drawnInTurn, heelLiftAt, onStair, shadowsCast, staffDoorOf, stairTurn, stairWayDown, stairWayUp } from '@/shops/grill/staff/stairTrip'
import { STAIR_GAIT, STAIR_LOAD, bounceLeft, newStairActs, stairActs, type StairGait } from '@/game/staff/stairWay'
import type { Said } from '@/game/staff/crewActs'
import { STEPS_BOB, overTread, shadeSize } from '@/game/staff/doorSteps'
import { notchStepY, type NotchStep } from '@/game/staff/notchStep'
import { OWN_EYES, firstDt, ownPace, ownTurn, spinOf } from '@/game/staff/setOff'
import { LEANT, RUN_FROM, WALK_SPEED, bobOf, footLift, gaitStep, handSwing, newGait, rockOf, squashOf, type Gait } from '@/game/staff/bossGait'
import { OnTread } from '@/scene/people/tread'
import { CHEST_BY_BREATH, HANDS, LAP, OVER_OWNER, PASSES, QUILT_UNDER, SHAKE, coverSat, crestOf, edgeShort, handOn, holdsAfter, newQuilt, quiltAs, shoulderRock, slipOf, stirOf, type QuiltPose } from '@/game/staff/sleepQuilt'
import { gulpSound } from '@/shops/grill/sounds/chewSound'
import { chewFace, emptyMouth, jawAt, TASTE_S, type ChewFace, type Jaw } from '@/game/guests/chew'
import { gulpAt, GULPER, gulpsDown, SIP_BACK, SIP_TIP } from '@/game/guests/gulp'
import { sipWayOf } from '@/shops/grill/dining/drinkKinds'
import { shelfTall } from '@/shops/grill/dining/shelves'
import { BAR_GATES, BOSS_BED, CAT_FEED, CAT_MEAL, RICE, RICE_ERRAND, anyInStock, CAT_FIGHT, SEEN, SELF_GRILL, FIGURES, FRIDGE_STOCK, FUTON, GRILL_COUNTERS, GRILL_SCALE, KITCHEN_FOLK, KITCHEN_ROUTE, NIGHT_WITH, DORM_FUTONS, OWNER_GRILL, OWNER_OUT, SEATS_SAT, UP_WITH, aisleOf, gateOf,
  inKitchen, kitchenOf, BOSS_AWAY, OWNER_DUE, seenLately, BOSS_BENCH, BENCH_EACH, BENCH_SEATS, SEATS_TAKEN, SHOP_MENU, SHOP_STOCK, SHOP_PURSE, TAKEOUT_STAND, TOSS_DEV, BAG_HANDS, PAY_HANDS, TILL, TILL_STATE, TILL_CASH, restockSpare, SAFE_TRIP, HOME_VISIT, TILL_COUNT, cashierIn, BATH_NIGHT, BOSS_BATH, doorAt as wayInAt, type BossBedWay, type DrinkId } from '@/shops/grill/bar'
import { BENCH_MARKS } from '@/shops/grill/guestbar/benchMarks'
import { DOOR_PULL, DOOR_PULLERS, RAIN_NOW } from '@/shops/grill/guestbar/shopFront'
import { frontGateLet, frontGateOf, frontGateStep, type FrontGate, type GateNow } from './frontDoorHand'
import { PIECE_GROUPS } from '@/shops/grill/editor/Movable'
import { dropGlow, HOVER } from '@/scene/interact/hoverGlow'
import { dropTip, FIGURE_CURSOR, type Tip } from '@/scene/interact/hoverTip'
import { TILL_MIND, counterSeat, overTill, seatTaken, tillMindOver, tillSeatFor, type TillSeat } from '@/game/money/ownerTill'
import { chairBody, chairHop, chairOffYaw, newChairBody, sideOver, sideUp, STOOL_PULL_S, STOOL_TUCK, stoolPullK, type CounterSeat } from '@/game/staff/counterCrew'
import { PEOPLE_SCALE } from '@/shops/grill/guestbar/fixedSizes'
import { CLIMB_S, dormDoing } from '@/game/staff/dormLife'
import { businessDay } from '@/game/world/weather'
import { RICE_GO_AFTER_MS, riceErrandDue, riceSayNow } from '@/game/kitchen/rice'
import { livingUpstairs, upFutonOf } from '@/game/staff/bossBedUp'
import { CALL_MORE, PHONE_CALLS, type CallScript } from '@/data/phoneCalls'
import { CALLED, callsMarket } from '@/game/people/phoneActs'
import { callFits, callLen } from '@/game/guests/guestCalls'
import { CREW_PHONE, deal, dealFit, newPack, type CrewPhone } from '@/game/staff/idleActs'
import { callS, hungUpAt, orderCall, partOf, toldOf, vansOf } from '@/game/stock/stockTake'
import type { Van } from '@/game/stock/deliveries'
import { orderWords } from '@/data/deliveryText'
import { goodsSaid, hangUp, ON_ORDER, ringUp, TAKING } from '@/shops/grill/stock/onOrder'
import { MARKET } from '@/shops/grill/stock/marketNow'
import { phoneStep, PHONE_STEP } from '@/scene/people/crewPhone'
import { SAURY_MONTHS, skyTomorrow } from '@/game/staff/bossPhone'
import { BOSS_BODY, bossWorn, layBeat, riseBeat, sleepsDown, wakesUp, shaken, shakenAwake, sleepsAgain, relieBeat, RISE_S, changeS, nightwearAt, tieBeat, tieS,
  behindDoorS, liftPose, LAY_S, type MorningBeat } from '@/game/staff/bossStamina'
import { FOLD_BACK, FOLD_BOW, bowLift, bowOver, foldBowStep, layBowStep, unlayBowStep, type Ahead } from '@/game/staff/futonBow'
import { bandOf } from '@/game/staff/bossBand'
import { WAKE_SIT, WAKE_SPECS, WAKE_STRETCH, gather as wakeGather, quiltBack, sitUp, stretchUp as wakeStretchUp, wakeBeat, wakeFace, wakeTotal, WAKE_RUSH_S, WAKE_S } from '@/game/staff/bossWake'
import { SLEEP_TALK, TOSS, faceTurn, heaveAt, rollAt, talkOn, tossOn, tossStart, type TossNow } from '@/game/staff/sleepTurn'
import { typeTimes } from '@/game/world/speechPace'
import { BOSS_RESTLESS, RESTLESS_TOSS, SIGH, WORRY, debtWorry, elbowsPose, nervousLine, restlessFace, restlessOn, restlessStart, sighBreath,
  sleeplessNight, worryDue, worryNow, type RestlessBeat } from '@/game/staff/bossWorry'
import { LYING_AWAKE, WORRY_LINES, nextWorry, worryText } from '@/data/worryLines'
import { carryWay, type Flat } from '@/game/staff/carryWay'
import { crossRoom } from '@/game/staff/directWay'
import { BREATH_UP, OFF_S, STOP_S, STRAIGHT_S, TURN_BACK, edgeUp, faceRound, lieLift, lieTiltOf, offBeat, pillowLeft, straightBow, turnRound, turnStep, upLean, walkAlong } from '@/game/staff/layFromHead'
import { bookSay } from '@/game/staff/bossBook'
import { CLAPS, PRAY_HOLD, amPrayGoes, morningPrayDue, prayBeat, prayHoldFor, prayerKind, prayerPick, praySFor, praysTonight } from '@/game/staff/bossPrayer'
import { hourCalls, praysNow } from '@/game/staff/afterWork'
import { clapSound } from '@/shops/grill/sounds/restroomSound'
import { footDust, newSteps } from '@/scene/effects/DustPuffs'
import { overFloat, settleKind, tillSettled } from '@/game/money/till'
import { BOOK_DAYS, inRed, moneyCues, nightLost } from '@/game/money/moneyWord'
import { TILL_BEAT, countFlicks, inHand, moneyAt, stepAt, stepLen, tillSteps, type TillStep } from '@/game/staff/tillCount'
import { cashNow, coinsShape, dressCash, notesShape } from '@/shops/grill/till/cashModel'
import { noteFlick } from '@/shops/grill/sounds/paperSound'
import { bagToSafe, intoBag, intoSafe } from '@/game/money/safeBox'
import { safeWatch } from '@/shops/grill/rooms/safeWatch'
import { WASH_S, fireFirst } from '@/game/staff/dormWash'
import { WASH, livedIn, washForHim, washTrip } from '@/shops/grill/rooms/dorm/washNow'
import { VISIT_ASKED_S, VISIT_ASK_MS, visitDue, visitLen, visitSeen } from '@/game/staff/ownerVisit'
import { safeClear, safeDropS, safeGo, safeLate, safeNext, safeRewind, safeStartS, safeTripS, safeTurnBack } from '@/game/staff/safeTrip'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { CUFF_PART, reachArm, sleeveCuff } from '@/scene/people/sleeves'
import { applyReach, newFigureReach, undoReach, type FigureReach } from '@/scene/people/bodyReach'
import { AT_THE_DOOR, AT_THE_FIRE, AT_WORK, CARRYING, HIS_NOTCH, LEAN, OVER_THE_LEDGE, POSED, SAT } from '@/game/staff/shortArm'
import { strokeHand } from '@/game/world/catPet'
import { LAY_TIP, layTurn } from '@/scene/people/layHand'
import { hugAt } from '@/shops/grill/guestbar/catMoves'
import { FEED_ORDER, FEED_TALK, FETCH_ORDER, LET_GO, FEED_BEAT, RUB, RUB_NEAR, STROKES, TAKE_AT, WATCH_MOST, beatAt, catSeenDue, crouchOf, feedBeat, feedLen, feedOn, feedTalkDue, fishDown, plateUp, rubHand, type FeedBeat } from '@/game/world/catFeed'
import { mealAsk, mealHis, mealOff } from '@/game/world/catMeal'
import { FISH_K, FISH_URL, makeCatFish, setCatFish } from '@/shops/grill/guestbar/catFish'
import { PLATE_R_W, PLATE_URL, fishOnPlate, makeCatPlate, placeIn, placePlate } from '@/shops/grill/guestbar/catPlate'
const FEET = new THREE.Vector3()
/** (item 1118) whether he's heard a customer's complaint of the wait just now (RUSH), near enough to it (game/staff/crewMood's heardAt): his
 * alarmed face a moment after, not at every complaint wherever he is */
const HEARD_AT = new THREE.Vector3()
const heardRush = (now: number, m: THREE.Object3D | null) => {
  if (!m || now - RUSH.at > 3000) return false
  const p = m.getWorldPosition(HEARD_AT), t = now - heardAt(RUSH, p.x, p.z)
  return t >= 0 && t < 2500
}
import { CREW_BONDS, LODGERS, ON_DUTY, OWNER_AT, OWNER_CHAT, OWNER_HEED, RUSH, SHOP, SPEAKERS, STAFF_TALK } from '@/game/world/shopState'
import { askedBy, COUNTER_CREW, COUNTER_REST, COUNTER_WHO, PAYING, STOOL_HANDS, holdChair, TILL_STOOL_OUT } from '@/shops/grill/till/paying'
import { BAG_OVER, bagOf } from '@/shops/grill/till/bagOver'
import { FAN, FAN_DUTY, fanHolds } from '@/game/world/wallFan'
import { careHolds } from '@/shops/grill/kitchen/counterStore'
import { LIDS_LIE, lidsDue, lidsGo, lidsGoing, lidsHands, lidsHold, lidsLie, lidsReach } from '@/shops/grill/kitchen/lidsStore'
import { HOOD_DUTY, PULL_CLICK, PULL_D, PULL_LET, hoodHolds, hoodJob, newPullPose, pullActs, pullPose, type HoodNow } from '@/game/kitchen/hoodDuty'
import { AIR } from '@/game/world/air'
import { HOOD_ON_LINES } from '@/data/hoodLines'
import { HOOD_CORD } from '@/shops/grill/decor/hoodCord'
import { switchHood } from '@/shops/grill/decor/hearthLamp'
import { onPhone } from '@/shops/grill/till/phoneState'
import { ownerLook } from './closedTalk'
import { OWNER_TURN_S, ownerCalmT } from '@/shops/grill/guestbar/calmRun'
import { BOW_LEN } from '@/game/staff/bow'
import { bowBody, bowHands, bowsFace, bowStep, hailHand, hailHead, toThem } from './ownerBow'
import { keepBook, LEDGER, nibAt, PEN_LEN } from './bossLedger'
import { makeBossPhone, paintBossPhone, showBossPhone } from './bossPhone'
import { cellHands, cellHead, cellPlace, cellUndo, newBossCell } from './bossCell'
import { heardAt } from '@/game/staff/crewMood'
import { crewLoud, crewPace, crewWord, holdFor, mouthAt, mouthOf, typedMs, type Syllable } from '@/game/world/speechPace'
import { faceTime } from '@/scene/kit/speed'
import { Typed } from '@/ui/kit/Typed'
import { FigureHit, GRABBING } from '@/scene/people/FigureHit'
import { glyphCursor } from '@/ui/art/glyphs'
import { Glyph } from '@/ui/art/GameIcons'
/** the skin's own colour on a figure (its BossSkin material's) */
const skinOf = (r: THREE.Object3D) => {
  let c: THREE.Color | null = null
  r.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (!c && m?.name === 'BossSkin') c = m.color.clone() })
  return c ?? new THREE.Color('#d99a68')
}
/** his name tag's words: his role, and his name when he's been given one */
const bossName = () => SPEAKERS.get('owner') ?? '老闆'
/** what's said of him as the pointer's over him, in the page's language: asleep, a press shakes him awake (item 624); up and about, he's
 * taken hold of and carried (item 635). His clothes are chosen upstairs at the closet or the chest (item 636, the owner's 「老闆的衣服要上
 * 樓點衣櫃才能」: a click on him opened them) */
/** (item 1569) the page's language, of the three */
export const langNow = (): 'zh' | 'ja' | 'en' => { const l = document.documentElement.lang; return l.startsWith('ja') ? 'ja' : l.startsWith('en') ? 'en' : 'zh' }
/** (item 1569) where his hands hang (the mitts' middles, blender/boss.py's, his figure's frame) */
export const HAND_HANG_R = new THREE.Vector3(0.315, 0.26, 0.05), HAND_HANG_L = new THREE.Vector3(-0.315, 0.26, 0.05)
/** (item 1569) a hand's offset (from where it hangs, `hang`) put back where it was with his body rolled `a` about its length: kept where it lay
 * under the quilt as he turns over (turned with him, the one coming up came up through it) */
export function counterRoll(v: THREE.Vector3, hang: THREE.Vector3, a: number) {
  const x = hang.x + v.x, z = hang.z + v.z, c = Math.cos(-a), s = Math.sin(-a)
  v.x = x * c + z * s - hang.x; v.z = -x * s + z * c - hang.z
}
/** (item 1568) after the room upstairs's had him up off its futon, how long he'd take to its stair unseen (s): stood up, turned, a few steps */
const UP_LEAVE_S = 3
/** (item 1960) ... and from a visit up there, the longest he's waited for while it's looked at (s): what he had put by, across and down its stair */
const VISIT_LEAVE_S = 24
/** (item 2015) up there for the washing, the longest he's at it while it's looked at (s); and the shop opened, or the player at his fire, with it not all in yet: he takes the rest of it in first, no longer
 * than this (s) */
const WASH_MOST_S = 110, WASH_LATE_S = 13
/** (item 1635) up there alone, how long after he's come up before he's lying under its quilt (s): walked from the stair's head (or the
 * bath's door) to its foot, turned, lain back, the quilt drawn up (DormRoom's OwnerAlone); lying awake is worked out from then */
const UP_ABED_S = 8
const pick3 = (zh: string, ja: string, en: string) => { const l = document.documentElement.lang; return l.startsWith('ja') ? ja : l.startsWith('en') ? en : zh }
/** (item 1635) the worries of the money he said last, and his words lying awake, the latest last (data/worryLines' nextWorry: none of the
 * last few again while another fits); how many of each are kept from being said again for a while */
const WORRIED: number[] = [], SIGHED: number[] = []
const WORRY_RECENT = 4, SIGH_RECENT = 3
const remember = (list: number[], i: number, n: number) => { list.push(i); if (list.length > n) list.shift() }
/** (item 1635) his face worn with a worry of the money a while after it's said (s); his words lying awake as he says them (scene's Typed: a
 * little slower than by day, a breath between, not as slow as in his sleep: 0.6, 1.6); how far down the quilt's slipped, up on his elbows
 * (BOSS_BED.futon.cover: his chest up out of it, turned back at his belly; between drawn up over him, 1, and sat up, COVER_SIT) */
const WORRY_FACE_AFTER = 1.2
export const AWAKE_SAY = { pace: 0.8, breath: 1.3 }
const ELBOWS_COVER = 0.5
/** (item 1635) lying awake, how much of his breath asleep he has (Boss's breathK: lighter, awake) */
export const AWAKE_BREATH = 0.55
/** (dev: `__bossWorry.sleepless = true`, every night he goes to bed alone he lies awake, whatever the cash (false: never); null, as it falls) */
const WORRY_FORCE = { sleepless: null as boolean | null }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __bossWorry: WORRY_FORCE, __bossRestless: BOSS_RESTLESS })
/** (item 1635) as he lies down alone for the night, whether he lies awake (game/staff/bossWorry's sleeplessNight, the cash as it's shown top
 * right): BOSS_RESTLESS his lying awake as it begins, or none; true lying awake */
function lieAwake() {
  const w = debtWorry(SHOP_PURSE.cash()), awake = WORRY_FORCE.sleepless ?? sleeplessNight(w, Math.random())
  BOSS_RESTLESS.toss = null
  BOSS_RESTLESS.now = awake ? restlessStart(w, Math.random(), Math.random(), Math.random()) : null
  return awake
}
const NO_CUES = {}
/**
 * (item 1635) on `dt` seconds lying awake (BOSS_RESTLESS.now; worked out here, downstairs and up there alike): over onto his side and back
 * far more often than asleep (RESTLESS_TOSS; not while he's up on his elbows, nor `held`: shaken, stirring); a sigh or a word of it now and
 * then (data/worryLines' LYING_AWAKE, put in BOSS_RESTLESS.said); up on his elbows a while and down; asleep at last only on his back (on his
 * side still, a moment later: he turns back onto it first). What happened
 */
function restlessTick(dt: number, held: boolean): RestlessBeat {
  const rs = BOSS_RESTLESS.now
  if (!rs) return null
  const ts = (BOSS_RESTLESS.toss ??= tossStart(Math.random(), Math.random(), Math.random(), RESTLESS_TOSS))
  tossOn(ts, dt, !held && rs.up < 0, Math.random(), RESTLESS_TOSS)
  const onBack = ts.to === 0 && ts.t >= RESTLESS_TOSS.move
  const beat = restlessOn(rs, dt, Math.random(), onBack && !held)
  if (beat === 'asleep' && !onBack) { rs.left = 0.25; return null }
  if (beat === 'asleep') { BOSS_RESTLESS.now = null; BOSS_RESTLESS.toss = null }
  else if (beat === 'sigh') {
    const cash = SHOP_PURSE.cash()
    const i = nextWorry(LYING_AWAKE, worryNow(cash, CREW_BONDS.size, false, false, NO_CUES), Math.random(), SIGHED)
    if (i >= 0) {
      remember(SIGHED, i, SIGH_RECENT)
      const sd = BOSS_RESTLESS.said, text = worryText(LYING_AWAKE[i], langNow(), -Math.round(cash))
      sd.text = text; sd.key = (sd.key || 0) + 1; sd.at = performance.now()
      sd.until = sd.at + typeTimes(text, AWAKE_SAY.pace, AWAKE_SAY.breath).end + SLEEP_TALK.up * 1000
    }
  }
  return beat
}
/** (item 1635) scratch: up on his elbows as he's drawn this frame (bossWorry's elbowsPose) */
const EL_POSE = { up: 0, gather: 0, land: 0 }
/** (item 1359) the prayer he said last, of each kind (its index in data/bossLines' PRAYERS): not the same one next time */
const PRAYED: Record<'morning' | 'night' | 'quiet' | 'lean', number> = { morning: -1, night: -1, quiet: -1, lean: -1 }
/** the hands over him (item 624, the owner's 「hover 會變成手的符號，需另外設計 cursor」): shaking him awake, taking hold, holding him up */
const CURSOR_SHAKE = glyphCursor('handShake', [8, 8]), CURSOR_GRAB = glyphCursor('handOpen', [8, 8]), CURSOR_HOLD = glyphCursor('handFist', [8, 8])
/** (item 624) how long he stirs, woken with nothing to get up for, before he's off again (ms); (item 635; how high he's held as he's
 * carried: game/staff/bossCarry's CARRY_HOLD) how near his round's line he must be let down to stand there (else he's put back where he was) */
const STIR_MS = 2600
/** (item 1915) the pointer's ray met no nearer the camera's own height than this (the world's): over it he'd be off to the horizon */
const HOLD_UNDER_EYE = 0.5
/** (item 748) walked by the keys: how long he stands where he's been walked to once they're let go, before he goes back to his place; how
 * near his round's line counts as on it (he may walk it, in the cook table's notch, where the shop's walk map has no room for him) */
const DRIVE_STAY = 14, DRIVE_ROUND = 0.12
/** (item 802) let go of the keys, he stands as he was left, facing as he was turned: on his round's line this long (s) before he's on with
 * his round from there; with the shop open (he's wanted at his fire), this long before he's off back to it */
const DRIVE_GRACE = 2.5, DRIVE_WANTED = 4
const DRIVE_V = new THREE.Vector3()
/** (item 802) a gate's way through, walked by the keys: in from this far inside its doorway's middle (the bar's units, as the crew go in),
 * out to the aisle's middle before it; and how far from that line he may stray, a share of the doorway's width (the rest his body's) */
const DRIVE_GATE_IN = 0.45, DRIVE_GATE_HALF = 0.36
/** (item 802) how far in from the kitchen's edges he may walk its floor (the bar's units): off the bars' bases and the walls as far as the
 * crew are kept off what stands on it (guestbar/service's PASS_ROOM) */
const DRIVE_KITCHEN_EDGE = 0.13
const DRIVE_K = new THREE.Vector3()
/** (item 802) where he is while he's walked by the keys (the world's), for the bar's gates to swing open for him (roasting/barGate) */
const DRIVEN_AT = new THREE.Vector3()
/** (item 1493) drawn in through the first gate and along the till counter (game/staff/firstGate, eased in and out by its spring): his hands
 * drawn in before his belly from this much of it */
const SUCK_HANDS = 0.15
const SUCK_A = new THREE.Vector3(), SUCK_B = new THREE.Vector3(), SUCK_C = new THREE.Vector3()
/** (item 1950) walked by the keys, the bar's gate he's at in his frame's (x, z): how far in its doorway he is (0 to 1; 0, at neither), how far off its
 * middle line he is and the line to keep to through it (the world's metres), the way through as he'd face it (his frame's), and which way `off` runs */
const GATE_BY = { k: 0, off: 0, aim: 0, way: 0, offX: 0, offZ: 0 }
function gateBy(par: THREE.Object3D, x: number, z: number) {
  const a = par.localToWorld(SUCK_A.set(x, 0, z)), ax = a.x, az = a.z, B = GATE_BY
  B.k = 0
  for (let i = 0; i < 2; i++) {
    const L = i ? sideGateLane() : firstGateLane()
    if (!L) continue
    const ox = ax - L.x, oz = az - L.z, out = ox * L.outX + oz * L.outZ, off = ox * L.offX + oz * L.offZ
    const k = i ? throughIn(out, off, SIDE_SQUEEZE) : firstGateIn(out, off)
    if (k <= B.k) continue
    par.worldToLocal(SUCK_A.set(L.x, 0, L.z)); par.worldToLocal(SUCK_C.set(L.x + L.outX, 0, L.z + L.outZ))
    B.k = k; B.off = off; B.aim = i ? sideLine(-out) : FIRST_GATE.aim; B.way = Math.atan2(SUCK_C.x - SUCK_A.x, SUCK_C.z - SUCK_A.z); B.offX = L.offX; B.offZ = L.offZ
  }
  return B
}
/** (item 1950) scratch: where he's left as wide as he is (game/staff/keptOff), and what's by a hand of his. Something this near a place this far out to his
 * side (the world's metres: his hands hang 0.52 out) has them drawn in before his belly and his waddle held back, and as near as his head (HAND_SNUG),
 * held still; not so what he's facing */
const KEPT: [number, number] = [0, 0], HAND_NEAR: Near[] = [], HAND_SIDE = 0.4, HAND_ROOM = 0.2, HAND_SNUG = 0.1
/** (item 1950) how near something stands to either hand of his as it hangs, he at (x, z), his right hand's side toward (rx, rz) (a unit long), the world's:
 * nothing within HAND_ROOM, that */
function byHands(x: number, z: number, rx: number, rz: number) {
  const near = BOSS_BED.near
  let least = HAND_ROOM
  for (let o = -HAND_SIDE; near && o < 1; o += HAND_SIDE * 2) for (let k = near(x + rx * o, z + rz * o, HAND_ROOM, HAND_NEAR) - 1; k >= 0; k--) least = Math.min(least, HAND_NEAR[k].d)
  return least
}
/** (item 1493) where his way crosses the first gate's line ahead of him (game/staff/gateTurn's crossingAhead); walked by the keys, how far
 * to either side of its doorway (past its half width, the world's metres) he goes on holding his turn at it */
const TURN_CROSS: Crossing = { gate: -1, to: 0, side: 0 }, KEYS_TURN_OFF = 0.5
/** (item 1457) Up onto the kitchen's dais and down off it (staff/daisFrame's, in his frame), as high as his round bottom lets him be with none of it in its
 * edge (game/world/daisEdge): his middle's floor it was, and his front went into the edge as he came up to it, his back as he stepped down off it. How he
 * stands just now, for how much higher than for him upright none of him's in the dais's edge (daisNeed) */
const DAIS_STANCE: Stance = { x: 0, z: 0, yaw: 0, lean: 0, rock: 0, wide: 1, tall: 1, size: 1 }
/**
 * (item 1457) Whether how high he stands this frame is as by the dais (`on`: on his way on the floor's level, floorWay, or walked by the keys,
 * groundAt), and on which: how much over the dais's block (on it as his way has it: its block's top, or its boards' at his place; walked by the keys,
 * its boards', and off it the customers' floor's, as much over its block). Each frame anew; not, nothing of the dais's for him
 */
const DAIS_ON = { on: false, up: 0, keys: false }
/** the dais's block's top where he stands on it this frame (DAIS_ON's), the boards' over that (daisNeed's rim), for daisNeed. After daisIn */
const DAIS_HIS: Dais = { pts: DAIS_PTS, top: 0 }
/** (item 1457) as far down as he's taken down the dais's edge on his feet in a frame, walked by the keys (his frame's: a little more than the dais is high) */
const DAIS_FOLLOW = 0.12
/**
 * (item 1457) How much higher than where he stands (`s`: for him upright) he's to be drawn for none of him to be in the dais's edge, his body (`b`) leant,
 * rocked and squashed as it is just now, turned as he faces: nothing away from it, nor over it (his foot's lift off its top, footLift, is the same)
 */
function daisLift(m: THREE.Object3D, s: { x: number; z: number; y: number; yaw: number }, b: THREE.Object3D) {
  const f = BOSS_BED.frame, par = m.parent
  if (!DAIS_ON.on || !f || !par) return 0
  daisIn(f, par)
  const k = DAIS_STANCE, boards = DAIS_BOARDS.y - DAIS_STAND.top
  k.x = s.x; k.z = s.z; k.yaw = s.yaw; k.lean = b.rotation.x; k.rock = b.rotation.z; k.wide = b.scale.x; k.tall = b.scale.y
  DAIS_HIS.top = DAIS_STAND.top + DAIS_ON.up
  return Math.max(0, daisNeed(OWNER_BOTTOM, k, DAIS_HIS, boards - DAIS_ON.up) - s.y)
}
/** (item 652) how near his round's line (his frame) he must come down to be on his round from there, not put somewhere off it */
const ON_ROUND = 0.1
/** (item 804) the least time (s) between two looks for the ground under him as he's moved a little at a time out of the editor */
const PROBE_GAP = 0.25
/** (the whole-day audit's 00:53, item 731's sweep) the most the ground found under him at a stop may stand over where he is (his frame's units,
 * a little over the notch's duckboard): at the one frame he reaches a corner of his walk he's stopped, the ray under his feet's middle met a
 * stool's seat or a counter's edge there, and he stood up on it for that frame (0.58 up), and walked on down off it the next */
const STEP_UP = 0.08
import { crewFaceSheet, crewFrame, faceRange, markFace, ON_STAND, ownShape, setFace, squash as jelly, SQUASH_S, usesSheet, type CrewFace } from '@/scene/people/faceSheet'
import { act as actOut, BESIDE, dropAct, FaceOnly, headGive, HELD_DIP, heightsOn, litFrom, layBody, layHand, newActor, newRoom, newWash, plainHead, pressed, sight, tinted, upright, washHead, type Actor, type HeadSkin, type Room } from '@/scene/people/moodPose'
import { ACT_OF_FACE, bossCue, LIKED, LIKED_NEWS, noCue, quietly, sizeOfFace } from '@/game/staff/moodCues'
import { crossNow, ragingNow } from '@/game/staff/scold'
import { THUNDER_JOLT } from '@/scene/effects/lightning'
import { faceNow, holdFace, newFaceLife, type FaceLife } from '@/game/staff/faceLife'
import type { Acting } from '@/game/staff/acting'
import { layActing, layBodyActing, layHandActing, layHeadActing } from '@/scene/people/crewMotionStore'
import { sprung } from '@/game/staff/fireActs'
import { restPose } from '@/game/staff/moodAct'
import { atEase } from '@/game/staff/player'
import { TURN_RATE, turnEase } from './commuteWalk'
import { NO_POINTER, zr } from '@/scene/interact/htmlProps'
import { warmLater } from '@/scene/render/Prewarm'
import { worldMark } from '@/scene/render/hiddenMatrices'
import { treeLater, treeRaycast } from '@/scene/render/rayTree'
import { NO_RAY } from '@/scene/interact/pickable'
import { CLOTH_MAT, foldedCloth } from '@/scene/props/clothShapes'
import { FAN_FLICK, UCHIWA_URL, fanStroke, uchiwaInHand } from '@/scene/people/uchiwa'
import { FAN_MOVES, canFan, fanBeat, fanBeatOf, fanHome, fanStart, fanStep, type FanMoveKind, type FanNow } from '@/game/staff/bossFan'
import { restWay, tongsBeat, tongsBeatOf, tongsDone, tongsHome, tongsStart, tongsStep, tongsWanted, turnedToRest, type TongsFor, type TongsMoveKind, type TongsNow } from '@/game/staff/tongsRest'
import { DUE, isDue } from '@/game/staff/ownerDue'
import { FAN_LEAN, WAIST_P, WAIST_Q, fanMoving, fanPoseOf, fanRest, holderPose, type FanFrom } from './bossFanPose'
import { GIVE, backOn2, follow, giveWay, type Floor, type GiveWay } from '@/game/staff/giveWay'
import { turnRoom, type TakenAt } from '@/game/staff/turnRoom'
import { GATE_SQUEEZE, steppingAside } from '@/shops/grill/roasting/hearthGuard'
import { counterStand } from '@/shops/grill/roasting/crew'
import { closeOn, gateHands, waddleLeft } from '@/game/staff/gateHands'
import { atGate, backOnWay, byLine, facesGate, standsAt, type AtGate, type OffWay } from './gateWay'
import { FIRST_LINE, SECOND_LINE, atGates, doorLane, drawIn, firstGateLane, firstLineIn, secondLineIn, sideGateLane, waitLag } from './ownerHands'
import { BOSS_TURN, BOSS_TURN_ID, FIRST_GATE, SIDE_SQUEEZE, alongWay, doorIn, firstGateIn, headingThrough, keptOn, keptTo, suckStep, throughIn, turnPace, turnedAlong } from '@/game/staff/firstGate'
import { GATE_LINES, GATE_TURNS, crossingAhead, gateGo, gatesLeft, type Crossing } from '@/game/staff/gateTurn'
import { comesUp, newNearing } from '@/game/staff/gateShove'
import { ownerWay, sideLine } from './ownerWay'
import { fromBar, toBar } from '@/shops/grill/roasting/kitchen'
import { OWNER_BOTTOM, daisNeed, overDais, type Dais, type Stance } from '@/game/world/daisEdge'
import { DAIS_BOARDS, DAIS_FLOOR, DAIS_PTS, DAIS_STAND, daisGround, daisIn, floorWay } from './daisFrame'
import { DRIVE, canJump, driveStep, driveToward, headingOf, noKeys, slide, type DriveGo, type DriveKeys } from '@/game/staff/bossDrive'
import { heldStill, keptOff, notHeld, type Near } from '@/game/staff/keptOff'
import { FOLLOW_STAND_IN, OWNER_VIEW, VIEW_NOW, headAway, ownEyes } from '@/scene/kit/viewNow'
import { atHearth } from '@/shops/grill/kitchen/hearthHands'
import { tapped } from '@/scene/interact/orbitGuard'
import { addArmParts, armOf, ARM_PARTS, bodyRound } from './bossArms'
import { capShare } from '@/game/staff/armReach'
import { keep } from '@/game/system/hotKeep'
import { KINDLED } from '@/shops/grill/kitchen/kindled'
import { TORCH } from '@/shops/grill/kitchen/torchJob'
import { HEARTH } from '@/shops/grill/kitchen/hearthStore'
import { TONGS_AIM, TONGS_HAND, TONGS_OFF, TONGS_TIP, handFor, holdTongs, tongsTo, openOn, lieAt, restTongs, turnTongs } from './bossTongs'
import { bossActs, bossLooks, newBossActing, type BossActing, type FireNow } from './bossActing'
import { DOOR_FROM, doneAtDoor, doorPlace, doorYaw, goThrough, leaveDoor, unbent, type DoorWalk, type How } from './doorRun'
import { SHOP_ME } from '@/game/world/doorHands'
import { pinHand, type Pin } from '@/scene/people/pinnedHand'
import { money } from '@/data/currency'
import { hookRender } from '@/scene/kit/sceneHook'

/**
 * The owner (blender/boss.py): an Overcooked 2 cook (a big round head on a short plump body rounding off underneath, floating mitten
 * hands) with the face on his picture: glasses, moustache, headband, kappōgi and checked trousers. Drawn in the people's soft paint (the
 * same five-tone light and airbrush).
 *
 * While the shop's shut he keeps busy at his grill, moving as Overcooked's cooks do: a waddle when he walks (bobbing up at each step,
 * rocking side to side, leaning in, his hands swinging), a quick lean-forward scurry when he runs, and both hands out in front when he
 * holds something. His day goes round: turning things at the fire with his tongs, a walk down the aisle, fanning the fire from there
 * with his uchiwa, a run back, a wave, a breather. He blinks every few seconds (now and then twice). In developer mode he stands still
 * at his place.
 */
const URL = import.meta.env.BASE_URL + 'models/boss.glb'
/** the small parts: no ink line round them */
/** the head and what's on it, which take no shadow (as the customers' don't): the face's and the glasses' patches are see-through
 * rectangles off the face, and the shadow pass (no alphaTest: they're hashed) cast them whole, black blocks over the eyes (the owner saw) */
const HEAD = /^Boss(Head|Face|Glass|Nose|Moustache|Ear|Hair|Tenugui|Knot|Sideburn|Comb|Cap|Pencil)/
const UNINKED = /(Eye|Shine|Brow|Cheek|Moustache|Mouth|Tongue|Print|Collar|Knot|Band|Cord|Nose|Thumb|Glass|Hem|Tongs|Fan|Sideburn|Pencil|Pin|Towel)/
let made: THREE.Object3D | null = null

// ---- his clothes recoloured (item 376, the owner's 「老闆可客製化服裝」: game/bossOutfit): he's made once; a change of clothes draws his
// atlas's patches of them again (repaintPatch: his body's one picture, the coat, the apron and the trousers in it (textures/boss_regions.png
// says which pixel's which, blender/boss.py), his headband's pictures) and colours his towel's vertices, and nothing else of him is made
// again (his shape, his material, his shader, his bones' picture)
const REGIONS_URL = import.meta.env.BASE_URL + 'textures/boss_regions.png'
/** each part's own colour as painted (blender/boss.py's COAT, APRON, PANTS and the tenugui's), the recolouring's measure */
const PART_BASE: Record<'coat' | 'apron' | 'trousers' | 'headband', [number, number, number]> = {
  coat: [0.96, 0.94, 0.9], apron: [0.12, 0.16, 0.28], trousers: [0.2, 0.25, 0.4], headband: [0.16, 0.22, 0.42],
}
type Pic = CanvasImageSource & { width: number; height: number }
/** what of him is dressed, found as he's made: his atlas's material, the pictures it was made with (his body's, his headband's), his
 * towel's vertices in his one shape (their colour as made, and (item 1352) their places as made: `at`) */
// (item 1770, the owner's 「然後老闆洗出來原本應該是會換了衣服」: kept through a hot update while the game's being worked on (game/system/
// hotKeep): a change to bar.ts ran this file again five times over (12-21 00:01:09), each copy with a DRESS of its own, the room upstairs
// left on an older one: his bath's yukata painted onto a figure no longer drawn, and the one drawn left in his day's clothes)
const DRESS: { mat: THREE.Material | null; body: Pic | null; bands: Pic[]; towel: { geo: THREE.BufferGeometry; from: number; count: number; was: Float32Array; at: Float32Array }[]; worn: string
  /** (item 1244) the regions' picture he was last dressed by, and whether he's in his yukata now (out of his bath, till he's up again) */
  regions: Pic | null; yukata: boolean
  /** (item 1827) his one shape; his head's skin in it (each part's points, the colour it's made with, how high up his face each is), for the red
   * and the blue of what he feels (scene/people/moodPose's washHead); and the copies of him with colours of their own for it, his towel's to be
   * dyed in them too */
  geo: THREE.BufferGeometry | null; skin: Omit<HeadSkin, 'col'>[]; copies: Set<THREE.BufferGeometry> } =
  keep(import.meta.hot, 'dress', { mat: null, body: null, bands: [], towel: [], worn: '', regions: null, yukata: false, geo: null, skin: [], copies: new Set() })
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __dress?: typeof DRESS }).__dress = DRESS
/** (item 1675, the owner's 「老闆醒著的時候如果沒戴眼鏡眼睛就會變成"3"」) whether his face is drawn with his glasses off: his open eyes a 3
 * each (faceSheet's bare sheet), his shut ones as ever; (item 1773) what each of his figures doing his glasses says of them this frame
 * (`says`: the shop's, the room upstairs'; null, not drawn), his face drawn by that (bossSpecs) */
// (item 1770: kept with DRESS, which its face is painted into: the room upstairs takes his glasses off through an older copy as it does his
// yukata, and a copy of its own had his face drawn bare under his glasses)
const BARE = keep(import.meta.hot, 'bare', { on: false, says: [null, null] as (SpecsSay | null)[] })
/** (item 1674) whether he's in his nightwear, bare-headed (layFromHead's lieTiltOf: he lies the flatter for it) */
export const inNightwear = () => DRESS.yukata
/** his face with his glasses off or on: its picture in his atlas drawn over again (nothing else made again: every figure of him shares the
 * atlas, one of them on show at a time); kept as drawn only once it is (his atlas made again meanwhile: tried again the next frame) */
function setBossBare(on: boolean) {
  if (BARE.on === on || !DRESS.mat) return
  const face = crewFaceSheet('boss').image as HTMLCanvasElement
  if (repaintPatch(DRESS.mat, face, on ? (crewFaceSheet('boss', 0, true).image as HTMLCanvasElement) : face)) BARE.on = on
}
/** (item 1918) his face painted again, an expression shown more or less strongly: the one he has on, his glasses on or off, drawn over in his atlas */
function bossFaceAgain() {
  const face = crewFaceSheet('boss').image as HTMLCanvasElement
  if (DRESS.mat) repaintPatch(DRESS.mat, face, BARE.on ? (crewFaceSheet('boss', 0, true).image as HTMLCanvasElement) : face)
}
/** (item 1773) what one of his figures doing his glasses (`who`) says of them as it's drawn this frame, or null as it's not drawn now (let go
 * of, or not on show): his face drawn bare by all that's said (game/staff/specsAside's bareOf), each frame, not set as they came off and
 * back as they went on (the room upstairs let go of with them off never set it back) */
export function bossSpecs(who: 'shop' | 'up', say: SpecsSay | null) {
  BARE.says[who === 'shop' ? 0 : 1] = say
  setBossBare(bareOf(BARE.says))
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __bossBare: BARE })
/** a picture's pixels as made, and a canvas of its size to draw its recolouring in (kept: a click draws in it again) */
const PIXELS = new Map<unknown, { src: Uint8ClampedArray; c: HTMLCanvasElement; g: CanvasRenderingContext2D; d: ImageData }>()
function pixelsOf(img: Pic) {
  let p = PIXELS.get(img)
  if (!p) {
    const c = document.createElement('canvas')
    c.width = img.width
    c.height = img.height
    const g = c.getContext('2d', { willReadFrequently: true })!
    g.drawImage(img, 0, 0)
    const d = g.getImageData(0, 0, c.width, c.height)
    p = { src: new Uint8ClampedArray(d.data), c, g, d }
    PIXELS.set(img, p)
  }
  return p
}
/** which part each of the body's pixels is (0 none, 1 the coat, 2 the apron, 3 the trousers), from the regions' picture at its size */
let partsOf: { img: unknown; at: Uint8Array } | null = null
function regionsAt(regions: Pic, w: number, h: number) {
  if (partsOf?.img === regions && partsOf.at.length === w * h) return partsOf.at
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.drawImage(regions, 0, 0, w, h)
  const m = g.getImageData(0, 0, w, h).data
  const at = new Uint8Array(w * h)
  for (let p = 0; p < at.length; p++) at[p] = m[p * 4] > 127 ? 1 : m[p * 4 + 1] > 127 ? 2 : m[p * 4 + 2] > 127 ? 3 : 0
  partsOf = { img: regions, at }
  return at
}
const dye = (part: keyof typeof PART_BASE, to: [number, number, number] | null) => (to ? { base: PART_BASE[part], target: to } : null)
/** (item 1244, the owner's 「老闆跟員工下班時候也會利用時間去洗澡」) out of his bath, his own nightwear till he's up in the morning. Item 1285,
 * the owner's 「睡衣好看點」: it was his clothes dyed a plain brown (焦茶), his kappōgi's cream collar crossed the wrong way for a robe, the
 * apron's cord and bow and his gold pin left on it, and his tenugui a plain white towel (from over his futon, half his head a blank white,
 * 「貼圖怪怪的」); now a 寝間着 of its own (game/staff/bossOutfit's nightwearPixels: brown cotton in a cream 翁格子, its collar and a soft sash
 * navy, crossed left over right), painted once (NIGHT) and drawn over his body's picture, and his own tenugui as he wears it by day */
const NIGHT: { px: Uint8ClampedArray | null; of: unknown } = { px: null, of: null }
/** his nightwear's picture, painted the first time it's wanted (or while the page is idle before that: nightwearSoon) */
function nightwearOf(img: Pic, partOf: Uint8Array) {
  if (NIGHT.px && NIGHT.of === img) return NIGHT.px
  const p = pixelsOf(img), px = new Uint8ClampedArray(p.src.length)
  nightwearPixels(p.src, px, partOf, img.width, img.height)
  NIGHT.px = px; NIGHT.of = img
  return px
}
/** (painting it is some tens of milliseconds: done while the page is idle once he's dressed, not as he comes out of his bath) */
function nightwearSoon(img: Pic, regions: Pic) {
  if (NIGHT.of === img || typeof window === 'undefined') return
  const go = () => { if (NIGHT.of !== img) nightwearOf(img, regionsAt(regions, img.width, img.height)) }
  const idle = (window as unknown as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback
  if (idle) idle(go, { timeout: 8000 })
  else setTimeout(go, 3000)
}
/** him into his nightwear after his bath, or back into his clothes as he gets up (the same pictures dressed again: nothing made) */
export function setBossYukata(on: boolean) {
  if (DRESS.yukata === on) return
  DRESS.yukata = on
  dressBoss(getOutfit(), DRESS.regions)
}
/** a picture of him drawn again in its dyes (`partOf` null: all of it by the first) */
function repaint(img: Pic, partOf: Uint8Array | null, dyes: (Dye | null)[]) {
  const p = pixelsOf(img)
  recolourPixels(p.src, p.d.data, partOf, dyes)
  p.g.putImageData(p.d, 0, 0)
  repaintPatch(DRESS.mat!, img, p.c)
}
/** him dressed as chosen now and as it changes (an effect's: its clean-up stops it) */
const wearing = (regions: Pic | null) => {
  const go = () => dressBoss(getOutfit(), regions)
  go()
  return subscribeOutfit(go)
}
/** him (as made once) in `outfit`: what's changed since he was last dressed drawn again */
export function dressBoss(outfit: Outfit, regions: Pic | null) {
  if (!DRESS.mat || typeof document === 'undefined') return
  if (regions) DRESS.regions = regions
  const key = outfitKey(outfit) + (regions ? '' : '|plain') + (DRESS.yukata ? '|yukata' : '')
  if (key === DRESS.worn) return
  const was = DRESS.worn ? DRESS.worn.split('|') : OUTFIT_PARTS.map((p) => OUTFIT_DEFAULT[p])
  // (the body's picture left as made while there was no regions' picture to dress it by)
  const wasPlain = DRESS.worn.includes('|plain')
  // (item 1244: into his yukata or out of it, all of it drawn again)
  const swap = DRESS.yukata !== DRESS.worn.includes('|yukata')
  const changed = (...ps: OutfitPart[]) => swap || ps.some((p) => outfit[p] !== was[OUTFIT_PARTS.indexOf(p)]) || (!!regions && wasPlain)
  DRESS.worn = key
  if (DRESS.body && regions && changed('coat', 'apron', 'trousers')) {
    const partOf = regionsAt(regions, DRESS.body.width, DRESS.body.height)
    if (DRESS.yukata) {
      // (item 1285: his nightwear's own picture over his body's)
      const p = pixelsOf(DRESS.body)
      p.d.data.set(nightwearOf(DRESS.body, partOf))
      p.g.putImageData(p.d, 0, 0)
      repaintPatch(DRESS.mat!, DRESS.body, p.c)
    } else {
      repaint(DRESS.body, partOf, [dye('coat', colourOf(outfit, 'coat')), dye('apron', colourOf(outfit, 'apron')), dye('trousers', colourOf(outfit, 'trousers'))])
      nightwearSoon(DRESS.body, regions)
    }
  }
  // (his tenugui as chosen, in his nightwear too (item 1285: it was a plain white towel then): drawn again as its colour's changed, not as
  // he changes)
  if (outfit.headband !== was[OUTFIT_PARTS.indexOf('headband')]) for (const b of DRESS.bands) repaint(b, null, [dye('headband', colourOf(outfit, 'headband'))])
  if (changed('towel')) {
    const to = colourOf(outfit, 'towel')
    const c = to && new THREE.Color().setRGB(to[0], to[1], to[2], THREE.SRGBColorSpace)
    for (const t of DRESS.towel) for (const geo of [t.geo, ...DRESS.copies]) {
      const col = geo.attributes.color as THREE.BufferAttribute
      const a = col.array as Float32Array
      if (c) for (let i = 0; i < t.count; i++) { a[(t.from + i) * 3] = c.r; a[(t.from + i) * 3 + 1] = c.g; a[(t.from + i) * 3 + 2] = c.b }
      else a.set(t.was, t.from * 3)
      col.addUpdateRange(t.from * 3, t.count * 3)
      col.needsUpdate = true
    }
  }
  // (item 1352, the owner's 「老闆在休息時，如果有洗澡一定得換衣服」: his work's hand towel, tucked under his apron's cord at his right, put
  // by with his clothes: in his nightwear it was on him still, a white flap at his hip over the sash (the nightwear's his body's picture
  // painted again, the towel a piece of its own): its vertices all at its middle while he's in it (nothing of it drawn), as made out of it)
  if (swap) {
    for (const t of DRESS.towel) {
      const pos = t.geo.attributes.position as THREE.BufferAttribute
      const a = pos.array
      if (!(a instanceof Float32Array)) continue
      if (DRESS.yukata) {
        let x = 0, y = 0, z = 0
        for (let i = 0; i < t.count; i++) { x += t.at[i * 3]; y += t.at[i * 3 + 1]; z += t.at[i * 3 + 2] }
        x /= t.count; y /= t.count; z /= t.count
        for (let i = t.from; i < t.from + t.count; i++) { a[i * 3] = x; a[i * 3 + 1] = y; a[i * 3 + 2] = z }
      } else a.set(t.at, t.from * 3)
      pos.addUpdateRange(t.from * 3, t.count * 3)
      pos.needsUpdate = true
    }
  }
}

/** where his hands hang at rest (as modelled, the node's own frame) */
const REST = { L: new THREE.Vector3(-0.31, 0.26, 0.05), R: new THREE.Vector3(0.31, 0.26, 0.05) }
/** (item 1135) his fan at the fire: how far out the hand goes, how high over the cook table's top (over the seasonings' rack, its top 0.49),
 * and the paper's tilt about the fan's x (past level, down at the coals beyond the rack: scene/uchiwa's FAN_TILT is level-ish, for a fire
 * right before one) */
const BOSS_FAN_OUT = 0.36, BOSS_FAN_UP = 0.72, BOSS_FAN_TILT = 1.75
/**
 * (item 1561, the owner's 「扇子請配在老闆腰間，有時會放在桌上」) his fan kept on him through business, tucked in at his waist (staff/bossFanPose),
 * drawn for a bout of fanning and tucked back in after; put down in its holder on the table when both his hands are wanted as he fans, or
 * the shop's shut (game/staff/bossFan). `worn`: at his waist just now, for the figures of him made from his copy (BossModel: out on the
 * floor's jobs, upstairs, the viewer's), set by his own frame
 */
export const FAN_WORN = { on: false }
/** (item 1561) shut and at his place, his fan still at his waist this long (ms), not put back at a free moment (at his phone or his book all
 * along): put back now whatever he's at (his hand's busy with it a moment, FAN_WAITS); and if that can't be either (turned away from it), a
 * moment (FAN_HOME_LAST) later it's in its holder anyway, and off he goes (the night's ways out wait for it). Away from his place (out on
 * the floor's jobs), none of it: none of the night's ways out start from there */
const FAN_HOME_WAIT = 5000, FAN_HOME_LAST = 3000
/** (item 1561) how near its holder he must stand to take it from there or put it back (the world's, his feet's middle to its own, flat: at
 * his place in the notch 1.24, the holder on the counter at his front right, its grip at his chin's height, 0.74 of his own out) */
const FAN_REACH = 1.4
/** (item 1561) what he's at with his right hand that waits while it's busy with his fan (and its things not drawn in it meanwhile): his
 * tongs wait too, put out of his hand (below) */
const FAN_WAITS = new Set<string>(['phone', 'book', 'drink', 'taste', 'wipe', 'stretch', 'dab'])
/** (item 1561) scratch for his fan's frame */
const FAN_IS: FanNow = { fanning: false, business: false, bothHands: false, atHolder: false, free: false, dressed: true, seen: true }
const FAN_BEAT = fanBeatOf()
const FAN_FROM: FanFrom = { hand: fanPoseOf(), holder: fanPoseOf(), own: new THREE.Vector3(), start: new THREE.Vector3(), me: new THREE.Vector3() }
const FAN_POSE = fanPoseOf(), FAN_HAND = new THREE.Vector3(), FAN_EUL = new THREE.Euler(), FAN_W = new THREE.Vector3(), FAN_W2 = new THREE.Vector3()
/** (item 1561) scratch for where the fan was in the shop as he left off fanning, in his frame now */
const FAN_M = new THREE.Matrix4(), FAN_AP = new THREE.Vector3(), FAN_AQ = new THREE.Quaternion(), FAN_SC = new THREE.Vector3(), FAN_ONE = new THREE.Vector3(1, 1, 1)
/** (item 1561, development) his fan's state (`st`, his frame's) and a move of it held where it is (`on`: the probes' shots of it a beat at a
 * time set `st.t` themselves): `__bossFan` */
const FAN_PIN: { on: boolean; st: unknown; is: FanNow | null; d: number } = { on: false, st: null, is: null, d: NaN }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __bossFan: FAN_PIN })
type Phase = { act: 'tongs' | 'walk' | 'fan' | 'run' | 'wave' | 'idle' | 'phone'; len: number }
/** his round of the day, in seconds: the fire fanned from his place, turned to it (item 203: he walked 1.7 off down the aisle and fanned the
 * air there, facing the way he faces at home); the run home kept, last, for after a taste or a drink taken down the aisle */
// (and his phone a while, the shop shut and nothing to do (item 475, the owner's 「老闆也會滑手機，有生活感」))
const ROUND: Phase[] = [
  { act: 'tongs', len: 7 }, { act: 'fan', len: 5 }, { act: 'wave', len: 4 }, { act: 'idle', len: 4 }, { act: 'phone', len: 9 }, { act: 'run', len: 0 },
]
/** and while the shop's open, the head chef at his fire (his second cook at the board fetching and skewering): turning what's on it with
 * his tongs, a breath between; what he takes on and off it, and fans, is Roasting's (OWNER_GRILL) */
// (and a run back to it, after a taste or a drink taken down the aisle: at once past it when he's there)
const ROUND_OPEN: Phase[] = [{ act: 'tongs', len: 6 }, { act: 'idle', len: 2.5 }, { act: 'run', len: 0 }]
/** (item 1238) the least while between two things said off his order book (seconds): with his staff in, three beats of it come one after
 * another (the wave, the while stood easy and the phone's, all the book's then) */
const BOOK_SAY = 14
/**
 * (item 1347, the owner's 「老闆在閒置時一直在擦桌子?」) his fan's beat, shut, with his fire cold and the board at his side clean (bossChores'
 * shutAct), every other round: a stretch, his hands from as they hang up over his head (`inX` in, `upY` up, `back` back, his frame's from
 * as they hang (REST): his head 0.60 to 1.06 up in that frame, 0.32 either side at its widest (0.70 to 0.80 up) and 0.14 over 1.0; up 0.78
 * and 0.17 in, they were in it, unseen (tests/e2e/_bossbox1347.mjs, outside git): now 0.28 out either side and 1.12 up, over it, seen from
 * before him and behind), leant back a little at its top (`lean`), held a breath there, swayed, down again at `down`, and his shoulders let go of
 * (`shrug` up a moment after); or, the rounds between, a look round the shop: turned to the room as on his phone, and a little either way of
 * it (`sweep` radians, `rate` its pace), his eyes ahead of his turn as the crew's go where their heads turn (faceLife's `turn`, his face's
 * own life: his face set to look one way or the other by his turn, each change came through a blink, and it was seldom seen)
 */
const STRETCH = { up: [0.3, 1.3] as const, down: [2.6, 3.4] as const, inX: 0.03, upY: 0.86, back: -0.05, lean: -0.1, shrug: [3.5, 4.3] as const }
const LOOK = { sweep: 0.45, rate: 1.1 }
/**
 * (item 1836, the owner's 「每當營業的時候，老闆會自己去開抽油煙機。」) his pull at the hood's cord by his place (decor/hoodCord), as the shop opens and
 * as the night's over (when: game/kitchen/hoodDuty; its beats: pullPose there). In his own frame, the cord to his right and before him (his
 * -x, +z: the hand on that side `handL`, his tongs and his fan the other's): how far he turns to it (`turn`, radians) and leans over into
 * the reach (`roll`), his face a little further round (`head`), tipped back to look up (`up`); his hand's way to it bowed `out` from his
 * side and `fwd` before him, round his head; how far his mitten's turned over on the way (`tip`, about his x: hung down at his side, its
 * fingers up round the bead at its top); and where the bead must be for him to take it (no further from his middle than `far`, flat, between
 * `low` and `high` up): moved out of his reach in the editor, his hand goes up toward the hood (`air`) and it's switched all the same.
 * `say`: how long after the click he says his line (ms), and how long that waits for what he's saying to be said and read
 */
const CORD = { turn: -0.36, roll: 0.09, head: -0.22, up: -0.3, out: 0.045, fwd: 0.05, tip: -2.7, far: 0.75, low: 0.6, high: 1.35, air: [-0.36, 1.06, 0.22] as const, say: [350, 5000] as const }
/** what's going on with the hood this frame (`free` last frame's: worked out as what he's at is), where he is in the pull */
const HOOD_NOW: HoodNow = { open: false, closing: false, hood: false, lit: false, used: false, free: false, minute: 0, out: false, pulling: false }
const PULL_NOW = newPullPose()
/** a pull under way: how far into it (s of the scene's clock), to switch the hood on or off, whether it's clicked yet; how long since it was
 * given up (the player's switched it first: his hand back down from where it is; 0: not); where his palm was as he set out (his frame's) */
type CordPull = { t: number; on: boolean; clicked: boolean; cut: number; from: THREE.Vector3 | null }
const CORD_CUT_S = 0.35
const CORD_W = new THREE.Vector3(), CORD_O = new THREE.Vector3(), CORD_P = new THREE.Vector3(), CORD_X = new THREE.Vector3(1, 0, 0)
/** (item 1347, dev) what he's at this frame, how far into its beat, and how much wiping the board still wants: `__bossNow`, for the checks of
 * his round (tests/e2e/_chores1347.mjs, outside git); what he's at in the end (after his futon, a carry, a word have had their say), whether
 * the board's being used (`used`), whether his futon's routine has him (`bed`) and the face he's showing (`face`) */
const BOSS_NOW = { act: '', t: 0, dirt: 0, used: false, bed: false, face: '' }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __bossNow: BOSS_NOW })
/** (item 1347) how far up his stretch has his hands, this far into the beat (0 as they hang .. 1 over his head) */
const stretchUp = (t: number) => THREE.MathUtils.smoothstep(t, STRETCH.up[0], STRETCH.up[1]) * (1 - THREE.MathUtils.smoothstep(t, STRETCH.down[0], STRETCH.down[1]))
/** (item 1244) how long a walk of his this long takes on the clock (its minutes): he walks on the scene's time, which runs at the game's
 * speed as the clock does (scene/render/FramePacer), a second of it a minute of the clock's at any speed (so not times the speed: at ×4 he'd
 * have been at the bath 50 of its minutes before his turn, and soaked an hour) */
const walkMinutes = (len: number) => len / WALK_SPEED
/** (item 1287) the staff's door on a way through it, by the way's first leg (down from behind it: bossBed's doorIn → doorFront) or its last
 * (up to it: doorFront → doorIn): its plane's 0.25 of that leg's 0.7 from doorIn. (Item 2026: opened and shut by his own hand: staff/doorRun) */
const DOOR_BACK = 0.25 / 0.7
const doorFirst = (pts: THREE.Vector3[]) => { const leg = pts.length > 1 ? pts[0].distanceTo(pts[1]) : 0; return { pts, at: leg * DOOR_BACK, leg } }
const doorLast = (pts: THREE.Vector3[], len: number) => {
  const leg = pts.length > 1 ? pts[pts.length - 1].distanceTo(pts[pts.length - 2]) : 0
  return { pts, at: len - leg * DOOR_BACK, leg }
}
/** (item 1366) the staff's door on a way that goes on up the stair behind it (`up`: its leg through the door ends at `pts[ix]`, the point
 * behind it) or comes down the stair first (its leg through the door starts at `pts[ix]`): its plane as far along as it is */
const doorAt = (pts: THREE.Vector3[], ix: number, up: boolean) => {
  let to = 0
  for (let k = 1; k <= ix; k++) to += pts[k].distanceTo(pts[k - 1])
  const leg = up ? pts[ix].distanceTo(pts[ix - 1]) : pts[ix + 1].distanceTo(pts[ix])
  return { pts, at: up ? to - leg * DOOR_BACK : to + leg * DOOR_BACK, leg, stair: up ? 'up' as const : 'down' as const, ix }
}
/** (item 1391) the staff's door on his way turned back (`pts`: the way he came on, reversed, `len` long): as far from its other end, and the
 * stair behind it the other way about (up it on the way he came, down it first now) */
const doorBack = (dr: NonNullable<BedTrip['door']>, pts: THREE.Vector3[], len: number): NonNullable<BedTrip['door']> =>
  dr.stair && dr.ix !== undefined ? doorAt(pts, pts.length - 1 - dr.ix, dr.stair !== 'up') : { pts, at: len - dr.at, leg: dr.leg }
/** (item 1366) from how far before the staff door's pane he's drawn in turn with the stair behind it (its units: his front, his futon out
 * before him), and from how far behind it he's wholly through (his back's half, a margin; leant back with his futon up the stair, his head's
 * back so much more): drawn then only where its doorway's seen */
const STAIR_NEAR = 1, STAIR_DEEP = 0.4, STAIR_DEEP_LEANT = 0.3
/** onStair's answer */
const ON_STAIR = { y: 0, back: 0 }
/** (item 444) his way to his futon the nights he's worn out, and back: where he is along it; laying it down, asleep, getting up; where its
 * foot is and where he lies down on it (his own frame); how far he's lain back (0 standing .. 1 on his back) */
/** (item 637) 'up': to the staff's door and through it, up the stair to her; 'upstairs': up there (the room upstairs draws him); then 'back' */
/** (item 750) 'awake': shaken awake and sat up, waiting for a word; 'relie': lying back down from there, nothing asked of him */
/** (item 1201) 'toPray': from his futon's foot to the shrine, some nights, before he lays it; 'pray': there, 二拝二拍手一拝; 'fromPray': back to it */
/** (item 1213) 'toTill': over to the till's chair after closing; 'till': up on it taking the drawer up to its float, and down off it; then 'back' */
/** (item 1204) 'toCat': out to a cat calling at the door with a sardine off his table; 'cat': crouched by it, the fish put down, its head
 * stroked; then 'back' */
/** (item 1244) 'bathUp': to the staff's door and through it, up the stair to the bath; 'bathing': up there (the room upstairs draws him:
 * game/staff/dormBath's turn); then 'go' from the door to his futon, or 'upstairs' to her (item 637) */
/** (item 1343) up in his nightwear: 'toDress' to the staff's door and through it, up the stair behind it (item 1366); 'dressing' up there,
 * past the opening at its top, out of sight, changing into his day's clothes; 'fromDress' down it and out again before the door; 'tie'
 * there, his tenugui's knot pulled tight; then the shrine or home */
/** (item 1352) to bed in his day's clothes with his bath had tonight: 'toUndress' to the staff's door and through it; 'undressing' behind it,
 * out of sight, into his nightwear; then 'go' from the door to his futon as from his bath */
/** (item 1639, the owner's 「下班後老闆會把錢都收走不會留...都會把錢拿到2樓保險箱」) home from the till with the night's money in his bag:
 * 'safeUp' to the staff's door and through it, up the stair behind it, as to his bath; 'safing' up there (the room upstairs draws him: game/
 * staff/safeTrip's beats, the bag into the safe); then 'back' down the stair and home, and on with his night (`safeBack`) */
/** (item 1960, the owner's 「有時會跟老闆或是其他員工一起打遊戲」) 'visitUp' the same way up to see those living in, some afternoons and evenings the shop's shut; 'visiting' up there
 * with them (game/staff/ownerVisit, bar's HOME_VISIT, drawn by rooms/dorm/OwnerVisit); then 'back' */
type BedTrip = { phase: 'off' | 'go' | 'lay' | 'sleep' | 'waking' | 'rise' | 'awake' | 'relie' | 'back' | 'up' | 'upstairs' | 'toPray' | 'pray' | 'fromPray' | 'toTill' | 'till' | 'toCat' | 'cat' | 'bathUp' | 'bathing'
    | 'toDress' | 'dressing' | 'fromDress' | 'tie' | 'toUndress' | 'undressing' | 'safeUp' | 'safing' | 'visitUp' | 'visiting'; pts: THREE.Vector3[]; len: number; d: number; t: number
  /** (item 1639) on his way home from the safe upstairs: once home, off to his futon if he's worn out, as from the till */
  safeBack?: boolean
  /** (item 1557) up the stair (or changed behind the staff's door) for the room's free futon, alone: not her (item 637) */
  upAlone?: boolean
  /** (item 1343) the staff's door from his futon's night (his parent's frame): behind it at the stair's foot, and the floor before it; whether
   * he got up in his nightwear (sat up in it: game/staff/bossStamina's nightwearAt); wanted as he dresses (each beat of it quicker) */
  dressAt?: { door: THREE.Vector3; front: THREE.Vector3 }; nightwear?: boolean; rush?: boolean
  /** (item 1364) to the staff's door with his futon in his arms only to put it away behind it (gone to bed in his clothes: no change, no
   * tenugui); how far along his way he stops to turn square to the doorway with it (carried, it's out before him further than the doorway's
   * wall is: turned there in his stride, its corner went into the wall by the door); how far he's bowed over it, folding it and taking it up */
  stow?: boolean; turnAt?: number; bow?: number
  /** (item 1475, the owner's 「不准穿模」) laying it out from its head: whether he's stepped onto it yet (off its head still, wanted, it's
   * rolled up again there, `unlay`, and taken up from there); when he's past where the pillow goes, for it to be put down (bd.t then); up off
   * it, wanted, from where he was and as he was (the rise's stand from there, not from lying where his feet go). Item 1489: as he was, the
   * pillow as far down as it's come too; where he was is where sitting down had him (his legs: the rise's stand puts him there by them) */
  onIt?: boolean; unlay?: boolean; pillowAt?: number; riseFrom?: { legs: number; lie: number; cover: number; pillow: number }
  /** (item 1475) how far he was bowed over it as he'd laid it out, to come up straight from as he steps on */
  bowFrom?: number
  /** (item 1244) his way to his futon as he set off up to his bath (the grill's frame): from its door to it after */
  bathW?: BossBedWay
  /** (item 1287) the staff's door on the way he's on (`pts`, that way): how far along it its plane is, the length of the way's leg through
   * it, and since when he's waited before it for it to slide open (performance.now(); not yet: -1); (item 1366) whether the way goes on up
   * the stair behind it past its plane, or comes down it first, and the point behind the door on it (its index) */
  door?: { pts: THREE.Vector3[]; at: number; leg: number; stair?: 'up' | 'down'; ix?: number }
  foot: THREE.Vector3; feet: THREE.Vector3; off: THREE.Vector3; head: THREE.Vector3; bar: number; lie: number
  /** (item 624) shaken awake with nothing to get up for: till when he stirs, sits up a little and lies down again; till when he's shaken */
  stir?: number; shake?: number
  /** (item 750) his face screwed up till when (shaken in his sleep); the shakes so far and when the last was; shaken enough to sit up (the
   * frame's to do); sat up only (not to get up); sat up awake since when */
  struggle?: number; shakes?: number; shakeAt?: number; wake?: boolean; sitOnly?: boolean; awakeAt?: number
  /** (item 2030) when each of the last three shakes was, the oldest first (performance.now()); how far the quilt's slipped down off his face for them; how far
   * his hands are to it (0 at his sides under it .. 1 on it), to draw it up or put it back */
  shook?: number[]; slip?: number; hold?: number
  /** (item 1568) waking at the quick pace (wanted as he woke, or since): no stretch */
  wakeRush?: boolean
  /** (item 1569) his turning over and his words asleep (game/staff/sleepTurn), this night's; how far over he was as he woke (eased back
   * onto his back as he wakes) */
  toss?: TossNow; wakeRoll?: number
  /** (item 652) the way back being walked is from where the player put him down, not from his futon: he can be taken up again on it */
  home?: boolean
  /** (item 1476) set off home from where he was put: his way then (`pts`, this trip's own), and the way round he's to turn to it where he
   * stands (+1 his yaw growing, -1 shrinking), or 2 while that's still to be looked at (backing along it meanwhile) */
  about?: { pts: THREE.Vector3[]; side: number }
  /** (items 1110, 1111) how far his legs are out along the futon (0 under him .. 1 along it, his hips' part turned forward): sat on it, lying
   * on it, sitting up in it; how far he's leant forward (getting up off it); his glasses off by his pillow */
  legs?: number; lean?: number; specs?: boolean
  /** (item 1285) which way his face turns on his pillow as he sleeps: 1 to his left, -1 to his right (the room's side of him: his futon lies
   * along the wall by the staff's door) */
  roomSide?: number
  /** (item 1201) his way to his futon kept while he's gone to the shrine (to go back by, wanted); which way he faces there; the business day
   * he last went (once a night); how many claps so far */
  goPts?: THREE.Vector3[]; prayYaw?: number; prayDay?: number; claps?: number; prayHold?: number
  /** (item 1243) the morning's prayer, not the night's: home from the shrine (by the bar's gate to his place), not to his futon; since when */
  morning?: boolean; amAt?: number }
/** (item 1201) how far before the shrine's wall he stands to pray (the world's), and how far he bows (radians): measured (tests/e2e/
 * _pray1201.mjs), bowed his head stays out past the shelf's front edge (1.45 out and 0.55 bowed, it went in under the shelf to 2 cm off the
 * wall). (item 1274, the owner's 「鞠躬的樣子過於生硬」: bent at his waist now, not tipped over stiff about his feet: 0.8 at his waist, his front no nearer the wall than 0.5 about his feet took it, measured (tests/e2e/_bow1274.mjs)) */
const PRAY_OFF = 2.2, PRAY_BOW = 0.8
/** (item 1274) how much his head's nod is of his bow's (prayBeat's nod: his head behind his body each way); how far his hands hang
 * forward as he bends (his arm's length, his figure's metres: they hang down, not held out stiff along his sides) */
const NOD_SHARE = 0.5, PRAY_HANG = 0.16
/** (item 1295, the owner's 「要有拜拜合掌的樣子」) his hands palm to palm before his chest as he prays (合掌), from where they rest (REST, his
 * figure's metres): across so their inner faces meet at his middle (tests/e2e/_handshape1295.mjs: the right hand's from 0.258 out to 0.376,
 * the left's from -0.247 to -0.367; each pressed 3 mm past it), up so they're under his chin, forward clear of his chest (its front 0.235 out
 * there, the hands 0.093 deep; from behind him, as he's mostly seen there, his body and his big head hide them still: no arms to show);
 * how far apart each is drawn to clap, and how much lower the right one is as they clap (柏手) */
const GASSHO = { r: -0.261, l: 0.25, up: 0.25, fwd: 0.28, spread: 0.06, low: 0.02 }
/**
 * (item 1343, the owner's 「起床衣服都沒換直接變工作服?」) out before the staff's door in his day's clothes, his tenugui tied fast (game/staff/
 * bossStamina's tieBeat): his right mitten's middle as drawn (his hands' parent's frame, his figure's metres; the left's mirrored), measured
 * (tests/e2e/_headbox1343.mjs): where it hangs; by his ear a little behind it (his head 0.295 out each side at his tenugui's band, 0.78 up:
 * 2 cm off it); either side of the knot behind his head (0.36 behind at 0.71); drawn out `pull` more as he tugs; off his left side lower
 * down; before his apron and down it (his belly's front 0.26 out: 2 cm off it). From each to the next round the side of his head or his
 * body, about their middle (`axisZ`): straight from one to the next went into them (a mitten's 0.07 each way)
 */
const TIE = { rest: [0.296, 0.266, 0.061], side: [0.37, 0.78, -0.12], knot: [0.1, 0.72, -0.41], low: [0.37, 0.62, -0.1], apron: [0.12, 0.38, 0.33],
  apronLow: [0.12, 0.28, 0.33], pull: 0.06, axisZ: -0.01, nod: 0.06 } as const
const easeS = (u: number) => u * u * (3 - 2 * u)
/** from `a` to `b` (`k` 0..1, eased) round the vertical through his middle: its angle, its distance out and its height each the way between */
function tieArc(a: readonly number[], b: readonly number[], k: number, out: THREE.Vector3) {
  const e = easeS(Math.max(0, Math.min(1, k))), z0 = TIE.axisZ
  const a0 = Math.atan2(a[2] - z0, a[0]), a1 = Math.atan2(b[2] - z0, b[0])
  const r0 = Math.hypot(a[0], a[2] - z0), r1 = Math.hypot(b[0], b[2] - z0)
  const an = a0 + (a1 - a0) * e, r = r0 + (r1 - r0) * e
  return out.set(Math.cos(an) * r, a[1] + (b[1] - a[1]) * e, z0 + Math.sin(an) * r)
}
/** (item 1343) his hands' places for the tie (offsets from where they hang, as Boss sets them: `R` his right, `L` his left), and how far his head
 * is bowed for it (a little, as one tying it behind) */
function tieHands(k: number, R: THREE.Vector3, L: THREE.Vector3) {
  const b = tieBeat(k), p = R
  if (b.phase === 'up') { if (b.u < 0.5) tieArc(TIE.rest, TIE.side, b.u / 0.5, p); else tieArc(TIE.side, TIE.knot, (b.u - 0.5) / 0.5, p) }
  else if (b.phase === 'tug') p.set(TIE.knot[0] + TIE.pull * b.apart, TIE.knot[1], TIE.knot[2])
  else if (b.phase === 'smooth') {
    if (b.u < 0.4) tieArc(TIE.knot, TIE.low, b.u / 0.4, p)
    else if (b.u < 0.75) tieArc(TIE.low, TIE.apron, (b.u - 0.4) / 0.35, p)
    else { const e = easeS((b.u - 0.75) / 0.25); p.set(TIE.apron[0], TIE.apron[1] + (TIE.apronLow[1] - TIE.apron[1]) * e, TIE.apron[2]) }
  } else tieArc(TIE.apronLow, TIE.rest, b.u, p)
  // (the left the same, mirrored across him (BossHandR hangs on his figure's +x, BossHandL on its -x); both as offsets from where each hangs)
  L.set(-p.x + TIE.rest[0], p.y - TIE.rest[1], p.z - TIE.rest[2])
  R.set(p.x - TIE.rest[0], p.y - TIE.rest[1], p.z - TIE.rest[2])
  const bow = b.phase === 'up' ? easeS(Math.max(0, (b.u - 0.5) / 0.5)) : b.phase === 'tug' ? 1 : b.phase === 'smooth' ? 1 - easeS(Math.min(1, b.u / 0.4)) : 0
  return bow * TIE.nod
}
/** (items 1306, 1232) the hearts that go up off him as he strokes the cat (their order, for their stagger) */
const LOVE_BITS = [0, 1, 2, 3, 4] as const
/** (item 1274) where his head turns on his neck: its top, up from the bottom of his head's box and back from its middle (of its height,
 * its depth) */
const NECK_UP = 0.12, NECK_BACK = 0.05
/**
 * (item 1274) his head (and his moustache, on a bone of its own beside it) turned `a` about his neck's top (styledBoss's `nod`): forward as
 * it's more than 0; and (item 1285) `turn` about his neck, his face to his left as it's more than 0 (asleep, to the room); set every frame
 * (0: as it rests). Nothing made
 */
const NOD_Q = new THREE.Quaternion(), NOD_E = new THREE.Euler(0, 0, 0, 'YXZ'), NOD_V = new THREE.Vector3()
// (item 1827: and `tip`, over to his right as it's less than 0)
export function nodHead(head: THREE.Object3D | undefined, tache: THREE.Object3D | undefined, a: number, turn = 0, tip = 0) {
  const n = head?.userData.nod as { rest: number[]; neck: number[] } | undefined
  if (!head || !n) return
  NOD_Q.setFromEuler(NOD_E.set(a, turn, tip, 'YXZ'))
  const [nx, ny, nz] = n.neck
  NOD_V.set(n.rest[0] - nx, n.rest[1] - ny, n.rest[2] - nz).applyQuaternion(NOD_Q)
  head.position.set(nx + NOD_V.x, ny + NOD_V.y, nz + NOD_V.z)
  head.quaternion.copy(NOD_Q)
  if (tache && tache.parent === head.parent) {
    NOD_V.set(tache.position.x - nx, tache.position.y - ny, tache.position.z - nz).applyQuaternion(NOD_Q)
    tache.position.set(nx + NOD_V.x, ny + NOD_V.y, nz + NOD_V.z)
    tache.quaternion.copy(NOD_Q)
  }
}
/** (item 1285, the owner's 「老闆貼圖怪怪的」: asleep, his face up at the ceiling was seen from the room edge on, squeezed into a corner of his
 * head, half of it his white towel) how far his head's turned on his pillow as he sleeps, to the room */
const SLEEP_TURN = 0.55
/** (item 1285) the room's side of him as he lies on his futon (his feet at `foot`'s end, his head at `head`'s; on his back he faces from his
 * head to his feet before he lies back, his left a quarter to the left of that): 1 his left, -1 his right; the room's way from the staff's
 * door (`door`, behind it, to `front`, the floor before it: his futon's along that wall) */
function roomSideOf(door: THREE.Vector3, front: THREE.Vector3, foot: THREE.Vector3, head: THREE.Vector3) {
  const hx = head.x - foot.x, hz = head.z - foot.z
  return (front.x - door.x) * -hz + (front.z - door.z) * hx >= 0 ? 1 : -1
}
/** (dev: `__bossPray.on = true`, every night he goes to bed he goes to the shrine first; `__bossPray.am = true`, the morning's prayer at
 * his next free moment, the shop shut, whatever the hour) */
const PRAY_FORCE = { on: false, am: false }
/** (item 1243) the calendar day he last went to the shrine of a morning, when he last tried (no way there yet: tried again a little later),
 * and when it first came due on this page: game/staff/bossPrayer's amPrayGoes, AM_SETTLE_MS after that and the shop's floor map made (item
 * 1422: the page opened of a morning, he set off 4 to 6 s before it was, and with no map his way went by the middles of the two aisles and
 * their corner, on past the shrine and back to it, 19.2 m, with it 15.9; item 1478: nor after 90 s of waiting for it, as he did then) */
const AM_PRAY = { day: -1, tried: -1e9, first: 0 }
/** (item 1422) whether the shop's floor map (roasting/bossBed's) is made: the bar stands on it (with none, nothing does) */
const mapMade = () => !!BOSS_BED.frame && !!BOSS_BED.taken?.(BOSS_BED.frame.localToWorld(fromBar(GRILL_COUNTERS[0].at)), 0.1)
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __bossPray: PRAY_FORCE })
/** (item 1201) where he stands to pray (the world's, on the floor PRAY_OFF out from the wall before the middle of the shrine's shelf) and the way
 * he faces there (toward the wall): the shrine's shelf (its editor piece, 'altar') and the staff's door beside it (its wall's face its plane,
 * the room toward its -x) */
function shrineStand(scene: THREE.Object3D): { at: THREE.Vector3; face: THREE.Vector3 } | null {
  let altar: THREE.Object3D | null = null, door: THREE.Object3D | null = null
  scene.traverse((q) => { if (!altar && q.userData?.editId === 'altar') altar = q; else if (!door && q.name === 'staff-door') door = q })
  if (!altar || !door) return null
  // (item 1243: its world as it stands now, its parents' with it: on a frame before the page's first draw they're all still the world's
  // middle)
  ;(altar as THREE.Object3D).updateWorldMatrix(true, true)
  const box = new THREE.Box3().setFromObject(altar)
  if (box.isEmpty()) return null
  const c = box.getCenter(new THREE.Vector3())
  const d = door as THREE.Object3D
  d.updateWorldMatrix(true, false)
  const o = d.getWorldPosition(new THREE.Vector3())
  const out = d.localToWorld(new THREE.Vector3(-1, 0, 0)).sub(o).setY(0).normalize()
  const off = c.clone().sub(o).setY(0).dot(out)
  return { at: c.addScaledVector(out, PRAY_OFF - off), face: out.negate() }
}
/** (item 624) how far he lifts, stirring (0 lying .. STIR_LIFT: a stir under the quilt, not a sit up through it, item 631): up as he's shaken, down again as he pulls
 * the quilt up over himself (item 2030: game/staff/sleepQuilt's stirOf; it was one slow rise and fall over STIR_MS, begun again from lying at each shake) */
const STIR_LIFT = 0.08
const stirUp = (bd: BedTrip) => (performance.now() < (bd.stir ?? 0) ? STIR_LIFT * stirOf(shookOf(bd)) : 0)
/** (item 2030) how long ago each of the last three shakes of him was (s, the oldest first; none: Infinity), into SHOOK */
const SHOOK = [Infinity, Infinity, Infinity]
function shookOf(bd: BedTrip) {
  const now = performance.now()
  for (let i = 0; i < SHOOK.length; i++) SHOOK[i] = bd.shook ? (now - bd.shook[i]) / 1000 : Infinity
  return SHOOK
}
/** (item 2030) his head behind his shoulders as he's rocked: so long (s), so much of their roll */
const HEAD_LAG = { s: 0.055, of: 0.8 }
/** (item 2030) the quilt as it lies over him this frame (as roasting/bossBed draws it), for his hands on it and for how much of his face it leaves bare; a hand's place
 * on it, the world's */
const QUILT_NOW = newQuilt(), QUILT_W = new THREE.Vector3()
/** (item 2030) are his hands to be on it just now: drawing it up over himself, once its edge has come up past them; pulling it up again after he's shaken; putting it back
 * as he sits up out of it; resting on it at his lap */
function holdsQuilt(bd: BedTrip, cover: number) {
  const ph = bd.phase
  if (ph === 'lay') return cover > PASSES
  if (ph === 'sleep') return holdsAfter(SHOOK[SHOOK.length - 1])
  if (ph === 'waking') { const wb = wakeBeat(bd.t, !!bd.wakeRush); return wb.phase === 'open' ? (1 - wb.k) * (bd.wakeRush ? WAKE_RUSH_S : WAKE_S).open < HANDS.reach : wb.phase !== 'done' }
  return ph === 'awake' || ph === 'relie' || (ph === 'rise' && riseBeat(bd.t).phase === 'sit')
}
/** (item 2030) a palm of his put to its place on the quilt (`p`, as it lies on the futon `on`): `side` 1 toward the futon's +x (his left hand's: he lies on his back, his head at
 * its far end), `k` of the way out to it from under it; what its bone's to be at into `out`, `w` of the way there from what it's at */
export function palmOnQuilt(on: THREE.Object3D | null, p: QuiltPose, hand: THREE.Object3D, palm: THREE.Vector3, side: 1 | -1, k: number, w: number, out: THREE.Vector3) {
  if (!on) return
  const h = handOn(p, OVER_OWNER, k, side)
  palmAt(hand, palm, on.localToWorld(QUILT_W.set(h.x, h.y, h.z)), QUILT_P)
  out.lerp(QUILT_P, w)
}
/** (item 2030) how far his hands are to resting at his lap, by how far the quilt's drawn up (turned back there: 1), and how much of the way there they're put as they're `hold` of
 * the way to it */
export const lapOf = (cover: number) => 1 - THREE.MathUtils.smoothstep(cover, 0.34, 0.66)
export const holdW = (k: number, lap: number) => THREE.MathUtils.lerp(THREE.MathUtils.smoothstep(k, 0, 0.3), k, lap)
const QUILT_P = new THREE.Vector3()
/**
 * (item 2030, the owner's 「棉被會蓋到鬍子以上一點，會比較有可愛感。」) his moustache under the quilt pressed down to `press` of its size, `down` toward his chin and `into` his face
 * (his model's units: its ends turn up either side of his nose, past the quilt's edge; all of it in out of sight, a shake's slip of the quilt off it: a dark speck of it on his
 * cheek otherwise), out at its own again as the quilt slips off it: sprung (`stiff`, `damp` a second), a
 * touch past it and back. Its bone where it rests to begin with (put there each frame), before his head's turned. `short`, how far short of under his nose the quilt is (sleepQuilt's edgeShort; Infinity: none
 * over him); `at`, its own (0 .. 1 and past it, and how fast)
 */
const TACHE = { press: 0.45, down: 0.035, into: 0.045, from: 0.045, to: 0.07, stiff: 260, damp: 17 }
export const newTache = () => ({ k: 1, v: 0 })
export function pressTache(tache: THREE.Object3D | undefined, at: { k: number; v: number }, short: number, dt: number) {
  const to = TACHE.press + (1 - TACHE.press) * THREE.MathUtils.smoothstep(short, TACHE.from, TACHE.to)
  if (!tache || (to === 1 && at.k === 1 && at.v === 0)) return
  // (in steps short enough for it to settle, however long the frame)
  for (let left = Math.min(0.1, dt); left > 1e-6; left -= 0.012) { const d = Math.min(0.012, left); at.v += ((to - at.k) * TACHE.stiff - at.v * TACHE.damp) * d; at.k += at.v * d }
  if (to === 1 && Math.abs(at.k - 1) < 1e-3 && Math.abs(at.v) < 1e-2) { at.k = 1; at.v = 0 }
  const k = (1 - at.k) / (1 - TACHE.press)
  tache.scale.setScalar(Math.max(0.2, at.k)); tache.position.y -= TACHE.down * k; tache.position.z -= TACHE.into * k
}
/** scratch for his tongs in his hand (item 1732): where the old pair was held, in their parent's frame */
const TONGS_POS = new THREE.Vector3(), TONGS_ROT = new THREE.Euler(), TONGS_Q = new THREE.Quaternion(),
  TONGS_ONE = new THREE.Vector3(1, 1, 1), TONGS_M = new THREE.Matrix4(),
  TONGS_G = new THREE.Vector3(), HAND_NOW = new THREE.Vector3(), WRIST_X = new THREE.Vector3(1, 0, 0),
  WRIST_Q = new THREE.Quaternion(), NO_TURN = new THREE.Quaternion(), HAND_WAS = new THREE.Vector3()
/** (item 1829) his tongs as he stands by with them: their teeth up before him, clear of the seasonings' rack (tongsCarry's TEETH_HOME); in his left hand
 * the other way about, while his right seasons or has his fan; and how long they're about going from the one hand to the other (s) */
const TONGS_BY = { tip: -0.35, round: 0.25, pass: 0.24, back: 0.17, toss: 0.05 }
/** (item 1732) reaching with his tongs to what he takes up or sets down, his hand no further out from where it hangs at rest than this (his model's
 * frame: an arm's length) */
const TONGS_ARM = 1.15
/** (item 1829) his tongs turned in his hand back to how he holds them standing by, so much of what's left a second (out to something, they're turned from
 * however he had them to how he's to have them by TONGS_AIM.by, his hand where that puts it, their teeth on the way they go (Roasting's, from where
 * they were) all the time) */
const TONGS_RATE = 14
/** (item 1843) his tongs put down on their rest and taken up off it (game/staff/tongsRest), his model's units: he turns so much of the way round to it for it
 * (`turn`: it's at his right as he faces his fire); it's within his reach so far out from his middle, a little further once he's at it (`reach`, `on`), and not
 * behind him (`round`, radians from his front); his hand on them there so far over their grip (`over`: its palm down on them, clear of the table); their tips
 * so far up half way (`tip`, radians), clear of what's before him; and asked for elsewhere, he doesn't put it off for longer than this (`most`, ms), but to put them
 * down (`last`) */
const REST_HAND = { turn: 0.75, reach: 1.15, on: 1.4, round: 1.9, over: 0.075, tip: 0.3, most: 4000, last: 1200 }
/** what else he'd do with that hand, or turned from his fire: once they're down */
const TONGS_WAIT = new Set<string>(['phone', 'book', 'drink', 'taste', 'wipe', 'stretch', 'wave', 'look'])
/** (item 1977) what he leaves for the phone when there's stock to be rung in and no manager to hand it to: his round's own; and what else has him up and about in the shop, back in a minute
 * (the drawer counted, his prayer, a cat at the door), not on his way to bed or up in the room */
const RINGS_FROM = new Set<string>(['tongs', 'fan', 'phone', 'book', 'wipe', 'stretch', 'wave', 'look', 'idle', 'walk', 'run'])
const SOON_BACK = new Set<string>(['toTill', 'till', 'toPray', 'pray', 'fromPray', 'toCat', 'cat', 'back'])
/** scratch for it: what's so, the hand's beat, where they lie in his frame and how they're turned there, his hand on its way and where he has it otherwise, how
 * they hang from it there, the way their tips go up */
const REST_IS: TongsNow = { want: false, near: false, seen: true, free: true, apart: false }, REST_BEAT = tongsBeatOf()
const REST_FOR: TongsFor = { at: 'idle', duty: false, closing: false, has: false, takes: false, other: false, asked: false, done: true, near: false }
const REST_AT = new THREE.Vector3(), REST_Q = new THREE.Quaternion(), REST_WAY_AT = new THREE.Vector3(), REST_OWN = new THREE.Vector3(),
  REST_UNDER = new THREE.Vector3(0, -REST_HAND.over, 0), REST_AXIS = new THREE.Vector3()
/** (item 1829) how quick his hands are to what he's at next, and his turn round to it (fireActs' sprung: a second) */
const HAND_W = 15, TURN_W = 8
/** (item 1866) ... and along the way to a seasoning's pot, over the food and back, a way eased already (roasting/handDabs) */
const DAB_W = 34
/** (item 1829) seasoning: his hand out over the piece, no further from his middle than this (his own units), so far over its top by what he has
 * in his fingers, and at the least and the most over the table's top (the world's): the hood's mouth is 1.38 over it. One lying down (on the tray by the
 * fire: its top under DAB_LYING), no rack before it, with his hand as low as DAB_LOW. (Item 2024: the third, salting from up high: his mitten's top just under the hood's mouth) */
const DAB_REACH = 0.95, DAB_OVER = { pinch: 0.14, brush: -0.16, spoon: 0.1 } as const, DAB_UP = [0.45, 1.14, 1.27] as const, DAB_LYING = 0.25, DAB_LOW = 0.24
/** (item 1829) scratch: where what he's seasoning is, in his own frame; the feeling's and the acting's, as his head has them together; what
 * staff/bossActing's to know of him this frame */
/** (item 2026) what he does over the cat's bowl, talking on his phone, looking at it (game/staff/crewMotions'), by its own time; on the stair, a tread at a time */
const FEEDS: Said = { id: 'feed', t: NaN, amp: 0.6, free: 0 }, CALLS: Said = { id: 'call', t: NaN, free: 0 }, SWIPES: Said = { id: 'swipe', t: NaN, free: 0 }, HIS_TREADS = newStairActs()
const DAB_V = new THREE.Vector3(), HEAD_SUM = restPose(), ACTS_NOW: FireNow = { him: null!, duty: false, tongs: false, feels: false, fanning: false, clock: 0 }
/** (item 2026) how he comes to the stair's door this frame, and his hand on it; and scratch */
const DOOR_HOW: How = { hands: 'free', broad: true }, DOOR_PIN: Pin = { side: 1, at: new THREE.Vector3(), k: 0, palm: null, arm: true }
const DOOR_ON = new THREE.Vector3(), DOOR_AT = new THREE.Vector3()
/** scratch for carrying him (item 635): the pointer on the screen, its ray, the floor's plane, where it meets */
const RAY_NDC = new THREE.Vector2(), CARRY_RAY = new THREE.Raycaster(), CARRY_PLANE = new THREE.Plane(), CARRY_AT = new THREE.Vector3(), CARRY_OVER = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0)
/** how far in from the futon's foot his feet go as he lies down, so his head comes to the pillow (the bar's units) */
const FEET_IN = 0.29
/** lain on his back, how far up off the floor his pivot (his feet's middle) comes: the mattress and his back's depth (the bar's units) */
const LIE_LIFT = 0.07 + 0.11
/**
 * (item 1475) lain back, how far his hands are let down toward the mattress at his sides (`back`: his figure's own units, back from as
 * they hang) and out from his sides (`out`, all of it by the time he's half way back): the quilt's hem, drawn up over him, goes over them
 * about half covered, and as they hung they came 9 to 10 cm up through it there (let down 0.06, 0.6); let straight down, his round sides
 * took them in up to 3.3 cm (he's widest behind where they hang; as they hang 1.3). So: 7.2 cm under its top at the least, clear of the
 * rest of him by 1.5, 28 cm over the mattress (tests/e2e/_lay1475.mjs outside git: HANDSWEEP)
 */
export const HAND_LIE = { back: 0.14, out: 0.02 }
/** (item 2030) how far out from his sides his hands are, lain back so far (0 stood or sat .. 1): out past them on his way down, in at them again once he's lain (his breath
 * widens him: left out there, they came 4 cm up through the quilt's side at the top of it) */
export const handsOut = (lie: number) => HAND_LIE.out * (THREE.MathUtils.smoothstep(lie, 0, 0.5) - THREE.MathUtils.smoothstep(lie, 0.8, 1))
/** (item 1475) laid out from its head, how far from its foot (the bar's units) he's to be for the pillow to be put down behind him at its head
 * (his back as he stands 0.45 m behind his feet, the pillow 2.0 to 2.36 m from its foot, coming down from half a metre over it); and how
 * long it takes coming down (s: its beat of laying it down, item 1378's, before he stepped on) */
const PILLOW_FROM = 0.7, PILLOW_S = 0.5
const pillowDown = (bd: BedTrip) => (bd.pillowAt === undefined ? 0 : Math.min(1, (bd.t - bd.pillowAt) / PILLOW_S))
/** (item 1475) scratch: along the futon, for its head end (the grill's frame) */
const HEAD_AT = new THREE.Vector3()
/** (item 1364) scratch: where he stands to fold his futon and take it up, FOLD_BACK off its foot (futonBow's; how far he's bowed over it,
 * FOLD_BOW, there too since item 1455, with how he bows into it) */
const FOLD_AT = new THREE.Vector3()
/** (item 1378) his side's outline upright, as he stands at his futon to lay it out (his body's group's own frame, about his feet: [height, how
 * far ahead of his feet the front-most of him is], the world's metres): his triangles' side silhouette, the most of each 4 cm of height and the
 * 2 cm either side of it (tests/e2e/_top1378.mjs; his mittens are inside it). His belly 0.44 out from his feet at 0.5 up, under his big head
 * (0.55 out at 1.26 up) */
const LAY_FRONT: readonly (readonly [number, number])[] = [[0.02, 0.2], [0.06, 0.28], [0.1, 0.33], [0.14, 0.36], [0.18, 0.38], [0.22, 0.39],
  [0.26, 0.4], [0.3, 0.42], [0.34, 0.43], [0.38, 0.43], [0.42, 0.44], [0.46, 0.44], [0.5, 0.44], [0.54, 0.44], [0.58, 0.43], [0.62, 0.42],
  [0.66, 0.41], [0.7, 0.41], [0.74, 0.4], [0.78, 0.39], [0.82, 0.38], [0.86, 0.36], [0.9, 0.34], [0.94, 0.31], [0.98, 0.3], [1.02, 0.34],
  [1.06, 0.37], [1.1, 0.39], [1.14, 0.47], [1.18, 0.53], [1.22, 0.54], [1.26, 0.55], [1.3, 0.54], [1.34, 0.5], [1.38, 0.5], [1.42, 0.5],
  [1.46, 0.49], [1.5, 0.43], [1.54, 0.44], [1.58, 0.43], [1.62, 0.4], [1.66, 0.38], [1.7, 0.35], [1.74, 0.29], [1.78, 0.23]]
/** (item 1378) how far clear of his futon all of him is kept, bowed over it as he lays it out (the world's: his breath's swell, and his
 * triangles between his outline's points, within it), and the most he'll bow */
const LAY_GAP = 0.035, LAY_BOW_MOST = 0.6
/** (item 1378) scratch: his futon's parts' boxes in its own frame, his feet in it; what's before him (its mattress, its quilt, its pillow) */
const LB_BOX = new THREE.Box3(), LB_M = new THREE.Matrix4(), LB_INV = new THREE.Matrix4(), LB_F = new THREE.Vector3(), LB_S = new THREE.Vector3()
const LB_PARTS = ['FutonShiki', 'FutonKake', 'FutonMakura'] as const
const LB_AHEAD: Ahead[] = LB_PARTS.map(() => ({ near: 0, far: 0, top: 0 }))
/** (item 1455) his figure's scale as he's at it (the world's metres a unit of his own frame), and how much higher than his feet all of him is
 * bowed so far, the world's (futonBow's bowLift: up on the front of his round foot, as he's drawn bowed) */
let LB_SIZE = 1
const LB_LIFT = (a: number) => bowLift(a, LB_SIZE)
/**
 * (item 1378, the owner's 「不准穿模」 after item 1364's 「還沒修的」) how far he can bow over his futon as he lays it out, where he stands
 * (`m`, his feet; facing its head): its parts as they're drawn now (BossFuton's: the mattress spread so far, the quilt folded on it at its
 * foot, the pillow once it's put down), each one's box in the futon's own frame, how far ahead of his feet along it and how high over them
 * (the world's), and his outline turned forward about his feet kept LAY_GAP clear of each (futonBow's bowOver). No futon: not bowed.
 * (item 1455: his outline lifted as he's drawn at each bow, up on the front of his round foot (LB_LIFT): bowed about its middle, its front
 * went 6.4 to 6.8 cm into the floor)
 */
function layBow(m: THREE.Object3D, ff: typeof BOSS_BED.futon) {
  const fo = ff.obj
  if (!fo || !ff.on) return 0
  fo.updateWorldMatrix(true, true)
  m.updateWorldMatrix(true, false)
  LB_SIZE = LB_S.setFromMatrixScale(m.matrixWorld).x || 1
  LB_INV.copy(fo.matrixWorld).invert()
  const fs = LB_S.setFromMatrixScale(fo.matrixWorld).x
  LB_F.setFromMatrixPosition(m.matrixWorld).applyMatrix4(LB_INV)
  // (item 1475: off its head, turned to its foot, laying it out from there: what's before him is back along it from his feet)
  const toFoot = LB_F.z > FUTON.L / 2
  for (let i = 0; i < LB_PARTS.length; i++) {
    const p = fo.getObjectByName(LB_PARTS[i]) as THREE.Mesh | undefined, a = LB_AHEAD[i]
    // (not there, or not shown (the pillow till it's put down): before him nothing)
    if (!p?.isMesh || !p.visible) { a.near = Infinity; a.far = -Infinity; a.top = -Infinity; continue }
    if (!p.geometry.boundingBox) p.geometry.computeBoundingBox()
    LB_BOX.copy(p.geometry.boundingBox!).applyMatrix4(LB_M.multiplyMatrices(LB_INV, p.matrixWorld))
    a.near = (toFoot ? LB_F.z - LB_BOX.max.z : LB_BOX.min.z - LB_F.z) * fs; a.far = (toFoot ? LB_F.z - LB_BOX.min.z : LB_BOX.max.z - LB_F.z) * fs
    a.top = (LB_BOX.max.y - LB_F.y) * fs
  }
  return bowOver(LAY_FRONT, LB_AHEAD, LAY_GAP, LAY_BOW_MOST, 0.01, LB_LIFT)
}
/**
 * (item 1364, the owner's 「折好的被子改成抱著走」) his folded futon held in his arms (the world's): level, its foot end toward him, that end
 * `near` out before his feet (his belly comes out 0.42 at its height, more as he waddles: 4 cm clear of it then), its underside `low` off the
 * floor (its quilt's top under his chin, his head's front there 0.3 out); his palms on its far end low down either side (HELD_PALM, its own
 * units: across, up off its underside, out from the mattress's end, a mitten's half its depth and 2 cm: a centimetre, the mittens' backs
 * were 6 mm into that end as he carried it); the pillow on the folded quilt, over the mattress's end nearer him (bossBed's BossFuton,
 * PILLOW_FOLD)
 */
const HELD = { near: 0.48, low: 0.4 }
const HELD_PALM = new THREE.Vector3(0.21, 0.075, 0.054)
/** (item 1364) the folded stack's half its width (its own units: the mattress's, the quilt drawn in to it in his arms), and how much it's
 * pressed in more at its sides as he hugs it (the doorway's clear width is 1.4 m, the stack 1.24 across; the bamboo's pot by the doorway
 * came within 2 mm of its side going in, its rim 1.5 cm under the stack's edge: 2.3 cm off it now) */
const FOLDED_HALF = 0.31, CARRY_SQUEEZE = 0.04
/** (item 1364) on his way with it: leaning into his walk a little only (0.09 without it, at a run 0.26), his waddle's rock halved, and no
 * squash and stretch as he speaks (puffed out 12% for a moment, his belly came into it) */
const CARRY_LEAN = 0.04, CARRY_RUN_LEAN = 0.1, CARRY_ROCK = 0.5
/**
 * (item 1364) how far out before him it reaches (the world's: its far end and his mittens on it), so: where he first tries stopping to turn
 * square to the staff's doorway, clear of the wall either side of it (past the floor before the door CARRY_TURN of the doorway's leg again,
 * its leg's own line on into the room; carryPlanOf looks further out, and round an arc to it, where the stack's way there isn't clear), and
 * from how far off he has the door open, right open (nine tenths of it, its edge left in the doorway is 3 cm further into it than open, and the
 * stack is all but as wide as what's clear)
 */
const CARRY_REACH = 1.5, CARRY_TURN = 0.75
/** (item 1366) his folded futon's stack (the world's): how thick, and how long out from him (0.673 with the pillow on it, 0.833 measured:
 * tests/e2e/_held1366.mjs outside git): tipped up about its near top edge going up the stair, and how far the stair rises under it
 * (stairTrip's carryTiltAt) */
const HELD_THICK = 0.67, HELD_LONG = 0.84
/** (item 1343) his morning's beat (game/staff/bossStamina's MorningBeat) at a phase of his: getting up off his futon, to the staff's door, behind
 * it, out of it, tying his tenugui; none: not his morning's */
function morningBeatOf(bd: BedTrip): MorningBeat | null {
  // (item 1568: waking on it before he gets up: in his nightwear still, as he sits up)
  if (bd.phase === 'waking') return 'sit'
  if (bd.phase === 'rise' || bd.phase === 'awake' || bd.phase === 'relie') { const p = riseBeat(bd.t).phase; return p === 'done' ? 'lift' : p }
  return bd.phase === 'toDress' ? 'toDoor' : bd.phase === 'dressing' ? 'change' : bd.phase === 'fromDress' ? 'out' : bd.phase === 'tie' ? 'tie' : null
}
/** (items 1110, 1111) sat up in his futon: how far back he leans (of lying flat, 0.38 it was, stood up about his feet), and how far up him the
 * quilt is (of pulled up to his chin: pushed down to his lap, his legs under it). (items 1352, 1357, the owner's 「避免棉被穿過身體」: at 0.5
 * its head end stood up through his belly and its swell was as high as his chest, as he sat and as he lay back down; this far down it's
 * over his legs to his lap, and nothing of him through it sat up or lying back: tests/e2e/_quiltsit1357.mjs; item 2030: turned back over itself
 * there, its lining up: sleepQuilt's LAP) */
const SIT_LIE = 0.1, COVER_SIT = LAP.up
/** (dev) sent to bed now, however tired */
const TO_BED = { now: false }
/** (dev: `__bossAway.on = false`, as it was before item 659a's second follow-up: put down away from his place (or carried, or on his way
 * back), still taken to be at his fire, and pulled over to it) */
const AWAY_RULE = { on: true }
/** (item 1056, the owner's 「拖曳過去老闆也可以坐」) the waiting bench: how near one of its free places he must be let go to sit on it (the
 * world's, across the floor); its seat's top over its place's mark (blender/bench.py's SEAT_H, the bench drawn at the customers' size, in
 * the bar's units); how long he sits (s, the least and how much more at random): a short sit with the shop open (it wants him at his fire),
 * a while with it shut; leant back as he sits */
const SIT_REACH = 0.4, BENCH_TOP = 0.29 * PEOPLE_SCALE, SIT_LEAN = -0.07
/** (item 1409) how far he leans out at the counter for what the cashier leans out for (a share of hers: he's round, his belly by the counter's edge),
 * how long his hands take out to it (s: by the first of the register's keys, or they went up to it through its front) and from it to whatever he does next,
 * and how near it they're there (his own measure) */
const PAY_LEAN = 0.5, REACH_S = 0.22, REACH_OFF_S = 0.4, REACH_AT = 0.06
/** (item 1409) a hand `k` of its way to `to` from `from` (into `to`): up first, then over, or over, then down (straight up to the register's keys from where it
 * lay on the marble, it went 2 cm into its front) */
const overTo = (to: THREE.Vector3, from: THREE.Vector3, k: number) => {
  const { smoothstep } = THREE.MathUtils, out = smoothstep(k, 0, 1), up = to.y > from.y ? smoothstep(k, 0, 0.6) : smoothstep(k, 0.4, 1)
  return to.set(from.x + (to.x - from.x) * out, from.y + (to.y - from.y) * up, from.z + (to.z - from.z) * out)
}
/** (item 1409) where his hands are as he gets down off a seat of it (the world's) */
const DOWN_HANDS = { left: new THREE.Vector3(), right: new THREE.Vector3() }, DOWN_D = new THREE.Vector3(), DOWN_S = new THREE.Vector3()
const SIT_OPEN: [number, number] = [8, 5], SIT_SHUT: [number, number] = [40, 25]
const SIT_W = new THREE.Vector3(), SIT_A = new THREE.Vector3(), SIT_B = new THREE.Vector3(), SIT_INV = new THREE.Matrix4()
/** (item 1103) scratch for the till as somewhere to put him: where he's held and its two seats, in its own frame; the way a seat faces */
const TILL_L = new THREE.Vector3(), TILL_S = new THREE.Vector3(), TILL_H = new THREE.Vector3(), TILL_DIR = new THREE.Vector3()
/**
 * (item 1213, the owner's 「每日下班老闆會去把錢收起來，裡面就固定有得找的零錢數。比方10塊、5塊 均10個，諸如此類..」) the night's taking up of
 * the till's drawer to its float (game/money/till's floatOf): `on` from the shop's shutting till it's done (the module's: he's drawn afresh
 * as the shop shuts, SHOP_WAS), `tried` when he last set off for it (performance.now(): not again for TILL_RETRY_MS); (dev: `__bossTill.due`,
 * `hold` his time at the till stood still, his hands settling where that beat has them, for a close look at it)
 */
const TILL_DUE = { on: false, tried: -1e9, hold: false }
const TILL_RETRY_MS = 60000
/** (item 1213) up onto the cashier's chair and down off it (s), and the hop over the climb (his frame's units: its seat's as high as his
 * chest; the cashier's way onto it, roasting/crewWalk's sitBetween, a little slower); how far forward of its middle he sits, toward the
 * counter (the world's, less than none a little back of it: at 0.12 his middle met the drawer's front and its tray by 1.1 to 1.8 cm as it
 * was out, at 0.09 by 1.9 as he leant in a little for the front cups; item 1410: the bigger register's front is up to where he's widest, and
 * met him by 1.2 to 2.1 all the way from 0.065 to -0.01); how far he leans in over the counter (radians) as his hand goes out to the
 * drawer's far side, by how far out his hand is from his middle (the world's: none at TILL_REACH_FROM, all of it at TILL_REACH_FULL; none
 * for the notes counted before him, 0.6 out: leant in for them, his belly came into his own hands; the far compartments are 1 out) */
const TILL_SIT_S = 0.9, TILL_HOP = 0.1, TILL_FWD = -0.025, TILL_LEAN = 0.24, TILL_REACH_FROM = 0.71, TILL_REACH_FULL = 1.04
/** (item 1546, the owner's 「老闆上椅子的時候有點怪」) up onto the chair from beside it on its left (game/staff/counterCrew's chairOn): how long it takes him (s:
 * a little slower than the cashier, the heavier); his hands on the low stool's seat's edge as he pulls it out or pushes it in (each side of its hold along its
 * edge, the world's), and how much slower he is at it than the cashiers (counterCrew's stoolPullK); the getting on as it is this frame */
const TILL_CHAIR_S = 3.2, STOOL_HOLD = 0.07, STOOL_SLOW = 1.4
const TILL_ON = newChairBody()
const GRIP_HANDS = { left: new THREE.Vector3(), right: new THREE.Vector3() }, GRIP_AT = new THREE.Vector3(), GRIP_AX = new THREE.Vector3(), GRIP_FACE = new THREE.Vector3()
/** (item 1213) his bank bag: a flat zipped pouch of navy canvas, a brass zip along its top toward its far edge, a white label toward him;
 * in the till's own units (its money's: the world's twice), longer than a ten-thousand note. Out of his breast at the till, the night's
 * money into it, back into his breast. Made with the rest of him (warmLater): nothing for the renderer to make as it comes out */
const BAG_W = 0.2, BAG_H = 0.024, BAG_D = 0.12
const BAG_GEO = new RoundedBoxGeometry(BAG_W, BAG_H, BAG_D, 1, 0.008)
const BAG_MAT = new THREE.MeshToonMaterial({ color: '#2b3f66' })
const BAG_ZIP_GEO = new THREE.PlaneGeometry(BAG_W * 0.86, 0.006).rotateX(-Math.PI / 2)
const BAG_ZIP_MAT = new THREE.MeshToonMaterial({ color: '#c9a24a' })
const BAG_TAG_GEO = new THREE.PlaneGeometry(0.05, 0.03).rotateX(-Math.PI / 2)
const BAG_TAG_MAT = new THREE.MeshToonMaterial({ color: '#efe9dc' })
if (typeof document !== 'undefined') { const g = new THREE.Group(); g.add(new THREE.Mesh(BAG_GEO, BAG_MAT), new THREE.Mesh(BAG_ZIP_GEO, BAG_ZIP_MAT), new THREE.Mesh(BAG_TAG_GEO, BAG_TAG_MAT)); warmLater(g) }
/** (item 1639) the bag as it's drawn at the till (its middle's foot at its origin), for the room upstairs to put in his hand up the stair to
 * the safe (its programs his own, made with him) */
export function BankBag() {
  return (
    <>
      <mesh geometry={BAG_GEO} material={BAG_MAT} position-y={BAG_H / 2} castShadow />
      <mesh geometry={BAG_ZIP_GEO} material={BAG_ZIP_MAT} position={[0, BAG_H + 0.0006, BAG_ZIP_Z]} />
      <mesh geometry={BAG_TAG_GEO} material={BAG_TAG_MAT} position={[BAG_W * 0.24, BAG_H + 0.0006, BAG_TAG_Z]} />
    </>
  )
}
/** (item 1213) its zip across its top toward its far edge (the till's: its +z), its label toward him, and how far over the zip the money's
 * let go into it (the till's units) */
const BAG_ZIP_Z = 0.032, BAG_TAG_Z = -0.03, BAG_MOUTH_UP = 0.03
/** (item 1213) the money in his hand, drawn as the drawer's is (till/cashModel; item 1978: in the currency shown), one denomination at a time: the most
 * notes and the most coins of it drawn */
const HELD_NOTES = 12, HELD_COINS = 10
/** (item 1213) how far over what his hand's on its drawn middle is (the world's: his mitten's half its height, 0.12 to 0.126 below its
 * middle as posed at the till: tests/e2e/_till1213sink.mjs; at 0.03 it sank through the bag and 4 cm into the counter's marble); how far apart his hands hold a bundle of notes counting it (the world's, from its
 * middle: a note's 0.24 long, and each mitten's inner side 0.1 to 0.13 in from its middle: at 0.09 they went into each other) */
const PALM_UP = 0.13, HOLD_HALF = 0.17
/** (item 1213) the bag lies on the counter turned a quarter round, its length toward the register and its zip on its side by the drawer:
 * the counter's free strip there is between the drawer's front (by its right side) and the desk mat behind (by its far end). His left hand
 * holds its near end (of its length toward him from its middle; of its width out to his left), his right goes to the zip's far part (of its
 * length): the two mittens a length apart, clear of each other (they're 0.18 deep, 0.21 to 0.23 across; the bag 0.4 by 0.24) */
const BAG_HOLD_F = 0.3, BAG_HOLD_X = 0.1, BAG_MOUTH_F = 0.22
/** (item 1213) the drawer about the point the register gives for its front (TILL_COUNT.front, the world's): its tray's top 0.026 over it and
 * its front panel's inner face 0.056 toward him (its outer face 0.11, its top 0.074 over it). His belly's right against that panel, so his
 * right hand's never in front of it: it waits over the tray's front corner, and shuts the drawer from inside its front, its mitten's back
 * (0.098 behind its middle) just in from the panel (measured: tests/e2e/_till1213sink.mjs, scratch front.mjs) */
const TRAY_UP = 0.03, PANEL_IN = 0.047
/** (item 1213) scratch for his hands at the till (the world's) */
const TF = new THREE.Vector3(), TS = new THREE.Vector3(), TB = new THREE.Vector3(), TM = new THREE.Vector3(), TG = new THREE.Vector3()
const TC_R = new THREE.Vector3(), TC_L = new THREE.Vector3(), TP = new THREE.Vector3(), TQ = new THREE.Vector3(), TO = new THREE.Vector3()
const TD_R = new THREE.Vector3(), TD_L = new THREE.Vector3(), TK = new THREE.Vector3(), TW_R = new THREE.Vector3(), TW_L = new THREE.Vector3()
/** (item 1213) his taking the till up (Boss's `tillTrip`): since when (for being called back); the chair's seat (a little forward on it,
 * TILL_FWD) and his place on the floor behind it (his parent's frame); the way he faces sat on it, and faced as he came to it (yaw); the
 * same facing in the world; what he's at ('sit' up onto the chair, 'pre' the bag out as the drawer comes out for him, 'step' a compartment
 * (`at` which, `t` its clock), 'post' the drawer pushed home and the bag put away, 'rise' down off the chair) and the compartments; whether
 * the one he's at has had its money moved; all he's taken (out less what's put in); when he said so; the drawer out for him; the flicks
 * counted; where his palms were as he started on what he's at (the world's: each move begins from there) and on which; `minded` (item 1409): only up off
 * that seat of its and home, his while there over (put there by the player) */
type TillTrip = { since: number; seat: THREE.Vector3; stand: THREE.Vector3; yaw: number; yaw0: number; faceW: THREE.Vector3
  stage: 'pull' | 'sit' | 'pre' | 'step' | 'post' | 'rise' | 'push'; t: number; steps: TillStep[]; at: number; moved: boolean; took: number; saidAt: number
  said: boolean; drawer: boolean; flicks: number; fromKey: string; fromR: THREE.Vector3; fromL: THREE.Vector3; minded?: CounterSeat
  /** (item 1546) last frame's way onto his seat (0 stood by it .. 1 sat), for his squash and stretch as he springs and lands (counterCrew's chairHop); how far out
   * the low stool was as he took hold of it */
  lastK?: number; fromK?: number }
/** (item 1213) eased from `a` to `b` as `k` goes 0..1, lifted `lift` over the way between (the world's), into `out` */
const arcTo = (out: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3, k: number, lift: number) => {
  const x = Math.min(1, Math.max(0, k))
  return out.copy(a).lerp(b, x * x * (3 - 2 * x)).addScaledVector(UP, lift * Math.sin(Math.PI * x))
}
/** (item 1546) down off the till's seat at (x, y, z) (`par`'s frame, his parent's): home the way the cashier comes (BOSS_BED.till, the other way round), those
 * on it standing aside */
/** (item 1546) of the way from where he stands by the till's chair to its seat, how near that he's in the narrow way in to it behind the low stool (the
 * way's CHAIR_SIDE.lane of the 0.55 of it) */
const TILL_TIGHT = 0.8
/** (item 1546) whether he's in along behind the low stool to the till's chair, up onto it or down off it, or out again (`phase` his bed trip's, at `x`, `z`
 * in his frame): his hands drawn in before him (staff/ownerHands' squeeze). Hanging at his sides, the one went into the stool's legs and the other the
 * takeaways' bags on the barrel as he turned to the counter, and into the chair's legs as he got up; and up onto the stool and down off it, the one on its
 * side 2 cm into its seat (its way in's his own, beside it on the kitchen's floor) */
function tillTight(tr: TillTrip, phase: string, x: number, z: number) {
  if (phase === 'till') return tr.stage === 'sit' || tr.stage === 'rise'
  if (tr.minded === 'stool') return false
  return (phase === 'toTill' || phase === 'back') && Math.hypot(x - tr.stand.x, z - tr.stand.z) < TILL_TIGHT * Math.hypot(tr.seat.x - tr.stand.x, tr.seat.z - tr.stand.z)
}
function tillHome(par: THREE.Object3D | null, x: number, y: number, z: number, bd: BedTrip) {
  const frame = BOSS_BED.frame
  const w = frame && par && BOSS_BED.till ? BOSS_BED.till(frame.worldToLocal(par.localToWorld(new THREE.Vector3()))) : null
  if (w && frame && par) {
    const way = w.path.slice().reverse()
    bd.pts = [new THREE.Vector3(x, y, z), ...way.slice(1).map((p) => par.worldToLocal(frame.localToWorld(p.clone())))]
    BOSS_BED.wayW = way.map((p) => frame.localToWorld(p.clone()))
  } else bd.pts = [new THREE.Vector3(x, y, z), new THREE.Vector3()]
  bd.len = lengthOf(bd.pts); bd.d = 0; bd.t = 0
  bd.phase = 'back'; bd.home = true
}
/**
 * (item 1204, the owner's 「然後新增觸發事件，會有貓咪在門口喵喵叫，老闆都會拿魚去餵食。」) his going out to a cat calling at the door (bar's
 * CAT_FEED; guestbar/strayCat the cat; game/world/catFeed his beats there): since when (for being called back); where he crouches (his parent's
 * frame) and the way he faces there (yaw, to the cat); how far into his beats by it he is (s); how far through taking it off his table he is
 * (s, before he sets off); whether he's said his word to it. (Item 1225, the owner's 「超怪，盤子都沒有」) The fish on a plate, in both his
 * hands: his beats' order (feeding it, or out only for the plate left there: FETCH_ORDER); whether the plate's in his hands; how far through
 * putting it down on his table he is, home (s); how long he's watched it eat (s); how far along his way his cook table is (his parent's
 * units: his first leg, from his place to it), where the plate lies on it (the world's: its foot's middle) and the way he faces it there
 * (yaw, his parent's frame), and where he stands to it (the world's)
 */
type CatTrip = { since: number; stand: THREE.Vector3; yaw: number; t: number; grab: number; talk: number
  order: readonly FeedBeat[]; has: boolean; stow: number; held: number; at: number; table: THREE.Vector3; tableYaw: number; tableStand: THREE.Vector3
  /** (item 1367) whether he's rubbing (or has rubbed) its belly, it rolled over for him */
  rubbed: boolean
  /** (item 1430) the way in's frame in his parent's: where it's from, as high as the room's floor (under that, he's on the door's steps or out
   * past them), and one of its units out to the street */
  door: { at: THREE.Vector3; out: THREE.Vector3 }
  /** (item 1733) the shop's way in on his way, slid open and shut behind him by his free hand, the plate in his other (staff/frontDoorHand) */
  gate?: FrontGate
  /** (item 1893) how far he's come up to the cat to stroke it as it eats (0..1: PET_NEAR, PET_LEAN, PET_TURN) */
  near?: number }
/** (item 1204) not off to a cat again (called back, or it went) for this long (ms); how long after its first call he goes (ms: he's heard a
 * call or two first); how long he takes over the plate off his table (s), his hands on it GRAB_AT into it; (item 1225) how long he takes
 * over putting it back down there, home (s: off his hands 1 - GRAB_AT into it); half of either his hands' way out to it or back from it
 * (REACH_WAY_R, _L: up his sides and over the table, 1.2 m, half again as far as straight there: it was 0.5 s, and a little quick even so);
 * the plate's way up off the table to before him (LIFT_WAY: out from under the hearth's ledge, up, in to him, 0.5 m) 1.2 s, and so back down */
const CAT_RETRY_MS = 4000, CAT_HEAR_MS = 2200, CAT_GRAB_S = 2, GRAB_AT = 0.4, STOW_S = 1.9
/** (item 1225) where the plate's taken up off his cook table and put back (the world's, from his place in the shut shop: forward, and out
 * to the side the fire's on): on its top before the fire, clear (nothing within 20 cm of its middle, the table's top level there:
 * tests/e2e/_cattable1225b.mjs), 3 cm nearer the fire's bowl than it was first (his right mitten on it was in the big bowl's flared side
 * beside it: _catfit1225e.mjs, his mittens' faces sampled across); and where he stands to it, back out of the narrow way between the
 * counters before the fire, 0.80 short of it (stood in there, his mittens hanging at his sides were in the counters either side of him, the
 * left one 23 cm: _catfit1225c.mjs, looking out level from his middle to each of their points), his hands clear of all there as they
 * hang, and on his way to it from his place facing it. Item 1476: 10 cm further over to his place's middle than that (tests/e2e/_trips1476
 * outside git: there his belly was 2 to 3 cm into the cook table's end beside him, his mitten on that side 8 cm as he went over to it) */
const TABLE_AT = [0.885, 0.904] as const, TABLE_STAND = [0.428, 0.14] as const
/** (item 1225) by his cook table the plate's held up this high over the table's top (the world's): before him there, the hearth's ledge
 * and what's on it reach in within its rim (the ledge's edge, the lemon's dish and its wedges, the seasoning box), up to 0.231 over the
 * top, 1.9 cm under its foot (at 0.2 they were in it, 0.5 to 2 cm over its foot, and the first of his turn away swept it through them);
 * the big bowl's rim he turns over going and coming (0.17) well under it; so within HIGH_NEAR of where he stands to it, down to his carry
 * by HIGH_FAR (item 1458: past the serving counter's corner by then, in the aisle; from 0.35 to 0.85, the mitten out beside it was in the
 * counter's top there as he turned, 2.6 cm)
 */
const TABLE_HIGH = 0.25, HIGH_NEAR = 1, HIGH_FAR = 1.9
/**
 * (item 1225) the plate's way up off his table to before him (and back down onto it), the points it goes by: in the table's frame (from
 * the plate's spot: on toward it from where he stands to it, out to the big bowl's side (the frame's (-z, x) of that), up over the
 * table's top). The hearth's ledge stands out over the table beside the plate's spot (its underside 0.175 over the top, its edge 12 cm
 * from the plate's middle), and the big bowl's on its other side: lifted straight up it went into the ledge, and taken from the table
 * to before him it went through what's on the ledge (0.7 to 5 cm over its foot). So it's drawn out from under the ledge a little up
 * off the table, up there (its rim 2.9 cm off the ledge and clear of the bowl, all the way up: tests/e2e/_shaft1225.mjs, each face
 * there cut to the heights it's up through), and in to him at TABLE_HIGH
 */
const LIFT_WAY: readonly (readonly [number, number, number])[] = [[0.08, 0.07, 0.04], [0.08, 0.07, TABLE_HIGH]]
/** (item 1225) how near square to his cook table he's turned before his hands go out to the plate on it, or back to his sides from it (rad):
 * turned to it as he came to it, he was still 20° off it as they went, and their way (REACH_WAY_R, _L: in the table's frame) went 5 cm
 * into his own side */
const SQUARE_TO = 0.05
const squareTo = (yaw: number, to: number, within = SQUARE_TO) => Math.abs(Math.atan2(Math.sin(to - yaw), Math.cos(to - yaw))) < within
/** (item 1476) how near turned to his cook table he is at his place before he steps over to it for the plate (rad): turning as he went over,
 * the mitten hanging on that side swung out into the table's end beside him */
const TURN_FIRST = 0.15
/** (item 1476) set off home from where he was put (item 652) facing well off his way (more than ABOUT_FROM, rad): turned to it where he stands
 * first, the way round his hands sweep clear of all there (game/staff/turnRoom, on the shop's map of what's at his hands' height, bossBed's
 * HANDS_BAND: his hands before him, ABOUT_REACH from his middle, ABOUT_SPREAD either side of straight before him, ABOUT_HALF each way, the
 * world's measure; as they're drawn in by the gates, and as far out as they hang at his sides); neither way round clear, backed along his way
 * first (ABOUT_BACK of his pace), facing as he was, to where one is, ABOUT_BACK_MOST at most (then turned the short way regardless). His way's
 * heading looked at ABOUT_LOOK on along it. Let go of by the keys just in through the first gate, facing out, he'd turned about as he set off
 * home, his hands before him swept 5.8 cm into the till counter's end (the warmer as near on the other side); now he backs 0.75 there and
 * turns by the till's side, clear of it. (On the map from the floor up, the kitchen floor's edge, a step up, is a line of taken squares the
 * kitchen's whole length beside the doorway: he'd backed the most, 1.5, every time) */
const ABOUT_FROM = 1, ABOUT_REACH = 0.58, ABOUT_SPREAD = 0.3, ABOUT_HALF = 0.09, ABOUT_BACK = 0.5, ABOUT_BACK_MOST = 1.5, ABOUT_LOOK = 0.2
const ABOUT_P = new THREE.Vector3(), ABOUT_W = new THREE.Vector3()
const ABOUT_AT = { par: null as THREE.Object3D | null, wsc: 1 }
/** whether something stands on the shop's map in the square `half` each way round (x, z) of his frame (ABOUT_AT's) */
const aboutTaken: TakenAt = (x, z, half) => {
  const par = ABOUT_AT.par, at = BOSS_BED.handsTaken ?? BOSS_BED.taken
  return !!par && !!at?.(par.localToWorld(ABOUT_W.set(x, 0, z)), half * ABOUT_AT.wsc)
}
/**
 * (item 1225; item 1995: his left's alone, BossHandR's no longer in it) each palm's way out to the plate's near rim on his cook table (and back), between where it hangs and the rim: the points it
 * goes by, in the table's frame where he stands to it (forward of his feet to it, out to that hand's side, up over them; the world's: he's
 * turning to it still as he starts, and his hands' way turned with him, BossHandL's went into the table's edge). Stood there,
 * his hands hang just under the table's edge (its top 0.56 to 0.68 over his feet, its edge running across before him from one side to the
 * other, nearest at his hands); the fire's bowl and the hearth's frame (0.88) are on BossHandR's side, the narrow way he's stood in going
 * on before him on that side, and the big bowl (its rim 0.84) on BossHandL's. So each is drawn back a little, out from under the edge, up
 * along his side, and on over the table to over the rim and down onto it: BossHandR low over the narrow way, BossHandL up over the big
 * bowl's rim (its mitten's foot 2.5 cm over it). Each mitten's its own shape about its palm (BossHandR's comes on forward of it, BossHandL's
 * goes back), so the two ways aren't the one's mirror. Straight there or round his belly, his mittens went 5 to 6 cm into the table's edge
 * and the hearth's frame. (tests/e2e/_catpath1225.mjs found these: every 3 cm, where each mitten as it's drawn fits, kept 1.2 cm off all
 * there and 0.8 cm off his body leant to the table, and the shortest way through; tests/e2e/_catself1225.mjs checks them, every frame:
 * BossHandL's over the big bowl's drawn 2 cm further out than found, as he leans more to the table than the search had him, his face 1.5 cm
 * into its mitten as it went by)
 */
const REACH_WAY_L: readonly (readonly [number, number, number])[] = [[0.08, 0.52, 0.5], [0.02, 0.55, 0.56], [0.01, 0.55, 0.66], [0.04, 0.52, 0.76], [0.12, 0.51, 0.87], [0.25, 0.42, 0.98], [0.5, 0.18, 0.99], [0.6, 0.1, 0.9]]
/** (item 1225) a way's points, worked out (WAY_A, WAY_B: each pass of cutting its corners from the one to the other) */
const WAY_MAX = 64, WAY_A = new Float64Array(WAY_MAX * 3), WAY_B = new Float64Array(WAY_MAX * 3)
/**
 * (item 1225) a palm `k` of its way (0..1, at an even pace along it) from `a` to `b` by `way`'s points (REACH_WAY_R, _L: his frame, his feet
 * `o`, his facing `f`, out to that hand's side `out`, all the world's), its corners rounded (each cut a quarter of the way along both its
 * legs, twice over), into `res`
 */
function reachWay(way: readonly (readonly [number, number, number])[], a: THREE.Vector3, b: THREE.Vector3, o: THREE.Vector3, f: THREE.Vector3,
  out: THREE.Vector3, k: number, res: THREE.Vector3) {
  let A = WAY_A, B = WAY_B
  const ax = a.x - o.x, az = a.z - o.z, bx = b.x - o.x, bz = b.z - o.z
  A[0] = ax * f.x + az * f.z; A[1] = ax * out.x + az * out.z; A[2] = a.y - o.y
  let n = 1
  for (let i = 0; i < way.length; i++) { const w = way[i]; A[n * 3] = w[0]; A[n * 3 + 1] = w[1]; A[n * 3 + 2] = w[2]; n++ }
  A[n * 3] = bx * f.x + bz * f.z; A[n * 3 + 1] = bx * out.x + bz * out.z; A[n * 3 + 2] = b.y - o.y; n++
  for (let pass = 0; pass < 2; pass++) {
    B[0] = A[0]; B[1] = A[1]; B[2] = A[2]
    let m = 1
    for (let i = 0; i + 1 < n; i++) {
      for (let c = 0; c < 3; c++) { const p = A[i * 3 + c], q = A[i * 3 + 3 + c]; B[m * 3 + c] = 0.75 * p + 0.25 * q; B[m * 3 + 3 + c] = 0.25 * p + 0.75 * q }
      m += 2
    }
    B[m * 3] = A[n * 3 - 3]; B[m * 3 + 1] = A[n * 3 - 2]; B[m * 3 + 2] = A[n * 3 - 1]; m++
    const t = A; A = B; B = t; n = m
  }
  let L = 0
  for (let i = 1; i < n; i++) L += Math.hypot(A[i * 3] - A[i * 3 - 3], A[i * 3 + 1] - A[i * 3 - 2], A[i * 3 + 2] - A[i * 3 - 1])
  let d = THREE.MathUtils.clamp(k, 0, 1) * L, i = 1, seg = 0
  for (; i < n; i++) {
    seg = Math.hypot(A[i * 3] - A[i * 3 - 3], A[i * 3 + 1] - A[i * 3 - 2], A[i * 3 + 2] - A[i * 3 - 1])
    if (d <= seg || i === n - 1) break
    d -= seg
  }
  const u = seg > 1e-9 ? Math.min(1, d / seg) : 1
  const fa = A[i * 3 - 3] + (A[i * 3] - A[i * 3 - 3]) * u, fb = A[i * 3 - 2] + (A[i * 3 + 1] - A[i * 3 - 2]) * u, fc = A[i * 3 - 1] + (A[i * 3 + 2] - A[i * 3 - 1]) * u
  res.copy(o).addScaledVector(f, fa).addScaledVector(out, fb)
  res.y = o.y + fc
  return res
}
/** (item 1225) going to his cook table for it and coming home with it, turned to the table for the last of his way to it (his way home comes
 * in to it across the hearth's ledge: walking the way he goes, the plate before him swept over the jars there, the lemon, the spoons in
 * them); and how far he leans to it as he reaches out over it (radians, back up by the middle of his lifting it), and walking with the
 * plate (upright: leant in as he walks anyway, his belly came forward to it)
 */
const TURN_NEAR = 0.4, TABLE_LEAN = 0.08, PLATE_WALK_LEAN = 0.03
/** (item 1204) crouched by it: how far he bends forward at his waist (radians: his hips' part kept upright, the bend at the joint), and how
 * much of its height his hips' part gives up (his legs folded under him: it's shorter and a little wider) */
const CAT_LEAN = 0.42, CAT_SQUAT = 0.3
/** (item 1225) the plate in his hands (the world's): his palms' middles out past its rim's edge on its near half, GRIP_TURN round from
 * either side toward him (by his table the fire's bowl is on its one side and the big bowl on its other: a palm either side of it, his
 * mittens were in them; their inner edges 6.5 cm apart), up over its foot (his mittens' lower edges just over it: at 0.07 they were 5 cm
 * into the table under it, and the street); carried before him at the top of his belly (its middle CARRY_F out from his feet, PLATE_UP over
 * his palms' at rest: his mittens on its near rim off his belly's front, 0.38 there; carried as low as his hands hang and 0.46 out, its near
 * half was in his belly, 0.45 out at its height: tests/e2e/_catbody1225.mjs), bobbing a little with his steps; going down, held out over
 * where it's to go; let go of, how far his palms lift and draw off its edge; taken up again, how far it's lifted off the street before he's
 * up */
const GRIP_OUT = 0.005, GRIP_UP = 0.14, GRIP_TURN = 0.87, CARRY_F = 0.69, PLATE_UP = 0.31, PLATE_BOB = 0.008, PRESENT_H = 0.18, PUT_LIFT = 0.06, GRIP_AWAY = 0.03, TAKE_LIFT = 0.12
const GRIP_COS = Math.cos(GRIP_TURN), GRIP_SIN = Math.sin(GRIP_TURN)
/**
 * (item 1321, the owner's 「老闆端盤子…感覺都不是很自然」: carried, his two fists were together over its near half before his chest, off it
 * (his mittens' feet 1.8 cm over its rim), and it was in close under them: his belly's round out under it nearly as far as its near rim (its
 * widest 0.47 out from his feet, a third of the way up him; the rim 0.50 out), so from over the street it looked sunk in his belly and apron:
 * tests/e2e/_carry1321.mjs) away from his cook table it's carried CARRY_OUT further out (its near rim 0.61 out: 14 cm past his belly's
 * widest), and held a hand either side of it: its palm turned in to the rim, its thumb up over it, the mitten down beside and under it (the
 * rim a little into its palm); GRIP_SIDE_TURN round from either side toward him, its palm's middle GRIP_SIDE_R out from the plate's middle,
 * GRIP_SIDE_H over its foot, its palm tipped up GRIP_SIDE_TIP. Near the street (putting it down, taking it up) the mitten's drawn up the rim
 * to GRIP_UP over its foot (its own foot clear of the street) as the plate's foot comes down from GRIP_HANG_HI to GRIP_HANG_LO over it. By his
 * cook table it's held as before, from over its near half: there's no room either side of it there (the fire's bowl, the big bowl), and what's
 * on the hearth's ledge comes up to 1.9 cm under its foot as it's lifted (TABLE_HIGH); his hands go round to its sides as he goes from it
 * (HIGH_NEAR to HIGH_FAR)
 */
const CARRY_OUT = 0.11, GRIP_SIDE_TURN = 0.2, GRIP_SIDE_R = 0.214, GRIP_SIDE_H = 0, GRIP_SIDE_TIP = 0.12, GRIP_HANG_LO = 0.03, GRIP_HANG_HI = 0.17
/** (item 1458) his hands before him, as they are at his fire: both so far forward of where they hang, or more (his own size) */
const HANDS_BEFORE = 0.07
/**
 * (item 1493) a point `p` on his way (in `par`, his parent's frame) kept to the line through the first gate as far as he's drawn in there
 * (game/staff/firstGate's keptOn), its height as it was: drawn in, his head's 3.7 cm off the bamboo lip's end and the till counter's marble on
 * it, and his way through it as it was laid strayed further off it than that (6 cm toward the lip to light the stone lantern; to the cat, 14
 * to 19 cm over toward the till counter, as item 1321 laid it: tests/e2e/_trips1476.mjs outside git, 12-11). Moved, `p` itself
 */
const KEEP_W = new THREE.Vector3()
function keptThrough(p: THREE.Vector3, par: THREE.Object3D | null) {
  const lane = par && firstGateLane()
  if (!lane || !par) return p
  const w = par.localToWorld(KEEP_W.copy(p))
  const ox = w.x - lane.x, oz = w.z - lane.z, off = ox * lane.offX + oz * lane.offZ
  const k = firstGateIn(ox * lane.outX + oz * lane.outZ, off)
  if (k <= 0) return p
  const by = keptOn(off, k) - off
  par.worldToLocal(w.set(w.x + lane.offX * by, w.y, w.z + lane.offZ * by))
  p.x = w.x; p.z = w.z
  return p
}
/** (item 1321) how his hands are on the plate as catPalms has them this frame: `w` of the way from over its near half (as they hang) to
 * either side of it, turned in to its rim; `sR`, `sL` out from its middle to each, flat (the world's) */
/** (item 1893) and each (R BossHandR, L BossHandL) `k` of the way to lying flat on what it's on: its fingers the way his arm comes to it (`d`, flat, the
 * world's) tipped down `tip`, its palm down (`up`: up, under his plate) */
type HandLie = { k: number; d: THREE.Vector3; tip: number; up: boolean }
const newLie = (): HandLie => ({ k: 0, d: new THREE.Vector3(0, 0, 1), tip: 0, up: false })
/** (item 1995) `oR`, `oL`: how much of `w` is that hand's: 0 for the one that's not at the rim (his free one, or the one under it) */
const GRIP_POSE = { w: 0, oR: 1, oL: 1, sR: new THREE.Vector3(1, 0, 0), sL: new THREE.Vector3(-1, 0, 0), R: newLie(), L: newLie() }
/** (item 1204) his hands on his knees crouched (forward of his middle, out either side, over the ground); stroking the cat, how far over the
 * tops of its head and its back his palm's middle goes (item 1893: his hand flat on it, half as thick as it is long: 0.074 from its middle to its
 * palm's face, pressed in a little; over its head a little higher, its ears' tips 0.03 over its crown), how much of each stroke's along it (the
 * rest lifted back over it to its head) and how high it's lifted back. Item 1893: his hands down on his knees (0.6 up, they were at his chest, their
 * wrists bent double), KNEE_TIP down along them as his arms come down to them */
const KNEE_F = 0.55, KNEE_X = 0.28, KNEE_UP = 0.4, KNEE_TIP = 0.75, PET_UP_HEAD = 0.09, PET_UP_BACK = 0.07, PET_ALONG = 0.6, PET_LIFT = 0.05
/**
 * (item 1893, the owner's 「老闆在摸貓的時候，手怪怪的」, a picture of him stroking it as it eats: his arm out level like a pipe, his hand hung square
 * off its end) The plate between them, his shoulder was 0.8 to 1 m from its neck: item 1851 drew his sleeve out to 2.7 to 4.3 times its length to
 * reach it, his mitten still hung straight down. Now he comes as near as the plate lets him (PET_NEAR, the world's: his belly to its rim), bends
 * over it (PET_LEAN more, radians) and turns with that shoulder leading (PET_TURN, radians), the hand on the shop's side, so his face is to the
 * street; strokes it from its head to its nape, no further back (PET_FAR of the way to between its shoulders); his hand flat on it (scene/people/layHand).
 * How long he's coming to it and going back (PET_IN, s); how much of his body's turn his head keeps from (HEAD_TO)
 */
const PET_NEAR = 0.1, PET_LEAN = 0.18, PET_TURN = 0.7, PET_FAR = 0.45, PET_IN = 0.55, HEAD_TO = 0.85
/** where his shoulder is, crouched so: forward of his middle, out to its side (the world's) */
const PET_SHOULDER = [0.25, 0.33] as const
/** (item 1225) where the cat's plate stands on his cook table (`table`, its foot's middle, the world's: a new one) and where he stands to it (`stand`: CAT_STAND), `m` him at his place */
function catTable(m: THREE.Object3D) {
  const par = m.parent!
  par.updateWorldMatrix(true, false)
  const here = m.getWorldPosition(CAT_HERE)
  const f0 = CAT_F0.set(0, 0, 1).transformDirection(par.matrixWorld).setY(0).normalize(), r0 = CAT_R0.set(-f0.z, 0, f0.x)
  return { table: here.clone().addScaledVector(f0, TABLE_AT[0]).addScaledVector(r0, TABLE_AT[1]).setY(OWNER_GRILL.top), stand: CAT_STAND.copy(here).addScaledVector(f0, TABLE_STAND[0]).addScaledVector(r0, TABLE_STAND[1]) }
}
/** (item 1893) which of his hands strokes the cat being fed, the one on the shop's side: 1 BossHandL (he turns to his BossHandR's side), -1 BossHandR */
const catLead = () => (CAT_FEED.toCat.z * CAT_FEED.street.x - CAT_FEED.toCat.x * CAT_FEED.street.z > 0 ? 1 : -1)
/** (item 1367) rubbing its belly as it lies on its back for him: how far over its belly's middle his palm's middle goes (his mitten on its
 * fur, as on its back) and how wide his hand's rounds are (the world's) */
const PET_UP_BELLY = 0.07
/** (item 1851) how far his hand goes down its belly in a stroke, from its chest (the world's), how high it's lifted back, how much further forward he
 * bends over it (radians); the plate meanwhile in his left hand out by his knee: to its side, forward, up off the street, and how far of the way out his
 * hand is as he starts nearer (the plate out of his way first) */
const RUB_ALONG = 0.13, RUB_LIFT = 0.035, RUB_LEAN = 0.26, SIDE_PLATE = [0.5, 0.42, 0.34] as const, NEAR_FROM = 0.3
/** (item 1851) how far nearer to it he is (0..1), his hand `out` of the way out to it */
const rubNear = (out: number) => { const c = Math.min(1, Math.max(0, (out - NEAR_FROM) / (1 - NEAR_FROM))); return c * c * (3 - 2 * c) }
/** (item 1851) his rub begun, how long his hand's been on its belly (s: what the cat's doing to it, catMoves' hugAt) */
const RUB_NOW = { k: 1, t: 0 }
/** (item 1204) scratch (the world's); his palms' aims out with the cat (dev's __bossCat) */
const CAT_F = new THREE.Vector3(), CAT_SIDE = new THREE.Vector3(), CAT_FEET = new THREE.Vector3(), CAT_REST_R = new THREE.Vector3(), CAT_REST_L = new THREE.Vector3()
const CAT_CARRY = new THREE.Vector3(), CAT_KNEE_R = new THREE.Vector3(), CAT_KNEE_L = new THREE.Vector3()
/** (item 1733) the plate in his left hand at the door: drawn over to that side and in toward him (the world's), his palm under its middle
 * (UNDER_D under its foot's middle; item 1893: his palm up under it, its middle so far under its face; it hung square off his arm there, up through the plate) */
const ONE_SIDE = 0.1, ONE_IN = 0.05, UNDER_D = 0.068
/**
 * (item 1995, the owner's 「老闆端魚盤給外面貓咪的時候，一隻手即可」) in one hand all the way, not only at the door: his left palm under it as a waiter's. Off a table or the street he has it by its rim on that side and
 * his palm goes in under it as it comes up (UNDER_FROM..UNDER_TO of the way up), and back out to the rim as it goes down to it (nothing goes under what's lying on something); his right hangs,
 * swinging a little as he walks (FREE_SWING, the world's), slides the door, and is on his knee as he gets down and up
 */
const UNDER_FROM = 0.15, UNDER_TO = 0.6, FREE_SWING = 0.07
const CAT_ONE = new THREE.Vector3(), CAT_UNDER = new THREE.Vector3(), GATE_HAND = new THREE.Vector3()
const CAT_HERE = new THREE.Vector3(), CAT_F0 = new THREE.Vector3(), CAT_R0 = new THREE.Vector3(), CAT_STAND = new THREE.Vector3()
const CAT_A = new THREE.Vector3(), CAT_B = new THREE.Vector3(), CAT_C = new THREE.Vector3(), CAT_GR = new THREE.Vector3(), CAT_GL = new THREE.Vector3()
/** (item 1364) futonHeld's scratch */
const FH_HM = new THREE.Matrix4(), FH_M = new THREE.Matrix4(), FH_HP = new THREE.Vector3(), FH_FP = new THREE.Vector3(), FH_S = new THREE.Vector3()
const FH_HQ = new THREE.Quaternion(), FH_FQ = new THREE.Quaternion(), FH_Q = new THREE.Quaternion(), FH_A = new THREE.Vector3(), FH_B = new THREE.Vector3()
const FH_R = new THREE.Vector3(), FH_L = new THREE.Vector3()
const CAT_DR = new THREE.Vector3(), CAT_DL = new THREE.Vector3(), CAT_OUT_R = new THREE.Vector3(), CAT_OUT_L = new THREE.Vector3(), CAT_AHEAD = new THREE.Vector3(), CAT_WS = new THREE.Vector3()
const CAT_FT = new THREE.Vector3(), CAT_BOWL = new THREE.Vector3()
const CAT_Q = new THREE.Quaternion(), CAT_YAW = new THREE.Quaternion()
const CW_R = new THREE.Vector3(), CW_L = new THREE.Vector3()
/** (item 1225) the plate in his hands as catPalms has it this frame (its foot's middle and its turn, the world's), and whether he has it:
 * drawn there by catPlateHeld */
const PLATE_HELD = { on: false, at: new THREE.Vector3(), q: new THREE.Quaternion() }
/** (item 1225) the plate on his cook table (its foot's middle and its turn, the world's): ready there with the fish on it (`full`) from his
 * getting up to go out to a cat till he takes it up; put back there empty, home, till it's out of the camera's sight or the shop opens (then
 * it's off to be washed, nobody seeing it go), or he takes it up again */
const PLATE_REST = { on: false, full: false, at: new THREE.Vector3(), q: new THREE.Quaternion() }
const REST_SEEN = new THREE.Frustum(), REST_M = new THREE.Matrix4(), REST_BALL = new THREE.Sphere()
/** (item 1225) how far he leans to his cook table now (radians): up to TABLE_LEAN as his palms come to the plate there, back upright by
 * the middle of his lifting it off; putting it back, the other way round */
const tableLeanOf = (ct: CatTrip | null, phase: BedTrip['phase']) => {
  const bump = (k: number, at: number) => (k < at ? Math.sin((Math.PI / 2) * (k / at)) : Math.max(0, Math.cos(Math.PI * ((k - at) / (1 - at)))))
  if (!ct) return 0
  if (phase === 'toCat' && ct.grab > 0 && ct.grab < CAT_GRAB_S) return TABLE_LEAN * bump(ct.grab / CAT_GRAB_S, GRAB_AT)
  if (phase === 'back' && ct.stow > 0 && ct.stow < STOW_S) return TABLE_LEAN * bump(1 - ct.stow / STOW_S, GRAB_AT)
  return 0
}
/** (item 1204) the way across him from his left hand to his right, flat (his hands' bones at rest, BossHandL to BossHandR: BossHandR's drawn
 * on the left of his facing turned (-f.z, 0, f.x), so that's not it), into `out`; that turn if his hands are at one place */
const catSide = (restR: THREE.Vector3, restL: THREE.Vector3, f: THREE.Vector3, out: THREE.Vector3) => {
  out.copy(restR).sub(restL).setY(0)
  return out.lengthSq() > 1e-8 ? out.normalize() : out.set(-f.z, 0, f.x)
}
/** (items 1103, 1104) where he's held while he's carried (the world's), looked at each frame for where he'd be put down; how long where he's
 * let down onto stays lit as he lands (ms: the press's own flash is a fifth of a second, hoverGlow's) */
const DROP_W = new THREE.Vector3(), DROP_LINGER = 450
/** (item 1547) when the editor opened on him (performance.now(); -1 not in it) and where his place stood then (his parent's world matrix) */
const EDIT_FROM = { at: -1, place: new THREE.Matrix4() }
/** (items 1103, 1104) a piece's group (editor/Movable's, by its id): what's lit as where he'd be put down */
const pieceRoot = (id: string) => PIECE_GROUPS.get(id)?.values().next().value ?? null
/** (items 1103, 1104) what the tag by the pointer says over where he'd be put down, in the page's language */
const dropSays = (to: 'bench' | TillSeat): NonNullable<Tip> => to === 'bench'
  ? { title: pick3('候位長凳', '待合のベンチ', 'Waiting bench'), hint: pick3('放開：老闆坐下來歇一會兒', '離すと：店主が腰かけてひと休み', 'Let go: he sits down for a rest') }
  : { title: pick3('收銀台', '帳場', 'Till'), hint: to === 'cashier' ? pick3('放開：老闆坐下來顧收銀，幫客人結帳', '離すと：店主がレジに座って会計する', 'Let go: he minds the till and rings people up')
    : pick3('放開：老闆坐到平板前，幫忙刷卡', '離すと：店主がタブレットの前でカード会計を手伝う', 'Let go: he sits at the tablet and takes the cards') }
/** whether the shop was open the frame before (the module's, not his: he's drawn afresh as the shop shuts, and his own memory of it went
 * with the old one, the moment it shut never seen) */
const SHOP_WAS = { open: false }
/** (item 659 d) making way for those walking near him on his way (game/giveWay): dev `__bossGive.on = false` as before (he kept to his way
 * and pace, they to theirs, and went through each other); `k` and `side` as they are now, to be seen */
const GIVE_RULE = { on: true, k: 1, side: 0 }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __bossToBed: () => { TO_BED.now = true }, __bossBody: BOSS_BODY, __bossAway: AWAY_RULE, __bossGive: GIVE_RULE })
/** how quick he slows to a stop and gets going again (his pace's share a second), how fast he steps aside at most (the world's metres a
 * second), the longest he gives way to one meeting before going on regardless (one walking beside him that won't draw off), how much further
 * round him those near are kept track of than are looked at (to know how they're going as they come to it) */
const GIVE_STOP = 5, GIVE_GO = 2.2, GIVE_STEP = 1.5, GIVE_MOST = 2.5, GIVE_TRACK = 0.5
/** (item 1476) the furthest he backs along his way for one meeting (the world's metres): there, waiting (and so on regardless after GIVE_MOST) */
const GIVE_BACK_MOST = 1.6
/** (item 1476) how far off his way he may still be as he goes on from where he's stepped aside to (the world's metres), where there's no
 * floor to go on from there off it */
const GIVE_BACK_ON = 0.05
/** (item 1476) the room he's to have where he steps aside to (the world's metres, round on the shop's map): his body each way round his middle
 * (tests/e2e/_trips1476 outside git: 0.47 to 0.48 at its widest); his hands drawn in before his belly (as stepped aside they are: their
 * mittens' far edges 0.7 before him, 0.34 to his side), a round so far before him and so wide; the cat's plate in his hands (its middle 0.69
 * to 0.8 before him, 0.2 round, his hands at its sides), so; and off his way by more than GIVE_SQUEEZE, his hands are drawn in */
const GIVE_BODY = 0.48, GIVE_IN_AT = 0.4, GIVE_IN_R = 0.32, GIVE_PLATE_AT = 0.72, GIVE_PLATE_R = 0.3, GIVE_SQUEEZE = 0.02
/** his giving way: how fast he goes on (eased, 0 .. 1), how far he's stepped aside and where to (the world's x, z), how long he's been
 * giving way, how long since anyone asked it of him */
type Giving = { k: number; x: number; z: number; wantX: number; wantZ: number; for: number; calm: number; back: number }
const newGiving = (): Giving => ({ k: 1, x: 0, z: 0, wantX: 0, wantZ: 0, for: 0, calm: 0, back: 0 })
/** each one near him: where their body was (the world's), how they're going (smoothed), when, and the frame they were last seen in (those
 * not seen let go of) */
type Going = { x: number; z: number; vx: number; vz: number; t: number; f: number }
const GOING = new Map<THREE.Object3D, Going>()
const GIVE_OTHERS: number[] = []
const GIVE_OUT: GiveWay = { k: 1, dx: 0, dz: 0, near2: 0 }
const GIVE_A = new THREE.Vector3(), GIVE_B = new THREE.Vector3(), GIVE_C = new THREE.Vector3()
const GIVE_NOW = { me: null as THREE.Object3D | null, x: 0, z: 0, T: 0, f: 0, look2: 0 }
/** each one's body (their FigureHit box, kept at their body's middle), found once */
const GIVE_BODIES = new WeakMap<THREE.Object3D, THREE.Object3D | null>()
const giveBody = (o: THREE.Object3D) => {
  let h = GIVE_BODIES.get(o)
  if (h === undefined || (h && !h.parent)) {
    let found: THREE.Object3D | null = null
    o.traverse((q) => { if (!found && q.userData.figureHit) found = q })
    h = found
    GIVE_BODIES.set(o, h)
  }
  return h ?? o
}
/** (FIGURES' forEach, the frame's: one each) where one is and how they're going, into GIVE_OTHERS if they're near enough and walking their
 * own way (not stepping aside for him) */
function noteGoing(_role: unknown, o: THREE.Object3D) {
  const n = GIVE_NOW
  if (o === n.me || !o.parent || !o.visible || o.name === 'BossFollow') return
  giveBody(o).getWorldPosition(GIVE_C)
  const dx = GIVE_C.x - n.x, dz = GIVE_C.z - n.z
  if (dx * dx + dz * dz > n.look2) return
  let g = GOING.get(o)
  if (!g) { GOING.set(o, { x: GIVE_C.x, z: GIVE_C.z, vx: 0, vz: 0, t: n.T, f: n.f }); return }
  follow(g, GIVE_C.x, GIVE_C.z, n.T)
  g.f = n.f
  // (one stepping aside for him: where they are only, their step no walk to make way for)
  if (steppingAside(o)) GIVE_OTHERS.push(g.x, g.z, 0, 0)
  else GIVE_OTHERS.push(g.x, g.z, g.vx, g.vz)
}
function dropGoing(g: Going, o: THREE.Object3D) { if (g.f !== GIVE_NOW.f) GOING.delete(o) }
/** (item 1476) the way he faces as he gives way (his way's, the world's) and whether the cat's plate's in his hands: what's before him */
const GIVE_ROOM = { ux: 0, uz: 1, plate: false }
/** whether he'd stand clear by (dx, dz) off `p` (the world's): his body and what's before him (GIVE_ROOM) on the shop's map */
const roomAt = (round: (w: THREE.Vector3, r: number) => boolean, p: THREE.Vector3, dx: number, dz: number) => {
  GIVE_C.set(p.x + dx, p.y, p.z + dz)
  if (!round(GIVE_C, GIVE_BODY)) return false
  const at = GIVE_ROOM.plate ? GIVE_PLATE_AT : GIVE_IN_AT
  GIVE_C.x += GIVE_ROOM.ux * at; GIVE_C.z += GIVE_ROOM.uz * at
  return round(GIVE_C, GIVE_ROOM.plate ? GIVE_PLATE_R : GIVE_IN_R)
}
/** whether there's floor for him off where his way has him (GIVE_A, the world's) by (dx, dz), and as far off it a little on (GIVE_B): (item
 * 1476) he'd stand clear there, round as he is, his hands drawn in or the plate before him (roomAt). It was a body turned sideways' square,
 * 0.14 m each way: stepped aside by the first gate, his hand, the cat's plate and his body went 5 to 8 cm into the till counter's end */
const GIVE_FLOOR: Floor = {
  clear(dx, dz) {
    const round = BOSS_BED.round
    return !!round && roomAt(round, GIVE_A, dx, dz) && roomAt(round, GIVE_B, dx, dz)
  },
  // (stood there only: GIVE_A's)
  stand(dx, dz) {
    const round = BOSS_BED.round
    return !!round && roomAt(round, GIVE_A, dx, dz)
  },
}
/**
 * (item 659 d) the pace he goes on at along his way (0 .. 1, eased), making way for those walking near him (game/giveWay): `me` his mover,
 * `par` its frame, `pace` his own (his frame's measure a second), `T` the clock; where he's to step aside to (the world's) left in `g`
 */
function giveWayNow(me: THREE.Object3D, par: THREE.Object3D, bd: BedTrip, pace: number, T: number, dt: number, g: Giving) {
  let want = 1
  g.wantX = 0; g.wantZ = 0
  // (where his way has him and which way it goes, in the world; and how long the world's metre is in his frame's measure)
  alongPts(bd.pts, bd.d, GIVE_A); par.localToWorld(GIVE_A)
  const on = Math.min(bd.len, bd.d + 0.25), lookL = on - bd.d
  alongPts(bd.pts, on, GIVE_B); par.localToWorld(GIVE_B)
  let ux = GIVE_B.x - GIVE_A.x, uz = GIVE_B.z - GIVE_A.z
  const uL = Math.hypot(ux, uz)
  if (GIVE_RULE.on && uL > 1e-4 && lookL > 1e-4) {
    ux /= uL; uz /= uL
    GIVE_ROOM.ux = ux; GIVE_ROOM.uz = uz
    const perM = uL / lookL
    const n = GIVE_NOW
    n.me = me; n.x = GIVE_A.x; n.z = GIVE_A.z; n.T = T; n.f++; n.look2 = (GIVE.look + GIVE_TRACK) ** 2
    GIVE_OTHERS.length = 0
    FIGURES.forEach(noteGoing)
    GOING.forEach(dropGoing)
    giveWay(GIVE_A.x, GIVE_A.z, ux, uz, pace * perM, g.x, g.z, GIVE_OTHERS, GIVE_FLOOR, GIVE_OUT)
    want = GIVE_OUT.k
    // (item 1476: backing along his way, no further than GIVE_BACK_MOST for one meeting, nor back past where it starts)
    if (g.k < 0) g.back -= g.k * pace * perM * dt
    if (want < 0 && (g.back > GIVE_BACK_MOST || bd.d * perM < 0.05)) want = 0
    // (no step off his way near its end: he's to be on it as he gets there)
    const near = Math.max(0, Math.min(1, ((bd.len - bd.d) * perM - 0.5) / 1.5))
    g.wantX = GIVE_OUT.dx * near; g.wantZ = GIVE_OUT.dz * near
    // (item 1476: going on from where he's stepped aside to and no floor to go on from there off his way (a step's floor to stand on only):
    // back onto his way where he is first, then on, not on across what's by him there; stood where he is till that step back's clear of
    // those walking by (backOn2: a frame come late, one walking out of the first gate by him seen as stopped, he stepped back onto his way
    // into them, 0.30 m between them))
    if (want > 0 && Math.hypot(g.x, g.z) > GIVE_BACK_ON && !GIVE_FLOOR.clear(g.x, g.z)) {
      want = 0
      if (backOn2(GIVE_A.x, GIVE_A.z, g.x, g.z, GIVE_OTHERS) < GIVE.clear * GIVE.clear) { g.wantX = g.x; g.wantZ = g.z }
    }
  } else if (GOING.size) GOING.clear()
  // (no longer than GIVE_MOST for one meeting: on regardless, till nobody's asked it of him for a moment)
  if (want < 1) {
    // (item 1476: not while he's backing out of a doorway to let one by: that's done once there's room to stand aside)
    g.calm = 0; if (want >= 0) g.for += dt
    if (g.for > GIVE_MOST) { want = 1; g.wantX = 0; g.wantZ = 0 }
  } else { g.calm += dt; if (g.calm > 0.4) { g.for = 0; g.back = 0 } }
  g.k = want < g.k ? Math.max(want, g.k - GIVE_STOP * dt) : Math.min(want, g.k + GIVE_GO * dt)
  if (import.meta.env.DEV) { GIVE_RULE.k = g.k; GIVE_RULE.side = Math.hypot(g.wantX, g.wantZ) }
  return g.k
}
/** his step aside eased to where it's to be (no quicker than GIVE_STEP) and him drawn there (`s`, his frame's) from `p`, where his way has
 * him; how far he stepped this frame (his frame's measure: his feet go with it) */
function stepAsideNow(par: THREE.Object3D, p: THREE.Vector3, g: Giving, s: { x: number; z: number }, dt: number) {
  const tx = g.wantX - g.x, tz = g.wantZ - g.z, d = Math.hypot(tx, tz)
  let moved = 0
  if (d > 1e-5) { moved = Math.min(GIVE_STEP * dt, d * Math.min(1, dt * 10)); g.x += (tx * moved) / d; g.z += (tz * moved) / d }
  if (Math.abs(g.x) + Math.abs(g.z) < 1e-5) return 0
  GIVE_C.copy(p); par.localToWorld(GIVE_C)
  GIVE_C.x += g.x; GIVE_C.z += g.z; par.worldToLocal(GIVE_C)
  s.x = GIVE_C.x; s.z = GIVE_C.z
  // (the world's metre in his frame's: from the step's own two ends)
  if (!moved) return 0
  const localOff = Math.hypot(GIVE_C.x - p.x, GIVE_C.z - p.z), worldOff = Math.hypot(g.x, g.z)
  return worldOff > 1e-6 ? (moved * localOff) / worldOff : 0
}
const alongPts = (pts: THREE.Vector3[], d: number, out: THREE.Vector3) => {
  for (let i = 1; i < pts.length; i++) {
    const seg = pts[i].distanceTo(pts[i - 1])
    if (d <= seg || i === pts.length - 1) return out.copy(pts[i - 1]).lerp(pts[i], seg > 1e-9 ? Math.min(1, d / seg) : 1)
    d -= seg
  }
  return out.copy(pts[pts.length - 1])
}
/**
 * (item 1225) the first point on `pts` past `from` along it (no further than `end`) as far from `p` as `r` (flat), or the one at `end`, into
 * `out`
 */
const reachAlong = (pts: THREE.Vector3[], from: number, end: number, p: THREE.Vector3, r: number, out: THREE.Vector3) => {
  let d = 0
  for (let i = 1; i < pts.length && d < end; i++) {
    const a = pts[i - 1], b = pts[i], seg = a.distanceTo(b)
    if (seg > 1e-9 && d + seg > from) {
      const t0 = Math.max(0, (from - d) / seg), t1 = Math.min(1, (end - d) / seg)
      const ax = a.x - p.x, az = a.z - p.z, ux = b.x - a.x, uz = b.z - a.z
      // (as far as `r` already where it starts on it; else where it gets as far, the far root of |a + t (b - a) - p|² = r²)
      if (Math.hypot(ax + ux * t0, az + uz * t0) >= r) return out.copy(a).lerp(b, t0)
      const A = ux * ux + uz * uz, B = 2 * (ax * ux + az * uz), C = ax * ax + az * az - r * r, disc = B * B - 4 * A * C
      if (disc >= 0) { const t = (-B + Math.sqrt(disc)) / (2 * A); if (t >= t0 && t <= t1) return out.copy(a).lerp(b, t) }
    }
    d += seg
  }
  return alongPts(pts, end, out)
}
const lengthOf = (pts: THREE.Vector3[]) => pts.reduce((n, p, i) => (i ? n + p.distanceTo(pts[i - 1]) : 0), 0)
const easeIO = (k: number) => k * k * (3 - 2 * k)
const RUN_SPEED = 2.4
const CP_V = new THREE.Vector3()
/**
 * (item 1364, the owner's 「折好的被子改成抱著走」) his way to the staff's doorway with his folded futon in his arms (game/staff/carryWay): worked
 * out on the shop's floor map (BOSS_BED's) with the stack out before him as he'll walk it (`rush`: at a run, turning no faster), from `here`
 * facing `yaw` (his mover's parent's frame, `par`'s), to where he turns in square to the doorway (`at`: its door and the floor before it, the
 * same frame), its points in that frame; null without the map (then straight to CARRY_TURN out, and turned there)
 */
function carryPlanOf(par: THREE.Object3D, at: { door: THREE.Vector3; front: THREE.Vector3 }, here: THREE.Vector3, yaw: number, rush: boolean) {
  const taken = BOSS_BED.taken, clear = BOSS_BED.clear, route = BOSS_BED.route
  if (!taken || !clear || !route) return null
  par.updateWorldMatrix(true, false)
  const W = (v: THREE.Vector3) => par.localToWorld(v.clone())
  const hereW = W(here), doorW = W(at.door), frontW = W(at.front), y = hereW.y
  const out = frontW.clone().sub(doorW).setY(0), leg = out.length()
  if (leg < 1e-6) return null
  out.divideScalar(leg)
  // (the doorway's middle on its wall's plane: the door's point is 0.25 of its leg's 0.7 behind it (bossBed's doorIn, doorFront))
  const wall = doorW.clone().lerp(frontW, 0.25 / 0.7)
  const face = W(here.clone().add(CP_V.set(Math.sin(yaw), 0, Math.cos(yaw)))).sub(hereW)
  const at3 = (p: Flat) => new THREE.Vector3(p.x, y, p.z)
  const wsc = par.getWorldScale(CP_V).x || 1
  const input = { here: { x: hereW.x, z: hereW.z }, yaw: Math.atan2(face.x, face.z), door: { wall: { x: wall.x, z: wall.z }, out: { x: out.x, z: out.z } },
    stack: { near: HELD.near, far: CARRY_REACH - 0.05, half: FOLDED_HALF * GRILL_SCALE * (1 - CARRY_SQUEEZE) },
    gait: { look: HELD.near + (FUTON.L / 6) * GRILL_SCALE, speed: (rush ? RUN_SPEED * 0.8 : WALK_SPEED) * wsc, rate: 8, square: SQUARE_TO },
    out0: Math.hypot(frontW.x - wall.x, frontW.z - wall.z) + CARRY_TURN * leg, y }
  const way = carryWay(input.here, input.yaw, input.door, input.stack, { ...input.gait, turn: (a, b, dt) => turnEase(a, b, dt, input.gait.rate) },
    { taken: (p, h) => taken(at3(p), h), free: (p) => clear(at3(p)), route: (a, b) => route(at3(a), at3(b))?.map((q) => ({ x: q.x, z: q.z })) ?? null }, input.out0)
  if (import.meta.env.DEV) (window as unknown as { __carryWay?: unknown }).__carryWay = way && { out: way.out, arc: way.arc, hits: way.hits, n: way.pts.length, pts: way.pts, input }
  return way ? way.pts.map((p) => par.worldToLocal(at3(p))) : null
}
/** (item 1404) as near his place as makes no odds (his frame's measure) */
const AT_PLACE = 0.01
/** (item 1456) through his own eyes, the point on along his way he's turned to and goes on as far round as he's still turned from (game/staff/
 * setOff's OWN_EYES.lead, ownPace): scratch for it */
const OWN_AT = new THREE.Vector3()
/** (item 1404) the lowest he stands at `x`, `z` (his frame) with none of him in the wooden step at his place (game/staff/notchStep); far under the
 * floor away from it. `wsc`: how long his frame's measure is in the world's */
const onHisStep = (aisle: BossAisle | undefined, x: number, z: number, wsc: number) => {
  if (!aisle?.step) return -Infinity
  const [mx, mz] = aisle.mouth, mo = Math.hypot(mx, mz) || 1
  return notchStepY(aisle.step, (x * mx + z * mz) / mo, (x * mz - z * mx) / mo, wsc / GRILL_SCALE)
}
/**
 * (item 1422, the owner's 「一開始老闆去拜拜的走路動線，記得別迂迴。」) his way home (the world's) from `here` to his place (`par`, his frame, its
 * origin): BOSS_BED.home's, by the nearer of the bar's gates and round the kitchen's people, but the part of it across the room direct
 * (game/staff/directWay), not out to the middle of the aisle and square in to the gate from there (with customers sat at the bar, as it was:
 * round them); and on at its end into his place itself (its wooden step: onHisStep, as he walks it). (The kitchen's way stops short of his
 * place, 0.37 out: setting off along it the other way he was there in a frame, and down in the step.) Null with no way
 */
function homeWay(frame: THREE.Object3D, here: THREE.Vector3, par: THREE.Object3D, aisle?: BossAisle) {
  const place = par.localToWorld(new THREE.Vector3()), wsc = par.getWorldScale(CP_V).x || 1, his = par.worldToLocal(here.clone())
  // (called back as he's just setting off, on his step still: straight in again)
  const way = onHisStep(aisle, his.x, his.z, wsc) > 0 ? [here.clone()]
    : BOSS_BED.home?.(frame.worldToLocal(here.clone()), frame.worldToLocal(place.clone()))?.map((p) => frame.localToWorld(p.clone()))
  if (!way) return null
  // (where it goes in at the gate: the first of it in the kitchen; before that the gate's mouth, and the middle of the aisle before it)
  const i = way.findIndex((p) => inKitchen(GRILL_COUNTERS, toBar(frame.worldToLocal(p.clone())))), taken = BOSS_BED.taken, clear = BOSS_BED.clear
  if (i > 1 && taken && clear && !SEATS_SAT.size) {
    const mouth = way[i - 1], at = (p: Flat) => CP_V.set(p.x, mouth.y, p.z)
    const across = crossRoom(here, { mouth, inside: way[i], most: mouth.distanceTo(way[i - 2]) }, { taken: (p, half) => taken(at(p), half), free: (p) => clear(at(p)) })
    if (across) way.splice(0, i, ...across.map((p, k) => new THREE.Vector3(p.x, k ? mouth.y : here.y, p.z)))
  }
  way.push(place)
  return way
}
/** (item 1422) a way across the room (BOSS_BED.route's) to its end from its last corner: the middle of the floor map's square its end is on,
 * the last before it, left out (2 cm short of the shrine, he turned 126 degrees for those) */
const toItsEnd = (way: THREE.Vector3[]) => way.filter((p, i) => i === 0 || i !== way.length - 2 || Math.hypot(p.x - way[i + 1].x, p.z - way[i + 1].z) > 0.1)

/** `to`: the far end of his walk, in the frame he stands in (x, z), from his place at its origin, facing +z */
const OWN_JAW: Jaw = { shut: 1, dip: 0, chewing: false }
/** (item 1933) his face as he tastes: his mouth open for a bite as it comes up to it, screwed up over it as his teeth meet, his eyes open again as he chews on
 * (the lips together, from side to side: below), pleased as it's gone down */
const TASTE_FACES: Record<ChewFace, CrewFace> = { open: 'laugh', good: 'drink', chew: 'focused', none: 'happy' }
const tasteFace = (): CrewFace => TASTE_FACES[chewFace(BOSS_TASTE.mouth, BOSS_TASTE.lift > 0.55)]
/** a taste he's been asked for (Roasting, as the owner clicks something in the tasting bowl): where it is (world), and whether he's there
 * to eat it yet; cleared when it's eaten */
export const BOSS_TASTE = { at: null as THREE.Vector3 | null, arrived: false, since: 0,
  /** (item 2028) brought to him, by whoever's stood there with it (roasting/trialKitchen): he only turns round to it, at his place */
  brought: false,
  /** he's biting into it now (Roasting, from the first bite): he says so, munching */
  chewing: false,
  /** (item 1933) what's in his mouth, and how far up to it from his bowl his chopsticks are (0..1): told on by Roasting with the dish's bites (game/guests/chew) */
  mouth: emptyMouth(), lift: 0,
  /** its 美味 once he's swallowed it (Roasting): he says what he thinks of it, and it's cleared */
  verdict: null as number | null,
  /** where his chopsticks' tips are (the world), while he tastes: what he's tasting is held there (Roasting; item 112) */
  tip: new THREE.Vector3(), tipOn: false }
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __bossTaste?: typeof BOSS_TASTE }).__bossTaste = BOSS_TASTE
/** a drink set down on a table near him (DiningRoom's FridgeStock, as it's let go there): where it stands (world) and which it is (the drink out of the
 * fridge, taken off the table as he picks it up); he goes over, drinks it and says so; cleared when it's drunk */
/**
 * How the boss answers what's done to him (the owner's): `hover`, a drink carried within his reach (he glows warm while it's held there);
 * `glowAt`, a drink set down for him (a flash of the same glow, fading over a second); `joyAt`, the till's money taken (a line of delight
 * over his head, a hop, coins and hearts rising). Times by performance.now().
 */
export const BOSS_FX = { hover: false, glowAt: -1e9, joyAt: -1e9 }
const GLOW = new THREE.Color('#ffb648')
const GLOW_LINE = new THREE.Color('#ffd24a')
/**
 * What he tastes with (item 112, the owner's, 2026-11-14: "tasting, he should hold a bowl and chopsticks"): a small rice bowl in his left
 * hand, under his chin, and a pair of chopsticks in his right, what he tastes held at their tips. Drawn from the start (shrunk to nothing
 * when he isn't tasting: nothing new for the renderer to make as he starts), toon-shaded as he is.
 */
const TASTE_BOWL_GEO = new THREE.LatheGeometry([[0.001, 0], [0.032, 0.002], [0.034, 0.008], [0.05, 0.02], [0.066, 0.048], [0.07, 0.056], [0.064, 0.056],
  [0.06, 0.048], [0.045, 0.024], [0.001, 0.016]].map(([r, y]) => new THREE.Vector2(r, y)), 16)
const TASTE_BOWL_MAT = new THREE.MeshToonMaterial({ color: '#f1ece2', side: THREE.DoubleSide })
const TASTE_BAND_GEO = new THREE.CylinderGeometry(0.0672, 0.0662, 0.008, 16, 1, true).translate(0, 0.044, 0)
const TASTE_BAND_MAT = new THREE.MeshToonMaterial({ color: '#2d4f86', side: THREE.DoubleSide })
/** a chopstick: 0.22 long, square, tapering to its tip, the tip at +z */
const CHOP_LEN = 0.22
const CHOP_GEO = new THREE.CylinderGeometry(0.0022, 0.0042, CHOP_LEN, 4, 1).rotateX(Math.PI / 2).translate(0, 0, CHOP_LEN / 2)
const CHOP_MAT = new THREE.MeshToonMaterial({ color: '#7a4a26' })
const TIP_LOCAL = new THREE.Vector3(0, 0, CHOP_LEN)
const SHRUNK = 0.0001
/**
 * (item 1233, the owner's 「沒東西烤?」: shut, he stood fanning a cold hearth, white ash and a few black lumps, nothing on its net) His chore at
 * his place with the shop shut and his fire cold (game/staff/bossChores' fireAct): the big chopping board at his side (Roasting's tray, its
 * editor piece 'cutboard', on his tongs hand's side) wiped down with a folded cloth, the servers' rag's blue, in slow rounds over its near
 * end, turned a little to it and bent to it. Where on it, in the board's own frame (its editor proxy's: its middle, its length along its x, the
 * world's units; so it goes where the board's been moved to): the rounds' middle 0.59 along it toward his end and 0.09 across, each way
 * 0.075 along and 0.08 across (the cloth on them clear of the near end's rounded curve by 1.7 to 4 cm and of its hanging hole by 7:
 * tests/e2e/_wipehole1233.mjs, _wipeprox1233.mjs); its top 0.045 over its foot. The cloth a towel folded small, 22 by 14 cm and 1.5 thick;
 * his mitten (20 cm across, its middle 0.12 over its underside) on it: at 0.12 its underside went 3 to 6 mm into the cloth as it went round
 * (tests/e2e/_wipecheck1233.mjs), so 0.127
 */
const WIPE_C = [0.59, 0.09] as const, WIPE_R = [0.075, 0.08] as const, WIPE_LOOP = 1.7, WIPE_UP = 0.045, WIPE_PALM = 0.127
const WIPE_CLOTH = [0.22, 0.015, 0.14] as const
/** (how far the rounds' middle may be from his place (his place's frame, its own units) and to which side: further, or across him, the board's
 * been moved off from him and he doesn't wipe it; how far round to it he turns, of the way it is from him, and at most) */
const WIPE_REACH = 0.66, WIPE_SIDE = 0.2, WIPE_TURN = 0.4, WIPE_TURN_MAX = 0.7
// (item 1718, the owner's 「抹布樣式要升級」: it was a rounded box in the rag's blue, a plastic plate on the board) a bar cloth folded in three, the
// servers' own (scene/props/clothShapes: its twill, its check, its bound edge, its creases; damp from wiping), their material: no program of its own
const WIPE_CLOTH_GEO = foldedCloth('table', WIPE_CLOTH[0], WIPE_CLOTH[1], WIPE_CLOTH[2], 0.35)
if (typeof document !== 'undefined') { const g = new THREE.Group(); g.add(new THREE.Mesh(WIPE_CLOTH_GEO, CLOTH_MAT)); warmLater(g) }
/** (item 1718) as he wipes, the cloth under his mitten worked to and fro with it: pushed out along the way it goes and in across it, this much */
const WIPE_WORK = 0.045
const WIPE_HAND = new THREE.Vector3(), WIPE_AT_P = new THREE.Vector3(), WIPE_CLOTH_W = new THREE.Vector3(), WIPE_S = new THREE.Vector3()
const WIPE_Q = new THREE.Quaternion(), WIPE_Q2 = new THREE.Quaternion()
/** (the board's editor proxy, found in the scene once (and again, a while after, if it's gone); and how far round to it he turns) */
const BOARD = { px: null as THREE.Object3D | null, tried: -1e9, yaw: 0 }
function boardProxy(scene: THREE.Object3D) {
  if (BOARD.px?.parent) return BOARD.px
  BOARD.px = null
  const now = performance.now()
  if (now - BOARD.tried < 4000) return null
  BOARD.tried = now
  scene.traverse((o) => {
    if (BOARD.px || !o.userData?.proxy) return
    for (let q = o.parent; q; q = q.parent) if (q.userData?.editId === 'cutboard') { BOARD.px = o; return }
  })
  return BOARD.px
}
/** where on the board his rounds go (the proxy's frame) and the board's top there: its foot's half the proxy's height under its middle */
const boardTopL = (px: THREE.Object3D) => WIPE_UP - (((px as THREE.Mesh).geometry as THREE.BoxGeometry).parameters?.height ?? 0) / 2
/** the board, if it's there to wipe: on the table at his place (its top where the table's is), its rounds' middle within his reach on his
 * tongs hand's side; how far round to it he turns (BOARD.yaw) */
function boardNear(scene: THREE.Object3D, par: THREE.Object3D) {
  const px = boardProxy(scene)
  if (!px) return null
  px.updateWorldMatrix(true, false)
  px.localToWorld(WIPE_AT_P.set(WIPE_C[0], boardTopL(px), WIPE_C[1]))
  if (Math.abs(WIPE_AT_P.y - OWNER_GRILL.top - WIPE_UP) > 0.08) return null
  par.worldToLocal(WIPE_AT_P)
  if (WIPE_AT_P.x < WIPE_SIDE || Math.hypot(WIPE_AT_P.x, WIPE_AT_P.z) > WIPE_REACH) return null
  BOARD.yaw = Math.max(-WIPE_TURN_MAX, Math.min(WIPE_TURN_MAX, Math.atan2(WIPE_AT_P.x, WIPE_AT_P.z) * WIPE_TURN))
  return px
}
/** where on his rounds he is at `a` (radians), on the board's top (the proxy's frame), into `out` */
const wipeOn = (px: THREE.Object3D, a: number, up: number, out: THREE.Vector3) =>
  out.set(WIPE_C[0] + Math.cos(a) * WIPE_R[0], boardTopL(px) + up, WIPE_C[1] + Math.sin(a) * WIPE_R[1])
/** (item 1234) what's so just now, for what he mutters (data/bossLines' cues): his fire and what's on it, his fan, the customers, the
 * door's lanterns, a cat calling, the night's money still to take up, the shop open tonight (within these six hours) or just opened
 * (these 45 minutes), anyone in since it opened, the sky; (item 1516) the menu chalked on the board out front (the wall's tags' menu: the
 * board says 「菜單準備中」 with nothing on it), rice balls on it, the rain heard (RAIN_NOW: eased, so not at the first drop or the last),
 * how many customers are in, and any of his staff about the shop (FIGURES: the kitchen's people drawn just now, his own figures 'owner');
 * (item 1614) the money as he goes over it in his book: the last day's closing sheet (App's books' days, game/money/moneyWord's BOOK_DAYS),
 * the cash in hand as it's shown top right (SHOP_PURSE) and what the till's drawer holds over its float (the night's cash takings, his to
 * take up after closing) */
type TalkWas = { open: boolean; openedAt: number; lastOpen: number; firstIn: boolean; soldAt: number }
const DAY_M = 24 * 60, WORKED_M = 6 * 60, JUST_OPENED_M = 45
/** (item 1516) the rice ball's food (data/menu's Onigiri: a dish made of it is on the menu), and how hard the rain may be falling for it to be
 * "quiet out there" (RAIN_NOW.k, 0 to 1: under a tenth, no more than the last few drops) */
const RICE_BALL = 'Onigiri', DRY_BELOW = 0.1
/** (item 1516) the mackerel's food (its special said only with it on the menu); how long after customers were last in he'll read a word of
 * the fish off his phone (through the next day, not a night skipped; item 1614: the night's takings go by its closing sheet, moneyCues).
 * (The saury's months, and the tomorrow he speaks of: game/staff/bossPhone's, the same his phone's apps show (item 1541)) */
const MACKEREL = 'Mackerel', SOLD_LAST_M = DAY_M + 6 * 60
/** (item 1580) how lately the plater's walker must have been free to take him out on his rice (GuestBar3D's RICE_ERRAND.ableAt), ms; and
 * how long past RICE_GO_AFTER_MS he stands looking round having said he'll go (his book or phone put away), ms */
const RICE_ABLE_MS = 1000, RICE_LOOK_OVER_MS = 1500
function bossNow(open: boolean, tw: TalkWas): BossNow {
  const ck = getClock(), sky = skyAt(ck.minute), abs = ck.day * DAY_M + ck.minute, guests = SEATS_TAKEN.size > 0, door = getLights().door
  const worked = abs - tw.lastOpen < WORKED_M
  const next = skyTomorrow(ck), month = dateAt(ck).getMonth() + 1
  let crew = false
  for (const r of FIGURES.values()) if (r !== 'owner') { crew = true; break }
  return {
    lit: OWNER_GRILL.lit, food: OWNER_GRILL.over > 0, fanning: OWNER_GRILL.fanning, guests, empty: open && !guests, noneYet: open && !tw.firstIn,
    lanterns: door, unlit: !door, cat: CAT_FEED.call, till: TILL_DUE.on, worked,
    justOpened: open && abs - tw.openedAt < JUST_OPENED_M, nearDawn: ck.minute >= 4 * 60 + 15 && ck.minute < 6 * 60, dusk: sky === 'dusk' || sky === 'night',
    menu: SHOP_MENU.dishes.length > 0, riceBalls: SHOP_MENU.dishes.some((d) => d.id === RICE_BALL), served: worked && tw.firstIn,
    // (`crews`, item 1983: two of them in or more, for what he says to them all)
    dry: RAIN_NOW.k < DRY_BELOW, company: SEATS_TAKEN.size >= 2, busy: SEATS_TAKEN.size >= 3, crew, crews: staffIn('owner') > 1,
    soldLast: abs - tw.soldAt < SOLD_LAST_M, mackerelOn: SHOP_MENU.dishes.some((d) => d.id === MACKEREL), sauryTime: SAURY_MONTHS.includes(month),
    rainTomorrow: next === 'rain', fineTomorrow: next === 'clear', typhoonTomorrow: next === 'typhoon',
    ...moneyCues(BOOK_DAYS.days, businessDay(ck.day, ck.minute), SHOP_PURSE.cash(), overFloat(TILL_CASH.drawer)),
    // (item 1580: the afternoon's rice his to wash and put on, within the hour and a half before the shop's hour (riceSayNow), him free to
    // go and do it (as to a cat at the door: CAT_FEED.free), the plater's walker there to take him out on it (GuestBar3D: RICE_ERRAND.ableAt,
    // kept fresh while it's free with the shop shut))
    riceDue: riceErrandDue({ open, kama: RICE.kama, washing: RICE.washing, inStock: anyInStock([RICE_BALL]), doneDay: RICE_ERRAND.day,
      today: businessDay(ck.day, ck.minute), said: RICE_ERRAND.saidAt > 0 }) && CAT_FEED.free && !CAT_FEED.call
      && riceSayNow(ck.minute) && performance.now() - RICE_ERRAND.ableAt < RICE_ABLE_MS,
  }
}
/** the drink in his hand: its foot a little under his fist, a touch forward of it (the body's frame); and a scratch vector for the hand */
const DRINK_IN_PALM = new THREE.Vector3(0, -0.05, 0.015)
/** (item 1868, the owner's 「嘴巴應該要怎動、怎喝」) his drink: up to his lips by `up`, at them till `off` (game/guests/gulp's mouthfuls), down by `down`, a breath
 * out, done at `end` (s); his lips at the foot of his moustache (GuestBar3D's OWN_MOUTH_BOSS) and how high his neck is, his head back about it with the
 * drink; how far his head nods with a swallow. The bottle was held out by his cheek, 0.26 to the side of his mouth */
const DRINK_S = { up: 0.65, off: 3.3, down: 3.95, end: 4.9 } as const
const DRINK_LIPS = new THREE.Vector3(0, 0.683, 0.268), DRINK_NECK = 0.58, DRINK_NOD = 0.08
const DRINK_AT = new THREE.Vector3(), DRINK_PALM = new THREE.Vector3(), DRINK_X = new THREE.Vector3(1, 0, 0)
/** (this frame's) how far up to his lips it is, how far tipped, his head how far back, the mouthful */
const DRINK_NOW = { up: 0, tilt: 0, back: 0, u: -1, g: { tip: 0, puff: 0, down: 0 } }
function drinkNow(t: number, id: DrinkId | null) {
  const N = DRINK_NOW, D = DRINK_S, ss = THREE.MathUtils.smoothstep, way = id ? sipWayOf(id) : 'bottle', on = way === 'can' ? 'can' : 'bottle'
  N.u = (t - D.up) / (D.off - D.up)
  gulpAt(N.u, GULPER.owner.n, N.g)
  N.up = ss(t, 0, D.up) * (1 - ss(t, D.off, D.down))
  N.tilt = (SIP_TIP[on][0] + (SIP_TIP[on][1] - SIP_TIP[on][0]) * N.g.tip) * ss(t, 0.15, D.up) * (1 - ss(t, D.off, D.down - 0.15))
  N.back = (SIP_BACK[on][0] + (SIP_BACK[on][1] - SIP_BACK[on][0]) * N.g.tip) * ss(t, 0.3, D.up) * (1 - ss(t, D.off, D.down)) - DRINK_NOD * N.g.down
  // (the drink's foot where its top is on his lips, his head back)
  DRINK_AT.copy(DRINK_LIPS); DRINK_AT.y -= DRINK_NECK
  DRINK_AT.applyAxisAngle(DRINK_X, -N.back); DRINK_AT.y += DRINK_NECK
  const tall = id ? shelfTall(id) : 0.16
  DRINK_AT.sub(DRINK_PALM.set(0, tall, 0).applyAxisAngle(DRINK_X, -N.tilt))
  // (held low enough by a short can that his hand's under his lips, not on them)
  DRINK_PALM.set(0, Math.min(-DRINK_IN_PALM.y, tall - 0.095), 0).applyAxisAngle(DRINK_X, -N.tilt).add(DRINK_AT)
  return N
}
/**
 * His phone (item 475, the owner's 「老闆也會滑手機，有生活感」): in his right hand before his chest, its screen tipped up to his eyes, lit of
 * itself. (Item 1541: the customers' phone, its case red, the app he reads out from on its screen: ./bossPhone.) In the scene from the first,
 * hidden: its programs made with the rest at loading (bossPhone's warmLater), so put away it isn't drawn. In the body's units, as the bowl is
 */
/** his one phone (shared by whatever draws him: one of him) */
let BOSS_PHONE: THREE.Group | null = null
const bossPhone = () => (BOSS_PHONE ??= makeBossPhone())
/**
 * (item 1238, the owner's 「閉店時，有人物在店內時，應該要找事做。」) his account book (staff/bossLedger): the shop shut, the day's buying and the night's
 * takings gone over in it (game/staff/bossChores' shutAct), a pen in his right hand writing down it. (Item 1898, the owner's 「老闆手上用的是甚麼?」: a
 * slab stood on his hand, his hand through its page) open on his left palm, laid up under its spine, its fingers up along its back (BOOK_LIE), its
 * pages tipped up to his eyes. In his own frame: where its middle's held (BOOK_AT), its way up (away from him), the way out of its pages (up to him), across
 * them to his right; the pen's way from its nib up into his hand, and how far along it his palm's middle is; his palm's middle so far under the book's
 * back and so far toward its foot
 */
const BOOK_TIP = -0.7, BOOK_AT = new THREE.Vector3(0.02, 0.6, 0.36), BOOK_X = new THREE.Vector3(-1, 0, 0)
const BOOK_UP = new THREE.Vector3(0, Math.cos(BOOK_TIP), -Math.sin(BOOK_TIP)), BOOK_N = new THREE.Vector3(0, -Math.sin(BOOK_TIP), -Math.cos(BOOK_TIP))
const BOOK_UNDER = 0.042, BOOK_LOW = 0.035
const PEN_WAY = BOOK_N.clone().multiplyScalar(0.72).addScaledVector(BOOK_UP, -0.42).addScaledVector(BOOK_X, 0.5).normalize(), PEN_HELD = 0.085
const PEN_TURN = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), PEN_WAY)
const BOOK_LIE: HandLie = { k: 1, d: new THREE.Vector3(0, 0, 1), tip: BOOK_TIP - 0.17, up: true }, BOOK_W = new THREE.Vector3()
/** (item 1238) whether any of his staff are in the shop just now: come in (or on their way in) and not yet gone home (game/world/shopState's
 * ON_DUTY: begun afresh as the day's getting ready begins, each out as they go) */
function crewInShop() {
  if (ON_DUTY.coming.size) return true
  for (const id of ON_DUTY.in.keys()) if (!ON_DUTY.out.has(id)) return true
  return false
}
/** the tasting bowl in his left palm: its foot a little under it */
const BOWL_IN_PALM = new THREE.Vector3(0, -0.03, 0.02)
/** the chopsticks held in his right fist: from its middle, up through it */
const CHOPS_IN_PALM = new THREE.Vector3(0, 0.035, 0)
const HAND_AT = new THREE.Vector3()
/** (item 1951) his phone's his own to put away: his acts say when; how long a call's each line comes to (s: heard, nodded to, answered); how far his head goes to it */
/** (item 2002) how far round his head goes to somebody come by him (OWNER_HEED) */
const HEED_MOST = 0.8
const HIS_OWN_TIME = { idle: true, free: true, owner: 99, wanted: false, awake: true }, CELL_HEAD = { nod: 0, tip: 0 }
const PALM_A = new THREE.Vector3()
/** where to put a hand's bone, up and down in its own parent's frame, for its palm (drawn some way off it: drawnCentre) to come to `wy` in
 * the world, the rest of where it's put (x, z) as given: worked out from where the palm comes with the bone at 0 and at 1 */
function palmTo(bone: THREE.Object3D, palm: THREE.Vector3, at: THREE.Vector3, wy: number) {
  const was = bone.position.clone()
  bone.position.set(at.x, 0, at.z)
  bone.updateWorldMatrix(true, false)
  const y0 = bone.localToWorld(PALM_A.copy(palm)).y
  bone.position.y = 1
  bone.updateWorldMatrix(false, false)
  const k = bone.localToWorld(PALM_A.copy(palm)).y - y0
  bone.position.copy(was)
  bone.updateWorldMatrix(false, false)
  return Math.abs(k) > 1e-6 ? (wy - y0) / k : at.y
}
/** (item 1213) where to put a hand's bone (its parent's frame, as it's turned and sized) for its palm (drawnCentre: the bone's own frame)
 * to come to `w` (the world's), into `out` */
function palmAt(bone: THREE.Object3D, palm: THREE.Vector3, w: THREE.Vector3, out: THREE.Vector3) {
  const p = bone.parent
  if (!p) return out.copy(bone.position)
  p.updateWorldMatrix(true, false)
  p.worldToLocal(out.copy(w))
  return out.sub(PALM_A.copy(palm).multiply(bone.scale).applyQuaternion(bone.quaternion))
}
/** (item 1213) where a hand's palm is drawn with its bone at rest (at its parent's origin, unturned: item 1321 turns them holding the cat's
 * plate), the world's, into `out` */
function palmAtRest(bone: THREE.Object3D, palm: THREE.Vector3, out: THREE.Vector3) {
  const p = bone.parent
  if (!p) return out.set(0, 0, 0)
  p.updateWorldMatrix(true, false)
  return p.localToWorld(out.copy(palm).multiply(bone.scale))
}
/** (item 1321) scratch for gripTurn */
const TURN_Q = new THREE.Quaternion(), TURN_P = new THREE.Quaternion(), TURN_M = new THREE.Matrix4(), TURN_N = new THREE.Vector3(), TURN_T = new THREE.Vector3()
const TURN_X = new THREE.Vector3(), TURN_Y = new THREE.Vector3(), TURN_A = new THREE.Vector3(), TURN_G = new THREE.Quaternion()
/**
 * (item 1321) a hand's bone turned toward `w` of the way to holding the cat's plate's rim beside it (`s`: out from the plate's middle to it,
 * flat, the world's; `thumb`, which way along its own x its thumb is as it hangs): its palm in to the rim tipped up GRIP_SIDE_TIP, its thumb
 * up (a little out), its fingers down beside and under the rim; eased there (`rate` a second), about its palm's middle (the bone's at his
 * middle, the mitten well out from it: the bone moved by what the turn would move the palm by). Not holding it, back to as it hangs
 * (item 1893) `lie`: from there, its `k` of the way to lying flat on the cat, his knee or under the plate, its fingers along his arm's way (layTurn)
 */
function gripTurn(bone: THREE.Object3D, palm: THREE.Vector3, w: number, s: THREE.Vector3, thumb: number, rate: number, lie?: HandLie) {
  const p = bone.parent, lay = lie?.k ?? 0
  if (!p) return
  if (w > 1e-4 || lay > 1e-4) {
    p.updateWorldMatrix(true, false)
    p.getWorldQuaternion(TURN_P).invert()
    TURN_Q.identity()
    if (w > 1e-4) {
      const ct = Math.cos(GRIP_SIDE_TIP), st = Math.sin(GRIP_SIDE_TIP)
      // (its palm (its own z) in and a little up; its thumb's side of its own x up and a little out; its own y (to its wrist) z × x)
      const n = TURN_N.copy(s).multiplyScalar(-ct).addScaledVector(UP, st)
      const x = TURN_T.copy(UP).multiplyScalar(ct).addScaledVector(s, st).multiplyScalar(thumb)
      TURN_Q.slerp(TURN_G.setFromRotationMatrix(TURN_M.makeBasis(x, TURN_Y.crossVectors(n, x), n)).premultiply(TURN_P), w)
    }
    if (lay > 1e-4) {
      TURN_Q.slerp(layTurn(lie!.d, TURN_G, lie!.tip, lie!.up).premultiply(TURN_P), lay)
    }
  } else if (bone.quaternion.w > 1 - 1e-7) return
  else TURN_Q.identity()
  const a = TURN_A.copy(palm).multiply(bone.scale).applyQuaternion(bone.quaternion)
  bone.quaternion.slerp(TURN_Q, Math.min(1, rate))
  if (w <= 1e-4 && lay <= 1e-4 && bone.quaternion.angleTo(TURN_Q) < 1e-3) bone.quaternion.identity()
  bone.position.add(a).sub(TURN_X.copy(palm).multiply(bone.scale).applyQuaternion(bone.quaternion))
}
export const BOSS_DRINK = { at: null as THREE.Vector3 | null, id: null as DrinkId | null, item: null as unknown, arrived: false, since: 0 }
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __bossDrink?: typeof BOSS_DRINK }).__bossDrink = BOSS_DRINK
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __bossFx?: typeof BOSS_FX }).__bossFx = BOSS_FX
/** the parts of him that move on their own (his bones, after his body): his hands, what they hold, his moustache (bobbing as he talks
 * and breathes); his face is a painted patch, its expression a frame of its sheet (scene/faceSheet) */
/** (item 2012) what he does with his hands at nothing: his arms are as long as they are, his body's not after them */
const OWN_POSES = new Set(['', 'idle', 'walk', 'run', 'look', 'stretch', 'phone', 'drink', 'book', 'nod', 'sleep'])
const BOSS_BONES = ['BossHandL', 'BossHandR', 'BossTongs', 'BossFan', 'BossMoustache', 'BossHeadBone', 'BossGlasses', 'BossHips', 'BossBand', 'BossNightHair',
  ...SPECS_FOLDS, ...ARM_PARTS]
/** (items 1110, 1111, the owner's 「起來的樣子也很像不倒翁」) where his body bends at his waist (his hips' part, BossHips), of his body's height
 * from its foot, and over how much of it either way the bend's shared between his body and it (his round body bent smoothly, no seam) */
const HIP_AT = 0.36, HIP_BAND = 0.09
/** what's of his head (item 771): folded away through his own eyes; his moustache has its own bone, folded with it */
const HEAD_FOLD = /^Boss(Head|Face|Glass|Nose|Ear|Hair|Tenugui|Knot|Sideburn|Comb|Cap|Pencil|Eye|Shine|Brow|Cheek|Mouth|Tongue)/
/** (item 1827) his head's skin, of its parts; and it on one of his figures (`geo` its shape) */
const HEAD_SKIN = /^Boss(Head|Face|Nose|Ear)/
const headSkins = (geo: THREE.BufferGeometry | null): HeadSkin[] => (geo ? DRESS.skin.map((s) => ({ ...s, col: geo.attributes.color as THREE.BufferAttribute })) : [])
/** (item 1827) what's come over him this frame and what he's free to act it out with (scratch); how tall he stands in his own frame, for its hops;
 * how long after a clap of thunder he starts (s; no `lag` of his own over it: first of them all, before the staff's JOLT_REACT and the customers', so he's
 * one of the three who jump at it, nobody begun on theirs giving way to him), and how long the start's on him (s) */
const CUE = noCue(), CUE_IN: Parameters<typeof bossCue>[0] = { asked: null, fret: false, glad: false, rushed: false, jolted: false, liked: false, flurry: 1e9, wept: 1e9, cheered: 1e9 }
const ACT_ROOM = newRoom(), ACT_WHOLE = newRoom(1), BOSS_TALL = 0.97, BOSS_JOLT = [0.02, 1] as const
/** what he's feeling just now (moodCues' bossCue): `asked` a face put on him, `at` where he is, `a` what he's acted out so far */
function bossFeels(asked: CrewFace | null, at: THREE.Object3D, a: Actor) {
  const now = performance.now(), jolt = (now - THUNDER_JOLT.at) / 1000 - BOSS_JOLT[0]
  CUE_IN.asked = asked ?? (ragingNow(now) ? 'rage' : crossNow(now) ? 'mad' : null)
  CUE_IN.fret = now < FRET.until
  CUE_IN.deep = FRET.deep
  CUE_IN.glad = now - BOSS_FX.joyAt < 2000
  CUE_IN.rushed = heardRush(now, at)
  CUE_IN.liked = now - LIKED.at > LIKED_NEWS[0] * 1000 && now - LIKED.at < LIKED_NEWS[1] * 1000
  CUE_IN.jolted = jolt >= 0 && jolt < BOSS_JOLT[1]
  CUE_IN.flurry = now / 1000 - (a.s.last.panic ?? -1e9)
  CUE_IN.wept = now / 1000 - (a.s.last.sorrow ?? -1e9)
  CUE_IN.cheered = now / 1000 - Math.max(a.s.last.joy ?? -1e9, a.s.last.smile ?? -1e9)
  return bossCue(CUE_IN, CUE)
}
/** (item 1827) a worry of the money's on his lips, till when (performance.now()); `deep` (item 1901) with the shop as far in the red as worries him wholly */
const FRET = { until: 0, deep: false }
/** the parts of a copy of him that act it out, found once (his moustache's place as it's found: before anything's turned it) */
type ActParts = { head?: THREE.Object3D; tache?: THREE.Object3D; both: THREE.Object3D[]; handL?: THREE.Object3D; handR?: THREE.Object3D; tacheX: number; tacheZ: number }
const actParts = (model: THREE.Object3D) => (model.userData.actParts ??= ((): ActParts => {
  const head = model.getObjectByName('BossHeadBone'), tache = model.getObjectByName('BossMoustache')
  return { head, tache, both: [head, tache].filter((o) => !!o), handL: model.getObjectByName('BossHandL'), handR: model.getObjectByName('BossHandR'),
    tacheX: tache?.position.x ?? 0, tacheZ: tache?.position.z ?? 0 }
})()) as ActParts
/**
 * (item 1827) What a copy of him (BossModel's: out on the floor's jobs, the character viewer's) is acting out (its userData.actor), laid over how
 * whoever moves it has set it this frame: his body, his head (his moustache, a bone of its own beside it, with it), his hands as far as they're
 * free. Each frame, acting or not: what the last one turned is put straight
 */
export function layOwnerAct(model: THREE.Object3D) {
  const A = model.userData.actor as Actor | undefined
  if (!A) return
  const P = actParts(model)
  model.rotation.y = model.rotation.z = 0
  for (const o of P.both) { o.rotation.y = 0; o.rotation.z = 0 }
  if (P.tache) P.tache.position.x = P.tacheX
  if (!A.on) { upright(model); return }
  layBody(A.p, model, BOSS_TALL)
  const n = P.head?.userData.nod as { neck: number[] } | undefined
  if (n) {
    NOD_Q.setFromEuler(NOD_E.set(A.p.nod, A.p.shake, -A.p.tip, 'YXZ'))
    const give = headGive(A.p, n.neck[1])
    for (const o of P.both) {
      NOD_V.set(o.position.x - n.neck[0], o.position.y - n.neck[1], o.position.z - n.neck[2]).applyQuaternion(NOD_Q)
      o.position.set(n.neck[0] + NOD_V.x + give.x, n.neck[1] + NOD_V.y + give.y, n.neck[2] + NOD_V.z + give.z)
      o.quaternion.premultiply(NOD_Q)
    }
  }
  if (P.handR) layHand(A.p, P.handR, 1, REST.R)
  if (P.handL) layHand(A.p, P.handL, -1, REST.L)
}
/** (item 1963) his walk on a copy of him stood at rest: his waddle by `g`, leant into it and his hands swinging, as his own figure has it (Boss's frame); but
 * his rock from side to side (rockOf), which goes on after what he's acting out */
function layGait(model: THREE.Object3D, g: Gait) {
  const P = actParts(model), run = g.run > 0.5, low = squashOf(g)
  model.scale.x *= 1 + low; model.scale.y *= 1 - low; model.scale.z *= 1 + low
  model.rotation.x = LEANT[run ? 1 : 0] * g.walk
  model.position.y = Math.max(bobOf(g), footLift(model.rotation.x, rockOf(g), model.scale.x, model.scale.y))
  if (P.handR) { handSwing(P.handR.position, g, 1, run); P.handR.position.multiplyScalar(g.walk) }
  if (P.handL) { handSwing(P.handL.position, g, -1, run); P.handL.position.multiplyScalar(g.walk) }
}
/** (item 1829) the acting `a` laid over a copy of him (`model`, BossModel's) as he's posed this frame: his body, his hands, his head with his moustache */
export function layOwnerActing(model: THREE.Object3D, a: Acting) {
  const P = actParts(model), n = P.head?.userData.nod as { neck: number[] } | undefined
  layActing(a, model, null, P.handR, P.handL, REST.R)
  if (P.head && n) layHeadActing(a, P.head, n.neck, n.neck[1], P.tache)
}
/** (item 2025) his head turned `a` to his left (radians) on a copy of him, about his neck, his moustache with it, over how both are set this frame (after layOwnerAct, which puts last frame's turn
 * straight): he looks at what he's doing with a long pole though he's stood aside from it */
export function turnOwnerHead(model: THREE.Object3D, a: number) {
  const P = actParts(model), n = P.head?.userData.nod as { neck: number[] } | undefined
  if (!n) return
  NOD_Q.setFromEuler(NOD_E.set(0, a, 0, 'YXZ'))
  for (const o of P.both) {
    NOD_V.set(o.position.x - n.neck[0], o.position.y - n.neck[1], o.position.z - n.neck[2]).applyQuaternion(NOD_Q)
    o.position.set(n.neck[0] + NOD_V.x, n.neck[1] + NOD_V.y, n.neck[2] + NOD_V.z)
    o.quaternion.premultiply(NOD_Q)
  }
}
/** the faces put on him that are a feeling of his (not the mouthful he's swallowing, nor the pleased one after it) */
const FELT = new Set<CrewFace>(['mad', 'rage', 'sad', 'cry', 'surprised', 'panic'])
/**
 * setExpression for the owner: a face he's to make for a while (`face` till `until`, performance.now()), over what he'd show anyway (the
 * character viewer's buttons, a moment's joy or alarm); and `at`, when it was set, for the squash and stretch it sets off.
 */
export const BOSS_FACE = { face: null as CrewFace | null, until: 0, at: -1e9 }
export function setBossExpression(face: CrewFace, seconds = 2) {
  BOSS_FACE.face = face
  BOSS_FACE.until = performance.now() + seconds * 1000
  BOSS_FACE.at = performance.now()
}
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __bossFace?: typeof BOSS_FACE }).__bossFace = BOSS_FACE
/**
 * The owner as he's drawn, made once: his figure in the room is it, the character viewer a copy. Drawn in two draws (the owner's: a person
 * in one or two; he was 27, then 9): all of him one material (scene/atlasMerge: the pictures on his coat, apron, trousers, hair and towel
 * packed into one atlas, the plain parts' colours carried by their vertices, his eyes flat (unlit) by their vertices' paint), all of him one
 * mesh moved in parts by the groups that move them (scene/rigidSkin: his hands, the tongs and the fan, his eyes in a group at their middle
 * that closes as he blinks, his smile and his open mouth, each scaled to nothing while it's not shown), and one ink line round his inked
 * pieces, bending with him.
 */
function styledBoss(scene: THREE.Group, fan: THREE.Object3D) {
  if (!made) {
    const r = scene.clone(true)
    // (what's to be dressed (item 376): his body's picture (the coat's material on his body), his headband's, his towel's meshes)
    DRESS.bands = []
    r.traverse((o) => {
      const mm = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined
      if (!mm || Array.isArray(mm)) return
      const img = mm.map?.image as Pic | undefined
      if (/^BossCoat/.test(mm.name) && o.name === 'BossBody' && img) DRESS.body = img
      else if (/^BossTenugui/.test(mm.name) && img && !DRESS.bands.includes(img)) DRESS.bands.push(img)
      else if (/^BossTowel/.test(mm.name)) o.userData.towel = true
    })
    r.updateMatrixWorld(true)
    // ---- the groups that move his eyes and his mouth, at their middles (the rest are his own nodes)
    const holder = (name: string, test: RegExp) => {
      const meshes: THREE.Mesh[] = []
      r.traverse((o) => { if ((o as THREE.Mesh).isMesh && test.test(o.name)) meshes.push(o as THREE.Mesh) })
      if (!meshes.length) return
      const g = new THREE.Group()
      g.name = name
      const box = new THREE.Box3()
      for (const e of meshes) box.expandByObject(e)
      const at = meshes[0].parent!
      at.add(g)
      g.position.copy(at.worldToLocal(box.getCenter(new THREE.Vector3())))
      g.updateMatrixWorld(true)
      for (const e of meshes) g.attach(e)
    }
    holder('BossMoustache', /^BossMoustache/)
    // (and his head on a bone of its own (item 771): folded away for his first person's own draw, the camera at his eyes)
    holder('BossHeadBone', HEAD_FOLD)
    {
      // (item 1274: where his head nods from, in its bone's parent's frame (its neck's top: NECK_UP, NECK_BACK), and where it rests; plain
      // numbers, as a copy of him takes its userData)
      const hb = r.getObjectByName('BossHeadBone'), box = new THREE.Box3()
      hb?.traverse((o) => { if ((o as THREE.Mesh).isMesh) box.expandByObject(o) })
      if (hb?.parent && !box.isEmpty()) {
        const c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3())
        const neck = hb.parent.worldToLocal(new THREE.Vector3(c.x, box.min.y + NECK_UP * sz.y, c.z - NECK_BACK * sz.z))
        hb.userData.nod = { rest: hb.position.toArray(), neck: neck.toArray() }
      }
    }
    // (items 1110, 1111: his glasses on a part of their own, put away as he sleeps; and his
    // hips: his body below its waist bent by them, to sit up in his futon with his legs along it under the quilt)
    holder('BossGlasses', /^BossGlass/)
    // (item 1675: each of their arms on a part of its own at its hinge, to fold them as they're put down by his pillow; how they lie there)
    hingeSpecs(r.getObjectByName('BossGlasses'))
    // (item 1568, the owner's 「睡覺如果有更衣，頭巾要拆下」: his tenugui (its cap, its rolled edge, its knot and its ends) on a part of its own,
    // off with his day's clothes and tied on again of a morning; and his hair over his crown under it (blender/boss.py's BossHairNight), shown
    // while it's off. Both on his head's bone, nodding with it)
    holder('BossBand', /^Boss(Tenugui|Knot)/)
    holder('BossNightHair', /^BossHairNight/)
    {
      // (item 1677: about his head's middle, to be pressed down under his tenugui as it's tied on (game/staff/bossBand's hairSize))
      const nh = r.getObjectByName('BossNightHair'), hd = r.getObjectByName('BossHead')
      if (nh?.parent && hd) {
        r.updateMatrixWorld(true)
        const mid = nh.parent.worldToLocal(new THREE.Box3().setFromObject(hd).getCenter(new THREE.Vector3())), d = mid.clone().sub(nh.position)
        nh.position.copy(mid)
        for (const c of nh.children) c.position.sub(d)
      }
    }
    {
      const body = r.getObjectByName('BossBody')
      const bb = body ? new THREE.Box3().setFromObject(body).applyMatrix4(r.matrixWorld.clone().invert()) : null
      if (bb && !bb.isEmpty()) {
        const hips = new THREE.Group(), h = bb.max.y - bb.min.y
        hips.name = 'BossHips'
        hips.position.set((bb.min.x + bb.max.x) / 2, bb.min.y + HIP_AT * h, (bb.min.z + bb.max.z) / 2)
        r.add(hips)
        r.userData.hipBand = [hips.position.y - HIP_BAND * h, hips.position.y + HIP_BAND * h]
      }
    }
    {
      // (items 1692, 1700: his sleeves' parts, beside his hands' (staff/bossArms), and his body's round for them to keep out of, in that frame)
      const hand = r.getObjectByName('BossHandR'), shapes = ['BossBody', 'BossHead'].map((n) => r.getObjectByName(n) as THREE.Mesh | undefined)
      if (hand?.parent && shapes.every((m) => m?.isMesh) && r.getObjectByName('BossArmR')) {
        r.updateMatrixWorld(true)
        const to = hand.parent.matrixWorld.clone().invert()
        const gs = shapes.map((m) => m!.geometry.clone().applyMatrix4(to.clone().multiply(m!.matrixWorld)))
        addArmParts(hand.parent, bodyRound(gs.map((g) => g.attributes.position)))
        for (const g of gs) g.dispose()
      }
    }
    // ---- his uchiwa the shop's own (item 511): the fan from its holder by the seasonings (scene/uchiwa), its size there, for the little
    // round of plain paper on a stick boss.py gave him (half that size, nothing like the one he'd taken up): that one out of his one mesh,
    // the shop's put on its node once the mesh is made (below)
    for (const c of [...(r.getObjectByName('BossFan')?.children ?? [])]) c.removeFromParent()
    // ---- his face's sheet of expressions and his glasses' frames painted, for the atlas to take in
    r.traverse((o) => {
      const mm = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined
      // (the face is the head's own front: its sheet over the skin's colour, where nothing's drawn the skin)
      if (mm?.name === 'BossFace') { mm.map = crewFaceSheet('boss'); mm.color.copy(skinOf(r)) }
    })
    for (const bare of [false, true]) usesSheet(crewFaceSheet('boss', 0, bare).image as HTMLCanvasElement, bossFaceAgain)
    // ---- all of him one material, his face's sheet in it too
    // (his clothes' folds and weave in the light (item 375): their normal map packed beside his picture (blender/boss.py's _body_normals))
    atlasModel(r, () => true, (atlas, normals) => paintable(airbrush(new THREE.MeshToonMaterial({ color: '#ffffff', map: atlas, vertexColors: true, gradientMap,
      ...(normals ? { normalMap: normals } : {}) })), { decal: true }), 16, FIGURE_SHEET)
    // ---- each piece of him in his frame, with its part, inked or not, flat or not
    r.updateMatrixWorld(true)
    const inv = r.matrixWorld.clone().invert()
    const bones: THREE.Object3D[] = [r, ...BOSS_BONES.map((n) => r.getObjectByName(n) ?? (() => { const g = new THREE.Group(); g.name = n; r.add(g); return g })())]
    const boneOf = (o: THREE.Object3D) => {
      for (let q: THREE.Object3D | null = o; q && q !== r; q = q.parent) { const k = bones.indexOf(q); if (k > 0) return k }
      return 0
    }
    const pieces: SkinPiece[] = []
    const meshes: THREE.Mesh[] = []
    r.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh) })
    let mat: THREE.Material | null = null
    let face = -1
    const towels: number[] = []
    for (const m of meshes) {
      mat = m.material as THREE.Material
      if (m.name === 'BossFace') face = pieces.length
      if (m.userData.towel) towels.push(pieces.length)
      pieces.push({ geo: bakeable(m.geometry, new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)), bone: boneOf(m), inked: !UNINKED.test(m.name), shadowless: HEAD.test(m.name), decal: m.name === 'BossFace', sleeve: /^BossArm[LR]$/.test(m.name) })
      m.removeFromParent()
      m.geometry.dispose()
    }
    // (items 1692, 1700: each sleeve moved by its part at the shoulder; item 1706: but the ring its top lies on him by his body's
    // (game/staff/armReach's capShare, by how far down the sleeve each point is), so his shoulder's line stays whole as it swings)
    meshes.forEach((m, k) => {
      const s = /^BossArm([LR])$/.exec(m.name)?.[1]
      const up = s ? bones.findIndex((b) => b.name === `BossUpper${s}`) : -1
      if (up <= 0) return
      pieces[k].bone = up
      const arm = armOf(s === 'L' ? -1 : 1), to = new THREE.Matrix4().multiplyMatrices(inv, bones[up].parent!.matrixWorld)
      const T = new THREE.Vector3().fromArray(arm.T).applyMatrix4(to), W = new THREE.Vector3().fromArray(arm.W).applyMatrix4(to)
      const unit = W.distanceTo(T) / Math.hypot(arm.W[0] - arm.T[0], arm.W[1] - arm.T[1], arm.W[2] - arm.T[2]), a = W.sub(T).normalize()
      // (item 1851: its cuff's points its own part's, put at its end whole as it's drawn out to a cat)
      const cuff = bones.findIndex((b) => b.name === CUFF_PART(`BossUpper${s}`))
      if (cuff > 0) pieces[k].cuff = { bone: cuff, w: sleeveCuff(pieces[k].geo.attributes.position, s === 'L' ? -1 : 1, to.clone().invert()) }
      pieces[k].blend = { bone: 0, w: (x, y, z) => capShare(((x - T.x) * a.x + (y - T.y) * a.y + (z - T.z) * a.z) / unit) }
    })
    // (items 1110, 1111: his body's lower part his hips', below his waist, shared with his body through HIP_BAND (smoothly))
    const hipBone = bones.findIndex((b) => b.name === 'BossHips'), band = r.userData.hipBand as [number, number] | undefined
    if (hipBone > 0 && band) {
      for (const p of pieces) if (p.bone === 0) p.blend = { bone: hipBone, w: (_x, y) => { const t = Math.min(1, Math.max(0, (band[1] - y) / (band[1] - band[0]))); return t * t * (3 - 2 * t) } }
    }
    // (his hands a cartoon's, item 1060: the bones BossHandL, BossHandR)
    growParts(pieces, [1, 2], HAND_BIG)
    const { mesh } = rigidFigure(r, pieces, mat!, bones, 0.006)
    markFace(mesh, faceRange(pieces, face))
    // (dev: each part's name and its vertices in his one shape (as made, in order), for the probes that measure his head and his parts
    // against his quilt and the shop (tests/e2e/_up1557.mjs): the parts' own meshes are gone once he's one)
    if (import.meta.env.DEV) {
      let from = 0
      mesh.userData.pieces = meshes.map((m, i) => { const n = pieces[i].geo.attributes.position.count, at = [m.name, from, n]; from += n; return at })
    }
    // (his towel's vertices in his one shape, their colour as made, and his atlas: what dressBoss changes)
    DRESS.mat = mat
    DRESS.worn = ''
    // (item 1770: his face as made, with his glasses' eyes: the kept flag told so, or one taken off before a hot update was never drawn again)
    BARE.on = false
    DRESS.towel = towels.map((k) => {
      let from = 0
      for (let i = 0; i < k; i++) from += pieces[i].geo.attributes.position.count
      const count = pieces[k].geo.attributes.position.count
      return { geo: mesh.geometry, from, count, was: (mesh.geometry.attributes.color.array as Float32Array).slice(from * 3, (from + count) * 3),
        at: (mesh.geometry.attributes.position.array as Float32Array).slice(from * 3, (from + count) * 3) }
    })
    // (item 1827: and his head's skin: the ball of it, his face's patch, his nose, his ears)
    {
      const pos = mesh.geometry.attributes.position as THREE.BufferAttribute, col = mesh.geometry.attributes.color as THREE.BufferAttribute
      const runs: { name: string; start: number; count: number }[] = []
      let from = 0
      meshes.forEach((m, k) => { const count = pieces[k].geo.attributes.position.count; if (HEAD_SKIN.test(m.name)) runs.push({ name: m.name, start: from, count }); from += count })
      const ball = runs.find((r) => r.name === 'BossHead') ?? runs[0]
      let lo = Infinity, hi = -Infinity
      if (ball) for (let i = ball.start; i < ball.start + ball.count; i++) { const y = pos.getY(i); if (y < lo) lo = y; if (y > hi) hi = y }
      DRESS.geo = mesh.geometry
      DRESS.copies ??= new Set()
      DRESS.skin = runs.map((r) => ({ start: r.start, count: r.count, base: new THREE.Color(col.getX(r.start), col.getY(r.start), col.getZ(r.start)), h: heightsOn(pos, r.start, r.count, lo, hi), lit: litFrom(pos, r.start, r.count, lo, hi) }))
    }
    for (const p of pieces) p.geo.dispose()
    mesh.castShadow = true
    mesh.receiveShadow = true
    // (the shop's uchiwa on the node his fan's moved by: its own mesh, drawn only while it's in his hand)
    const fanNode = r.getObjectByName('BossFan')
    if (fanNode) { fanNode.add(uchiwaInHand(fan)); fanNode.visible = false }
    // (what's held starts put away)
    for (const n of ['BossTongs', 'BossFan']) r.getObjectByName(n)?.scale.setScalar(0)
    // (every part as he stands at rest, before the shop's frame moves any of it: a copy of him made later is put back to it (BossModel))
    // (item 1865: by the part itself, with what it's painted with: they were a list in the order the parts came in, so one thing hung on him since
    // (the room's figure is `made`; the shop's wireframe, 4, hangs a shape of its own on each) put every part after it where the one before it goes: his
    // tenugui half off his head, his hair out from under it)
    AS_MADE.clear()
    r.traverse((o) => AS_MADE.set(o, { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), seen: o.visible, mat: (o as THREE.Mesh).isMesh ? (o as THREE.Mesh).material : null }))
    made = r
  }
  return made
}
/** (item 1865) each part of him as he was made: where, how turned and how big, whether it's seen, what it's painted with */
const AS_MADE = new Map<THREE.Object3D, { p: THREE.Vector3; q: THREE.Quaternion; s: THREE.Vector3; seen: boolean; mat: THREE.Material | THREE.Material[] | null }>()
// (dev: what's been hung on him since he was made, for the probes)
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __bossHung: () => { const out: string[] = []; made?.traverse((o) => { if (!AS_MADE.has(o)) out.push(`${o.name || o.type} on ${o.parent?.name}`) }); return out } })
/**
 * (item 1865) A copy of him as he was made, whatever the one in the room is at: every part back at rest, in its own paint (developer mode's shadings (1 to
 * 5) swap it on the room's: copied meanwhile, the fan at his waist was a grey disc for good), what's been hung on him since left out.
 */
function copyAsMade(src: THREE.Object3D): THREE.Object3D {
  // (what a shading keeps on a part, its own material, isn't to be copied as data)
  const kept: [THREE.Object3D, unknown][] = [], from: THREE.Object3D[] = [], to: THREE.Object3D[] = []
  src.traverse((q) => { from.push(q); if (q.userData.shadeWas) { kept.push([q, q.userData.shadeWas]); delete q.userData.shadeWas } })
  const o = cloneFigure(src)
  for (const [q, was] of kept) q.userData.shadeWas = was
  o.traverse((q) => to.push(q))
  to.forEach((q, i) => {
    const was = AS_MADE.get(from[i])
    if (!was) { q.removeFromParent(); return }
    q.position.copy(was.p); q.quaternion.copy(was.q); q.scale.copy(was.s)
    q.visible = was.seen
    if (was.mat) (q as THREE.Mesh).material = was.mat
  })
  return o
}
/** the owner standing still, a copy of him (developer mode's character viewer) */
/**
 * (item 1386, the owner's 「剛剛老闆去喝飲料的時候，我再切老闆視角發現有BUG!」) the figures of him the boss view can be seen through, for item
 * 771's fold: his own at his place, and GuestBar3D's figures of him out on the floor's jobs (guestbar/ownerWalker); each one's head and
 * moustache, its skin, whether the view's through it now (`mine`), and whether they're folded. Boss's own hook on the scene's draw folds
 * every one of them (one hook for all: each figure hooking the scene's draw itself, chained, the chain would come apart as they came and
 * went in another order than they were hooked in)
 */
type EyeFold = { folds: THREE.Object3D[]; skin: THREE.SkinnedMesh; mine: () => boolean; folded: boolean }
const EYE_FOLDS: EyeFold[] = []
const foldEye = (e: EyeFold, on: boolean) => {
  if (on === e.folded) return false
  e.folded = on
  for (const o of e.folds) { o.scale.setScalar(on ? 1e-4 : 1); o.updateMatrixWorld(true) }
  return true
}
/** (item 1386) a figure of him (its root, his model in it) among those the boss view can be through, `mine` while it is; what it gives back
 * takes it out again, unfolded */
export function eyeFold(root: THREE.Object3D, mine: () => boolean): () => void {
  const head = root.getObjectByName('BossHeadBone'), tache = root.getObjectByName('BossMoustache')
  let skin: THREE.SkinnedMesh | null = null
  root.traverse((o) => { if (!skin && (o as THREE.SkinnedMesh).isSkinnedMesh) skin = o as THREE.SkinnedMesh })
  if (!head || !skin) return () => {}
  const e: EyeFold = { folds: [head, tache].filter((o): o is THREE.Object3D => !!o), skin, mine, folded: false }
  EYE_FOLDS.push(e)
  return () => { foldEye(e, false); const k = EYE_FOLDS.indexOf(e); if (k >= 0) EYE_FOLDS.splice(k, 1) }
}
export function BossModel({ face = 'idle', faceOf, waistFan, bedOf, acting, joins }: { face?: CrewFace
  /** (item 1828) the acting over his pose, frame by frame (the motion editor's, on its stage) */
  acting?: () => Acting | null
  /** (item 1298) a face asked for frame by frame over `face` (the floor's copy of him: cross at glass broken) */
  faceOf?: () => CrewFace | undefined
  /** (item 1561) his fan tucked in at his waist: always (the viewer's, as he's dressed for work), or (unset) when his own is (FAN_WORN: out
   * on the floor's jobs it goes with him); never in his nightwear */
  waistFan?: boolean
  /** (item 1616) frame by frame whether he's in his futon (lain down in it, or sat up in it as he wakes): none of the squash and stretch
   * of his face changing then, as Boss's own (item 1475's futonIn): squashed about his feet as he lay, his back and his head went 9 cm
   * into the mattress and the pillow upstairs as his eyes opened and shut waking */
  bedOf?: () => boolean
  /** (item 1843) one of those he's drawn by in the shop, his own at his fire another (out on the floor's jobs: guestbar/ownerWalker): the walker it's in, whose
   * own group's what the game moves; what's drawn goes from one to the next with nothing jumping */
  joins?: { readonly current: THREE.Object3D | null } }) {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const fan = useGLTF(UCHIWA_URL) as unknown as { scene: THREE.Group }
  const regions = useLoader(THREE.TextureLoader, REGIONS_URL)
  const obj = useMemo(() => {
    // (as he stands at rest, not as the one in the shop was the moment he was copied (item 637: upstairs, the fan in his hand and his arm
    // up through the quilt, copied as he fanned the coals): every part put back as it was made, what he holds put away)
    const o = copyAsMade(styledBoss(gltf.scene, fan.scene))
    // (item 1568: his tenugui and his hair over his crown, as he's dressed (below))
    o.userData.headWear = { band: o.getObjectByName('BossBand'), hair: o.getObjectByName('BossNightHair') }
    // (item 1561: the node his fan's drawn on, at his waist (below))
    o.userData.fanNode = o.getObjectByName('BossFan')
    return o
  }, [gltf, fan])
  // (dressed as chosen: his atlas and his shape are the room's own, shared)
  useLayoutEffect(() => wearing(regions.image as Pic), [obj, regions])
  useEffect(() => () => releaseFigure(obj), [obj])
  useEffect(() => (joins ? joinFigures('owner', obj, () => joins.current?.parent ?? null) : undefined), [obj, joins])
  // (his face his own here (its UVs), so what he shows doesn't change him in the room; item 1827: and his colours, for his head going red with
  // rage or blue with fright, his towel's still dyed with the room's)
  const actor = useRef<Actor | null>(null), wash = useRef(newWash()), skins = useRef<HeadSkin[]>([]), faceOnly = useContext(FaceOnly)
  useLayoutEffect(() => {
    let own: THREE.BufferGeometry | null = null
    const off = ownShape(obj, (m) => m.geometry === DRESS.geo)
    obj.traverse((o) => { const g = (o as THREE.Mesh).geometry; if ((o as THREE.SkinnedMesh).isSkinnedMesh && g.userData.face && g.attributes.color !== DRESS.geo?.attributes.color) own = g })
    if (own) DRESS.copies.add(own)
    skins.current = headSkins(own)
    wash.current = newWash()
    plainHead(skins.current)
    return () => { if (own) DRESS.copies.delete(own); off() }
  }, [obj])
  // (the face asked for, a blink every few seconds over it, and a squash and stretch as it changes (the viewer's buttons))
  const t0 = useRef({ face, at: -1e9 })
  const life = useRef<FaceLife | null>(null), faceT = useRef(0)
  /** (item 1963) the floor going by under him on the viewer's stand, and where he is in his step on it */
  const tread = useContext(OnTread), gait = useRef(newGait())
  const stood = useRef<({ o: THREE.Object3D; p: THREE.Vector3; q: THREE.Quaternion } | null)[] | null>(null)
  useFrame(({ clock, camera }, dt) => {
    const T = clock.elapsedTime
    const want = faceOf?.() ?? face, played = acting?.() ?? null
    // (item 1828: nothing else moves him or his hands here, so they're put back as they stood before each frame's acting; item 1960: nor his head, with his moustache: turned a little
    // further each frame, it went round and round)
    const s = acting ? (stood.current ??= [obj, ...['BossHandR', 'BossHandL', 'BossHeadBone', 'BossMoustache'].map((n) => obj.getObjectByName(n))].map((o) => (o ? { o, p: o.position.clone(), q: o.quaternion.clone() } : null))) : null
    if (s) for (const x of s) if (x) { x.o.position.copy(x.p); x.o.quaternion.copy(x.q) }
    // (item 1827: what he feels acted out: out on the floor, as his own figure's (what he's at there leaves him so much room, userData.actRoom:
    // guestbar/ownerWalker, which lays it on over how it moves him); on the character viewer's stand (`waistFan`), each face asked for, once.
    // Not upstairs, in his bath or his bed)
    // (he's one of those of the shop at theirs, not two: this copy and his own figure at his fire have it as his, the one hidden at whatever the one that's
    // seen is at (moodPose's `as`), so he's half way through the same cheer as he goes out to the floor or back to his fire)
    const A = (actor.current ??= newActor(4.2, waistFan ? null : 'owner')), room = obj.userData.actRoom as Room | undefined, shown = waistFan ? ACT_WHOLE : room
    let showing = false
    if (shown) {
      // (none of it under a motion in the editor, item 1828)
      if (played) dropAct(A)
      if (waistFan) { CUE.mood = played ? null : ACT_OF_FACE[want] ?? null; CUE.size = sizeOfFace(want); if (!faceOnly) { pressed(A, want, performance.now() / 1000); ON_STAND.c = crewFaceSheet('boss').image as HTMLCanvasElement } } else if (ownEyes()) CUE.mood = null
      else bossFeels(FELT.has(want) ? want : null, obj, A)
      obj.userData.actor = A
      if (!waistFan) CUE.mood = quietly(CUE.mood, shown.spin > 0, A.want)
      if (!waistFan && obj.parent) sight(A, obj.parent, camera)
      showing = faceOnly ? tinted(A, CUE.mood, CUE.size) : actOut(A, waistFan ? 'viewer-boss' : 'owner-out', CUE.mood, shown, performance.now() / 1000, dt, CUE.size, waistFan || CUE_IN.jolted ? 0 : undefined, waistFan, waistFan ? null : CUE.weight)
      washHead(skins.current, wash.current, showing ? A.s.mood : null, showing ? A.p.tint : 0)
    }
    // (no squash and stretch of its own over the act's; nor sat for a picture (FaceOnly), nor a blink then)
    if (t0.current.face !== want) t0.current = { face: want, at: showing || faceOnly ? -1e9 : T }
    // (item 1855: a blink every 3.4 s on the dot, and only over his idle face: at a job of the floor's, tired or at the till he never blinked at all.
    // The face's own life now, as his at his fire's (faceLife); and his words out there on his lips, item 1885)
    const F = (waistFan ? (faceT.current += Math.min(0.1, dt)) : faceTime()), fl = (life.current ??= newFaceLife(4.2, want, F))
    if (faceOnly) holdFace(fl, F, want)
    if (showing && A.face) { holdFace(fl, F, A.face); setFace(obj, A.face) } else {
      const now = performance.now(), word = (shown || acting) && !waistFan ? STAFF_TALK.find((w) => w.id === 'owner' && now < w.out) : undefined
      const work = want === 'focused', f = faceNow(fl, F, want, { free: want === 'idle' || work, work, talk: !!word, mouth: word && mouthAt(word.mouth, now - word.at) })
      setFace(obj, crewFrame(f.face as CrewFace, f))
    }
    const moustache = obj.getObjectByName('BossMoustache')
    // (from where it sits, not from the figure's feet: set outright, it fell to the stand (the owner saw it there))
    if (moustache) { moustache.userData.rest ??= moustache.position.y; moustache.position.y = moustache.userData.rest + Math.sin(T * 1.6) * 0.003 }
    const [w, h] = bedOf?.() ? [1, 1] : jelly(T - t0.current.at)
    obj.scale.set(w, h, w)
    if (waistFan) {
      // (item 1827: nothing else moves him on the viewer's stand)
      obj.position.set(0, 0, 0)
      obj.rotation.set(0, 0, 0)
      const P = actParts(obj)
      P.handL?.position.set(0, 0, 0)
      P.handR?.position.set(0, 0, 0)
      if (P.tache) { P.tache.position.z = P.tacheZ; P.tache.rotation.x = 0 }
      nodHead(P.head, undefined, 0)
      const g = gait.current
      if (tread) { const v = tread.v / tread.size, d = Math.min(dt, 0.1); gaitStep(g, v * d, v, d); layGait(obj, g) }
      layOwnerAct(obj)
      if (tread) obj.rotation.z += rockOf(g)
    }
    // (item 1568: his tenugui off in his nightwear (upstairs after his bath, asleep up there), his hair over his crown then)
    // (and lying in a futon, whatever he's dressed in: beside her up there he had it on (item 1674's 「在二樓也得一樣」))
    const hw = obj.userData.headWear as { band?: THREE.Object3D; hair?: THREE.Object3D } | undefined, night = DRESS.yukata || !!bedOf?.()
    if (hw?.band) hw.band.scale.setScalar(night ? 0 : 1)
    if (hw?.hair) hw.hair.scale.setScalar(night ? 1 : 0)
    // (item 1561: his fan at his waist as his own is (staff/bossFanPose), not in his nightwear)
    const fn = obj.userData.fanNode as THREE.Object3D | undefined
    if (fn) {
      const on = (waistFan ?? FAN_WORN.on) && !night
      fn.visible = on
      fn.scale.setScalar(on ? 1 : 0)
      if (on) { fn.position.copy(WAIST_P); fn.quaternion.copy(WAIST_Q) }
    }
    if (played) layOwnerActing(obj, played)
  })
  return <primitive object={obj} />
}
/** the way he walks (his own frame, from his place): out to the aisle behind him at `mouth` (straight back out of the cook table's notch,
 * where he stands at the fire), then along it, `dir`, as far as `range` either way: what he's sent to (a taste, a drink) he goes to the
 * nearest of it on the aisle, and back again by the same way (the owner saw him walk into the table, round the notch's corner and into the
 * cubby beside it) */
export type BossAisle = { mouth: [number, number]; dir: [number, number]; range: [number, number]
  /** the notch's wooden step, under his place: he's up on it (`h` high) till he's come `to` that far out along his way out */
  step?: NotchStep }
/** the next place to make for on his way to `goal` (his frame): coming out of the notch, straight back to its mouth first; going back into
 * it, along the aisle to the mouth first and then straight in; the goal itself otherwise. So he never cuts across the table's corner, and
 * never turns back and forth on the way (a target that flipped between the mouth and the goal as he passed it made him shake) */
export function bossStep(at: [number, number], goal: [number, number], aisle?: BossAisle): [number, number] {
  if (!aisle) return goal
  const [mx, mz] = aisle.mouth
  const mo = Math.hypot(mx, mz)
  if (mo < 0.01) return goal
  const ox = mx / mo, oz = mz / mo
  const inside = (x: number, z: number) => x * ox + z * oz < mo - 0.06
  const a = inside(at[0], at[1])
  if (a === inside(goal[0], goal[1])) return goal
  if (a) return [mx, mz]
  return Math.abs(at[0] * oz - at[1] * ox) > 0.04 ? [mx, mz] : goal
}
/** `to`: the far end of his walk; `aisle`: the way he walks (BossAisle); `open`: the shop's open (his chef has the grill, he stays put); he
 * mutters in `lang` */
export function Boss({ to = [0, 0], aside, aisle, open = false, lang = 'zh', children }: { to?: [number, number]; aside?: [number, number]; aisle?: BossAisle
  open?: boolean; lang?: Lang; children?: ReactNode }) {
  // ---- muttering to himself, always: by the game's clock, open or shut (game/talkTime's bossSituation, data/bossLines; item 372), never the
  // same twice running. Shut, with the place to himself, a line every 7 to 11 s; open, he's at the grill and the shop's talk is the crew's
  // (crewTalk): a line every 14 to 24 s (it was every 5 to 7 s, open or shut, and over the shop's own calls he was never quiet)
  const [say, setSayAsIs] = useState<{ text: string; key: number } | null>(null)
  /** (item 1635, the owner's 「當負債變得嚴重的時候，老闆說話會開始變緊張」) what he says himself comes out as worried as the cash top right
   * has him (game/staff/bossWorry's nervousLine: now and then a stammer on its first word, trailing off at its end, the more the deeper in
   * the red); to a customer as ever (setSayAsIs: he holds himself together in front of them), and his worries of the money as they're written */
  const setSay = useCallback((v: SetStateAction<{ text: string; key: number } | null>) => setSayAsIs(typeof v === 'function' || !v ? v
    : { text: nervousLine(v.text, langNow(), debtWorry(SHOP_PURSE.cash()), Math.random(), Math.random()), key: v.key }), [])
  /** (he's said he's munching, this taste) */
  const chewSaid = useRef(false)
  // (a drink he's been handed, in his hand while he drinks it)
  const [drinkId, setDrinkId] = useState<DrinkId | null>(null)
  const drinkRef = useRef<THREE.Group>(null)
  // (his phone (item 475): when he last flicked it; item 1541: what he'll read out off it this time he has it out, chosen as he takes it out
  // (its app up on it from then), and when he took it out)
  const phoneRef = useRef<THREE.Group>(null)
  const feed = useRef<{ face: CrewFace; faceTill: number; on: boolean; line: ReturnType<typeof phoneLine> | null }>({ face: 'happy', faceTill: 0, on: false, line: null })
  // (item 1951: how many times he's had it out, a call to the market now and then instead (`call`; what's said of it so far), how long this time is (s))
  // (`order`: the stock being rung in, by its own beats (item 1977: game/stock/stockTake): its suppliers, the one told last, whether it's hung up; `asked`: when what he said he'd get to
  // was asked for)
  const cellNow = useRef({ nth: 0, len: 0, call: null as CallScript | null, line: 0, beat: -9, packs: newPack(), more: newPack(), asked: -1, order: null as { e: CrewPhone; vans: Van[]; told: number; hung: boolean } | null })
  /** (item 1977) whether there's stock for him to ring in (no manager free to be handed it), or he's at it */
  const ringsHim = () => ON_ORDER.orders.asked?.by === 'owner' || !!cellNow.current.order
  // (his order book (item 1238): it and his pen; whether it's out, when he last said something off it; whether his staff are in, looked at
  // twice a second)
  const bookRef = useRef<THREE.Group>(null)
  const penRef = useRef<THREE.Group>(null)
  const bookNow = useRef({ on: false, saidAt: -1e9, /** (item 1949) how long he's been over it, on from where he left off (s) */ t: 0 })
  // (what he said last off his phone and over his book: not the same again next time (item 1516))
  const saidLast = useRef({ phone: '', book: '' })
  const crewSeen = useRef({ at: -1e9, in: false })
  const bowlRef = useRef<THREE.Group>(null)
  const chopsRef = useRef<THREE.Group>(null)
  // (item 1233: the cloth he wipes the board down with, and whether it's left lying on it, where on his rounds)
  const clothRef = useRef<THREE.Mesh>(null)
  const wipeCloth = useRef({ left: false, a: 0 })
  // (item 1915: put away as the shop opens, wherever he is then)
  useEffect(() => { if (open) { wipeCloth.current.left = false; if (clothRef.current) clothRef.current.visible = false } }, [open])
  // (item 1347: how much wiping the board still wants (bossChores' boardDirt): clean when the game's loaded (it was wiped the night before))
  const boardDirty = useRef(0)
  /** (item 1347) the night's leaving seen while the shop's still open: held till `open` goes false (see `closing`) */
  const leftSeen = useRef(false)
  /** (item 1347) at the board with his cloth last frame (kept on with till it's clean: bossChores' shutAct) */
  const wiped = useRef(false)
  /** (item 1347) his yaw last frame (the world's, as the crew's is taken: his eyes ahead of his turn as he looks round) */
  const yawWas = useRef(0)
  // (item 1234: when the shop last opened and was last open, and whether anyone's come in since, for what he mutters (bossNow))
  const talkWas = useRef<TalkWas>({ open, openedAt: -1e9, lastOpen: -1e9, firstIn: false, soldAt: -1e9 })
  useEffect(() => {
    let last: { s: BossSituation; i: number } | null = null
    let n = 0
    let h = 0
    let readBy = 0
    const next = () => {
      // (one bubble over him at a time (the owner's): while he's saying something to the shop (a greeting, a welcome: STAFF_TALK), his
      // muttering waits)
      if (STAFF_TALK.some((w) => (w.id === 'owner' || SPEAKERS.get(w.id) === SPEAKERS.get('owner')) && w.until > performance.now())) { h = window.setTimeout(next, 800); return }
      // (item 1264: nor while one of his staff is having a word with him (staff/closedTalk's): 「外面越來越熱鬧了。」 came over one of them
      // telling him the skewers were set out, his thanks after it)
      if (performance.now() < OWNER_CHAT.until) { h = window.setTimeout(next, 800); return }
      // (item 1619: nor just after he's been picked up and put down: his word on it (「又來？我是行李嗎？」) stays up to be read, not muttered
      // over a second later (「再過一會兒就開店了。」 came over the third one))
      if (performance.now() < movedBy.current.quietTill) { h = window.setTimeout(next, 800); return }
      // (nothing muttered from under his quilt, or as he lays it down or folds it up (item 444))
      if (BOSS_BODY.bed !== 'off') { h = window.setTimeout(next, 1500); return }
      // (item 1580: a line that has him go and do something (the afternoon's rice, data/bossLines' doesLineDue) isn't held for his phone or
      // his book: he looks up from it and says it (put away as it's said, below); at his book some 24 seconds of every 29 of an afternoon
      // with his crew in, 「等一下來洗米。」 waited the hour and a half out behind it and was never said)
      const s = bossSituation(getClock().minute, open), bn = bossNow(open, talkWas.current), doing = doesLineDue(s, bn)
      // (nor over his phone (item 475): what he reads off it is what he says then)
      if (feed.current.on && !doing) { h = window.setTimeout(next, 1500); return }
      // (nor over his order book (item 1238): what he reads off it is what he says then)
      if (bookNow.current.on && !doing) { h = window.setTimeout(next, 1500); return }
      // (nor out to the cat at the door and back (item 1204): what he says to it is what he says then)
      if (catTrip.current) { h = window.setTimeout(next, 1500); return }
      // (item 1977: nor with the stock to be rung in, or as he rings it: he said he'd go and wash the rice as he took his phone out for it, and put it away again)
      if (ringsHim()) { h = window.setTimeout(next, 800); return }
      // (nor with two cats yowling at each other out front (item 1208): not "how quiet it is out there" over it)
      if (CAT_FIGHT.on) { h = window.setTimeout(next, 1500); return }
      // (item 1580: nor while he's out on one of the plater's jobs (his rice of an afternoon; the plates with no third cook): drawn out
      // there by GuestBar3D's walker, his figure here hidden, the bubble hung over his empty place)
      if (OWNER_OUT.on) { h = window.setTimeout(next, 1500); return }
      // (nor at the shrine of a morning (item 1243): what he says there is his prayer)
      // (item 1343: nor up off his futon to change behind the staff's door, behind it unseen, or tying his tenugui out before it: his word as
      // he set off (「先去換個衣服。」) was gone again a tenth of a second after, under 「哼～哼哼～」, and 「鹽……鹽放哪去了？」 came from
      // behind the shut door; item 1352: nor on his way there to change for the night, or behind it)
      const ph = bed.current.phase
      if (ph === 'toPray' || ph === 'pray' || ph === 'toDress' || ph === 'dressing' || ph === 'fromDress' || ph === 'tie' || ph === 'toUndress' || ph === 'undressing') { h = window.setTimeout(next, 1500); return }
      // (item 1234, the owner's 「然後老闆有時會講一些話跟自己做的事情不符的狀況。」: of this time's lines, one that fits what's so just now
      // (bossNow); none (all said, or none fits): quiet a little longer)
      const i = nextBossLine(s, last?.s === s ? last.i : null, Math.random(), bn)
      if (i < 0) { h = window.setTimeout(next, 2500); return }
      last = { s, i }
      // (item 1580: a line that says he'll go and do something has him do it: the rice, GuestBar3D's walker taking him out on it as it's
      // read out (RICE_GO_AFTER_MS on))
      if (BOSS_LINES[s][i].does === 'rice') RICE_ERRAND.saidAt = performance.now()
      // (item 1635, the owner's 「當負債變得嚴重的時候，老闆說話會開始變緊張」: in the red (game/staff/bossWorry's debtWorry, the cash as it's
      // shown top right), now and then a worry of the money in its place (data/worryLines: of what's so as he says it, not one of the last
      // few he said), his face worn with it (its brows up, his lids heavy; at the brink, the cold sweat); else his line as he'd say it so
      // worried (a stammer on its first word, trailing off). Not one that has him go and do something: that's said, and done)
      const cash = SHOP_PURSE.cash(), w = debtWorry(cash)
      const wi = !BOSS_LINES[s][i].does && worryDue(w, Math.random())
        ? nextWorry(WORRY_LINES, worryNow(cash, CREW_BONDS.size, open, s === 'closedEvening' || s === 'closedLate', bn), Math.random(), WORRIED) : -1
      let text: string
      if (wi >= 0) {
        remember(WORRIED, wi, WORRY_RECENT)
        text = worryText(WORRY_LINES[wi], lang, -Math.round(cash))
        setBossExpression(WORRY_LINES[wi].face ?? 'tired', typedMs(text, crewPace('owner')) / 1000 + WORRY_FACE_AFTER)
        // (item 1827: and in tears over it now and then)
        FRET.until = performance.now() + 1500
        FRET.deep = w >= 1
      } else text = nervousLine(bossLineText(s, i, lang), lang, w, Math.random(), Math.random())
      setSayAsIs({ text, key: ++n })
      OWNER_CHAT.selfAt = performance.now()
      readBy = OWNER_CHAT.selfAt + holdFor(text, 4200, crewPace('owner'))
      // (taken down once it's said and read (below, item 1088), then a while quiet before the next; item 1264: shut with his staff in, a
      // little longer (his words are with them now, staff/closedTalk), to himself as often as before with the place to himself)
      h = window.setTimeout(next, holdFor(text, 4200, crewPace('owner')) + (open ? 10000 + Math.random() * 10000
        : crewSeen.current.in ? 6000 + Math.random() * 6000 : 3000 + Math.random() * 4000))
    }
    h = window.setTimeout(next, 1500)
    // (item 1965: the afternoon's rice said, and gone to, as its time comes (riceSayNow), what he's saying read out first; not whenever his next word would have been: at ×3 that's as much as an
    // hour of the game's on, and he was still at the sink as the doors opened, the rice let go of and a cook's to begin again)
    const look = open ? 0 : window.setInterval(() => {
      const m = getClock().minute
      if (!riceSayNow(m) || performance.now() < readBy || !doesLineDue(bossSituation(m, open), bossNow(open, talkWas.current))) return
      window.clearTimeout(h)
      next()
    }, 1000)
    // (a line said in the language just left goes with it)
    return () => { window.clearTimeout(h); window.clearInterval(look); setSay(null) }
  }, [open, lang])
  const sayRef = useRef(say)
  sayRef.current = say
  // (item 1088: how fast he says the line that's up, fixed as it goes up (game/world/speechPace: his own easy pace, slower worn out), and
  // till when it's coming out, a character at a time (his mouth going till then))
  const paceOf = useRef({ key: -1, pace: 1 })
  if (say && paceOf.current.key !== say.key) paceOf.current = { key: say.key, pace: crewPace('owner') }
  const sayPace = paceOf.current.pace
  const typed = useRef<{ key: number; at: number; till: number; mouth: Syllable[] }>({ key: -1, at: 0, till: 0, mouth: [] })
  // (each line of his taken down once it's said and read, if it's still the one up: one put up over it goes on with its own)
  useEffect(() => {
    if (!say) return
    const t = window.setTimeout(() => setSay((v) => (v && v.key === say.key ? null : v)), holdFor(say.text, 4200, sayPace))
    return () => window.clearTimeout(t)
  }, [say, sayPace])
  const openRef = useRef(open)
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  // (dressed as chosen (item 376): his clothes' patches of his atlas drawn again as they change, nothing else of him made again, nor drawn
  // again by React)
  const regions = useLoader(THREE.TextureLoader, REGIONS_URL)
  const fan = useGLTF(UCHIWA_URL) as unknown as { scene: THREE.Group }
  const root = useMemo(() => styledBoss(gltf.scene, fan.scene), [gltf, fan])
  useLayoutEffect(() => wearing(regions.image as Pic), [root, regions])
  const mover = useRef<THREE.Group>(null)
  useEffect(() => {
    const m = mover.current
    if (!m) return
    KITCHEN_FOLK.add(m)
    FIGURES.set(m, 'owner')
    return () => { KITCHEN_FOLK.delete(m); FIGURES.delete(m) }
  }, [])
  // (item 1843: one of those he's drawn by, the others the floor's (guestbar/ownerWalker): what's drawn goes from one to the next with nothing jumping)
  useEffect(() => joinFigures('owner', root, () => mover.current), [root])
  const body = useRef<THREE.Group>(null)
  const shortReach = useRef<FigureReach | null>(null)
  const parts = useMemo(() => ({
    handR: root.getObjectByName('BossHandR'),
    handL: root.getObjectByName('BossHandL'),
    tongs: root.getObjectByName('BossTongs'),
    fan: root.getObjectByName('BossFan'),
    moustache: root.getObjectByName('BossMoustache'),
    hips: root.getObjectByName('BossHips'),
    glasses: root.getObjectByName('BossGlasses'),
    // (item 1274: his head, nodded as he bows)
    head: root.getObjectByName('BossHeadBone'),
    // (item 1568: his tenugui, and his hair over his crown under it)
    band: root.getObjectByName('BossBand'),
    nightHair: root.getObjectByName('BossNightHair'),
  }), [root])
  /** (item 1951) his hands at his phone, everybody's own hold of it (./bossCell) */
  const cell = useMemo(() => newBossCell(skinOf(root)), [root])
  /** (item 1764, the owner's 「下雨天人在外面應該要撐傘」) out before the shop in the rain (to the cats at the door, and for their plate after):
   * the shop's umbrella over his shoulder from the door out and back (scene/people/heldUmbrella, by where he is and the rain), on his body's
   * group (leant, bobbed and squashed with him) at his figure's place in it (not on his figure itself: it's the one his copies are made from,
   * BossModel's, every part of it put back as it rests by the order they come in); his hands to see whether one's up over his head */
  const brolly = useMemo<Carrier>(() => {
    const chain = [root] as const, hands = [parts.handL, parts.handR] as const
    return { on: () => body.current, chain: () => chain, hands: () => hands }
  }, [root, parts])
  // (item 1568: where his tenugui sits on his head, to lift it off that as it's put on)
  const bandAt = useMemo(() => parts.band?.position.clone() ?? new THREE.Vector3(), [parts])
  // (items 1110, 1111: where his hips' part turns, in his body's frame; whether his glasses are off by his pillow, and since when)
  const hipJ = useMemo(() => { root.updateMatrix(); return parts.hips ? parts.hips.position.clone().applyMatrix4(root.matrix) : new THREE.Vector3() }, [root, parts])
  const specsOff = useRef(specsState())
  // (item 1773: what's said of them each frame (bossSpecs), and nothing once he's not drawn here)
  const specsSay = useRef<SpecsSay>({ off: false, coming: false })
  useEffect(() => () => bossSpecs('shop', null), [])
  // (his moustache at rest, to bob from)
  const tache = useMemo(() => parts.moustache?.position.clone() ?? new THREE.Vector3(), [parts])
  const tacheAt = useRef(newTache())
  // (item 771, the owner's 「第一人稱看的到手」: through his own eyes the camera's at his eyes (app/Scene's BOSS_EYE), and his head (with his
  // moustache) folded to nothing for that view's own draw: the shadows drawn in it go without it; a washroom's mirror drawn within it (three's
  // Reflector draws the scene again, from its own camera, in the middle of the view's) has it back for its own picture, folded again after
  // it for the rest of the view's (his skeleton worked out again: its bones' picture is one, shared by every draw). (item 1386: and so for
  // each figure of him out on the floor's jobs the view's through meanwhile (eyeFold): his own here, while none stands in for him)
  const sceneNow = useThree((s) => s.scene)
  const getThree = useThree((s) => s.get)
  useEffect(() => {
    const off = eyeFold(root, () => !FOLLOW_STAND_IN.obj)
    const stack: boolean[] = []
    // (item 1768: hooked in beside the others (his fold before them, its undoing after), kept in through a hot update of one hooked in
    // before it, and his own taken off a new figure of him (root) leaving those hooked in after it)
    const offBefore = hookRender(sceneNow, 'onBeforeRender', (...a) => {
      const want = headAway() && a[2] === getThree().camera && !getEdit().on
      stack.push(want)
      for (let k = 0; k < EYE_FOLDS.length; k++) foldEye(EYE_FOLDS[k], want && EYE_FOLDS[k].mine())
    }, true)
    const offAfter = hookRender(sceneNow, 'onAfterRender', () => {
      stack.pop()
      const want = stack.length ? stack[stack.length - 1] : false
      for (let k = 0; k < EYE_FOLDS.length; k++) if (foldEye(EYE_FOLDS[k], want && EYE_FOLDS[k].mine()) && stack.length) EYE_FOLDS[k].skin.skeleton.update()
    })
    return () => { offBefore(); offAfter(); off() }
  }, [root, sceneNow, getThree])
  /** the face he made last frame (a change sets off a squash and stretch) */
  /** the face his doing set last frame (before faceLife's blink, glance and mouth go over it): a new one sets off his squash (item 1072) */
  const baseWas = useRef<CrewFace>('idle')
  /** his face's life (game/faceLife, item 368) */
  const bossLife = useRef<FaceLife | null>(null)
  /** (item 1827) what he feels acted out (scene/people/moodPose): how far his body's leant with it and his hands are out from where he has them (taken
   * off again before either's gone on from), whether his hands were free as last drawn; his head's skin and what's washed over it */
  const actor = useRef<Actor | null>(null)
  const actLeant = useRef(0)
  const actHands = useRef({ on: false, r: new THREE.Vector3(), l: new THREE.Vector3(), turned: false, qr: new THREE.Quaternion(), ql: new THREE.Quaternion() })
  /** (item 1829, the owner's 「目前的動作太過拘束、死板，尤其是正在燒烤的時候」) what he acts out over his work at the fire (staff/bossActing); how fast his
   * hands (and their heights over the table), and he himself round to it, are going just now; how his tongs were turned in his hand last */
  const acting = useRef<BossActing | null>(null)
  const goes = useRef({ r: new THREE.Vector3(), l: new THREE.Vector3(), hr: 0, hl: 0, yaw: 0, turning: false, tongs: new THREE.Quaternion(), held: false,
    /** how long he's been reaching with his tongs (s), how high that palm was as he did last (the world's), and how loose that hand is just now (1; 0 as
     * they reach, or his fan's on its way); how far his tongs are over to his left hand (0 in his right .. 1); how they were turned as drawn last */
    aim: 0, high: 0, loose: 1, over: 0, drawn: new THREE.Quaternion() })
  const handsFree = useRef(false)
  const skin = useMemo(() => ({ of: root ? headSkins(DRESS.geo) : [], wash: newWash() }), [root])
  // (made again half way through a rage (the page's picture lost and drawn anew): his head's colours are the shop's one of him's own, left red)
  useLayoutEffect(() => plainHead(skin.of), [skin])
  /** the last line he started to say */
  const saidKey = useRef(0)
  /** where his right hand is really drawn, in the hand bone's own frame (worked out once): the bone's origin isn't at the hand (he's one
   * skinned mesh, his parts' vertices hung from their bones some way off), so what he holds hangs from this */
  const palm = useRef<THREE.Vector3 | null>(null)
  const palmL = useRef<THREE.Vector3 | null>(null)
  /** (item 1836) his pull at the hood's cord, under way; and when he switched it on, his line about it not said yet (performance.now(); 0: none) */
  const cordPull = useRef<CordPull | null>(null)
  const hoodSay = useRef(0)
  useEffect(() => () => { HOOD_CORD.held = false; HOOD_DUTY.wait = false; OWNER_OUT.own = null }, [])
  /** his palms' heights in the world as they're eased to where they're wanted at the fire (NaN: not at it) */
  const palmY = useRef({ r: NaN, l: NaN })
  /** (item 1561) where his fan is and its move under way (game/staff/bossFan); his right hand's bone where his act has it while the fan has
   * it elsewhere (`own`) and whether it does (`on`); whether where its holder has it is known yet (`known`); since when he's been shut
   * with it still on him (`shutAt`, -1 none); where it was in his hand last as he fanned (`held`: put away from there, not from where his
   * next act's hand has jumped to); where his right hand was drawn last frame (`shown`), and so where it was as the move under way began
   * (`start`: out to the fan from there), and that move and how far into it last frame (`mv`, `mt`: a move begun told by them); where its
   * end at his hand was in the shop last as he fanned (`anchor`, the world's), and how far that end's come back to his own frame (`w`: 0 kept
   * where it was in the shop, 1 his) */
  const fanSt = useRef(fanStart())
  const fanHand = useRef({ on: false, own: new THREE.Vector3(), known: false, shutAt: -1, held: fanPoseOf(), shown: new THREE.Vector3(),
    start: new THREE.Vector3(), mv: null as FanMoveKind | null, mt: 0, anchor: new THREE.Matrix4(), w: 1 })
  /** (item 1843) his tongs, on their rest, in his hand or on their way (game/staff/tongsRest); that hand with it: put where that had it last frame (`on`); where it
   * was drawn as the move under way began and how they were turned in it (`start`, `q`; `mv`, `mt`, that move and how far into it last frame: one begun told by
   * them); how he's to be turned for it (`turn`; null, as he would be); when he was asked last to have them down (`asked`) and since when he's wanted to taste or
   * drink something (`since`, -1 not) (SEEN's clock) */
  const restSt = useRef(tongsStart())
  const restHand = useRef({ on: false, start: new THREE.Vector3(), q: new THREE.Quaternion(), mv: null as TongsMoveKind | null, mt: 0, turn: null as number | null,
    asked: -1e9, since: -1 })
  /** asked by one of his ways off, nothing else in its way: his tongs down on their rest, his hand back up from it (no: he puts them down now, asked again) */
  const putBy = () => {
    if (tongsDone(restSt.current)) return true
    restHand.current.asked = SEEN.ms
    return false
  }
  /** (item 1225) how much of his idle sway he has (eased out at his cook table for the plate, and back in after) */
  const swayK = useRef(1)
  const st = useRef({ last: 0, phase: 0, rounds: 0, t: 0, x: 0, z: 0, yaw: 0, stride: 0, blinkAt: 2, blinks: 0, y: 0, vy: 0, ground: 0, probeAt: -1, probeX: 0, probeZ: 0, probeEdit: false, daisWas: false })
  // (item 659 d: his making way for those walking near him on his way)
  const giving = useRef(newGiving())
  /** (item 1456) how fast he turned the frame before (`rate`, rad/s), whatever at, and where he faced as it was drawn: through his own eyes,
   * his turns on his way up to speed from that */
  const spin = useRef({ rate: 0, yaw: NaN })
  const bed = useRef<BedTrip>({ phase: 'off', pts: [], len: 0, d: 0, t: 0, foot: new THREE.Vector3(), feet: new THREE.Vector3(), off: new THREE.Vector3(), head: new THREE.Vector3(), bar: 1, lie: 0, legs: 0 })
  /** (item 1213) his taking the till up after closing (TillTrip), while he's on his way there, at it and on his way home from it */
  const tillTrip = useRef<TillTrip | null>(null)
  /** (item 1213) how far he leans in over the counter at the till (his hands' reach, worked out with them: the body's lean the next frame) */
  const tillLean = useRef(0)
  /** (item 1475) how much of his breath asleep he has (`br` as he lies there): eased in as he falls asleep and out as he wakes */
  const breathK = useRef(0)
  /** (item 1409) sat at the counter: how far he's turned and leant to what his hands are at (PAY_HANDS, STOOL_HANDS), what that is, how long they've been at
   * it and where they were as they set out for it (his own frame) */
  const payTurn = useRef(0)
  const payLean = useRef(0)
  const reachAt = useRef<{ left: THREE.Vector3; right: THREE.Vector3 } | null>(null)
  const reachT = useRef(REACH_OFF_S)
  const reachFrom = useRef({ r: new THREE.Vector3(), l: new THREE.Vector3() })
  /** (item 1366) how far he's leant back with his futon up the stair this frame (STAIR_LOAD's): off his lean before it's eased the next */
  const stairLeant = useRef(0)
  /** (item 1441) his waddle, eased in and out (game/staff/bossGait), and how far he'd gone (`st`'s stride) as of its last frame */
  const waddle = useRef({ ...newGait(), stride: 0 })
  // (gone (drawn afresh as the shop opens or shuts, the page left) with the drawer out for him: it's pushed home)
  useEffect(() => () => { TILL_COUNT.on = false }, [])
  /** (item 1213) his bank bag, and the money in his hand (a group of each denomination's, shown one at a time) */
  const bagRef = useRef<THREE.Group>(null)
  const wadsRef = useRef<THREE.Group>(null)
  /** (item 1204) his going out to feed a cat at the door (CatTrip), from his taking the fish off his table till he's home; when he last set
   * off for one or was called back from one (performance.now()) */
  const catTrip = useRef<CatTrip | null>(null)
  /** (item 1606) whether he was out of the research view's way last frame (Boss's `aside`) */
  const asideWas = useRef(false)
  /** (item 1430) his soft shadow (BossSpot's), on the step under him as he goes over the door's */
  const shade = useRef<THREE.Group>(null)
  const catTried = useRef(-1e9)
  /** (item 1208) the cats' fight outside he's last heard (CAT_FIGHT's loudAt) */
  const fightHeard = useRef(CAT_FIGHT.loudAt)
  /** (item 1354) the cat's visit he last said something about, seeing it sat by the door (CAT_FEED's sat) */
  const catSeenSaid = useRef(0)
  // (item 1204: the fish he takes it, the dish's sardine (guestbar/catFish: its copy on the street the cat's), hidden till he takes it up)
  const fishGltf = useGLTF(FISH_URL) as unknown as { scene: THREE.Group }
  const catFish = useMemo(() => makeCatFish(fishGltf.scene), [fishGltf])
  // (item 1225: the plate it's on, one of the shop's round ones (guestbar/catPlate: its copy on the street put down before the cat))
  const plateGltf = useGLTF(PLATE_URL) as unknown as { scene: THREE.Group }
  const catPlate = useMemo(() => makeCatPlate(plateGltf.scene), [plateGltf])
  // (gone (drawn afresh as the shop opens or shuts, the page left) on his way to it or by it: not coming, not free)
  useEffect(() => () => { CAT_FEED.coming = false; CAT_FEED.free = false }, [])
  // (item 1366: gone (drawn afresh) on the stair: not there for the stair's pane any more, nor his futon in his arms drawn in turn with it)
  useEffect(() => () => {
    atStair('owner', false, false)
    const fo = BOSS_BED.futon.obj
    if (fo) { drawnInTurn(fo, 0); shadowsCast(fo, true) }
  }, [])
  // (dev: his way to bed and where he is on it, `__bossTrip`)
  useEffect(() => { if (import.meta.env?.DEV) Object.assign(window, { __bossTrip: bed.current }) }, [])
  // (item 1213, dev: his taking the till up to be asked for and looked at, `__bossTill`: whether it's due, his trip, where his palms are
  // aimed and where they're drawn from, the drawer's money and the register's word on it)
  useEffect(() => { if (import.meta.env?.DEV) Object.assign(window, { __bossTill: { due: TILL_DUE, trip: tillTrip, aim: { r: TW_R, l: TW_L }, palm, palmL, cash: TILL_CASH, count: TILL_COUNT } }) }, [])
  // (item 1204, dev: his going out to the cat to be looked at, `__bossCat`: his trip, the fish in his hand, where his palms are aimed)
  useEffect(() => { if (import.meta.env?.DEV) Object.assign(window, { __bossCat: { trip: catTrip, fish: catFish, plate: catPlate, held: PLATE_HELD, rest: PLATE_REST, aim: { r: CW_R, l: CW_L }, palm, palmL, feed: CAT_FEED } }) }, [catFish, catPlate])
  // (item 748, the owner's 「當老闆視角切成第一人稱時，可WASD移動，空白跳躍。」: through his own eyes (the 'boss' view), W and S walk him on and
  // back, A and D turn him, Space a jump (game/staff/bossDrive); the keys held, a jump asked for, whether he was being walked last frame)
  const keys = useRef<DriveKeys & { jump: boolean; was: boolean }>({ w: false, a: false, s: false, d: false, jump: false, was: false })
  /** (item 1950) from behind him: how quickly he's turning and walking by them */
  const driveGo = useRef<DriveGo>({ spin: 0, pace: 0 })
  useEffect(() => {
    const typing = (t: EventTarget | null) => t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || (t instanceof HTMLElement && t.isContentEditable)
    const set = (e: KeyboardEvent, on: boolean) => {
      // (taken only in his view, not in edit mode, not while something's typed, not with a modifier; let go anywhere)
      if (on && (VIEW_NOW.id !== 'boss' || getEdit().on || e.ctrlKey || e.metaKey || e.altKey || typing(e.target))) return
      const k = keys.current
      if (e.code === 'KeyW') k.w = on
      else if (e.code === 'KeyS') k.s = on
      else if (e.code === 'KeyA') k.a = on
      else if (e.code === 'KeyD') k.d = on
      else if (e.code === 'Space') { if (on && !e.repeat) k.jump = true }
      else return
      if (on) e.preventDefault()
    }
    const down = (e: KeyboardEvent) => set(e, true), up = (e: KeyboardEvent) => set(e, false)
    // (all let go as the page loses the keys (a click into another window): a key let go out there never comes up here)
    const blur = () => { const k = keys.current; k.w = k.a = k.s = k.d = k.jump = false }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur) }
  }, [])
  // (his round's line, from his place out to the aisle's mouth and along the aisle (as where he's let go is judged on it, item 652); from his
  // place, not past it toward the fire (the table's there: walked on into it from his place, he went 11 cm into its edge round the line's
  // rounded end, the first try))
  const roundSegs = useMemo(() => {
    if (!aisle) return [[0, 0, to[0], to[1], 0]]
    const [mx, mz] = aisle.mouth, [ax, az] = aisle.dir
    return [[0, 0, mx, mz, 0], [mx + ax * aisle.range[0], mz + az * aisle.range[0], mx + ax * aisle.range[1], mz + az * aisle.range[1], 1]]
  }, [aisle, to])
  // (`notch`: on its first stretch only, his place to the mouth: the cook table's notch, its wooden step under him)
  const onRound = (x: number, z: number, notch = false) => roundSegs.some(([x0, z0, x1, z1, capA], i) => {
    if (notch && i > 0) return false
    const dx = x1 - x0, dz = z1 - z0, l2 = dx * dx + dz * dz || 1
    const raw = ((x - x0) * dx + (z - z0) * dz) / l2
    if (!capA && raw < -1e-4) return false
    const k = Math.max(0, Math.min(1, raw))
    return Math.hypot(x0 + dx * k - x, z0 + dz * k - z) < DRIVE_ROUND
  })
  // (item 802, the owner's 「當我控制老闆時，過不了閘門」: walked by the keys he could go along his round's line in the kitchen, or on the room's
  // floor map, which starts out in the aisle before each of the bar's gates (the kitchen's raised floor is all taken on it): the doorways
  // between were neither, and he could neither get out of the kitchen nor back in. Now: each gate's doorway, from just inside it to the
  // aisle's middle before it, as wide as the doorway allows; the kitchen's floor wherever the crew may stand on it (below); and each gate's
  // route from his place, its line only, for where it squeezes past something. His frame's; worked out the first time it's asked for once
  // the kitchen's route is ready, again if he's in another frame)
  const gateWays = useRef<{ at: THREE.Object3D; segs: [number, number, number, number, number][]; kit: ReturnType<typeof kitchenOf> } | null>(null)
  // (`here`: how far he's into what stands on the kitchen's floor where he is now (kitchenDeep): a step that takes him further out of it is
  // walkable too)
  const onGate = (m: THREE.Object3D, x: number, z: number, here: number) => {
    const f = BOSS_BED.frame, p = m.parent, route = KITCHEN_ROUTE.route
    if (!f || !p || !route) return false
    let gw = gateWays.current
    if (!gw || gw.at !== p) {
      // (a place in the bar's frame, in his)
      const his = (v: THREE.Vector3) => p.worldToLocal(f.localToWorld(fromBar(v)))
      const home = toBar(f.worldToLocal(p.localToWorld(new THREE.Vector3(0, 0, 0))))
      const segs: [number, number, number, number, number][] = []
      for (let k = 0; k < Math.min(GRILL_COUNTERS.length, BAR_GATES.length); k++) {
        const c = GRILL_COUNTERS[k], gate = BAR_GATES[k], mid = gateOf(c, gate).mid.setY(0)
        const inside = mid.clone().addScaledVector(c.lay, DRIVE_GATE_IN), out = mid.clone().addScaledVector(c.lay, -aisleOf(c))
        // (his units to the bar's)
        const unit = his(mid.clone().addScaledVector(c.along, 1)).distanceTo(his(mid.clone()))
        // (the doorway's part: as far either side of its middle line as the doorway's width allows)
        const a = his(inside), b = his(out)
        segs.push([a.x, a.z, b.x, b.z, DRIVE_GATE_HALF * gate.w * unit])
        // (the route's line, as near it as his round's: where it's squeezed past something, or set off from his notch in the cook table)
        // (item 1458: to the first gate, as he walks it himself)
        const line = route(home.clone(), inside.clone()) ?? [home, inside], way = k ? line : ownerWay(line)
        for (let i = 1; i < way.length; i++) {
          const q0 = his(way[i - 1].clone().setY(0)), q1 = his(way[i].clone().setY(0))
          segs.push([q0.x, q0.z, q1.x, q1.z, DRIVE_ROUND])
        }
      }
      gw = gateWays.current = { at: p, segs, kit: kitchenOf(GRILL_COUNTERS) }
    }
    if (gw.segs.some(([x0, z0, x1, z1, half]) => {
      const dx = x1 - x0, dz = z1 - z0, l2 = dx * dx + dz * dz || 1
      const k = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / l2))
      return Math.hypot(x0 + dx * k - x, z0 + dz * k - z) < half
    })) return true
    // (the kitchen's floor where nothing stands, and, in the room round a piece (his round's line runs through the serving counter's), a step
    // further out of it: the third try had the first only, and at his round's end, in the serving counter's room, every step was into it)
    const deep = kitchenDeep(m, x, z)
    return deep === 0 || deep < here - 1e-4
  }
  /** how far (x, z) of his frame is into what stands on the kitchen's floor (KITCHEN_ROUTE.inside, the crew's own test: as far as they're kept
   * off it), 0 clear; Infinity off the kitchen's floor or a body's half from its edges (the bars' bases, the walls). The second try had a band
   * along each gate's route, 0.22 either side, clear where `clear` gave the place back as it was: it never did (0.4% off, the counters' axes
   * not quite a unit long), so only the route's line was walkable, the keys' turning took him off it on the way to the far gate, and he stuck
   * 3.8 short of its doorway */
  const kitchenDeep = (m: THREE.Object3D, x: number, z: number) => {
    const f = BOSS_BED.frame, p = m.parent, kit = gateWays.current?.kit, inside = KITCHEN_ROUTE.inside
    if (!f || !p || !kit || !inside) return Infinity
    const bar = toBar(f.worldToLocal(p.localToWorld(DRIVE_V.set(x, 0, z)))), c0 = GRILL_COUNTERS[0], e = DRIVE_KITCHEN_EDGE
    const d = DRIVE_K.copy(bar).sub(c0.at), al = d.dot(c0.along), la = d.dot(c0.lay)
    if (al < kit.along[0] + e || al > kit.along[1] - e || la < kit.lay[0] + e || la > kit.lay[1] - e) return Infinity
    return inside(bar)
  }
  // (in development: the walk's tests, to ask where he may step (tests/e2e))
  if (import.meta.env.DEV) Object.assign(window, { __drive: { onRound, onGate, kitchenDeep, segs: () => gateWays.current?.segs ?? null } })
  /** the floor under (x, z) of his frame, in his frame: the kitchen's raised floor or the customers' (roasting/kitchen's floorAt, in
   * Roasting's frame), the boards on it as at his place. (Item 1457: by the dais, as high as his round bottom lets him be there with none of it in
   * its edge (daisGround), up onto it a little at a time as he comes to it, not up its whole height in a frame as his middle's over it, his front
   * 8 cm into it till then; on the boards as ever, the dais's and the customers' floor's alike: each 8 mm over its block, guestbar/floors'
   * FloorPiece) */
  const groundAt = (m: THREE.Object3D, x: number, z: number) => {
    const f = BOSS_BED.frame, p = m.parent
    if (!f || !p) return 0
    daisIn(f, p)
    return daisGround(x, z) + DAIS_BOARDS.y - DAIS_STAND.top
  }
  /** (item 637) the business day whose night he last went up for (once a night) */
  const nightGone = useRef(-1)
  /** (item 1452) how far his hands are drawn in through the bar's gates */
  const gateHold = useRef(gateHands())
  /** (item 2026) the door to the stair, opened and shut by his own hand as he goes through it (staff/doorRun) */
  const doorWalk = useRef<DoorWalk | null>(null)
  /** (item 1493) how far he's drawn in through the first gate just now (0 to 1, the spring's), and how fast that's changing */
  const suck = useRef({ at: 0, vel: 0 })
  // (item 1687: how far he's holding himself in as he goes by one stood aside for him by the first gate, his hands in and his waddle held: its
  // own spring)
  const passSuck = useRef({ at: 0, vel: 0 })
  /** (item 1493) walked by the keys: the side of the first gate he took his turn at it from (+1 the kitchen's, -1 the floor's; 0 none); whether
   * he was on a turn at it the frame before (his own way through it, or the keys) */
  const keysTurn = useRef({ side: 0 }), turnHeld = useRef(false)
  /** (item 2026) the second gate drawn open by his own hand as he comes in by it from the floor (staff/gateWay): how far off his way he's stood for it; and walked by the keys, how
   * he's coming at it, how far short of its line and where along it he was as he began, when (performance.now(): 0, not at it) */
  const gateOff = useRef<OffWay>({ x: 0, z: 0 }), keysDraw = useRef({ near: newNearing(0, 0), to: 0, along: 0, at: 0, x: 0, z: 0 })
  /** (item 1950) walked by the keys at what he can't get by, held still at it */
  const keysHeld = useRef(notHeld())
  /** (item 1244) his turn in the bath booked, waited for at his round: where he goes after it, and how long his way up to it takes (the
   * clock's minutes at the game's speed now: he sets off that long before it) */
  const bathWait = useRef<{ then: 'bed' | 'her' | 'up'; travel: number; since: number } | null>(null)
  // (item 1358) his night as the editor opened on him in his futon (when he fell asleep, whether in his nightwear): back in it as it shuts
  const editSlept = useRef<{ since: number; nightwear: boolean } | null>(null)
  /** (item 1999) the last next day he's been put at his place for (BOSS_BODY.dayOn) */
  const dayOnSeen = useRef(BOSS_BODY.dayOn)
  /** (item 770) whether tonight's hour together at the bar was still to come last frame: just over, he's off to his futon if worn out */
  const hourWasDue = useRef(false)
  /** (item 635, the owner's 「老闆可以用滑鼠左鍵拖曳」) him carried by the pointer: where it is, where he was taken from (his parent's frame);
   * let go, where he's settling to and till when */
  /** (item 1915: `y`, how high the point he was taken hold of by is (the world's); `off`, how far his middle is from it; `at`, where the pointer has him, `goal`, where he's held and
   * would be put down (game/staff/bossCarry's carriedTo), `spot`, the nearest place to stand by `at`, looked for as it was at `sought`; `up`, how high he's held, the world's) */
  const carry = useRef<{ on: boolean; px: number; py: number; from: [number, number]; to: [number, number]; until: number; y: number; off: [number, number] | null
    at: [number, number]; goal: [number, number]; spot: [number, number] | null; sought: [number, number, number]; up: number } | null>(null)
  /** (item 652) put down off his round's line by the player: since when (performance.now()), how long he stays there before going back of
   * his own accord (sooner if he's wanted: the shop open, a taste or a drink for him, bed) */
  // (`keys`: left there by the keys (item 802), not put down; `round`: let go on his round's line, on with his round from there once it's up)
  // (`bench`, item 1056: sat on the waiting bench; `till`, item 1103: sat at the till, in which of its seats)
  const away = useRef<{ since: number; stay: number; keys?: boolean; round?: boolean; bench?: boolean; till?: TillSeat } | null>(null)
  /** (item 1619) his let-gos running (their times, s), the line he said last on one, and what he was at as he was last taken up */
  const movedBy = useRef<{ run: number[]; last: string | null; from: MovedFrom; quietTill: number }>({ run: [], last: null, from: 'other', quietTill: 0 })
  /** (item 1056) the waiting bench's place he sits on, let down over it: its number, the seat's top (his parent's frame), which way it faces;
   * (item 1103) or the till's seat, `till` which (`k` -1: no place of the bench's) */
  const sit = useRef<{ k: number; x: number; z: number; y: number; yaw: number; till?: TillSeat } | null>(null)
  /** (item 1546) let down by the till's seat (`sit`'s), to get up onto it once he's down on the floor beside it */
  const tillDown = useRef<{ k: number; x: number; z: number; y: number; yaw: number; till?: TillSeat } | null>(null)
  /** (item 1546) taken up off the low stool by the player: it pushed back in under the counter's top by his foot as he goes up (performance.now(), and how far
   * out it was), nobody on it to push it in once they're down off it, and the chair's way down and out beside it and behind it */
  const stoolNudge = useRef<{ at: number; from: number } | null>(null)
  /** (item 1546) off the low stool other than down off it by himself (taken up, sent home from it, the editor): it pushed back in by his foot (stoolNudge) */
  const offStool = () => { if (sit.current?.till === 'helper') stoolNudge.current = { at: performance.now(), from: TILL_STOOL_OUT.k } }
  /** (items 1103, 1104) where he'd be put down just now as he's carried, lit (a bench, the till with the seat he'd take): its key, lit afresh
   * only as it changes */
  const dropKey = useRef('')
  /** (item 1103) the till's seats' marks (register.tsx's `cashier-seat`, `helper-seat`): found once and kept while they're in the room,
   * looked for again (through the whole room) no more than once a second while they aren't */
  const tillMarks = useRef(new Map<string, { o: THREE.Object3D | null; at: number }>())
  const tillMark = (name: string) => {
    const k = tillMarks.current.get(name)
    if (k?.o?.parent) return k.o
    if (k && performance.now() - k.at < 1000) return null
    const o = scene.getObjectByName(name) ?? null
    tillMarks.current.set(name, { o, at: performance.now() })
    return o
  }
  /** (item 1546) where his hands take hold of the low stool, the world's (GRIP_HANDS: each side of its hold along its seat's edge, his left the counter's
   * side), and its hold (GRIP_AT); false with no stool in the room */
  const gripHands = (what: 'stool' | 'chair' = 'stool') => {
    const gp = tillMark(`till-${what}-grip`)
    if (!gp) return false
    gp.updateWorldMatrix(true, false)
    gp.getWorldPosition(GRIP_AT)
    GRIP_AX.set(0, 0, 1).transformDirection(gp.matrixWorld).setY(0).normalize()
    GRIP_HANDS.left.copy(GRIP_AT).addScaledVector(GRIP_AX, -STOOL_HOLD)
    GRIP_HANDS.right.copy(GRIP_AT).addScaledVector(GRIP_AX, STOOL_HOLD)
    return true
  }
  /** (item 1103) the till's seat he'd sit on, let go where he's held (the world's): over its counter or near its seats (game/money/ownerTill's
   * overTill, in the till's own frame, the cashier's chair's mark's); the cashier's chair with no cashier on tonight, else the helper's stool
   * beside it; its top and which way it faces (the mark's -z, as the cashier's sat in it: Roasting's crewWalk), in his parent's frame */
  const tillSeat = (at: THREE.Vector3, parent: THREE.Object3D) => {
    const cm = tillMark('cashier-seat'), hm = tillMark('helper-seat'), f = cm?.parent
    if (!cm || !f) return null
    f.updateWorldMatrix(true, false)
    f.worldToLocal(TILL_L.copy(at))
    f.worldToLocal(cm.getWorldPosition(TILL_S))
    const seats: [number, number][] = [[TILL_S.x, TILL_S.z]]
    if (hm) { f.worldToLocal(hm.getWorldPosition(TILL_H)); seats.push([TILL_H.x, TILL_H.z]) }
    if (!overTill(TILL_L.x, TILL_L.z, TILL.W, TILL.D, seats)) return null
    // (item 1409: by tonight's cashiers, not all who're hired (one on the other shift kept him off the chair); both seats theirs, none for him)
    const seat: TillSeat | null = hm ? tillSeatFor(COUNTER_CREW.size) : 'cashier'
    if (!seat) return null
    const mk = seat === 'helper' && hm ? hm : cm
    parent.updateWorldMatrix(true, false)
    const top = parent.worldToLocal(mk.getWorldPosition(SIT_W))
    TILL_DIR.set(0, 0, -1).transformDirection(mk.matrixWorld).transformDirection(SIT_INV.copy(parent.matrixWorld).invert())
    return { k: -1, x: top.x, z: top.z, y: top.y, yaw: Math.atan2(TILL_DIR.x, TILL_DIR.z), till: seat }
  }
  /** (items 1103, 1104) the putting out of where he was let down, a moment after he lands there (its timer) */
  const dropOut = useRef(0)
  /** (items 1103, 1104) let go: the pointer lights and names what it's over again; where he'd have gone put out, or, let down onto it, lit a
   * moment more as he lands (DROP_LINGER: it took him) */
  const endDrop = () => {
    HOVER.carry = false
    const landed = !!dropKey.current
    dropKey.current = ''
    window.clearTimeout(dropOut.current)
    if (landed) dropOut.current = window.setTimeout(() => dropGlow([]), DROP_LINGER)
    else dropGlow([])
    dropTip(null)
    if (FIGURE_CURSOR.cursor === CURSOR_HOLD) FIGURE_CURSOR.cursor = ''
  }
  // (gone, carried or just let down (drawn afresh as the shop shuts): the pointer's its own again all the same, nothing left lit)
  useEffect(() => () => { window.clearTimeout(dropOut.current); HOVER.carry = false; dropGlow([]) }, [])
  /** (item 1056) the bench's free place nearest where he's let go (the world's), if he's near enough it: where on it he sits */
  const benchSeat = (at: THREE.Vector3, parent: THREE.Object3D) => {
    let best = -1, bd = SIT_REACH
    for (let k = 0; k < BENCH_SEATS; k++) {
      const mk = BENCH_MARKS.get(k)
      if (!mk || BOSS_BENCH.taken.has(k)) continue
      mk.getWorldPosition(SIT_W)
      const d = Math.hypot(SIT_W.x - at.x, SIT_W.z - at.z)
      if (d < bd) { bd = d; best = k }
    }
    if (best < 0) return null
    parent.updateWorldMatrix(true, false)
    const top = parent.worldToLocal(BENCH_MARKS.get(best)!.localToWorld(SIT_W.set(0, BENCH_TOP, 0)))
    // (which way it faces: across its row of places, away from the wall, as those waiting on it sit (GuestBar3D's))
    const b0 = best - (best % BENCH_EACH), m0 = BENCH_MARKS.get(b0), m1 = BENCH_MARKS.get(b0 + BENCH_EACH - 1)
    let yaw = 0
    if (m0 && m1) {
      m0.getWorldPosition(SIT_A); m1.getWorldPosition(SIT_B).sub(SIT_A)
      SIT_A.set(-SIT_B.z, 0, SIT_B.x).transformDirection(SIT_INV.copy(parent.matrixWorld).invert())
      yaw = Math.atan2(SIT_A.x, SIT_A.z)
    }
    return { k: best, x: top.x, z: top.z, y: top.y, yaw }
  }
  /** (item 652) each let-go's number: where he's to stand is worked out a moment after, and taken up again meanwhile, that one's dropped */
  const dropToken = useRef(0)
  /** (item 652) calls off the working out of where he's to stand, under way since he was let go */
  const dropStop = useRef<(() => void) | null>(null)
  const controls = useThree((s) => s.controls) as unknown as { enabled: boolean } | null
  // (asleep on it: the Zz over him)
  const [asleep, setAsleep] = useState(false)
  // (item 1635: lying awake on it (game/staff/bossWorry's BOSS_RESTLESS): no Zz over him, his sighs where they'd rise)
  const [lyingAwake, setLyingAwake] = useState(false)
  // (item 1569: his words asleep, where his Zz rise (none meanwhile), and till when)
  const [sleepSay, setSleepSay] = useState<{ text: string; key: number } | null>(null)
  const sleepSayUntil = useRef(0)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)
  const ray = useMemo(() => new THREE.Raycaster(), [])
  /** what's under him (in his frame's height): the first solid surface straight down from his middle, anything drawn but himself and the
   * editor's handles; the floor where he stands if nothing's found */
  const groundBelow = (m: THREE.Object3D, x: number, z: number) => {
    const frame = m.parent
    if (!frame) return 0
    const from = frame.localToWorld(GROUND_FROM.set(x, 0.5, z))
    ray.set(from, GROUND_DOWN)
    // (the camera too: the scene's sprites (labels, glints) need it to be tested at all)
    ray.camera = camera
    // (only what could be under his feet, each tested on its own: what's shown (not the originals a batch has hidden, thousands of them),
    // solid, not him, and no one else (a character's skinned body is costly to test, each vertex posed by its bones, and never the ground).
    // Through the whole room as it was, tested and then thrown out, it was a fifth of a frame a time)
    const hits = GROUND_HITS
    hits.length = 0
    groundLook(scene, m, ray, hits, from.x, from.y, from.z)
    hits.sort(byDistance)
    const y = hits.length ? frame.worldToLocal(GROUND_AT.copy(hits[0].point)).y : 0
    hits.length = 0
    return y
  }
  // ---- his own materials (so nothing else glows with him) and his ink line, for the glow over him when a drink's held to him
  const { mats, inks } = useMemo(() => {
    const set = new Set<THREE.Material>()
    const ink: THREE.Object3D[] = []
    root.traverse((o) => {
      const m = (o as THREE.Mesh).material
      if (!m) return
      // (the ink line round him is drawn on its own back faces: it turns gold round him as he glows)
      if (/outline/i.test(o.name) || (!Array.isArray(m) && m.side === THREE.BackSide)) {
        ink.push(o)
        // (his own copy of the line's material (it's shared by width with everyone's), so it can turn gold round him alone as he glows)
        const sm = m as THREE.ShaderMaterial
        if (!Array.isArray(m) && sm.isShaderMaterial && sm.uniforms?.uColor) (o as THREE.Mesh).material = sm.clone()
        return
      }
      for (const x of Array.isArray(m) ? m : [m]) set.add(x)
    })
    // (hashed from the start: a fade only moves their opacity (at full, nothing's cut); switched on and off with each, the program each way
    // was let go and linked again, a hitch every time he stepped in front of the camera or out of its way. One that's blended already
    // fades by its blending: hashed, its soft edges would be cut to a dither for good)
    for (const x of set) if (!x.transparent) { x.alphaHash = true; x.needsUpdate = true }
    return { mats: [...set], inks: ink }
  }, [root])
  const glowWas = useRef(0)
  const glowBase = useMemo(() => new Map<THREE.Material, { c: THREE.Color; i: number }>(), [])
  // (what floats up over his head: his gulps while he drinks, his coins and hearts at the till's money)
  const [gulu, setGulu] = useState(0)
  const [joy, setJoy] = useState(0)
  // (items 1306, 1232: his hearts up as he strokes the cat and says how cute it is)
  const [love, setLove] = useState(0)
  const puffed = useRef(0)
  const gulps = useRef({ n: 0 })
  const joySeen = useRef(BOSS_FX.joyAt)
  /** what floats over him (his words, gulps, coins): drei's Html draws them whether he's shown or not, so with him out on the floor his
   * words hung on at his empty place; hidden with him */
  const floats = useRef(new Set<HTMLElement>())
  /** (item 1391) whether he's wholly through the staff's door, on the stair behind it (his own: stairTrip's STAIR_SEEN is anyone's now) */
  const stairDeepNow = useRef(false)
  const floatEl = useCallback((el: HTMLElement | null) => { if (el) floats.current.add(el) }, [])
  useFrame(({ clock }) => {
    const m = mover.current
    if (!m) return
    // (out on the floor serving, drawn there by GuestBar3D: not here at his place meanwhile)
    // (nor while he's upstairs with her (item 637), or in the bath up there (item 1244))
    // (item 1343: nor while he's changing behind the staff's door of a morning; item 1352: or of a night)
    // (item 1639: nor while he's up at the safe)
    // (item 1836: and hidden or shown by a job's own hand as it takes him or lets him go (bar's ownerAway): seen to here alone, a frame late)
    OWNER_OUT.own = m
    m.visible = !OWNER_OUT.on && bed.current.phase !== 'upstairs' && bed.current.phase !== 'bathing' && bed.current.phase !== 'dressing' && bed.current.phase !== 'undressing'
      && bed.current.phase !== 'safing' && bed.current.phase !== 'visiting'
    // (nor through his own eyes (item 769, the owner's 「第一人稱應該看不到老闆自己對話」): his words, gulps and coins floated in front of
    // the camera that is his eyes; item 1950: from behind him, over his head as in any other view)
    const own = ownEyes()
    for (const el of floats.current) {
      if (!el.isConnected) { floats.current.delete(el); continue }
      // (item 1366: nor while he's wholly through the staff's door, on the stair behind it: up behind the wall over the door, mostly)
      const vis = m.visible && !own && !stairDeepNow.current ? '' : 'hidden'
      if (el.style.visibility !== vis) el.style.visibility = vis
    }
    // (always solid (the owner's, 2026-11-10): he faded to a dithered ghost of himself whenever he stood between the camera and what it was
    // on, and at the fire, the grill's own view, that was a snow of dots over half the hearth)
    // (the glow: steady and breathing while a drink's held over him, a flash fading over a second when one's set down for him)
    const since = (performance.now() - BOSS_FX.glowAt) / 1000
    const flash = since < 0 ? 0 : since < 0.15 ? since / 0.15 * 0.8 : Math.max(0, 0.8 * (1 - (since - 0.15) / 0.85))
    const g = Math.max(BOSS_FX.hover && !getEdit().on ? 0.75 + 0.25 * Math.sin(clock.elapsedTime * 6) : 0, flash / 0.8)
    if (g !== glowWas.current) {
      glowWas.current = g
      // (his body only a little lifted with the warm light; the glow's in his line, gone a bright gold and thicker, round him)
      for (const x of mats) {
        const t = x as THREE.MeshToonMaterial
        if (!t.emissive) continue
        if (!glowBase.has(t)) glowBase.set(t, { c: t.emissive.clone(), i: t.emissiveIntensity })
        const base = glowBase.get(t)!
        if (g > 0) { t.emissive.copy(GLOW); t.emissiveIntensity = 0.14 * g } else { t.emissive.copy(base.c); t.emissiveIntensity = base.i }
      }
      for (const o of inks) {
        const sm = (o as THREE.Mesh).material as THREE.ShaderMaterial
        if (!sm.uniforms?.uColor) continue
        if (!glowBase.has(sm)) glowBase.set(sm, { c: sm.uniforms.uColor.value.clone(), i: sm.uniforms.uWidth.value })
        const base = glowBase.get(sm)!
        sm.uniforms.uColor.value.copy(base.c).lerp(GLOW_LINE, g)
        sm.uniforms.uWidth.value = base.i * (1 + 1.4 * g)
      }
    }
  })
  // (his footfalls' puffs of dust, and how tall he stands in the world, measured once)
  const steps = useRef(newSteps())
  const tall = useRef(0)
  /**
   * (item 1213) where his palms go at the till, the world's (into `r`, `l`), and how far he leans in for them: the beats (game/staff/
   * tillCount) between where the register says the drawer's money, his bag and his counting are (TILL_COUNT), each move from where his
   * palms were as he began it. The bag lies on the counter by the drawer on his left, his left hand on it; out of his breast and back.
   */
  const tillPalms = (tr: TillTrip, r: THREE.Vector3, l: THREE.Vector3) => {
    const m = mover.current, hr = parts.handR, hl = parts.handL
    if (!m || !hr || !hl || !palm.current || !palmL.current) return 0
    const S = TILL_COUNT.scale
    const f = TF.copy(tr.faceW), side = TS.set(-f.z, 0, f.x)
    // (where his palms were as he began what he's at, as they're drawn)
    const key = `${tr.stage}${tr.at}`
    if (tr.fromKey !== key) {
      tr.fromKey = key
      hr.updateWorldMatrix(true, false); hl.updateWorldMatrix(true, false)
      hr.localToWorld(tr.fromR.copy(palm.current)); hl.localToWorld(tr.fromL.copy(palmL.current))
    }
    // (his breast, inside him, where his samue's fronts cross (sat, his middle's on the chair: half his height up from it was his chin, the
    // bag over his mouth as it came out))
    const feet = m.getWorldPosition(TB)
    const breast = TP.copy(feet).addScaledVector(UP, (tall.current || 1.2) * 0.38).addScaledVector(f, 0.04)
    // (his left mitten on the bag's near end, holding it down; his right over the zip's far part, by the drawer (BAG_HOLD_F…))
    const onBag = TQ.copy(TILL_COUNT.bag).addScaledVector(UP, BAG_H * S + PALM_UP).addScaledVector(f, -BAG_W * S * BAG_HOLD_F).addScaledVector(side, -BAG_D * S * BAG_HOLD_X)
    const mouth = TM.copy(TILL_COUNT.bag).addScaledVector(side, BAG_ZIP_Z * S).addScaledVector(f, BAG_W * S * BAG_MOUTH_F).addScaledVector(UP, (BAG_H + BAG_MOUTH_UP) * S + PALM_UP)
    // (his right, waiting: over the drawer's tray by its front right corner, riding out with it as it comes out for him (TRAY_UP…))
    const rest = TO.copy(TILL_COUNT.front).addScaledVector(side, 0.2).addScaledVector(f, 0.08).addScaledVector(UP, TRAY_UP + PALM_UP + 0.03)
    // (over the counter, his hand on it at the lowest: the counter's top is where the bag lies)
    const top = TILL_COUNT.bag.y + PALM_UP
    rest.y = Math.max(rest.y, top)
    if (tr.stage === 'pre') {
      // (his left hand to his breast and the bag out of it, laid on the counter; his right to the drawer's front as it comes out)
      const k = tr.t / TILL_BEAT.bagOut
      if (k < 0.25) arcTo(l, tr.fromL, breast, k / 0.25, 0)
      else arcTo(l, breast, onBag, (k - 0.25) / 0.75, 0.04)
      arcTo(r, tr.fromR, rest, k / 0.6, 0.02)
    } else if (tr.stage === 'post') {
      // (the drawer pushed home: his right palm to its front and on in with it; then the bag taken up and back into his breast, his right
      // hand back to his side)
      const push = TK.copy(TILL_COUNT.front).addScaledVector(f, PANEL_IN).addScaledVector(side, 0.14).addScaledVector(UP, TRAY_UP + PALM_UP)
      push.y = Math.max(push.y, top)
      const sh = TILL_BEAT.shut
      if (tr.t < sh) {
        const k = tr.t / sh
        // (up over the drawer's front from the cup he was last at, and down to it)
        if (k < 0.45) arcTo(r, tr.fromR, push, k / 0.45, 0.07)
        else r.copy(push).addScaledVector(f, 0.07 * easeIO((k - 0.45) / 0.55))
        l.copy(onBag)
      } else {
        const k = (tr.t - sh) / TILL_BEAT.bagIn
        arcTo(l, onBag, breast, k, 0.05)
        palmAtRest(hr, palm.current, TG)
        arcTo(r, push.addScaledVector(f, 0.07), TG, k, 0)
      }
    } else {
      const st = tr.steps[tr.at]
      const { beat, k } = stepAt(st, tr.t)
      const note = st.note
      // (over the money in the compartment or cup, his palm on it)
      // (a bundle of notes taken by its near end: the far end's under the register's front, his mitten 0.18 deep)
      const grip = TG.copy(TILL_COUNT.at).addScaledVector(UP, (note ? 0.012 : 0.006) + PALM_UP).addScaledVector(f, note ? -0.035 : 0)
      // (counting: the bundle held across before him, a palm at either end)
      const cr = TC_R.copy(TILL_COUNT.count).addScaledVector(side, HOLD_HALF), cl = TC_L.copy(TILL_COUNT.count).addScaledVector(side, -HOLD_HALF)
      l.copy(onBag)
      if (st.n < 0) {
        // (put in: to the bag, his hand in it and out with the money, over the compartment, put down in it)
        if (beat === 'bag') arcTo(r, tr.fromR, mouth, k, 0.04)
        else if (beat === 'pick') r.copy(mouth).addScaledVector(UP, -BAG_MOUTH_UP * S * Math.sin(Math.PI * k))
        else if (beat === 'carry') arcTo(r, mouth, grip, k, 0.06)
        else r.copy(grip).addScaledVector(UP, -0.01 * Math.sin(Math.PI * k))
      } else if (beat === 'reach') arcTo(r, tr.fromR, grip, k, 0.06)
      else if (beat === 'grip') r.copy(grip).addScaledVector(UP, -0.01 * Math.sin(Math.PI * k))
      else if (beat === 'scoop') r.copy(grip).addScaledVector(f, -0.03 * easeIO(k)).addScaledVector(UP, 0.008 * Math.sin(Math.PI * k))
      else if (beat === 'lift') { arcTo(r, grip, cr, k, 0.03); arcTo(l, onBag, cl, k, 0.03) }
      else if (beat === 'count') {
        // (a flick of his right thumb a note: the hand up off the bundle's end and back, a little toward him)
        const q = (k * countFlicks(st.n)) % 1, fl = Math.sin(Math.PI * q)
        r.copy(cr).addScaledVector(UP, 0.012 * fl).addScaledVector(f, -0.006 * fl)
        l.copy(cl)
      } else if (beat === 'bag') {
        // (from where he counted them, or from the cup with the coins scooped up, over the bag's zip; his left hand back on the bag)
        const from = note ? cr : grip.addScaledVector(f, -0.03)
        arcTo(r, from, mouth, k, 0.04)
        if (note) arcTo(l, cl, onBag, k, 0.02)
      } else r.copy(mouth).addScaledVector(UP, -0.025 * Math.sin(Math.PI * k / 2))
    }
    // (leant in as far as his right hand's out from him: his left holds the bag down out to his left, no reaching in)
    const out = Math.hypot(r.x - feet.x, r.z - feet.z)
    return TILL_LEAN * THREE.MathUtils.clamp((out - TILL_REACH_FROM) / (TILL_REACH_FULL - TILL_REACH_FROM), 0, 1)
  }
  /** where his hands are, for what he carries: between his two palms as they're drawn (the hands' bones aren't on them: drawnCentre); and what he seasons with, in the right one */
  const carriedAt = () => {
    if (!parts.handR || !parts.handL) return
    parts.handR.updateWorldMatrix(true, false); parts.handL.updateWorldMatrix(true, false)
    palm.current ??= drawnCentre(root, parts.handR)
    palmL.current ??= drawnCentre(root, parts.handL)
    parts.handR.localToWorld(OWNER_GRILL.hand.copy(palm.current))
    OWNER_GRILL.fingers.copy(OWNER_GRILL.hand)
    OWNER_GRILL.holdTool?.()
    OWNER_GRILL.hand.add(parts.handL.localToWorld(HAND_AT.copy(palmL.current))).multiplyScalar(0.5)
  }
  /**
   * (item 1213) his bank bag and the money in his hand at the till, where his palms are drawn: the bag in his left hand as it comes out of
   * his breast and goes back into it, lying on the counter by the drawer between; the money under his right palm, held across between his
   * palms as it's counted, let down into the bag through its zip (or out of it through the zip, and put down in the compartment). Under him,
   * not his body (its breathing and squash aren't theirs), as large as the till's own money
   */
  const tillHeld = (tr: TillTrip | null, on: boolean, yaw: number) => {
    const m = mover.current, bagO = bagRef.current, wads = wadsRef.current, hr = parts.handR, hl = parts.handL
    if (!bagO || !wads) return
    let bagShow = false, wadShow = false
    if (on && tr && m && hr && hl && palm.current && palmL.current) {
      m.updateWorldMatrix(true, false); hr.updateWorldMatrix(true, false); hl.updateWorldMatrix(true, false)
      const S = TILL_COUNT.scale, ms = m.getWorldScale(TK).x || 1
      const f = TF.copy(tr.faceW), side = TS.set(-f.z, 0, f.x)
      const pr = hr.localToWorld(TD_R.copy(palm.current)), pl = hl.localToWorld(TD_L.copy(palmL.current))
      const turn = tr.yaw - yaw
      // (the bag: held by its near right part as his left palm's on it (tillPalms' onBag); stood on its edge in his hand as it comes out of
      // his breast and goes back into it (`up`), its top edge in his mitten, its face to his chest)
      const held = TB.copy(pl).addScaledVector(UP, -(BAG_H * S + PALM_UP)).addScaledVector(f, BAG_W * S * BAG_HOLD_F).addScaledVector(side, BAG_D * S * BAG_HOLD_X)
      let at: THREE.Vector3 | null = null, up = 0
      const ease01 = (x: number) => easeIO(THREE.MathUtils.clamp(x, 0, 1))
      if (tr.stage === 'pre') {
        const k = tr.t / TILL_BEAT.bagOut
        if (k >= 0.25) { at = k > 0.85 ? held.lerp(TILL_COUNT.bag, (k - 0.85) / 0.15) : held; up = 1 - ease01((k - 0.25) / 0.4) }
      } else if (tr.stage === 'step') at = TILL_COUNT.bag
      else if (tr.t < TILL_BEAT.shut) at = TILL_COUNT.bag
      else {
        const k = (tr.t - TILL_BEAT.shut) / TILL_BEAT.bagIn
        if (k < 0.97) { at = k < 0.15 ? TQ.copy(TILL_COUNT.bag).lerp(held, k / 0.15) : held; up = ease01((k - 0.45) / 0.4) }
      }
      if (at) {
        if (up > 0) at.lerp(TC_L.copy(pl).addScaledVector(UP, -BAG_D * S * 0.62).addScaledVector(f, BAG_H * S * 0.5), up)
        bagO.position.copy(m.worldToLocal(TO.copy(at)))
        bagO.scale.setScalar(S / ms)
        // (lying, a quarter round: its zip toward his right, by the drawer; stood up, square to him, its zip away from him)
        bagO.rotation.set(-Math.PI / 2 * up, turn - Math.PI / 2 * (1 - up), 0, 'YXZ')
        bagShow = true
      }
      // (the money: under his right palm; across between his palms as it's counted; down into the bag as it's let go)
      const st = tr.stage === 'step' ? tr.steps[tr.at] : undefined, set = cashNow(), g = wads.children[0] as THREE.Mesh
      if (st && set?.cur === st.cur && inHand(st, tr.t)) {
        const note = st.note, cnt = Math.min(Math.abs(st.n), note ? HELD_NOTES : HELD_COINS)
        dressCash(g, set, st.k * 100 + cnt, () => (note ? notesShape : coinsShape)(set, st.k, cnt))
        const h = g.geometry.boundingBox!.max.y * S
        const { beat, k } = stepAt(st, tr.t)
        const under = TM.copy(pr).addScaledVector(UP, -PALM_UP - h)
        const mid = TG.copy(pr).add(pl).multiplyScalar(0.5).addScaledVector(UP, -h / 2)
        let w = under, across = 0
        if (note && beat === 'lift') { w = under.lerp(mid, easeIO(k)); across = easeIO(k) }
        else if (note && beat === 'count') { w = mid; across = 1 }
        // (turned back along him on its way to the bag, to go in by its zip (along him too, the bag lying a quarter round))
        else if (note && beat === 'bag') { w = mid.lerp(under, easeIO(Math.min(1, k / 0.3))); across = 1 - easeIO(k) }
        else if (beat === 'drop') w = under.addScaledVector(UP, -(BAG_MOUTH_UP * S + 0.01) * easeIO(k))
        g.position.copy(m.worldToLocal(TO.copy(w)))
        g.scale.setScalar(S / ms)
        // (the notes along the compartment as they're taken up (toward him), turned across before him to be counted)
        g.rotation.set(0, turn + (note ? (Math.PI / 2) * (1 - across) : 0), 0)
        wadShow = true
      }
    }
    bagO.visible = bagShow
    wads.visible = wadShow
  }
  /**
   * (item 1204) where his palms are to be out with the cat (the world's), into `r` and `l` (whether they're put there: walking with nothing in
   * his hands, they're his walk's own); (item 1225) and the plate in his hands meanwhile (PLATE_HELD): out to it on his table round his
   * belly (forward along his sides, then in), a palm either side of its near half, and up off it before him; carried there in both hands,
   * bobbing a little with his step (`swing`); crouched (catFeed's
   * beats): held out over where it's to go as he goes down, down onto the street and let go of, his palms up off it and on his knees as the
   * cat comes up to it, stroking the cat from its head along its back as it eats, on his knees watching it (till it's eaten it all), out to
   * the plate again and up off the street with it, before his belly again as he gets up; home, down onto his table and back to his sides. Out
   * only for the plate left there: on his knees as he goes down, then as above
   */
  const catPalms = (ct: CatTrip, phase: BedTrip['phase'], swing: number, r: THREE.Vector3, l: THREE.Vector3) => {
    PLATE_HELD.on = false
    GRIP_POSE.w = GRIP_POSE.R.k = GRIP_POSE.L.k = 0
    GRIP_POSE.oR = GRIP_POSE.oL = 1
    const m = mover.current, hr = parts.handR, hl = parts.handL
    if (!m || !hr || !hl || !palm.current || !palmL.current) return false
    const restR = palmAtRest(hr, palm.current, CAT_REST_R), restL = palmAtRest(hl, palmL.current, CAT_REST_L)
    const feet = m.getWorldPosition(CAT_FEET)
    const f = CAT_F.set(0, 0, 1).transformDirection(m.matrixWorld).setY(0).normalize(), side = catSide(restR, restL, f, CAT_SIDE)
    // (the plate level, turned as he is: its +z his facing, the fish's head away from him)
    const yaw = CAT_YAW.setFromAxisAngle(UP, Math.atan2(f.x, f.z))
    // (item 1225: by his cook table, up over all that's there; item 1321: away from it, further out before him, a hand either side of it)
    const hi = 1 - THREE.MathUtils.smoothstep(Math.hypot(feet.x - ct.tableStand.x, feet.z - ct.tableStand.z), HIGH_NEAR, HIGH_FAR)
    const carry = CAT_CARRY.copy(feet).addScaledVector(f, CARRY_F + CARRY_OUT * (1 - hi))
    carry.y = (restR.y + restL.y) / 2 + PLATE_UP + PLATE_BOB * Math.abs(swing)
    if (hi > 0) carry.y += (Math.max(carry.y, OWNER_GRILL.top + TABLE_HIGH) - carry.y) * hi
    const ease = (k: number) => easeIO(THREE.MathUtils.clamp(k, 0, 1))
    // (item 1893: that hand where it is now `k` of the way to lying flat there, its fingers the way his arm comes to it from his shoulder on its side)
    const lies = (left: boolean, k: number, tip: number, up = false) => {
      const p = left ? GRIP_POSE.L : GRIP_POSE.R
      p.k = k; p.tip = tip; p.up = up
      p.d.copy(left ? l : r).sub(feet).addScaledVector(f, -PET_SHOULDER[0]).addScaledVector(side, left ? PET_SHOULDER[1] : -PET_SHOULDER[1]).setY(0)
      if (p.d.lengthSq() < 1e-6) p.d.copy(f); else p.d.normalize()
    }
    // (his palms on the plate either side, its foot's middle at `c`: CAT_GR, CAT_GL; out from its middle to them, CAT_DR, CAT_DL. Item 1321:
    // `gw` of the way from over its near half to either side of it, turned in to its rim (GRIP_POSE); hung down beside it as far as `street`
    // lets them (the street's height, out with the cat; null: nothing under it near)
    let gw = 0
    const street = phase === 'cat' ? CAT_FEED.plateAt.y : null
    const dR = CAT_DR, dL = CAT_DL
    const grip = (c: THREE.Vector3) => {
      const a = GRIP_TURN + (GRIP_SIDE_TURN - GRIP_TURN) * gw, ca = Math.cos(a), sa = Math.sin(a)
      dR.copy(side).multiplyScalar(ca).addScaledVector(f, -sa); dL.copy(side).multiplyScalar(-ca).addScaledVector(f, -sa)
      const hang = gw * (street === null ? 1 : THREE.MathUtils.smoothstep(c.y - street, GRIP_HANG_LO, GRIP_HANG_HI))
      const out = PLATE_R_W + GRIP_OUT + (GRIP_SIDE_R - PLATE_R_W - GRIP_OUT) * gw, up = GRIP_UP + (GRIP_SIDE_H - GRIP_UP) * hang
      CAT_GR.copy(c).addScaledVector(dR, out).addScaledVector(UP, up)
      CAT_GL.copy(c).addScaledVector(dL, out).addScaledVector(UP, up)
      GRIP_POSE.w = gw; GRIP_POSE.sR.copy(dR); GRIP_POSE.sL.copy(dL)
    }
    // (item 1995: the plate there, turned so, in the one hand (`left`: his left): by its rim on that side, `u` of the way from there to flat under its middle; the other hand's left as it is)
    const hold = (c: THREE.Vector3, q: THREE.Quaternion, u: number, left = true) => {
      PLATE_HELD.on = true; PLATE_HELD.at.copy(c); PLATE_HELD.q.copy(q)
      grip(c)
      const h = left ? l : r
      h.copy(left ? CAT_GL : CAT_GR)
      if (u > 0) {
        // (in under it from beside it: down past its rim first, then in)
        CAT_UNDER.copy(c).addScaledVector(UP, -UNDER_D)
        const y = h.y + (CAT_UNDER.y - h.y) * Math.min(1, u * 2)
        h.lerp(CAT_UNDER, u).setY(y)
        lies(left, u, 0, true)
      }
      GRIP_POSE.w = gw * (1 - u)
      if (left) GRIP_POSE.oR = 0; else GRIP_POSE.oL = 0
    }
    // (that palm from `a` to the plate's side there, `k` of the way, turning in to it as it comes)
    const toGrip = (c: THREE.Vector3, a: THREE.Vector3, k: number, left = true) => {
      grip(c); (left ? l : r).copy(a).lerp(left ? CAT_GL : CAT_GR, k); GRIP_POSE.w = gw * k
      if (left) GRIP_POSE.oR = 0; else GRIP_POSE.oL = 0
    }
    // (out to it on his table and back so: his left hand its own way (REACH_WAY_L), in the table's frame (from where he stands to it to the
    // plate, flat), out to its own side, to the rim's side as it is in that frame)
    const toGripOver = (c: THREE.Vector3, b: THREE.Vector3, k: number) => {
      const ft = CAT_FT.copy(ct.table).sub(ct.tableStand).setY(0)
      if (ft.lengthSq() < 1e-8) ft.copy(f); else ft.normalize()
      const sg = side.z * ft.x - side.x * ft.z < 0 ? -1 : 1
      CAT_OUT_R.set(-ft.z * sg, 0, ft.x * sg); CAT_OUT_L.copy(CAT_OUT_R).negate()
      const rim = PLATE_R_W + GRIP_OUT
      CAT_GL.copy(c).addScaledVector(CAT_OUT_L, rim * GRIP_COS).addScaledVector(ft, -rim * GRIP_SIN).addScaledVector(UP, GRIP_UP)
      reachWay(REACH_WAY_L, b, CAT_GL, feet, ft, CAT_OUT_L, k, l)
    }
    // (let go of it there: his left palm up off its edge and drawn off it, `w` of the way, turning back as it hangs as it goes)
    const off = (c: THREE.Vector3, w: number) => {
      grip(c)
      l.copy(CAT_GL).addScaledVector(UP, PUT_LIFT * w).addScaledVector(dL, GRIP_AWAY * w)
      GRIP_POSE.w = gw * (1 - w); GRIP_POSE.oR = 0
    }
    // (how far his palm's in under it, `u` of its way up off what it lay on)
    const under = (u: number) => THREE.MathUtils.smoothstep(u, UNDER_FROM, UNDER_TO)
    // (where he has it in that hand as he goes: before him, over to its side and in toward him; his other hand hung, swinging as he walks)
    carry.addScaledVector(side, -ONE_SIDE).addScaledVector(f, -ONE_IN)
    const table = ct.table
    // (the plate `u` of its way up off his table to before him (0 on the table, 1 at `carry`): out from under the hearth's ledge, up, and
    // in to him over what's on it (LIFT_WAY, its corners rounded, at an even pace along it, eased at its ends))
    const lifted = (u: number, out: THREE.Vector3) => {
      const ft = CAT_FT.copy(table).sub(ct.tableStand).setY(0)
      if (ft.lengthSq() < 1e-8) ft.copy(f); else ft.normalize()
      return reachWay(LIFT_WAY, table, carry, table, ft, CAT_BOWL.set(-ft.z, 0, ft.x), ease(u), out)
    }
    if (phase !== 'cat') {
      if (phase === 'toCat' && ct.grab > 0 && ct.grab < CAT_GRAB_S) {
        // (at his cook table, turned to it: out to it there, over its edge; out from under the ledge, up, then in high before him)
        const k = ct.grab / CAT_GRAB_S, u = (k - GRAB_AT) / (1 - GRAB_AT)
        r.copy(restR)
        if (k < GRAB_AT) toGripOver(table, restL, ease(k / GRAB_AT))
        else hold(lifted(u, CAT_A), yaw, under(u))
        return true
      }
      if (phase === 'back' && ct.stow > 0) {
        // (home: over his table, down beside the ledge and in under it onto its spot, then his palms off it and back to his sides)
        const k = ct.stow / STOW_S, at = 1 - GRAB_AT
        r.copy(restR)
        if (k < at) hold(lifted(1 - k / at, CAT_A), yaw, under(1 - k / at))
        else toGripOver(table, restL, 1 - ease((k - at) / GRAB_AT))
        return true
      }
      // (item 1493: drawn in through the first gate, or the plate on before him in its doorway or by the till counter beside it, held by its
      // near half again, his hands in over it, as by his table: a hand either side of it, his hinge's side one's 8 cm further out, into the
      // gate's leaf down the line through it (it was out of its way over toward the till counter's side, item 1321's, his head in the marble))
      if (ct.has) {
        const lane = firstGateLane(), ox = lane ? carry.x - lane.x : 0, oz = lane ? carry.z - lane.z : 0
        const near = lane ? firstGateIn(ox * lane.outX + oz * lane.outZ, ox * lane.offX + oz * lane.offZ) : 0
        gw = (1 - hi) * (1 - Math.max(near, Math.min(1, Math.max(0, suck.current.at))))
        // (item 1733: at the shop's way in his right goes out to the door's pull; item 1995: the plate in his left all the way there and back, its near side drawn in by the gates)
        const g = ct.gate
        hold(carry.addScaledVector(side, ONE_SIDE * near), yaw, 1)
        r.copy(restR).addScaledVector(f, FREE_SWING * swing)
        if (g && g.hand > 0) r.lerp(GATE_HAND.copy(g.at), ease(g.hand))
        return true
      }
      // (item 1733: nothing in his hands (out for the plate left there), the door slid by his right)
      const g = ct.gate
      if (g && g.hand > 0) { r.copy(restR).lerp(GATE_HAND.copy(g.at), ease(g.hand)); l.copy(restL); return true }
      return false
    }
    // (out with the cat: either side of it whenever it's in his hands)
    gw = 1
    const kneeR = CAT_KNEE_R.copy(feet).addScaledVector(f, KNEE_F).addScaledVector(side, KNEE_X).addScaledVector(UP, KNEE_UP)
    const kneeL = CAT_KNEE_L.copy(feet).addScaledVector(f, KNEE_F).addScaledVector(side, -KNEE_X).addScaledVector(UP, KNEE_UP)
    // (where it's to lie before the cat, as the street has it: CAT_FEED.plateAt, plateQ)
    const spot = CAT_FEED.plateAt
    const { beat, k } = feedBeat(ct.t, ct.order)
    const e = ease(k)
    // (item 1893: both on his knees, `w` of the way to lying there; and the one that strokes it (catLead) out `w` of the way to `to` from his knee, or from
    // the plate he's holding (`knee` false), lying flat on it as it comes)
    const onKnees = (w: number) => { lies(false, w, KNEE_TIP); lies(true, w, KNEE_TIP) }
    const far = catLead() > 0, toFur = (to: THREE.Vector3, w: number, knee: boolean) => {
      (far ? l : r).lerp(to, w)
      lies(far, knee ? 1 : w, knee ? KNEE_TIP + (LAY_TIP - KNEE_TIP) * w : LAY_TIP)
    }
    // (item 1995: in one hand down here too, the other on his knee: his left; taken up again by whichever of them isn't the one that strokes it (`pl`), and over to his left as he gets up)
    const pl = !far
    if (beat === 'kneel') {
      r.copy(restR).lerp(kneeR, e)
      if (ct.has) { hold(CAT_A.copy(carry).lerp(CAT_B.copy(spot).addScaledVector(UP, PRESENT_H), e), yaw, 1); lies(false, e, KNEE_TIP) }
      else { l.copy(restL).lerp(kneeL, e); onKnees(e) }
    } else if (beat === 'put') {
      // (his palm out from under it to its rim first, held there; then down with it)
      if (k < LET_GO && ct.has) { const w = k / LET_GO, u = ease((w - 0.3) / 0.7); hold(CAT_A.copy(spot).addScaledVector(UP, PRESENT_H * (1 - u)), CAT_Q.copy(yaw).slerp(CAT_FEED.plateQ, u), 1 - ease(w / 0.45)) }
      else off(spot, ease((k - LET_GO) / (1 - LET_GO)))
      r.copy(kneeR); lies(false, 1, KNEE_TIP)
    } else if (beat === 'wait') { off(spot, 1); r.copy(kneeR); l.lerp(kneeL, e); lies(false, 1, KNEE_TIP); lies(true, e, KNEE_TIP) }
    else if (beat === 'pet') {
      // (STROKES strokes: from over its head to its nape (item 1893: it was on to between its shoulders, further than his arm goes), lifted back over
      // it to its head; in from his knee to the first and back to it after the last)
      const n = k * STROKES, q = n - Math.floor(n)
      const head = CAT_B.copy(CAT_FEED.head).addScaledVector(UP, PET_UP_HEAD), nape = CAT_C.copy(CAT_FEED.head).lerp(CAT_FEED.back, PET_FAR).addScaledVector(UP, PET_UP_BACK)
      const to = CAT_A
      if (q < PET_ALONG) to.copy(head).lerp(nape, easeIO(q / PET_ALONG))
      else { const w = (q - PET_ALONG) / (1 - PET_ALONG); to.copy(nape).lerp(head, easeIO(w)).addScaledVector(UP, PET_LIFT * Math.sin(Math.PI * w)) }
      r.copy(kneeR); l.copy(kneeL); onKnees(1)
      toFur(to, easeIO(Math.min(1, n / 0.35, (STROKES - n) / 0.35)), true)
    } else if (beat === 'watch') { r.copy(kneeR); l.copy(kneeL); onKnees(1) }
    else if (beat === 'rub') {
      // (item 1367: rolled over for him, its belly up: his right hand out from his knee to it, rubbing it in small rounds, and back to his knee
      // (catFeed's rubHand); his left on its knee)
      // (item 1851: the way its fur lies: down from its chest, lifted back up, not round in rings; held nearly still while it has his hand between
      // its paws. The plate, taken up, in his left hand by his knee, his palm under it; item 1893: whichever hand isn't the one that strokes it)
      const h = rubHand(k), q = h.round / (2 * Math.PI), s = strokeHand(q - Math.floor(q))
      RUB_NOW.t = k * FEED_BEAT.rub - RUB.reach * 0.85
      const free = 1 - 0.8 * hugAt(RUB_NOW)
      const belly = CAT_B.copy(CAT_FEED.belly).addScaledVector(UP, PET_UP_BELLY + RUB_LIFT * s.lift * free)
      belly.addScaledVector(f, RUB_ALONG * (s.along - 0.35) * free)
      r.copy(kneeR); l.copy(kneeL); onKnees(1)
      if (ct.has) {
        const lift = CAT_A.copy(spot).addScaledVector(UP, TAKE_LIFT), e1 = ease(h.out / 0.45)
        CAT_ONE.copy(feet).addScaledVector(side, far ? SIDE_PLATE[0] : -SIDE_PLATE[0]).addScaledVector(f, SIDE_PLATE[1]); CAT_ONE.y = spot.y + SIDE_PLATE[2]
        const at = lift.lerp(CAT_ONE, e1)
        hold(at, CAT_Q.copy(CAT_FEED.plateQ).slerp(yaw, e1), e1, pl)
      }
      toFur(belly, h.out, true)
    }
    else if (beat === 'take') {
      // (out to it from his knee, that palm to its side; up off the street with it, his other hand still on his knee)
      r.copy(kneeR); l.copy(kneeL); onKnees(1)
      if (k < TAKE_AT || !ct.has) { const w = ease(k / TAKE_AT); toGrip(spot, pl ? kneeL : kneeR, w, pl); lies(pl, 1 - w, KNEE_TIP) }
      else hold(CAT_A.copy(spot).addScaledVector(UP, TAKE_LIFT * ease((k - TAKE_AT) / (1 - TAKE_AT))), CAT_FEED.plateQ, 0, pl)
    } else if (ct.has) {
      // (up before him as he gets up, his palm in under it; in his right (the left stroked it), over onto his left on the way: that comes in under it from his knee, his right off its rim)
      const at = CAT_A.copy(spot).addScaledVector(UP, TAKE_LIFT).lerp(carry, e), q = CAT_Q.copy(CAT_FEED.plateQ).slerp(yaw, e)
      r.copy(kneeR).lerp(restR, e); l.copy(kneeL).lerp(restL, e); onKnees(1 - e)
      if (pl) hold(at, q, ease(k / 0.5))
      else {
        const over = ease((k - 0.25) / 0.35), gone = ease((k - 0.6) / 0.35)
        hold(at, q, 0, false)
        r.lerp(restR, gone)
        GRIP_POSE.w = gw * (1 - gone)
        CAT_ONE.copy(at).addScaledVector(UP, -UNDER_D)
        l.lerp(CAT_ONE, over)
        lies(true, over, 0, true)
      }
    } else { r.copy(kneeR).lerp(restR, e); l.copy(kneeL).lerp(restL, e); onKnees(1 - e) }
    return true
  }
  /**
   * (item 1225) his copy of the plate where catPalms has it this frame, the fish on it (its head away from him: to the cat) till it's eaten
   * (drawn in toward where it was eaten from as it went; catFish's bites, its materials shared with the street's copy), under him (not his
   * body: its breathing and squash aren't the plate's), their own sizes. The street's copies are drawn from his letting go of it till he
   * takes it up again (guestbar/strayCat)
   */
  const catPlateHeld = (camera: THREE.Camera, open: boolean) => {
    const pl = catPlate, fish = catFish, m = mover.current
    const on = PLATE_HELD.on && !!m && !!catTrip.current
    // (put back on his table: there till nobody's looking (out of the camera's sight) or the shop's open, then off to be washed; ready on it
    // with the fish, the same once he's not on his way out to the cat any more)
    if (PLATE_REST.on && !on && (CAT_MEAL.step === 'no' || open) && (!PLATE_REST.full || !catTrip.current || open)) {
      camera.updateMatrixWorld()
      REST_SEEN.setFromProjectionMatrix(REST_M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
      REST_BALL.center.copy(PLATE_REST.at); REST_BALL.radius = PLATE_R_W
      if (open || !REST_SEEN.intersectsSphere(REST_BALL)) { PLATE_REST.on = false; PLATE_REST.full = false }
    }
    const rest = !on && PLATE_REST.on && !!m
    if (pl) {
      if (on && m) placePlate(pl, m, PLATE_HELD.at, PLATE_HELD.q)
      else if (rest && m) placePlate(pl, m, PLATE_REST.at, PLATE_REST.q)
      pl.visible = on || rest
    }
    if (fish) {
      // (as it lies on the plate as it's eaten: catPlate's fishOnPlate, in the plate's frame)
      const lay = on ? PLATE_HELD : rest && PLATE_REST.full ? PLATE_REST : null
      const show = !!lay && CAT_FEED.eaten < 0.999 && !!m && fishOnPlate(fishGltf.scene, lay === PLATE_REST ? 0 : CAT_FEED.eaten, CAT_C, CAT_Q)
      if (show && lay && m) placeIn(fish, m, CAT_C.applyQuaternion(lay.q).add(lay.at), CAT_Q.premultiply(lay.q), FISH_K, FISH_K, FISH_K)
      fish.visible = show
    }
  }
  /**
   * (item 1364, the owner's 「折好的被子改成抱著走」) his folded futon as he takes it up and carries it (BOSS_BED.futon's `held` over 0): put
   * where his arms have it this frame, as he's drawn (BossFuton's group: the futon's own frame, across, up, along from its foot), and his
   * palms on it, the world's, into FH_R, FH_L (false: it isn't in his arms). Taken up (`k` through it, liftPose): from where it was folded,
   * lifted level `up` of the way to his arms' height, drawn in `hug` of the way to before his belly; his hands meanwhile out to its far end
   * round its side (`grip`: from as they hang, out past its side before it, along beside it to past its far end, in onto that end, clear of
   * it all the way). Carried: before his belly, level, its foot end toward him (HELD), leant and bobbed with his body; not rocked with his
   * waddle nor squashed with it (its own size). His palms on its far end low down either side (HELD_PALM), held out from it as far as his
   * mittens are tipped with his bow over it (they're his body's)
   */
  const futonHeld = (b: THREE.Object3D, m: THREE.Object3D, rising: boolean, tilt = 0) => {
    const ff = BOSS_BED.futon, fo = ff.obj, par = fo?.parent, hr = parts.handR, hl = parts.handL
    if (!fo || !par || !ff.on || !(ff.held > 0) || !hr || !hl) return false
    const pose = rising ? liftPose(ff.held) : null
    par.updateWorldMatrix(true, false)
    m.updateWorldMatrix(true, false)
    const ws = m.getWorldScale(FH_S).x || 1
    // (in his arms: off his feet, his body's lean and bob, out before him and up)
    FH_HM.copy(m.matrixWorld).multiply(FH_M.makeTranslation(b.position.x, b.position.y, b.position.z)).multiply(FH_M.makeRotationX(b.rotation.x))
      .multiply(FH_M.makeTranslation(0, HELD.low / ws, HELD.near / ws))
    // (item 1366: up the stair, tipped up about its near top edge, its far end up, its underside along the treads before him (STAIR_LOAD),
    // `tilt` of the way (stairTrip's carryTiltAt))
    if (tilt > 0) {
      FH_HM.multiply(FH_M.makeTranslation(0, HELD_THICK / ws, 0)).multiply(FH_M.makeRotationX(-STAIR_LOAD.tip * tilt))
        .multiply(FH_M.makeTranslation(0, -HELD_THICK / ws, 0))
    }
    FH_HM.decompose(FH_HP, FH_HQ, FH_S)
    if (pose) {
      // (where it was folded: its foot's middle on the floor, along its length; up level off it, and in toward that)
      FH_FP.copy(ff.foot).applyMatrix4(par.matrixWorld)
      FH_FP.y += HELD.low * pose.up
      par.getWorldQuaternion(FH_FQ).multiply(FH_Q.setFromAxisAngle(UP, ff.yaw))
      FH_HP.lerpVectors(FH_FP, FH_HP, pose.hug)
      FH_HQ.slerpQuaternions(FH_FQ, FH_HQ, pose.hug)
    }
    fo.position.copy(par.worldToLocal(FH_A.copy(FH_HP)))
    fo.quaternion.copy(par.getWorldQuaternion(FH_Q).invert().multiply(FH_HQ))
    // (pressed in a little at its sides as he hugs it (CARRY_SQUEEZE))
    const k = GRILL_SCALE / (par.getWorldScale(FH_S).x || 1)
    fo.scale.set(k * (1 - CARRY_SQUEEZE * (pose?.hug ?? 1)), k, k)
    fo.updateWorldMatrix(false, false)
    // (his palms: on its far end; his mittens tipped with his bow over it, the far end level, held out from it so much more)
    const far = FUTON.L / 3, tip = (0.105 * Math.abs(Math.sin(b.rotation.x * (1 - (pose?.hug ?? 1))))) / GRILL_SCALE
    const onEnd = (side: number, out: THREE.Vector3) => fo.localToWorld(out.set(side * HELD_PALM.x, HELD_PALM.y, far + HELD_PALM.z + tip))
    onEnd(1, FH_R); onEnd(-1, FH_L)
    if (pose && pose.grip < 1) {
      // (out to it from as they hang: past its side before its near end, along beside it to past its far end, in onto that end)
      palm.current ??= drawnCentre(root, hr)
      palmL.current ??= drawnCentre(root, hl)
      const way = (side: number, rest: THREE.Vector3, out: THREE.Vector3) => {
        const g = pose.grip, wide = 0.465
        if (g < 0.35) return out.lerpVectors(rest, fo.localToWorld(FH_B.set(side * wide, 0.15, -0.06)), g / 0.35)
        if (g < 0.75) return fo.localToWorld(FH_A.set(side * wide, 0.15, -0.06)).lerp(fo.localToWorld(FH_B.set(side * wide, HELD_PALM.y, far + 0.06)), (g - 0.35) / 0.4)
        return fo.localToWorld(FH_A.set(side * wide, HELD_PALM.y, far + 0.06)).lerp(out, (g - 0.75) / 0.25)
      }
      FH_R.copy(way(1, palmAtRest(hr, palm.current, CAT_REST_R), FH_R.clone()))
      FH_L.copy(way(-1, palmAtRest(hl, palmL.current, CAT_REST_L), FH_L.clone()))
    }
    return true
  }
  useFrame(({ clock, camera, scene }) => {
    const s = st.current
    const T = clock.elapsedTime
    // (the step from the clock itself, as the frame's delta runs short while the frames are paced)
    const dt = Math.min(Math.max(0, T - s.last), 0.1)
    s.last = T
    // (item 1764: how hard it's raining out front, for the umbrellas over those of the shop out in it (scene/people/heldUmbrella): the scene's
    // own figures can't read the shop front's)
    OUT_RAIN.k = RAIN_NOW.k
    if (import.meta.env.DEV) { root.userData.st = s; root.userData.gait = waddle.current }
    // (item 1569: his words asleep taken down once they're said and read)
    if (sleepSayUntil.current && performance.now() > sleepSayUntil.current) { sleepSayUntil.current = 0; setSleepSay(null) }
    const m = mover.current, b = body.current
    if (!m || !b) return
    // (item 2012: his arms short, his body after his hands (scene/people/bodyReach): the last frame's off first)
    const short = (shortReach.current ??= newFigureReach(b, [parts.handL, parts.handR], [root.getObjectByName('BossUpperL'), root.getObjectByName('BossUpperR')], [[() => parts.fan, 1]]))
    undoReach(short)
    // (item 1949: his account book's pages, written out afresh as there's something new for them)
    keepBook(langNow())
    // (item 1493: on a turn at the first gate this frame, on his way through it or walked to it by the keys)
    let turned = false
    // (item 1547, the owner's 「然後它剛剛才上去我按下G(編輯模式)，他又回到原本的碳烤爐前。」, after item 1358's 「我發現老闆在睡覺時，我按G
    // 編輯模式回來後，他人就瞬間在固定的點上了」 (his night alone was kept then, and he was still drawn at his fire in the editor): the editor's
    // a pause (item 1552: the game's speed 0 in it, open or shut), and he's left in it as he is, where he is: sat at the till or on the
    // waiting bench, in his futon, on his way anywhere. Out of it, on from there, his while where he was put down (away's stay) as long
    // again as it was open; only with his place moved in it (his Movable, whose group is his parent) is he at his new place after it, as he
    // was before (`edit` true that one frame: the old way below)
    let edit = getEdit().on
    if (edit) {
      if (EDIT_FROM.at < 0) {
        EDIT_FROM.at = performance.now()
        if (m.parent) { m.parent.updateWorldMatrix(true, false); EDIT_FROM.place.copy(m.parent.matrixWorld) }
      }
      return
    }
    if (EDIT_FROM.at >= 0) {
      if (away.current) away.current.since += performance.now() - EDIT_FROM.at
      EDIT_FROM.at = -1
      if (m.parent) {
        m.parent.updateWorldMatrix(true, false)
        const was = EDIT_FROM.place.elements, now = m.parent.matrixWorld.elements
        for (let i = 0; i < 16; i++) if (Math.abs(was[i] - now[i]) > 1e-5) { edit = true; break }
      }
    }
    // (item 1999: the clock set on to the next day's getting ready: up for hours by then, at his place, dressed, his futon away: this one frame as out of the editor with his place moved)
    const nextDay = dayOnSeen.current !== BOSS_BODY.dayOn
    if (nextDay) { dayOnSeen.current = BOSS_BODY.dayOn; edit = true }
    DAIS_ON.on = false
    // (the shop opening or shutting: he starts his round over, from his place)
    const shutting = SHOP_WAS.open && !open
    SHOP_WAS.open = open
    // (...from his place only if he's at it: not on his way to his futon, in it, getting up or on his way back from it (the Tester window's,
    // item 671: asleep as the shop opened, he was put at his fire in a frame (7.8 m), sat up there, and was put back at the futon's foot to
    // fold it), nor held up; put down somewhere, he goes home from there as the shop opens (it wants him), or stays his while as it shuts,
    // unless he's off to bed: then from where he is; item 1836: nor a step off it, out of the research view's way on the aisle (item 1606), as the
    // player opens the shop from there: he runs home from it (`asideWas`, below). He was put at his fire in a frame, 1.84 m)
    if (openRef.current !== open) {
      openRef.current = open; s.phase = 0; s.t = 0
      const toBed = !open && !!away.current && sleepsDown(BOSS_BODY.fatigue)
      if (toBed) away.current = null
      if (bed.current.phase === 'off' && !away.current && !carry.current && !toBed) {
        if (Math.hypot(s.x, s.z) < 0.05) { s.x = 0; s.z = 0 } else asideWas.current = true
      }
    }
    // (item 1547: `edit` is only true here the frame the editor's shut with his place moved in it: he's at his new place after it, off where
    // he was put down or sat)
    if (edit) { away.current = null; if (sit.current) { offStool(); sit.current = null; BOSS_BENCH.k = -1 } }
    // (item 1057: out serving the floor or plating in someone's stead (GuestBar3D's figure of him for it, set off from where he stood, back to
    // his place at the end): at his place when he's shown again, not where he was let down before he went)
    if ((OWNER_OUT.by === 'serve' || OWNER_OUT.by === 'plate') && !carry.current && bed.current.phase === 'off' && !edit) { s.x = 0; s.z = 0; away.current = null }
    // ---- (item 444) the nights he's worn out, as the shop's shut: off to the stair's foot by the staff's door, his futon down there, in under
    // it, asleep; up again rested, or wanted (the shop opening, the player at his fire), the futon folded and taken off, back to his fire
    const bd = bed.current, ff = BOSS_BED.futon
    // ---- (item 1561) his fan back in its holder before he's off for the night (to the till, a cat, his bath, his futon, up the stair): his
    // ways out wait while he puts it back at his place (game/staff/bossFan's 'stash', at his first free moment there once he's shut); still
    // at his waist a while after he's shut (put down away from his place, at something else all along), it's in its holder anyway
    const fs = fanSt.current, fh = fanHand.current, ts = restSt.current, rh = restHand.current
    if (open || fs.at !== 'waist' || fs.move || Math.hypot(s.x, s.z) >= 0.05 || OWNER_OUT.on) fh.shutAt = -1
    else if (fh.shutAt < 0) fh.shutAt = performance.now()
    const fanLate = fh.shutAt >= 0 && performance.now() - fh.shutAt > FAN_HOME_WAIT
    if (fanLate && performance.now() - fh.shutAt > FAN_HOME_WAIT + FAN_HOME_LAST) { fs.at = 'holder'; fh.shutAt = -1 }
    const fanIn = fanHome(fs)
    // ---- (item 1836) the hood over his fire his to switch: on as the shop opens, off as the night's over and the fire's out, by its cord at his
    // place (below, as what he's at is worked out); nobody there to in time, it stops by itself. What he's off to waits while he's at the
    // cord, and while another figure of him's out (washing up still as the shop shuts: this one, hidden, would be off to the till meanwhile, and
    // he'd be there at once as he'd done); his ways up for the night, till the hood's off, as they wait for his fan (item 1884: and till the
    // wall fan's off: guestbar/fanRound)
    HOOD_NOW.open = open; HOOD_NOW.closing = SHOP.leaving || leftSeen.current; HOOD_NOW.hood = AIR.hood; HOOD_NOW.lit = OWNER_GRILL.lit
    HOOD_NOW.used = OWNER_GRILL.over > 0 || SELF_GRILL.on || (!open && OWNER_GRILL.lit && atHearth())
    HOOD_NOW.minute = minutesNow()
    HOOD_NOW.out = OWNER_OUT.on || bd.phase !== 'off'; HOOD_NOW.pulling = !!cordPull.current
    const hoodDo = hoodJob(HOOD_DUTY, HOOD_NOW, dt)
    if (hoodDo === 'late') switchHood(false)
    const hoodWaits = hoodHolds(HOOD_DUTY, HOOD_NOW) || fanHolds(FAN_DUTY, FAN.speed) || careHolds() || lidsHold() || wallHolds(OWNER_OUT.on && OWNER_OUT.by !== 'wall' ? 0 : dt), handsIn = fanIn && !cordPull.current && !OWNER_OUT.on, offIn = handsIn && !hoodWaits
    // (item 1366: how far back behind the staff door's pane he is on his way up the stair behind it or down it (its units); not on it: none)
    let stairBack = -Infinity
    let stairSaid: Said | null = null
    // (item 1366: and his futon in his arms up it: how far into the stair's lean and tip he is (stairWay's carryTilt), none off it)
    let stairCarry = 0
    // (item 1440: and how he hops up it or down it, a hop a tread (stairWay's STAIR_GAIT); leant back with his futon, a heave a tread)
    let stairGait: StairGait = STAIR_GAIT.owner
    // (item 659: on his way home from where he was put down: the others give him room)
    // (item 1213: and on his way to the till after closing)
    // (item 1204: and on his way out to a cat at the door, and crouched by it there)
    // (item 1243: and on his way to the shrine of a morning)
    // (item 1343: and to the staff's door to change of a morning, and out again; item 1352: and of a night)
    BOSS_BED.passing = !edit && ((bd.phase === 'back' && !!bd.home) || bd.phase === 'toTill' || bd.phase === 'toCat' || bd.phase === 'cat' || (bd.phase === 'toPray' && !!bd.morning)
      || bd.phase === 'toDress' || bd.phase === 'fromDress' || bd.phase === 'toUndress')
    // (item 1358, the owner's 「我發現老闆在睡覺時，我按G編輯模式回來後，他人就瞬間在固定的點上了，而非睡眠狀態。」: into the editor as he
    // lies in his futon (laying it and getting in, asleep, shaken up sitting, back down), he's shown at his place for it as ever (his
    // Movable's), his night kept (editSlept); out of it, back in his futon asleep where he lay, the quilt up over him, in his nightwear if he
    // was, and on from there (rested, wanted or called, up he gets as he would have; else asleep on). Up off it already, or on his way
    // anywhere, he's at his place after it, as before)
    // (item 1547: all this now only as his place was moved in the editor; else he's left in his futon as he lay, and on from there)
    if (edit && bd.phase !== 'off') {
      const lying = bd.phase === 'lay' || bd.phase === 'sleep' || bd.phase === 'waking' || bd.phase === 'awake' || bd.phase === 'relie' || (bd.phase === 'rise' && !!bd.sitOnly)
      editSlept.current = lying && ff.on ? { since: BOSS_BODY.since, nightwear: DRESS.yukata } : null
      bd.phase = 'off'; ff.on = false; BOSS_BODY.bed = 'off'; setAsleep(false); s.x = 0; s.z = 0; s.y = 0; NIGHT_WITH.up = false
    } else if (!edit && editSlept.current) {
      const was = editSlept.current
      editSlept.current = null
      if (bd.phase === 'off' && m.parent) {
        const hd = Math.atan2(bd.head.x - bd.foot.x, bd.head.z - bd.foot.z)
        bd.phase = 'sleep'; bd.toss = undefined; bd.wakeRoll = 0; bd.t = 0; bd.lie = 1; bd.legs = 1; bd.lean = 0; bd.specs = true; bd.sitOnly = false; bd.wake = false; bd.stir = 0; bd.shook = undefined; bd.hold = 0
        ff.on = true; ff.unroll = 1; ff.pillow = 1; ff.cover = 1; ff.turned = 1; ff.fold = 0; ff.held = 0; ff.hug = 0; ff.head = false
        s.x = bd.feet.x; s.z = bd.feet.z; s.y = bd.off.y + FUTON.top * bd.bar; s.yaw = hd + Math.PI; s.vy = 0
        bd.nightwear = was.nightwear; setBossYukata(was.nightwear)
        BOSS_BODY.bed = 'asleep'; BOSS_BODY.since = was.since; setAsleep(true)
      }
    }
    if (nextDay) { editSlept.current = null; DORM_FUTONS.on = false; DORM_FUTONS.wake = 0; bd.upAlone = false }
    // (item 1244: the editor: none of his bath kept, back in his clothes; and in them whenever the shop's open)
    if (edit && (BOSS_BATH.up || bathWait.current)) { BOSS_BATH.up = false; bathWait.current = null }
    if ((edit || open) && bd.phase === 'off') setBossYukata(false)
    if (bd.phase === 'off') bd.morning = false
    // (item 1213: off his way to the till or home from it (the editor; taken up on his way home): none of it kept)
    if (bd.phase === 'off' && tillTrip.current) tillTrip.current = null
    // (item 1204: off his way out to a cat or back in from it (the editor): none of it kept, and the cat's not waiting on him)
    if (bd.phase === 'off' && catTrip.current) { catTrip.current = null; CAT_FEED.coming = false }
    // (item 1960: off his visit upstairs (the editor): not drawn up there any more)
    if (bd.phase !== 'visiting' && HOME_VISIT.on) HOME_VISIT.on = false
    // (no futon down unless he's at it: laying it, in it, or up and folding it (item 561, the owner's 「老闆起身厚，棉被殘留」: he was
    // back at his fire, his own night's state begun again (drawn anew: a change of the code while he slept), and the futon, the shop's,
    // was left lying out by the staff's door); item 1364: or in his arms on his way to the staff's door with it (into the editor so, it's
    // put away: he's at his place after it)
    if (ff.on && bd.phase !== 'lay' && bd.phase !== 'sleep' && bd.phase !== 'waking' && bd.phase !== 'rise' && bd.phase !== 'awake' && bd.phase !== 'relie' && !(bd.phase === 'toDress' && ff.held > 0)) {
      ff.on = false; ff.fold = 0; ff.cover = 0; ff.unroll = 0; ff.pillow = 0; ff.held = 0; ff.hug = 0; bd.legs = 0; bd.lean = 0; bd.specs = false
    }
    // (...nor asleep in the shop's eyes (App rests him by it, the office says so) when he isn't on his way or at it)
    if (bd.phase === 'off' && BOSS_BODY.bed !== 'off') BOSS_BODY.bed = 'off'
    // (item 1635: lying awake only in his futon down here, or up there alone till he's woken: none of it kept past that (up off it, into the
    // editor, down the stair); the Zz's place over him down here has his sighs while it's so, no Zz)
    if (BOSS_RESTLESS.now && bd.phase !== 'sleep' && !(bd.phase === 'upstairs' && bd.upAlone && !(DORM_FUTONS.wake > DORM_FUTONS.at))) { BOSS_RESTLESS.now = null; BOSS_RESTLESS.toss = null }
    const awakeHere = !!BOSS_RESTLESS.now && bd.phase === 'sleep'
    if (awakeHere !== lyingAwake) setLyingAwake(awakeHere)
    // ---- (item 770) an hour together at the bar after hours still to come tonight (App's UP_WITH; CompanionAtBar sits them by his fire):
    // he stays up for it, at his fire, neither off to his futon nor up the stair, till it's over
    const ckNow = getClock()
    // (item 1234: when the shop last opened and was last open, and whether anyone's come in since: for what he mutters)
    {
      const tw = talkWas.current, abs = ckNow.day * DAY_M + ckNow.minute
      if (open && !tw.open) { tw.openedAt = abs; tw.firstIn = false }
      if (open) { tw.lastOpen = abs; if (SEATS_TAKEN.size > 0) { tw.firstIn = true; tw.soldAt = abs } }
      tw.open = open
    }
    const hourDue = !!UP_WITH.id && !UP_WITH.done && UP_WITH.day === businessDay(ckNow.day, Math.floor(ckNow.minute))
    const hourEnded = hourWasDue.current && !hourDue
    // (item 1607, the owner's 「怎我剛剛按下喝一杯，老闆下來卻是拜拜?」) set while he's away from his fire (up in his bath, on his way to his
    // futon or the shrine, asleep): called back to it as the player's calling him is (BOSS_BED.callAt, which each of those ways of his looks
    // for, below; game/staff/afterWork's hourCalls). Only his ways from his fire looked for the hour: set while he was up in his bath, he came
    // down from it to his futon by the shrine, some nights praying there first, and on to bed, the one he'd asked by his fire alone
    if (hourCalls(hourDue, hourWasDue.current, bd.phase === 'off')) BOSS_BED.callAt = performance.now()
    hourWasDue.current = hourDue
    // ---- (item 1213, the owner's 「每日下班老闆會去把錢收起來，裡面就固定有得找的零錢數。比方10塊、5塊 均10個，諸如此類..」) the night's money:
    // the shop shut and its drawer not at its float, no one at the till (the cashier gone from the chair, no one paying, its panel shut), he
    // goes over from his place to the cashier's chair the way they come and go by it (BOSS_BED.till), sits and takes it up a compartment at a
    // time (below); before he's off to his futon or up the stair, after tonight's hour at the bar if there's one
    if (shutting) TILL_DUE.on = true
    if (open) TILL_DUE.on = false
    if (TILL_DUE.on && bd.phase === 'off' && !edit && !open && !away.current && !carry.current && !hourDue && m.parent && BOSS_BED.frame && BOSS_BED.till
      && Math.hypot(s.x, s.z) < 0.05 && handsIn && performance.now() - TILL_DUE.tried > TILL_RETRY_MS && !cashierIn() && TILL_STATE.k < 0 && !TILL_STATE.queue && !TILL_STATE.manual && putBy()) {
      if (tillSettled(TILL_CASH.drawer)) TILL_DUE.on = false
      else {
        TILL_DUE.tried = performance.now()
        const frame = BOSS_BED.frame, par = m.parent
        const w = BOSS_BED.till(frame.worldToLocal(m.getWorldPosition(new THREE.Vector3())))
        if (w && w.path.length >= 2) {
          bd.pts = w.path.map((p) => par.worldToLocal(frame.localToWorld(p.clone())))
          bd.len = lengthOf(bd.pts)
          bd.d = 0; bd.t = 0; bd.home = false; bd.lie = 0; bd.legs = 0; bd.lean = 0
          // (the chair's facing in the world, and his seat on it a little forward of its middle, toward the counter)
          const seatW = frame.localToWorld(w.seat.clone())
          const faceW = frame.localToWorld(w.seat.clone().add(w.face)).sub(seatW).setY(0).normalize()
          seatW.addScaledVector(faceW, TILL_FWD)
          const seat = par.worldToLocal(seatW.clone())
          const fp = par.worldToLocal(seatW.clone().add(faceW)).sub(seat)
          tillTrip.current = { since: performance.now(), seat, stand: bd.pts[bd.pts.length - 1].clone(), yaw: Math.atan2(fp.x, fp.z), yaw0: 0, faceW,
            stage: 'sit', t: 0, steps: [], at: 0, moved: false, took: 0, saidAt: -1e9, said: false, drawer: false, flicks: 0, fromKey: '',
            fromR: new THREE.Vector3(), fromL: new THREE.Vector3() }
          bd.phase = 'toTill'
          // (the way in the world, for those on it to stand aside off it (item 659), as on his way home)
          BOSS_BED.wayW = w.path.map((p) => frame.localToWorld(p.clone()))
        }
      }
    }
    // ---- (item 1204, the owner's 「然後新增觸發事件，會有貓咪在門口喵喵叫，老闆都會拿魚去餵食。」) a cat calling at the door (guestbar/strayCat:
    // one comes to be fed only while he's free to come out to it, CAT_FEED.free): the shop shut and him at his place with nothing asked of him
    // (no till to take up, not off to bed or up the stair, no hour at the bar to come, nobody at his fire with him, no taste or drink for him,
    // not carried, not put down somewhere, not walked by the keys, not out serving), he hears it a moment, takes a sardine off his table and
    // goes out to it the way the crew go out (BOSS_BED.cat): through the first counter's gate, along the aisle, out of the door and down its
    // steps, along the street's edge to it; crouches by it, puts the fish down before it, strokes its head as it eats, and comes back in
    const upDue = !!NIGHT_WITH.id && NIGHT_WITH.day !== nightGone.current && dormDoing(ckNow.minute) === 'sleep'
    // (item 1977: nor with stock to be rung in: that first, a few seconds of it)
    const catFree = !edit && !open && !shutting && !hourEnded && bd.phase === 'off' && !away.current && !carry.current && !sit.current && !hourDue && !upDue && !ringsHim()
      && !TILL_DUE.on && !TO_BED.now && Math.hypot(s.x, s.z) < 0.05 && !OWNER_OUT.on && OWNER_OUT.by === null && !BOSS_TASTE.at && !BOSS_DRINK.at
      && !atHearth() && noKeys(keys.current) && !!m.parent && !!BOSS_BED.frame && !!BOSS_BED.cat && !SELF_GRILL.on && handsIn
    CAT_FEED.free = catFree
    // ---- (item 1606) the research view (key 2 with the shop shut: the player at the fire by hand, game/kitchen/mode): stood at his place he was
    // on its camera's line to the hearth, his back to it, his head over the net and the coals. Free as for a cat (all of catFree's but where he
    // stands and the view), he steps out of the notch onto the aisle beside it (`aside`, roasting/kitchen's BOSS_ASIDE) and keeps his book
    // there, turned to the fire, watching; anything asked of him, or the view left, and he's back to his place (his round's run home); item 1836:
    // and to switch the hood off, the night over and the fire out
    const asideNow = !!aside && !edit && !open && !shutting && !hourEnded && bd.phase === 'off' && !away.current && !carry.current && !sit.current && !hourDue
      && !upDue && !TILL_DUE.on && !TO_BED.now && !OWNER_OUT.on && OWNER_OUT.by === null && !BOSS_TASTE.at && !BOSS_DRINK.at && VIEW_NOW.id === 'grill'
      && noKeys(keys.current) && !SELF_GRILL.on && !TORCH.light && !HEARTH.last && !catTrip.current && !tillTrip.current && !hoodWaits && !cordPull.current && (asideWas.current || putBy())
    // ---- (item 1208, the owner's 「貓咪偶爾會在外面打架」) two cats squaring up on the street outside, yowling (guestbar/catFight): he hears it
    // and says so, once a fight (on his phone too: it has him look up from it), unless he's saying something else (to the shop, to a cat), out
    // to a cat, in bed, tasting or drinking (and not long after: not saved up for when he's next free)
    if (CAT_FIGHT.loudAt > fightHeard.current) {
      fightHeard.current = CAT_FIGHT.loudAt
      const busy = edit || !!catTrip.current || BOSS_BODY.bed !== 'off' || !!BOSS_TASTE.at || !!BOSS_DRINK.at
        || performance.now() - CAT_FIGHT.loudAt > 4000 || STAFF_TALK.some((w) => (w.id === 'owner' || SPEAKERS.get(w.id) === SPEAKERS.get('owner')) && w.until > performance.now())
      if (!busy) setSay({ text: catFightLineText(Math.random(), lang, open), key: Date.now() })
    }
    // ---- (item 1354, the owner's 「這句話要等老闆有外出餵食或看到貓咪時才說。」: what he said off his phone about a cat with none about) a
    // stray sat by the door looking in while he's free at his place: a word about it, once a visit (game/world/catFeed's catSeenDue), not
    // over something else he's saying
    if (CAT_FEED.sat && CAT_FEED.sat !== catSeenSaid.current) {
      const talking = STAFF_TALK.some((w) => (w.id === 'owner' || SPEAKERS.get(w.id) === SPEAKERS.get('owner')) && w.until > performance.now())
      if (catSeenDue({ free: catFree && !talking, sitting: true, fromDoor: CAT_FEED.satFrom, visit: CAT_FEED.sat, said: catSeenSaid.current })) {
        catSeenSaid.current = CAT_FEED.sat
        setSay({ text: catSeenText(Math.random(), lang), key: Date.now() })
      }
    }
    // ---- (item 1995, the owner's 「然後老闆會現烤一隻給牠。(會真從冷凍庫拿) 需符合實際」) its fish first: he hears it, says so to it, and goes to the freezer for one (guestbar/fishRun), grills it (Roasting's
    // runSelfGrill) and has it on the cat's plate on his table, all the while it waits for him (CAT_FEED.coming); then out to it. The plate's put out there while he's at the freezer
    const meal = CAT_MEAL
    if (meal.step === 'no') {
      if (catFree && CAT_FEED.call && !CAT_FEED.down && !CAT_FEED.coming && meal.visit !== CAT_FEED.since && performance.now() - CAT_FEED.since > CAT_HEAR_MS) {
        const now = mealAsk(meal.kit, meal.told === CAT_FEED.since)
        if (now === 'none') { meal.told = CAT_FEED.since; setSay({ text: catMealText('none', Math.random(), lang), key: Date.now() }) }
        else if (now === 'go' && putBy()) {
          const { table, stand } = catTable(m)
          meal.foot.copy(table); meal.turn.setFromAxisAngle(UP, Math.atan2(table.x - stand.x, table.z - stand.z))
          meal.step = 'ask'; meal.id = meal.kit.fish!; meal.forS = 0; meal.visit = CAT_FEED.since; meal.plate.on = false
          setCatFish(fishGltf.scene, meal.id, 0)
          CAT_FEED.coming = true
          setSay({ text: catGoLineText(Math.random(), lang), key: Date.now() })
        }
      }
    } else {
      meal.forS += dt
      if (mealHis(meal.step, CAT_FEED.call) || mealOff(meal.step, { calls: CAT_FEED.call, open, forS: meal.forS })) {
        if (!open && !CAT_FEED.call) setSay({ text: catMealText('left', Math.random(), lang), key: Date.now() })
        meal.step = 'no'; CAT_FEED.coming = false
      } else if (!meal.plate.on && meal.step !== 'ask' && (OWNER_OUT.on || meal.step !== 'fetch') && fishOnPlate(fishGltf.scene, 0, CAT_C, CAT_Q)) {
        PLATE_REST.on = true; PLATE_REST.full = false; PLATE_REST.at.copy(meal.foot); PLATE_REST.q.copy(meal.turn)
        meal.plate.at.copy(CAT_C).applyQuaternion(meal.turn).add(meal.foot); meal.plate.q.copy(meal.turn).multiply(CAT_Q); meal.plate.on = true
      } else if (meal.step === 'ready' && !PLATE_REST.full) { setCatFish(fishGltf.scene, meal.id, meal.done); PLATE_REST.on = true; PLATE_REST.full = true }
    }
    // (item 1225: the plate left out there (he was called in before he'd taken it up) and the cat gone: out for it; not out to feed one with
    // the plate still down)
    const fetch = catFree && CAT_FEED.down && !CAT_FEED.call && !CAT_FEED.coming
    if (((catFree && meal.step === 'ready' && CAT_FEED.call && !CAT_FEED.down) || fetch)
      && performance.now() - catTried.current > CAT_RETRY_MS && putBy()) {
      catTried.current = performance.now()
      const frame = BOSS_BED.frame!, par = m.parent!
      // (item 1225: by his cook table first, the fire's side of his place: the plate's taken up off it there (out only for the plate left
      // out there, he goes by it too, to put it down there coming home); from there out to the cat)
      const { table, stand: standW } = catTable(m), here = CAT_HERE
      const cat = BOSS_BED.cat!(frame.worldToLocal(standW.clone()), CAT_FEED.stand, CAT_FEED.groundW)
      // (item 1321: through the first counter's gate it was moved over toward its till side, his hands either side of the plate clear of its
      // swing door; item 1493: down the line through it as any way of his is (keptThrough), drawn in, his hands in over the plate's near half)
      const way = cat
      if (way && way.length >= 2) {
        bd.pts = [par.worldToLocal(here.clone()), ...way.map((p) => par.worldToLocal(frame.localToWorld(p.clone())))]
        bd.len = lengthOf(bd.pts)
        bd.d = 0; bd.t = 0; bd.home = false; bd.lie = 0; bd.legs = 0; bd.lean = 0
        const end = bd.pts[bd.pts.length - 1], cat = par.worldToLocal(CAT_FEED.at.clone())
        const tl = par.worldToLocal(table.clone()), sl = bd.pts[1]
        const wayIn = (z: number) => par.worldToLocal(frame.localToWorld(fromBar(wayInAt(GRILL_COUNTERS, 0, z).setY(0)))), doorIn = wayIn(0)
        catTrip.current = { since: performance.now(), stand: end.clone(), yaw: Math.atan2(cat.x - end.x, cat.z - end.z), t: 0, grab: fetch ? CAT_GRAB_S : 0,
          talk: 0, order: fetch ? FETCH_ORDER : FEED_ORDER, has: false, stow: 0, held: 0, rubbed: false, at: bd.pts[0].distanceTo(sl), table,
          tableYaw: Math.atan2(tl.x - sl.x, tl.z - sl.z), tableStand: standW.clone(), door: { at: doorIn, out: wayIn(1).sub(doorIn) } }
        // (item 1225: the plate ready on his table with the fish on it, as he'd have put it there, turned as he'll take it up (its +z his
        // facing there); out only for the plate left out there, nothing on it)
        if (!fetch) {
          PLATE_REST.on = true; PLATE_REST.full = true; PLATE_REST.at.copy(table)
          PLATE_REST.q.setFromAxisAngle(UP, Math.atan2(table.x - standW.x, table.z - standW.z))
        }
        bd.phase = 'toCat'
        // (the way in the world, for those on it to stand aside off it (item 659), as on his way home)
        BOSS_BED.wayW = [here.clone(), ...way.map((p) => frame.localToWorld(p.clone()))]
        CAT_FEED.coming = true
        setSay({ text: fetch ? pick3('盤子還放在外面，去收回來。', 'お皿を外に置きっぱなしだった、取ってこよう。', "The plate's still out there. I'll fetch it.")
          : catMealText('done', Math.random(), lang), key: Date.now() })
        meal.step = 'no'
      }
    }
    // ---- (item 1243, the owner's 「他說這句時，可以安排在早上拜拜時後」: 「神明保佑，今天生意興隆。」 was a line of his morning's muttering) the
    // morning's prayer: once a day between eight and noon (game/staff/bossPrayer's morningPrayDue), the shop shut, to the shrine: the same
    // 二拝二拍手一拝 as some nights, a good day's trade asked for (data/bossLines' PRAYERS, item 1359: of Ebisu) at the claps; then home through the bar's
    // gate. Up off his futon of a morning, from there across the room (at the futon's end, below); else from his place, free there as he
    // must be to go out to a cat (and no cat calling), the way he'd come home from the shrine (BOSS_BED.home) the other way
    const amPray = (fromPlace: boolean) => {
      const frame = BOSS_BED.frame, par = m.parent
      if (!frame || !par || performance.now() - AM_PRAY.tried < 5000) return false
      AM_PRAY.first ||= performance.now()
      // (items 1422, 1478: once there's the shop's floor map to work his way on, however long it's in coming)
      if (!amPrayGoes(performance.now() - AM_PRAY.first, mapMade())) return false
      AM_PRAY.tried = performance.now()
      const st = shrineStand(sceneNow)
      if (!st) return false
      const here = m.getWorldPosition(new THREE.Vector3())
      let wayW: THREE.Vector3[] | null = null
      if (fromPlace) {
        const back = homeWay(frame, st.at, par, aisle)
        // (item 1267, the owner's 「是我看錯嗎?」 over a picture of him in the air before the staff's door: where he stands to pray on the floor,
        // as the rest of his way is: shrineStand's is the shelf's middle, its height and all, and the way home from it keeps its first point as
        // it's given, so the last of his way there went up into the air and he prayed up there, 2.2 over the floor)
        if (back) back[0].y = back[1].y
        wayW = back && back.reverse()
      } else {
        st.at.y = here.y
        const way = BOSS_BED.route?.(here, st.at)
        wayW = way ? toItsEnd(way).map((p) => p.clone().setY(here.y)) : null
      }
      const end = wayW?.[wayW.length - 1]
      if (!wayW || wayW.length < 2 || !end || Math.hypot(end.x - st.at.x, end.z - st.at.z) > 0.3) return false
      AM_PRAY.day = ckNow.day; PRAY_FORCE.am = false
      bd.pts = wayW.map((p) => par.worldToLocal(p.clone()))
      bd.len = lengthOf(bd.pts); bd.d = 0; bd.t = 0; bd.claps = 0; bd.prayHold = undefined; bd.home = false; bd.lie = 0; bd.legs = 0; bd.lean = 0
      bd.morning = true; bd.amAt = performance.now(); bd.goPts = undefined
      const f = par.worldToLocal(st.at.clone().add(st.face)).sub(par.worldToLocal(st.at.clone()))
      bd.prayYaw = Math.atan2(f.x, f.z)
      bd.phase = 'toPray'
      // (the way in the world, for those on it to stand aside off it (item 659), as on his way home)
      BOSS_BED.wayW = wayW
      return true
    }
    // ---- (item 1343, the owner's 「起床衣服都沒換直接變工作服?」: up off his futon in his nightwear, he sat up in his day's clothes on the instant)
    // up in his nightwear (off his futon of a morning; or down from his bath and wanted before he's in it): to the staff's door from where
    // he is, round all that's in the room (BOSS_BED.route), through it and up the stair behind it, where he changes out of sight; a
    // word as he sets off. `rush`: wanted (the shop opening, the player at his fire), each beat of it quicker
    // (item 1364, the owner's 「折好的被子改成抱著走」: and his futon in his arms, put away behind the door as he changes; `stow`: in his clothes
    // already (to bed in them), only to put it away there. With it, he's turned square to the doorway first, out in the room on its line, and
    // straight in through it from there (CARRY_TURN))
    // (item 1391, the 1366 report's 「還沒修的」: his way up to behind the staff's door (bossBed's `up`: for his bath, to her) or to it from
    // where he is (to change for the night) on up the stair behind it, through the opening at its top and out of sight past its wall, as of
    // a morning (toDress); and the staff's door on it. They ended a step behind the door, where he was drawn no more)
    const upTheStair = (pts: THREE.Vector3[]) => {
      const door = m.parent ? staffDoorOf(m) : null, ix = pts.length - 1
      if (door && m.parent) pts.push(...stairWayUp(door, m.parent, pts[ix], STAFF_W / 2))
      const len = lengthOf(pts)
      return { pts, len, door: door ? doorAt(pts, ix, true) : doorLast(pts, len) }
    }
    // (item 1391: back the way he came from up the stair (his bath, her, his nightwear): down it first, from past the opening's wall at its top
    // where he is, turned down it there out of sight, and out through the staff's door; it was from behind the door, where he'd gone from sight)
    const backDown = () => {
      const dr = bd.door, was = bd.pts
      bd.phase = 'back'; bd.pts = was.slice().reverse(); bd.d = 0; BOSS_BODY.bed = 'off'
      bd.door = dr && dr.pts === was ? doorBack(dr, bd.pts, bd.len) : doorFirst(bd.pts)
      if (bd.door.stair && bd.pts.length > 1) {
        const a = bd.pts[0], b = bd.pts[1]
        s.x = a.x; s.z = a.z; s.y = a.y; s.yaw = Math.atan2(b.x - a.x, b.z - a.z)
      }
    }
    const toDress = (rush: boolean, stow = false) => {
      const par = m.parent, frame = BOSS_BED.frame
      if (!par || !frame) return false
      let at = bd.dressAt
      if (!at && BOSS_BED.way) {
        const w = BOSS_BED.way(frame.worldToLocal(m.getWorldPosition(new THREE.Vector3())))
        if (w) at = bd.dressAt = { door: par.worldToLocal(frame.localToWorld(w.door.clone())), front: par.worldToLocal(frame.localToWorld(w.doorFront.clone())) }
      }
      if (!at) return false
      const carrying = ff.on && ff.held >= 1
      const here = new THREE.Vector3(s.x, s.y, s.z), hereW = par.localToWorld(here.clone())
      // (carrying it: where he turns square to the doorway, out on its line before the door, and his way there, worked out on the floor's map
      // with the stack out before him (carryPlanOf: further out, or round an arc to it, where that isn't clear); without the map, CARRY_TURN
      // of the doorway's leg out past the floor before it)
      const plan = carrying ? carryPlanOf(par, at, here, s.yaw, rush) : null
      const turn = plan ? plan[plan.length - 1].clone() : carrying ? at.front.clone().addScaledVector(at.front.clone().sub(at.door), CARRY_TURN) : null
      const frontW = par.localToWorld((turn ?? at.front).clone()).setY(hereW.y)
      // (in its doorway still, just down from his bath: straight back through it)
      const inWay = !carrying && here.distanceTo(at.door) < at.door.distanceTo(at.front) && here.distanceTo(at.front) <= at.door.distanceTo(at.front) + 0.05
      const way = inWay || plan ? null : BOSS_BED.route?.(hereW, frontW)
      const pts = plan ?? (inWay ? [here.clone()] : way && way.length >= 2 ? way.map((p) => par.worldToLocal(p.clone().setY(hereW.y))) : [here.clone(), (turn ?? at.front).clone()])
      pts[0].copy(here)
      if (!inWay) pts[pts.length - 1].copy(turn ?? at.front)
      bd.turnAt = turn ? lengthOf(pts) : undefined
      if (turn) pts.push(at.front.clone())
      pts.push(at.door.clone())
      // (item 1366, the 1343 report's 「走進員工門後直接不畫，不是真的上樓」: on up the stair behind it, through the opening at its top, out
      // of sight past its wall; changed up there)
      const door = staffDoorOf(m), ix = pts.length - 1
      if (door) pts.push(...stairWayUp(door, par, at.door, STAFF_W / 2))
      bd.pts = pts; bd.len = lengthOf(pts); bd.d = 0; bd.t = 0
      bd.door = door ? doorAt(pts, ix, true) : doorLast(pts, bd.len)
      bd.rush = rush; bd.home = false; bd.morning = false; bd.goPts = undefined
      bd.lie = 0; bd.legs = 0; bd.lean = 0; bd.specs = false; bd.bow = 0
      // (in it till he's behind the door, whichever way he came to be off to change: out of bed, or down from his bath on his way to it; only
      // to put his futon away, in his clothes)
      bd.nightwear = !stow; bd.stow = stow
      bd.phase = 'toDress'
      BOSS_BED.wayW = pts.map((p) => par.localToWorld(p.clone()))
      setSay({ text: stow ? (rush ? pick3('來了來了，被子收好就來！', 'はいはい、布団しまったらすぐ行く！', 'Coming! Just putting the futon away!')
        : pick3('被子先收起來。', '布団、しまってくるか。', 'Better put the futon away.'))
        : rush ? pick3('來了來了，換個衣服就來！', 'はいはい、着替えたらすぐ行く！', 'Coming! Just getting dressed!')
        : carrying ? pick3('先把被子收好，換個衣服。', '布団をしまって、着替えてくるか。', 'Futon away, then get dressed.')
        : pick3('先去換個衣服。', 'さて、着替えてくるか。', 'Better get dressed.'), key: Date.now() })
      return true
    }
    // ---- (item 1352, the owner's 「老闆在休息時，如果有洗澡一定得換衣服」: his bath had tonight and up again after it (woken, called to his
    // fire: changed into his day's clothes behind the staff's door, item 1343), off to bed again later he went straight to his futon in them and
    // slept in them) to the staff's door first from where he is, round all that's in the room (BOSS_BED.route), and through it to the stair's
    // foot behind it, where he changes into his nightwear out of sight ('undressing'; item 1391: up the stair behind it, past the opening at
    // its top, as of a morning); then down and out to his futon the way he comes from his bath (downToFuton). A word as he sets off
    const toUndress = (w: BossBedWay) => {
      const par = m.parent, frame = BOSS_BED.frame
      if (!par || !frame) return false
      const mine = (p: THREE.Vector3) => par.worldToLocal(frame.localToWorld(p.clone()))
      const at = bd.dressAt = { door: mine(w.door), front: mine(w.doorFront) }
      const here = new THREE.Vector3(s.x, s.y, s.z), hereW = par.localToWorld(here.clone()), frontW = par.localToWorld(at.front.clone()).setY(hereW.y)
      const way = BOSS_BED.route?.(hereW, frontW)
      const pts = way && way.length >= 2 ? way.map((p) => par.worldToLocal(p.clone().setY(hereW.y))) : [here.clone(), at.front.clone()]
      pts[0].copy(here)
      pts[pts.length - 1].copy(at.front)
      pts.push(at.door.clone())
      const up = upTheStair(pts)
      bd.pts = up.pts; bd.len = up.len; bd.d = 0; bd.t = 0
      bd.door = up.door
      bd.bathW = w; bd.rush = false; bd.home = false; bd.morning = false; bd.goPts = undefined
      bd.lie = 0; bd.legs = 0; bd.lean = 0
      bd.phase = 'toUndress'
      BOSS_BODY.bed = 'going'; BOSS_BODY.since = performance.now()
      BOSS_BED.wayW = up.pts.map((p) => par.localToWorld(p.clone()))
      setSay({ text: pick3('澡洗過了，換上睡衣再睡。', '風呂は済んだし、寝間着に着替えて寝るか。', "Bath's done. Into my nightclothes, then bed."), key: Date.now() })
      return true
    }
    // (item 1287: down from his bath, in his nightwear, from the staff's door's mouth round all that's there to where he stands at his futon's
    // foot (bossBed's `down`), the futon laid there; item 1352: the same from behind the door, changed into his nightwear there)
    // (item 1391: down the stair behind it first, from past the opening's wall at its top where he was, out of sight, turned down it there)
    const downToFuton = (w: BossBedWay) => {
      const frame = BOSS_BED.frame, par = m.parent
      if (!frame || !par) return false
      setBossYukata(true)
      const mine = (p: THREE.Vector3) => par.worldToLocal(frame.localToWorld(p.clone()))
      const door = staffDoorOf(m), down = door ? stairWayDown(door, par, mine(w.door), STAFF_W / 2) : []
      bd.pts = [...down, ...w.down.map(mine)]
      bd.len = lengthOf(bd.pts)
      bd.door = down.length ? doorAt(bd.pts, down.length, false) : doorFirst(bd.pts)
      if (down.length) { const a = bd.pts[0], b = bd.pts[1]; s.x = a.x; s.z = a.z; s.y = a.y; s.yaw = Math.atan2(b.x - a.x, b.z - a.z) }
      bd.d = 0; bd.t = 0; bd.lie = 0
      bd.foot = mine(w.foot); bd.head = mine(w.head)
      bd.bar = bd.foot.distanceTo(bd.head) / FUTON.L
      bd.feet = bd.foot.clone().lerp(bd.head, FEET_IN / FUTON.L)
      // (item 1475: off its head, where his way ends now (bossBed's `stand`))
      bd.off = bd.head.clone().lerp(bd.foot, -FOLD_BACK / FUTON.L)
      bd.roomSide = roomSideOf(mine(w.door), mine(w.doorFront), bd.foot, bd.head)
      // (item 1343: the staff's door, to change behind it of a morning (toDress))
      bd.dressAt = { door: mine(w.door), front: mine(w.doorFront) }
      bd.phase = 'go'
      TO_BED.now = false
      BOSS_BODY.bed = 'going'; BOSS_BODY.since = performance.now()
      const dir = w.head.clone().sub(w.foot)
      ff.foot.copy(w.foot); ff.yaw = Math.atan2(dir.x, dir.z)
      ff.on = false; ff.unroll = 0; ff.pillow = 0; ff.cover = 0; ff.fold = 0; ff.held = 0; ff.hug = 0
      return true
    }
    if (catFree && !CAT_FEED.call && !catTrip.current && (PRAY_FORCE.am || morningPrayDue(ckNow.day, ckNow.minute, AM_PRAY.day))) amPray(true)
    // (item 1639: home from the till with the night's money in his bag: on through the staff's door and up the stair behind it to the safe,
    // the way he goes up to his bath (bossBed's `up`, upTheStair))
    const startSafe = () => {
      const frame = BOSS_BED.frame, par = m.parent
      if (!frame || !par || !BOSS_BED.way) return false
      const w = BOSS_BED.way(frame.worldToLocal(m.getWorldPosition(new THREE.Vector3())))
      if (!w) return false
      const mine = (p: THREE.Vector3) => par.worldToLocal(frame.localToWorld(p.clone()))
      const { pts, len, door: upDoor } = upTheStair(w.up.map(mine))
      bd.pts = pts; bd.len = len; bd.d = 0; bd.t = 0; bd.lie = 0; bd.door = upDoor
      bd.phase = 'safeUp'; bd.safeBack = false
      // (item 1741: late in the morning, whoever's up there: on with it then)
      SAFE_TRIP.forced = safeLate(getClock().minute)
      BOSS_BED.wayW = pts.map((p) => par.localToWorld(p.clone()))
      return true
    }
    // (item 1960: up to see those living in, by the same way)
    // (item 2015: or for the washing out on the balcony there, his own or theirs (`wash`: to be hung out, or taken in, in the rain: `wet`))
    const startVisit = (key: string, asked: boolean, wash: 'air' | 'bringIn' | null = null, wet = false) => {
      const frame = BOSS_BED.frame, par = m.parent, w = frame && par && BOSS_BED.way ? BOSS_BED.way(frame.worldToLocal(m.getWorldPosition(new THREE.Vector3()))) : null
      if (!frame || !par || !w) return false
      const { pts, len, door: upDoor } = upTheStair(w.up.map((p) => par.worldToLocal(frame.localToWorld(p.clone()))))
      Object.assign(bd, { pts, len, d: 0, t: 0, lie: 0, door: upDoor, phase: 'visitUp', safeBack: false, home: false })
      Object.assign(HOME_VISIT, { done: asked || wash ? HOME_VISIT.done : key, asked: -1e9, at: performance.now(), last: ckNow.day * 1440 + ckNow.minute, errand: wash, late: 0,
        len: wash ? WASH_MOST_S : asked ? VISIT_ASKED_S : visitLen(ckNow.day, ckNow.minute + walkMinutes(len), key) })
      if (!asked) { HOME_VISIT.game = false; HOME_VISIT.talk = null }
      BOSS_BED.wayW = pts.map((p) => par.localToWorld(p.clone()))
      setSay({ text: wash === 'air' ? pick3('天氣不錯，上去把衣服晾一晾。', 'いい天気だ。上で洗濯物を干してくるか。', "Fine day. I'll go up and hang the washing out.")
        : wash && wet ? pick3('下雨了！衣服還在外面！', '雨だ！洗濯物が出しっぱなしだ！', "Rain! The washing's still out!")
        : wash ? pick3('衣服該乾了，上去收一收。', '洗濯物、もう乾いたな。取り込んでくるか。', "The washing must be dry. I'll go up and take it in.")
        : asked && HOME_VISIT.talk ? pick3('又吵起來了？我上去看看。', 'またけんかか？ちょっと見てくる。', "At it again? I'll go up and see.")
        : asked ? pick3('好，上去陪他們玩一下。', 'よし、上でちょっと遊んでくるか。', "All right, up for a game with them.")
        : pick3('上去看看他們在做什麼。', '上の様子でも見てくるか。', "Let's see what they're up to upstairs."), key: Date.now() })
      return true
    }
    // (item 1741, the owner's 「老闆在員工面前開保險箱?」: with the night's money still in his bag (those living in awake up there as he came
    // home from the till), not off to his futon, his bath or her till it's in the safe (rooms/safeWatch, game/staff/safeTrip's safeGo))
    const bagUp = bagToSafe(TILL_CASH.box)
    // ---- (item 637, the owner's 「只要住宿是女生，好感度達到一定程度，在睡覺時間上樓有機率會恩愛」) a night together upstairs (App's
    // NIGHT_WITH, settled as the shop shut): not to his futon but out by the staff's door and up the stair to her, once that night, worn out
    // or not; the room upstairs draws him by her while he's up there; down again and back to his fire as she wakes (eleven: game/dormLife),
    // or wanted (the shop opening, the player come to his fire)
    // (item 1244: her turn in the bath first, if she worked tonight: his booked only once she's up the stair from work (hers booked then:
    // bar's bathAfterWork, as she's clocked out), so his comes after hers and she's on her futon by the time he's out of his; off today, she's
    // had hers of an evening. Meanwhile he's at his round, not off to his own futon; not for ever: past six, his anyway. One booked before
    // she was his for the night (worn out as the shop shut, a frame before it was settled) is hers now, given up till she's up)
    const nightHer = !!NIGHT_WITH.id && NIGHT_WITH.day !== nightGone.current && dormDoing(getClock().minute) === 'sleep'
    const herAtWork = nightHer && ON_DUTY.in.has(NIGHT_WITH.id!) && !ON_DUTY.out.has(NIGHT_WITH.id!) && getClock().minute % 1440 < 6 * 60
    if (nightHer && bathWait.current) {
      bathWait.current.then = 'her'
      if (herAtWork) { BATH_NIGHT.slots.delete(OWNER_BATH); bathWait.current = null }
    }
    if (bd.phase === 'off' && !edit && !open && !away.current && m.parent && NIGHT_WITH.id && NIGHT_WITH.day !== nightGone.current && BOSS_BED.way && BOSS_BED.frame
      && dormDoing(getClock().minute) === 'sleep' && !hourDue && !herAtWork && offIn && !bagUp && putBy()) {
      const frame = BOSS_BED.frame
      const w = BOSS_BED.way(frame.worldToLocal(m.getWorldPosition(new THREE.Vector3())))
      if (w) {
        nightGone.current = NIGHT_WITH.day
        TO_BED.now = false
        const mine = (p: THREE.Vector3) => m.parent!.worldToLocal(frame.localToWorld(p.clone()))
        // (his way to the staff's door and through it (item 1287: its own, by whichever of the bar's gates is the shorter way to it; it was his
        // way to his futon as far as its last turn, by its foot, and back from there to the door); item 1391: and on up the stair behind it)
        const up = upTheStair(w.up.map(mine))
        // (item 1244: his bath up there first, then to her; his turn waited for at his round if it's taken)
        const nowB = minutesNow()
        if (bathWait.current) bathWait.current.then = 'her'
        else if (!bathedTonight(BATH_NIGHT, OWNER_BATH, nowB)) {
          const travel = walkMinutes(up.len)
          const slot = bookBath(BATH_NIGHT, OWNER_BATH, nowB + travel, nowB)
          bathWait.current = { then: 'her', travel, since: performance.now() }
          if (slot.from - travel > nowB + 1) setSay({ text: pick3('浴室有人在用，先做別的。', '風呂は使用中か。先に他のことを。', "Someone's in the bath. Something else first."), key: Date.now() })
        } else {
          bd.pts = up.pts
          bd.len = up.len
          bd.d = 0; bd.t = 0; bd.lie = 0
          bd.phase = 'up'; bd.door = up.door; bd.upAlone = false
          BOSS_BODY.bed = 'going'; BOSS_BODY.since = performance.now()
        }
      }
    }
    // (item 652: put down away from his place, he goes home when it's time for something (the shop open, a taste or a drink for him, bed), or
    // once he's stood there a while: his way back across the kitchen, or in from the room through the bar's gate (BOSS_BED.home), walked as
    // his way back from his futon is; till then he stands where he was put, at what he can do anywhere)
    if (away.current && bd.phase === 'off' && !edit && !carry.current && m.parent && BOSS_BED.frame) {
      const wanted = open || !!(BOSS_TASTE.at ?? BOSS_DRINK.at) || TO_BED.now || (shutting && sleepsDown(BOSS_BODY.fatigue))
      // (wanted, he's off after a moment's look round (he's come down where he was put first); else once he's stood there a while. Left by
      // the keys, a little longer (item 802: with the shop open, let go a moment between two keys, he'd set off home in 1.5 s); let go on his
      // round's line, on with his round from there once his moment's up)
      const aw = away.current
      // (item 1056: sat on the bench, up off it once his sit's over (a short one with the shop open), or as soon as those coming in to wait
      // want its places: given up to them with a word)
      const giveUp = !!aw.bench && BOSS_BENCH.taken.size >= BENCH_SEATS - 1
      // (item 1635: to those coming in to wait, as ever: not nervous in front of them)
      if (giveUp) setSayAsIs({ text: pick3('來來，請坐請坐。', 'どうぞどうぞ、座って。', 'Here, have a seat.'), key: Date.now() })
      // (item 1103: at the till, his while there over (ringing them up, not while anyone's still to pay: game/money/ownerTill), wanted or not)
      // (item 1409: nor in the middle of a payment of his, or with a takeaway's bag in his hands; item 1403: or on the shop's phone)
      const tillOver = !!aw.till && tillMindOver((performance.now() - aw.since) / 1000, aw.stay, aw.till, TILL_STATE.queue,
        (TILL_STATE.k >= 0 && PAYING.seat === counterSeat(aw.till)) || bagOf(counterSeat(aw.till)) || onPhone(counterSeat(aw.till)), seatTaken(aw.till, COUNTER_CREW.size) || (aw.till === 'helper' && askedBy()))
      if (tillOver) setSay({ text: pick3('好，回去顧火了。', 'さて、火の番に戻るか。', 'Right, back to the fire.'), key: Date.now() })
      const down = tillDown.current
      if (aw.round && !wanted && performance.now() - aw.since > aw.stay * 1000 && onRound(s.x, s.z)) away.current = null
      // (item 1546: let down by the till's seat, up onto it from there (the low stool pulled out first), as its cashiers get onto theirs; sat, he's there a while
      // from then (`sit`, below))
      else if (aw.till && down && !sit.current && !tillOver) {
        tillDown.current = null
        const minded = counterSeat(aw.till)
        tillTrip.current = { since: performance.now(), seat: new THREE.Vector3(down.x, down.y, down.z), stand: new THREE.Vector3(s.x, s.ground, s.z), yaw: down.yaw, yaw0: s.yaw,
          faceW: new THREE.Vector3(), stage: minded === 'stool' ? 'pull' : 'sit', t: 0, steps: [], at: 0, moved: false, took: 0, saidAt: -1e9, said: false, drawer: false,
          flicks: 0, fromKey: '', fromR: new THREE.Vector3(), fromL: new THREE.Vector3(), minded, lastK: 0 }
        bd.phase = 'till'; bd.t = 0; bd.home = false; bd.lie = 0; bd.legs = 0; bd.lean = 0
      } else if (tillOver && aw.till && sit.current && BOSS_BED.till) {
        // (item 1409: down off its seat by it and home the way the cashiers go, as once he's taken the night's money (below, 'rise'). By the room's way
        // (homeWay) he set off straight out through the counter and round in again by the gate)
        const { x, y, z, yaw } = sit.current, frame = BOSS_BED.frame
        tillTrip.current = { since: performance.now(), seat: new THREE.Vector3(x, y, z), stand: m.parent.worldToLocal(frame.localToWorld(counterStand(counterSeat(aw.till), true))), yaw, yaw0: yaw,
          faceW: new THREE.Vector3(), stage: 'rise', t: 0, steps: [], at: 0, moved: false, took: 0, saidAt: -1e9, said: false, drawer: false, flicks: 0, fromKey: '',
          fromR: new THREE.Vector3(), fromL: new THREE.Vector3(), minded: counterSeat(aw.till) }
        bd.phase = 'till'; bd.t = 0; bd.home = false; bd.lie = 0; bd.legs = 0; bd.lean = 0
        sit.current = null
        away.current = null
      } else if (giveUp || tillOver || (!aw.till && performance.now() - aw.since > (wanted && !aw.bench ? (aw.keys ? DRIVE_WANTED * 1000 : 1500) : aw.stay * 1000))) {
        if (sit.current) { offStool(); sit.current = null; BOSS_BENCH.k = -1 }
        tillDown.current = null
        // (item 1404: right into his place, as from the shrine (homeWay): BOSS_BED.home's way stops short of it, and he was put there from its end
        // in a frame, 0.38)
        const par = m.parent, here = m.getWorldPosition(new THREE.Vector3())
        const way = homeWay(BOSS_BED.frame, here, par, aisle) ?? [here, par.localToWorld(new THREE.Vector3())]
        bd.pts = way.map((p) => par.worldToLocal(p.clone()))
        bd.len = lengthOf(bd.pts)
        bd.d = 0; bd.t = 0
        bd.phase = 'back'; bd.home = true
        // (item 1476: turned to it where his hands sweep clear first)
        bd.about = { pts: bd.pts, side: 2 }
        // (item 659: the way in the world, for those in it to stand aside off it)
        BOSS_BED.wayW = way
        away.current = null
      }
    }
    // (item 1561: worn out as the shop shuts with his fan still on him, his futon kept in mind (TO_BED) till it's back in its holder)
    // (item 1836: or the hood not switched off yet; item 1843: or his tongs in his hand)
    if ((!offIn || !tongsDone(ts)) && bd.phase === 'off' && !edit && !open && (shutting || hourEnded) && sleepsDown(BOSS_BODY.fatigue)) TO_BED.now = true
    if (bd.phase === 'off' && !edit && !open && !away.current && m.parent && BOSS_BED.way && BOSS_BED.frame && !hourDue && !bathWait.current && !nightHer && offIn && !bagUp
      && (((shutting || hourEnded) && sleepsDown(BOSS_BODY.fatigue)) || TO_BED.now) && putBy()) {
      TO_BED.now = false
      const frame = BOSS_BED.frame
      const w = BOSS_BED.way(frame.worldToLocal(m.getWorldPosition(new THREE.Vector3())))
      // ---- (item 1244, the owner's 「老闆跟員工下班時候也會利用時間去洗澡」) worn out at the night's end: his bath upstairs before his futon
      // (game/staff/dormBath): his turn booked after those living in who've come up before him (theirs on as they're up from work), and
      // waited for at his round, at what there's to do (the till, a cat at the door); then up the staff's stair to it, and down again in
      // his yukata to his futon (below). Once a night: up again later and worn out again, straight to it
      const nowB = minutesNow()
      // (item 1557, the owner's 「如果二樓有睡滿兩人，老闆才會下樓睡，不然老闆也會在樓上睡。」: upstairs on the room's free futon if there's one
      // (game/staff/bossBedUp), after his bath up there or changed behind the staff's door as ever; his own laid down here only with both of
      // its futons slept in by those living in)
      const upK = upFutonOf(livingUpstairs(LODGERS.size))
      if (w && !bathedTonight(BATH_NIGHT, OWNER_BATH, nowB)) {
        const mine = (p: THREE.Vector3) => m.parent!.worldToLocal(frame.localToWorld(p.clone()))
        const travel = walkMinutes(upTheStair(w.up.map(mine)).len)
        const slot = bookBath(BATH_NIGHT, OWNER_BATH, nowB + travel, nowB)
        bathWait.current = { then: upK >= 0 ? 'up' : 'bed', travel, since: performance.now() }
        if (slot.from - travel > nowB + 1) setSay({ text: pick3('浴室有人在用，先做別的。', '風呂は使用中か。先に他のことを。', "Someone's in the bath. Something else first."), key: Date.now() })
      } else if (w && !DRESS.yukata && toUndress(w)) {
        // (item 1352: his bath had tonight, in his day's clothes: to the staff's door first, into his nightwear behind it (toUndress); item
        // 1557: then on up the stair to the room's free futon, if there's one)
        bd.upAlone = upK >= 0
      } else if (w && upK >= 0) {
        // (item 1557: bathed tonight and in his nightwear already: through the staff's door and up the stair to the room's free futon)
        const mine = (p: THREE.Vector3) => m.parent!.worldToLocal(frame.localToWorld(p.clone()))
        const up = upTheStair(w.up.map(mine))
        bd.pts = up.pts; bd.len = up.len; bd.d = 0; bd.t = 0; bd.lie = 0
        bd.phase = 'up'; bd.door = up.door; bd.upAlone = true
        bd.dressAt = { door: mine(w.door), front: mine(w.doorFront) }
        BOSS_BODY.bed = 'going'; BOSS_BODY.since = performance.now()
        BOSS_BED.wayW = up.pts.map((p) => m.parent!.localToWorld(p.clone()))
        setSay({ text: bedLineText(Math.random(), lang), key: Date.now() })
      } else if (w) {
        bd.upAlone = false
        const mine = (p: THREE.Vector3) => m.parent!.worldToLocal(frame.localToWorld(p.clone()))
        bd.pts = w.path.map(mine)
        bd.len = lengthOf(bd.pts)
        bd.d = 0; bd.t = 0; bd.lie = 0
        bd.foot = mine(w.foot); bd.head = mine(w.head)
        bd.bar = bd.foot.distanceTo(bd.head) / FUTON.L
        bd.feet = bd.foot.clone().lerp(bd.head, FEET_IN / FUTON.L)
        bd.off = bd.head.clone().lerp(bd.foot, -FOLD_BACK / FUTON.L)
        bd.roomSide = roomSideOf(mine(w.door), mine(w.doorFront), bd.foot, bd.head)
        // (item 1343: the staff's door, to change behind it of a morning (toDress))
        bd.dressAt = { door: mine(w.door), front: mine(w.doorFront) }
        bd.phase = 'go'
        BOSS_BODY.bed = 'going'; BOSS_BODY.since = performance.now()
        // (a word as he sets off, worn out; gone again as his muttering's are, once it's said and read)
        setSay({ text: bedLineText(Math.random(), lang), key: Date.now() })
        const dir = w.head.clone().sub(w.foot)
        ff.foot.copy(w.foot); ff.yaw = Math.atan2(dir.x, dir.z)
        ff.on = false; ff.unroll = 0; ff.pillow = 0; ff.cover = 0; ff.fold = 0; ff.held = 0; ff.hug = 0
      }
    }
    // ---- (item 1244) his turn in the bath waited for: at his place again on his round (not off at the till or a cat, not taken up) once
    // it's due less his way up, off he goes; kept at something past its start, booked again after the others'. The shop opening, or the
    // player come to his fire to cook with him (as on his way to his futon: he stays), none of it
    const bw = bathWait.current
    if (bw) {
      const nowB = minutesNow(), slot = bathOf(BATH_NIGHT, OWNER_BATH, nowB)
      if (open || edit || !slot || BOSS_BED.callAt > bw.since) {
        bathWait.current = null
        if (slot && slot.to > nowB) BATH_NIGHT.slots.delete(OWNER_BATH)
      } else if (bd.phase === 'off' && !away.current && !carry.current && !sit.current && m.parent && BOSS_BED.way && BOSS_BED.frame && !hourDue
        && !tillTrip.current && !catTrip.current && Math.hypot(s.x, s.z) < 0.05 && nowB >= slot.from - bw.travel && offIn && !bagUp && putBy()) {
        const frame = BOSS_BED.frame
        const w = BOSS_BED.way(frame.worldToLocal(m.getWorldPosition(new THREE.Vector3())))
        if (w) {
          const mine = (p: THREE.Vector3) => m.parent!.worldToLocal(frame.localToWorld(p.clone()))
          const { pts, len, door: upDoor } = upTheStair(w.up.map(mine))
          const travel = walkMinutes(len)
          const sl = nowB + travel > slot.from + 2 ? rebookBath(BATH_NIGHT, OWNER_BATH, nowB + travel, nowB) : slot
          if (sl.from - travel <= nowB + 0.5) {
            bd.pts = pts; bd.len = len; bd.d = 0; bd.t = 0; bd.lie = 0
            bd.phase = 'bathUp'; bd.bathW = w; bd.door = upDoor
            BOSS_BATH.then = bw.then
            bathWait.current = null
            TO_BED.now = false
            BOSS_BODY.bed = 'going'; BOSS_BODY.since = performance.now()
            setSay({ text: pick3('先去洗個澡。', '先に風呂に入ってくる。', "Bath first."), key: Date.now() })
          } else bw.travel = travel
        }
      }
    }
    // ---- (item 1741) the night's money still in his bag, at his place on his round with nothing else on: up with it as soon as nobody's
    // awake up there to see him at it (or it's late in the morning: safeLate)
    if (bagUp && bd.phase === 'off' && !edit && !open && !away.current && !carry.current && !sit.current && !hourDue && !tillTrip.current && !catTrip.current
      && Math.hypot(s.x, s.z) < 0.05 && offIn && safeGo(safeWatch(open), getClock().minute) && putBy() && startSafe()) {
      setSay({ text: pick3('好，把錢拿上去收好。', 'よし、金を上に仕舞ってくる。', "Right, the money up to the safe."), key: Date.now() })
    }
    // ---- (item 1960) up to see those living in: some days before the getting ready, most evenings the shop's shut, or asked up by the player; free as for a cat, the money put by,
    // one of them awake up there to see
    const wash = washForHim(open)
    HOME_VISIT.can = catFree && offIn && bd.phase === 'off' && !bagUp && !CAT_FEED.call && !catTrip.current && !tillTrip.current && !!BOSS_BED.way
    // (item 2015: the evening's fire lit first, the torch out of his hands)
    WASH.free = HOME_VISIT.can && !TORCH.light && TORCH.who !== 'owner' && !fireFirst({ minute: ckNow.minute, laid: KINDLED.laid, red: KINDLED.red, wet: WASH.wet })
    if (HOME_VISIT.can) {
      const asked = performance.now() - HOME_VISIT.asked < VISIT_ASK_MS, watched = performance.now() - HOME_VISIT.eyes < 600 ? (performance.now() - HOME_VISIT.since) / 1000 : 0
      const key = asked ? 'asked' : visitDue(ckNow.day, ckNow.minute, HOME_VISIT.done) ?? visitSeen(ckNow.day, ckNow.minute, watched, HOME_VISIT.last)
      // (item 2015: the washing up there first, there to be hung out or taken in with nobody of theirs to; and nobody to go up and see with nobody living in)
      if (wash) { if (WASH.free && putBy()) startVisit('wash', false, wash, WASH.wet) } else if (key && livedIn() && !safeClear(safeWatch(open)) && putBy()) startVisit(key, asked)
    }
    const bedOn = bd.phase !== 'off' && !edit
    const tr = tillTrip.current
    const ct = catTrip.current
    let bedSpeed = 0
    /** (item 1475) walking on along his futon from its head (the lay's step): on his feet as he walks (footLift), no dust off it */
    let walkOn = false
    const toward = (to: number, rate: number) => turnTo(s, to, dt, rate)
    // (item 659 d: off his way (at his place, taken up, laying his futon), none of his giving way kept)
    const gv = giving.current
    const walking = bd.phase === 'go' || bd.phase === 'back' || bd.phase === 'up' || bd.phase === 'toPray' || bd.phase === 'fromPray' || bd.phase === 'toTill' || bd.phase === 'toCat'
      || bd.phase === 'bathUp' || bd.phase === 'toDress' || bd.phase === 'fromDress' || bd.phase === 'toUndress' || bd.phase === 'safeUp' || bd.phase === 'visitUp'
    if (!(bedOn && walking) && (gv.k !== 1 || gv.x || gv.z || gv.for)) { Object.assign(gv, newGiving()); GOING.clear() }
    // (item 1201) some nights, at his futon's foot, to the shrine first: his way there round what's in the room (BOSS_BED.route), his way to
    // his futon kept; once a night, whether he gets there or not
    const startPray = () => {
      const ck = getClock(), day = businessDay(ck.day, Math.floor(ck.minute))
      // (item 1607: not with tonight's hour together still to come: to his fire for it first, to the shrine after it)
      if (bd.prayDay === day || !praysNow(PRAY_FORCE.on || praysTonight(day), hourDue) || !BOSS_BED.route || !m.parent) return false
      bd.prayDay = day
      const st = shrineStand(sceneNow)
      if (!st) return false
      const here = m.getWorldPosition(new THREE.Vector3())
      st.at.y = here.y
      const way = BOSS_BED.route(here, st.at)
      if (!way || way.length < 2 || way[way.length - 1].clone().setY(here.y).distanceTo(st.at) > 0.3) return false
      bd.goPts = bd.pts
      bd.pts = toItsEnd(way).map((p) => m.parent!.worldToLocal(p.clone().setY(here.y)))
      bd.len = lengthOf(bd.pts); bd.d = 0; bd.t = 0; bd.claps = 0; bd.prayHold = undefined
      const f = m.parent.worldToLocal(st.at.clone().add(st.face)).sub(m.parent.worldToLocal(st.at.clone()))
      bd.prayYaw = Math.atan2(f.x, f.z)
      bd.phase = 'toPray'
      return true
    }
    // (item 1243: home from the shrine after the morning's prayer, or called home on his way there: his way home from where he is, by the
    // bar's gate (homeWay), those on it standing aside)
    const amHome = () => {
      const frame = BOSS_BED.frame, par = m.parent
      if (!frame || !par) return false
      const here = m.getWorldPosition(new THREE.Vector3())
      const way = homeWay(frame, here, par, aisle) ?? [here, par.localToWorld(new THREE.Vector3())]
      bd.pts = way.map((p) => par.worldToLocal(p.clone()))
      bd.len = lengthOf(bd.pts); bd.d = 0; bd.t = 0
      bd.phase = 'back'; bd.home = true
      BOSS_BED.wayW = way
      return true
    }
    // (item 1287: whether a way of his to his futon came from his place (his fire, where he's put back as a way home ends): down from his bath
    // it came from the staff's door, and from the shrine some nights after his prayer there; walked back the other way, its end was there,
    // and he was put back at his fire from it (5 m in a frame, each morning he was woken). Not from it: home from where he is (amHome))
    const fromPlace = (pts: THREE.Vector3[]) => pts.length > 1 && Math.hypot(pts[0].x, pts[0].z) < 0.05
    // (wanted while he's at it: back to his fire, by his futon's foot and the way he came; of a morning, home from where he is)
    const prayCalledOff = () => {
      if (bd.morning) return (BOSS_BED.wanted || BOSS_BED.callAt > (bd.amAt ?? 0)) && amHome()
      if (!(BOSS_BED.wanted || BOSS_BED.callAt > BOSS_BODY.since) || !bd.goPts) return false
      // (item 1287: down from his bath: home from where he is, out of his yukata; item 1343: in it, to the staff's door to change first, not
      // into his clothes on the instant there before the shrine)
      if (!fromPlace(bd.goPts) && ((DRESS.yukata && toDress(true)) || amHome())) { bd.goPts = undefined; if (bd.phase === 'back') setBossYukata(false); return true }
      bd.pts = [new THREE.Vector3(s.x, s.y, s.z), ...bd.goPts.slice().reverse()]
      bd.len = lengthOf(bd.pts); bd.d = 0; bd.goPts = undefined
      bd.phase = 'back'
      return true
    }
    // (up off his futon, in his day's clothes (out of bed in them, or changed behind the staff's door: item 1343), and on his way: item 1243's
    // shrine first of a morning, not yet been today and not wanted; else back to his fire, item 1287's way he came the other way if it came
    // from his place, else home from where he is)
    const offUp = () => {
      // (item 1607: nor with tonight's hour together still to come, up for it: to his fire first, to the shrine after it if it's morning still)
      const am = !open && !BOSS_BED.wanted && !(BOSS_BED.callAt > BOSS_BODY.since)
        && praysNow(PRAY_FORCE.am || morningPrayDue(ckNow.day, ckNow.minute, AM_PRAY.day), hourDue) && amPray(false)
      // (item 1475: from where he is: the way he came ends off his futon's head now, and he's off its foot as he puts it away of a morning)
      if (!am && (fromPlace(bd.pts) || !amHome())) { bd.phase = 'back'; bd.pts = [new THREE.Vector3(s.x, s.y, s.z), ...bd.pts.slice().reverse()]; bd.len = lengthOf(bd.pts); bd.d = 0 }
    }
    // (item 1456: how fast he was turning the frame before, whatever at (worked out as he's drawn, below))
    const spun = spin.current.rate
    if (bedOn) {
      const hd = Math.atan2(bd.head.x - bd.foot.x, bd.head.z - bd.foot.z)
      if (walking) {
        if ((bd.phase === 'toPray' || bd.phase === 'fromPray') && prayCalledOff()) { /* (turned back: on below along it) */ }
        // (along his way; wanted on the way there, he turns back)
        // (item 1352: and on his way to the staff's door to change for the night, in his day's clothes still)
        // (item 1391: not while he's on the stair still, coming down it before the staff's door: seen to once he's through it, in the room)
        const downStair = bd.door?.pts === bd.pts && bd.door.stair === 'down' && bd.d < bd.door.at
        // (item 1960: and on his way up to see those living in, called since he set off)
        if ((bd.phase === 'go' || bd.phase === 'up' || bd.phase === 'bathUp' || bd.phase === 'toUndress' || bd.phase === 'visitUp') && !downStair
          && (BOSS_BED.wanted || BOSS_BED.callAt > (bd.phase === 'visitUp' ? HOME_VISIT.at : BOSS_BODY.since))) {
          // (item 1244: on his way up to his bath, his turn given up: booked again when he's next off to bed)
          if (bd.phase === 'bathUp') BATH_NIGHT.slots.delete(OWNER_BATH)
          // (item 1287: down from his bath, on his way from the staff's door to his futon: home from where he is, out of his yukata; item 1343:
          // in it, back to the staff's door to change first, not into his clothes on the instant there on his way)
          if (bd.phase === 'go' && !fromPlace(bd.pts) && ((DRESS.yukata && toDress(true)) || amHome())) { if ((bd.phase as string) === 'back') setBossYukata(false) }
          else {
            const was = bd.pts
            bd.phase = 'back'; bd.pts = bd.pts.slice().reverse(); bd.d = Math.max(0, bd.len - bd.d)
            // (item 1287: the staff's door on it, as far from its other end; item 1391: up the stair behind it, down it again first)
            if (bd.door?.pts === was) bd.door = doorBack(bd.door, bd.pts, bd.len)
          }
        }
        // (item 1213: wanted on his way to the till (the shop opening, the player at his fire): back the way he came, the drawer left as it is)
        if (bd.phase === 'toTill' && tr && (BOSS_BED.wanted || BOSS_BED.callAt > tr.since)) {
          bd.phase = 'back'; bd.home = true; bd.pts = bd.pts.slice().reverse(); bd.d = Math.max(0, bd.len - bd.d); BOSS_BED.wayW = BOSS_BED.wayW.slice().reverse()
        }
        // (item 1204: called back on his way out to the cat (the shop opening, the player at his fire), or it's gone off meanwhile: back in the
        // way he came, the fish with him)
        // (item 1225: out for the plate, it's not there any more)
        const feeding = !!ct && ct.order === FEED_ORDER
        if (bd.phase === 'toCat' && ct && (BOSS_BED.wanted || BOSS_BED.callAt > ct.since || (feeding ? !CAT_FEED.call : !CAT_FEED.down))) {
          if (feeding && !CAT_FEED.call && ct.grab >= CAT_GRAB_S) setSay({ text: pick3('哎，走掉了啊。', 'あれ、行っちゃったか。', 'Oh. It went.'), key: Date.now() })
          // (item 1225: in the middle of taking it up off his table: put back down the way it came up, as far as it had come)
          if (ct.grab > 0 && ct.grab < CAT_GRAB_S) { ct.stow = STOW_S * (1 - ct.grab / CAT_GRAB_S); ct.grab = CAT_GRAB_S }
          bd.phase = 'back'; bd.home = true; bd.pts = bd.pts.slice().reverse(); bd.d = Math.max(0, bd.len - bd.d); BOSS_BED.wayW = BOSS_BED.wayW.slice().reverse()
          CAT_FEED.coming = false; catTried.current = performance.now()
        }
        // (item 1404: back the way he came ends where he set off from, on his round for one (off to his futon from there, and called back): from its
        // end he was put at his place in a frame. On from there to the notch's mouth and in to it)
        const last = bd.pts[bd.pts.length - 1]
        if (bd.phase === 'back' && m.parent && Math.hypot(last.x, last.z) > AT_PLACE) {
          const len = bd.len, [vx, vz] = bossStep([last.x, last.z], [0, 0], aisle)
          if (Math.hypot(vx, vz) > AT_PLACE && Math.hypot(vx - last.x, vz - last.z) > AT_PLACE) bd.pts.push(new THREE.Vector3(vx, last.y, vz))
          bd.pts.push(new THREE.Vector3())
          bd.len = lengthOf(bd.pts)
          // (item 1225: his cook table, where he puts the plate down, as far from its start as it was)
          if (ct) ct.at += bd.len - len
          BOSS_BED.wayW = bd.pts.map((p) => m.parent!.localToWorld(p.clone()))
        }
        // (item 1456: a frame as his first steps take it, his turns as his step (item 1404): the frame after the one his way was worked out in,
        // 0.1 s, he turned 34 degrees in it, the view through his eyes 30 cm round at once)
        const wdt = firstDt(bd.d, dt)
        const onWay = (to: number, rate: number) => turnTo(s, to, wdt, rate)
        // (item 1456: through his own eyes (not while a figure of him's out on the floor's jobs in his stead, the view through that one's), his
        // turns on his way as game/staff/setOff's ownTurn has them: up to speed by degrees from the turn he was in, and slower; his futon in his
        // arms aside, turned as its way's worked out for)
        const ownView = ownEyes() && !OWNER_OUT.on
        const turnOn = (to: number) => { if (ownView) s.yaw += ownTurn(turnEase(s.yaw, to, wdt, 8) - s.yaw, spun, wdt); else onWay(to, 8) }
        // (the staff's door slid open for him as he comes to it, going up or coming down (DiningRoom's StaffDoor); item 1287, the owner's
        // 「老闆下班後去 洗澡->睡覺 檢查一下這流程，目前看起來有點怪。然後記得走路動線也得留意，別亂走。」: from two of its doorway's legs off, so it's
        // open before he's there (it was 0.9 off: 95% open as he came to it), and till he's a leg past it)
        // (item 2026, the owner's 「老闆下來前門就開了，很不合邏輯，請製作開門的動作」: and slid open by itself so, no one there yet, and shut by itself after him. He opens it now and shuts it
        // behind him, by hand (staff/doorRun): stopped half a step before it, his hand on its pull (from inside, on its edge), drawn, let go of; through it, turned back round and drawn to. His
        // futon in his arms, its front end put to it and swung along; in through it, an elbow back to its edge)
        const dr = bd.door && bd.door.pts === bd.pts ? bd.door : null
        const futonOn = bd.phase === 'toDress' && ff.on && ff.held >= 1, wsc = m.parent ? m.parent.getWorldScale(CAT_WS).x || 1 : 1
        const doorMe = GRILL_SCALE * SHOP_ME, doorPer = wsc / doorMe, toPane = dr?.stair ? (dr.at - bd.d) * doorPer : NaN
        let atDoor: DoorWalk | null = null
        if (dr?.stair && Math.abs(toPane) < DOOR_FROM + (futonOn ? CARRY_REACH / doorMe : 0)) {
          DOOR_HOW.hands = futonOn ? 'full' : 'free'; DOOR_HOW.load = futonOn ? CARRY_REACH / doorMe : 0
          DOOR_HOW.left = (bd.len - bd.d) * doorPer
          DOOR_HOW.on = null
          if (dr.stair === 'down' && toPane < 0 && m.parent) {
            // (where he's off to from there, to turn that way from it)
            alongPts(bd.pts, Math.min(bd.len, bd.d + 0.5 / doorPer), DOOR_ON).sub(alongPts(bd.pts, bd.d, DOOR_AT))
            if (DOOR_ON.lengthSq() > 1e-4) DOOR_HOW.on = DOOR_ON.transformDirection(m.parent.matrixWorld).setY(0)
          }
          atDoor = doorWalk.current = goThrough(doorWalk.current, 'stair', dr.stair === 'up', m, toPane, wdt, DOOR_HOW)
        } else if (doorWalk.current) { leaveDoor(doorWalk.current); doorWalk.current = null }
        // (his own pace there; back at a run if the shop's opening without him)
        // (item 1343: and to the staff's door to change and out again, wanted)
        if (bd.phase === 'toDress' && (BOSS_BED.wanted || BOSS_BED.callAt > BOSS_BODY.since)) bd.rush = true
        bedSpeed = (bd.phase === 'back' && open) || ((bd.phase === 'toDress' || bd.phase === 'fromDress') && bd.rush) ? RUN_SPEED * 0.8 : WALK_SPEED
        // (stood at it while he's at it: no further than it lets him, below)
        if (atDoor && atDoor.hold < 1e-4) bedSpeed = 0
        // (item 1364: and stopped where his way turns in to the doorway, turned square to it there (its leg on to the floor before the door),
        // then on straight in)
        const turnAt = futonOn ? bd.turnAt : undefined
        // (item 1366: the door's point on the way (`ix`: the way goes on up the stair past it), else its last)
        const dIx = dr?.ix ?? bd.pts.length - 1
        if (turnAt !== undefined && bd.d >= turnAt - 1e-6 && dIx >= 2) {
          const a = bd.pts[dIx - 2], b2 = bd.pts[dIx - 1], legYaw = Math.atan2(b2.x - a.x, b2.z - a.z)
          if (squareTo(s.yaw, legYaw)) bd.turnAt = undefined
          else { bedSpeed = 0; onWay(legYaw, 8) }
        }
        // (item 1204: the fish taken off his table first, turned to it; item 1225: on its plate, at his cook table by the fire (his way's first
        // leg), in his hands from his touching it)
        const stowAt = ct ? Math.max(0, bd.len - ct.at) : 0
        const grabbing = bd.phase === 'toCat' && !!ct && ct.grab < CAT_GRAB_S
        const stowing = bd.phase === 'back' && !!ct && (ct.has || (ct.stow > 0 && ct.stow < STOW_S))
        if (grabbing && ct && bd.d >= ct.at - 1e-6) {
          bedSpeed = 0; turnOn(ct.tableYaw)
          if (ct.grab > 0 || squareTo(s.yaw, ct.tableYaw)) ct.grab += dt
          if (!ct.has && ct.grab >= GRAB_AT * CAT_GRAB_S) { ct.has = true; PLATE_REST.on = false; PLATE_REST.full = false }
        }
        // (item 1225: home with the plate: put down on his cook table where it came from first, turned to it; then on to his place)
        if (stowing && ct && bd.d >= stowAt - 1e-6) {
          bedSpeed = 0; turnOn(ct.tableYaw)
          if (ct.stow > 0 || squareTo(s.yaw, ct.tableYaw)) ct.stow += dt
          if (ct.has && ct.stow >= (1 - GRAB_AT) * STOW_S) {
            ct.has = false; PLATE_REST.on = true; PLATE_REST.at.copy(ct.table); PLATE_REST.q.copy(PLATE_HELD.q)
            // (item 1995: called back before he'd given it it: its fish on it still, to go out again with, once he's free to, if it's there yet)
            PLATE_REST.full = ct.order === FEED_ORDER && CAT_FEED.eaten < 0.02
            if (PLATE_REST.full && CAT_FEED.call) { CAT_MEAL.step = 'ready'; CAT_MEAL.forS = 0; CAT_FEED.coming = true }
          }
        }
        // (item 1493: through the first gate and along the till counter, kept to the line through it (keptThrough), as is each point on his
        // way he's turned to)
        const was = keptThrough(alongPts(bd.pts, bd.d, new THREE.Vector3()), m.parent)
        // (item 1476: set off home from where he was put, facing well off his way: turned to it first where his hands sweep clear, the short
        // way round or the other; neither, backed along it, facing as he was, to where they would)
        const ab = bd.phase === 'back' && bd.about?.pts === bd.pts ? bd.about : null
        let aboutYaw: number | null = null
        if (ab && m.parent) {
          const ah = keptThrough(alongPts(bd.pts, Math.min(bd.len, bd.d + ABOUT_LOOK / wsc), ABOUT_P), m.parent)
          const legYaw = Math.atan2(ah.x - was.x, ah.z - was.z), off = Math.atan2(Math.sin(legYaw - s.yaw), Math.cos(legYaw - s.yaw))
          if (ab.side === 2) {
            ABOUT_AT.par = m.parent; ABOUT_AT.wsc = wsc
            const side = Math.abs(off) < ABOUT_FROM ? 0 : turnRoom(aboutTaken, s.x, s.z, s.yaw, legYaw, ABOUT_REACH / wsc, ABOUT_SPREAD, ABOUT_HALF / wsc)
            if (Math.abs(off) < ABOUT_FROM) bd.about = undefined
            else if (side) ab.side = side
            else if (bd.d * wsc >= ABOUT_BACK_MOST || bd.d >= bd.len - 1e-6) ab.side = off >= 0 ? 1 : -1
            else bedSpeed *= ABOUT_BACK
          }
          if (ab.side === 1 || ab.side === -1) {
            bedSpeed = 0
            if (squareTo(s.yaw, legYaw)) bd.about = undefined
            else {
              // (that way round: what's left of it, on toward a point no more than 2.5 rad on, so the short way to it is that way)
              const rem = (((ab.side * (legYaw - s.yaw)) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)
              aboutYaw = rem > 2.5 ? s.yaw + ab.side * 2.5 : legYaw
            }
          }
        }
        // (item 1456: through his own eyes, turned round to his way where it starts, slower than in any other view (below): on along it no faster
        // than as far round as he's still turned from it lets him (all but a pace of it turned right round): at his own pace he'd have walked on
        // backwards meanwhile, 26 cm, the view drawn back off his way. The plate in his hands, as far round as he's still turned from its point
        // on ahead (as below). Not turning in to his cook table (the last of his way to it, his way on along it, not where he turns to), nor his
        // futon in his arms)
        const tabled = !!ct && ((stowing && stowAt - bd.d < TURN_NEAR) || (grabbing && ct.at - bd.d < TURN_NEAR))
        const plated = !!ct?.has && (bd.phase === 'toCat' || bd.phase === 'back')
        // (item 1476: nor as he turns about where he stands or backs along his way to where he can (above): his pace there's its own)
        if (ownView && bedSpeed > 0 && !tabled && !(futonOn && bd.turnAt !== undefined) && !ab) {
          const ah = keptThrough(plated ? reachAlong(bd.pts, bd.d, bd.phase === 'back' ? stowAt : bd.len, was, CARRY_F / wsc, OWN_AT) : alongPts(bd.pts, Math.min(bd.len, bd.d + OWN_EYES.lead), OWN_AT), m.parent)
          if (Math.hypot(ah.x - was.x, ah.z - was.z) > 1e-4) bedSpeed *= ownPace(Math.atan2(ah.x - was.x, ah.z - was.z) - s.yaw)
        }
        // (item 659 d: slowed or waiting for those walking near him, as they come by)
        GIVE_ROOM.plate = !!ct?.has
        if (m.parent) bedSpeed *= giveWayNow(m, m.parent, bd, bedSpeed, T, dt, giving.current)
        // (item 1733, the owner's 「老闆端魚出去餵食貓咪時開門，一手開門的細節要做到，畫面要合理。」: the shop's way in on his way out to the cat
        // and in again, slid open by his free hand, the plate in his other; side on through it; shut behind him (staff/frontDoorHand))
        let gateNow: GateNow | null = null
        if (ct && (bd.phase === 'toCat' || bd.phase === 'back') && m.parent) {
          ct.gate = frontGateOf(ct.gate, bd.pts, bd.len, m.parent, wsc) ?? ct.gate
          const g = ct.gate
          if (g && g.pts === bd.pts && !g.none) {
            // (his right hand's side of him, as it rests: not where it is this frame (out across him to the door's pull, it flips sides)
            const rs = Math.sign(REST.R.x) || 1
            gateNow = frontGateStep(g, m, m.parent, bd.d, dt, s.x, s.z, s.yaw, rs, ct.has)
            if (gateNow.stop) bedSpeed = 0
          }
        }
        const gateAside = gateNow?.aside ?? 0
        // (item 1493: his turn at the first gate, as the staff take theirs (game/staff/gateTurn, item 1459): while someone else is going through
        // it (the other way, or just ahead of him the same way) he's stood FIRST_GATE.hold short of its line till they're by, out of the swing
        // of its leaf they push open toward him (12-13: he'd stopped 1.35 in to give way to one coming in, and it swung 5 cm into his legs);
        // and they wait for him as he comes up to it; item 1687: a body behind any of them waiting for it before him on his side (ownerHands' waitLag),
        // not FIRST_GATE.hold short of its line whoever's there: 12-13, 0.19 behind the server waiting there, their heads 0.69 into each other)
        let turnHold = Infinity
        if (m.parent && firstLineIn(m.parent, wsc) && crossingAhead(bd.pts, null, FIRST_LINE, bd.d, wsc, TURN_CROSS)) {
          turned = true
          const to = TURN_CROSS.to - waitLag(TURN_CROSS.side, TURN_CROSS.to)
          if (!gateGo(GATE_TURNS[0], BOSS_TURN_ID, to, TURN_CROSS.side, performance.now() / 1000, dt, BOSS_TURN)) {
            if (bedSpeed > 0) bedSpeed *= turnPace(to)
            turnHold = bd.d + (to - FIRST_GATE.hold) / wsc
          }
        }
        // (item 2026: the second swings out only: in by it from the floor he stands off its swing, draws it open by hand, a step up to it for that and back again along with it; out by it he eases off for it)
        let atLeaf: AtGate | null = null
        if (m.parent && secondLineIn(m.parent, wsc) && crossingAhead(bd.pts, null, SECOND_LINE, bd.d, wsc, TURN_CROSS)) {
          const at = atGate(1, m, TURN_CROSS.to / GRILL_SCALE, TURN_CROSS.side, wdt, TURN_CROSS.side < 0 ? byLine(s, s.yaw, SECOND_LINE[0], GRILL_SCALE / wsc) : undefined)
          if (at.hold) { turnHold = Math.min(turnHold, bd.d); atLeaf = at } else if (bedSpeed > 0) bedSpeed *= 1 - at.ease
        }
        const d0 = bd.d
        // (item 1476: under 0, backing along it to let one by, nowhere to step aside to)
        bd.d = Math.max(0, Math.min(bd.len, bd.d + bedSpeed * wdt))
        if (d0 <= turnHold) bd.d = Math.min(bd.d, turnHold)
        // (item 1225: not past his cook table before he's done there)
        if (grabbing && ct) bd.d = Math.min(bd.d, ct.at)
        // (item 1476: and turned to it at his place before he steps over to it)
        if (grabbing && ct && d0 < 1e-6 && !squareTo(s.yaw, ct.tableYaw, TURN_FIRST)) bd.d = d0
        if (stowing && ct) bd.d = Math.min(bd.d, stowAt)
        if (futonOn && bd.turnAt !== undefined) bd.d = Math.min(bd.d, bd.turnAt)
        // (item 1733: not on past where he stops before the door, nor past where he turns back to shut it, till he's done there)
        if (gateNow && d0 <= gateNow.dMax + 1e-6) bd.d = Math.min(bd.d, gateNow.dMax)
        // (item 2026: nor past where he stops before the stair's door, his futon's front end short of it, nor where he turns back to it, till he's done there)
        if (atDoor) bd.d = Math.min(bd.d, Math.max(d0, d0 + atDoor.hold / doorPer))
        const p = keptThrough(alongPts(bd.pts, bd.d, new THREE.Vector3()), m.parent)
        const off = gateOff.current, offX = off.x, offZ = off.z
        if (atLeaf) {
          standsAt(off, p, SECOND_LINE[0], GRILL_SCALE / wsc, atLeaf)
          bedSpeed = Math.hypot(off.x - offX, off.z - offZ) / Math.max(dt, 1e-4)
        } else backOnWay(off, p, GRILL_SCALE / wsc, wdt)
        // (item 1366: on the stair behind the staff's door: as high as he stands there, a hop a tread (his round foot on each), his waddle's
        // steps as far as he goes along, not up)
        if (dr?.stair && m.parent) {
          const door = staffDoorOf(m)
          if (door) {
            const loaded = futonOn && dr.stair === 'up'
            if (loaded) stairGait = STAIR_GAIT.load
            onStair(door, m.parent, p, ON_STAIR, stairGait); stairBack = ON_STAIR.back
            if (stairBack > 0) { p.y = ON_STAIR.y; was.y = p.y }
            // (item 2026: up it or down it with all of him, a tread at a time; not leant back with his futon)
            stairSaid = loaded ? null : stairActs(HIS_TREADS, stairBack, dr.stair === 'up', stairGait)
            // (his futon in his arms up it: leant back, it tipped up, as the stair rises under it)
            if (loaded) stairCarry = carryTiltAt(door, stairBack, HELD.near, HELD_LONG)
          }
        }
        s.stride += p.distanceTo(was)
        // (item 1404: none of him in the wooden step at his place, going out over its edge or coming home up it)
        // (item 1457: on the floor's level, the customers' or the kitchen's dais, as high as his round bottom lets him be there with none of it in
        // the dais's edge (daisGround): his way's height it was, straight from a point on the one to the next on the other, and his front went
        // into the edge as he came up to it, his back as he stepped down off it, 2 to 4.7 cm, as far out as a little over his foot's width)
        const fw = BOSS_BED.frame && m.parent && !(stairBack > 0) ? (daisIn(BOSS_BED.frame, m.parent), floorWay(bd.pts, bd.d)) : -1
        if (fw >= 0) { DAIS_ON.on = true; DAIS_ON.up = fw; DAIS_ON.keys = false }
        // (item 2026: stood to it for its pull, and along with it as he draws it)
        const stood = atDoor && m.parent ? doorPlace(atDoor, m.parent, DOOR_AT.copy(p)) : p
        if (atDoor) s.stride += atDoor.slid / wsc
        s.x = stood.x; s.z = stood.z; s.y = Math.max(fw >= 0 ? daisGround(p.x, p.z, 1, fw) : p.y, onHisStep(aisle, p.x, p.z, wsc))
        // (and stepped off his way for one coming at him, his feet going with it)
        const sidled = m.parent ? stepAsideNow(m.parent, p, giving.current, s, dt) : 0
        if (sidled > 0) { s.stride += sidled; bedSpeed = Math.max(bedSpeed, sidled / Math.max(dt, 1e-4)) }
        // (item 1225: home with the plate, turned to his cook table for the last of his way to it, the plate before him over it; and so going to
        // it for the plate, his hands at his sides clear of all by it)
        // (item 1476: turning to his way where he stands, that way round; or backing along it, facing as he was)
        if (ab && (aboutYaw !== null || bd.about === ab)) { if (aboutYaw !== null) turnOn(aboutYaw) }
        // (item 1456: through his own eyes, in the frame he comes up to it too: turned on as he was, not stopped dead for a frame and up to speed
        // again from still, at his table)
        else if (stowing && ct && stowAt - bd.d < TURN_NEAR) { if (bd.d < stowAt - 1e-6 || (ownView && d0 < stowAt - 1e-6)) turnOn(ct.tableYaw) }
        // (item 1476: and to it for the plate from his place on, wherever on his way it is: turned to it there before he steps over to it)
        else if (grabbing && ct) { if (bd.d < ct.at - 1e-6 || (ownView && d0 < ct.at - 1e-6)) turnOn(ct.tableYaw) }
        // (item 1225: the plate in his hands, turned to the point on his way on ahead of him as far from him as the plate's out before him
        // (CARRY_F, the world's): the plate's middle over his way, which is kept clear for his body, wider than the plate. Not each little
        // leg's own way: round the kitchen's waste bin his way zigzags, and turned each leg's way the plate before him swung into the serve
        // counter; nor the point as far on along his way: where it zigzags that's nearer him than the plate, and the plate went on past it
        // off his way, its far rim 7 cm into the serve counter's corner)
        else if (ct?.has && (bd.phase === 'toCat' || bd.phase === 'back')) {
          const r = CARRY_F / (m.parent ? m.parent.getWorldScale(CAT_WS).x || 1 : 1)
          const ahead = keptThrough(reachAlong(bd.pts, bd.d, bd.phase === 'back' ? stowAt : bd.len, p, r, CAT_AHEAD), m.parent)
          if (Math.hypot(ahead.x - p.x, ahead.z - p.z) > 1e-3) turnOn(Math.atan2(ahead.x - p.x, ahead.z - p.z) + gateAside)
        }
        // (item 1364: his futon in his arms, so too: turned to the point on his way as far on as the stack's middle is out before him, the stack
        // over his way as it bends, as far as where he turns in to the doorway)
        else if (futonOn && bd.turnAt !== undefined) {
          const ahead = keptThrough(reachAlong(bd.pts, bd.d, bd.turnAt, p, (HELD.near + FUTON.L / 6 * GRILL_SCALE) / wsc, CAT_AHEAD), m.parent)
          if (Math.hypot(ahead.x - p.x, ahead.z - p.z) > 1e-3) onWay(Math.atan2(ahead.x - p.x, ahead.z - p.z), 8)
        }
        // (item 2026: at the second gate, drawing it open: square to it)
        else if (atLeaf) turnOn(facesGate(SECOND_LINE[0]))
        // (item 1456: through his own eyes, turned no faster than he's got up to (game/staff/setOff's OWN_EYES: from still to 3.5 a second over a
        // quarter of one), not at 6 from the first frame of it: the view, his eyes out before him, swung 7 cm round a frame with him. And turned
        // to his way a little on ahead of him (OWN_EYES.lead), not where this frame's step took him: into a bend as he comes to it, as one looks
        // where he goes; turned round it only after it, at that pace, he went by the plate rack (the bath's way, the shrine's) turned from his
        // way still, his head 1-2 cm further into its top than he used to)
        // (item 1476: not as he backs along it to let one by: facing on along it as he was)
        else if (bd.d > d0 && p.distanceTo(was) > 1e-5) {
          const ah = ownView ? keptThrough(alongPts(bd.pts, Math.min(bd.len, bd.d + OWN_EYES.lead), OWN_AT), m.parent) : null
          if (ah && Math.hypot(ah.x - p.x, ah.z - p.z) > 1e-4) turnOn(Math.atan2(ah.x - p.x, ah.z - p.z) + gateAside)
          else turnOn(Math.atan2(p.x - was.x, p.z - was.z) + gateAside)
        }
        // (item 1733: turned to the door's pull at it, as his hand goes out; turned back to it past it to shut it)
        if (gateNow?.face != null) s.yaw = gateNow.face
        const doorFace = atDoor && m.parent ? doorYaw(atDoor, m.parent) : null
        if (doorFace !== null) turnOn(doorFace)
        if (bd.d >= bd.len - 1e-6 && !(atDoor && !doneAtDoor(atDoor))) {
          // (item 1352: up to her with his bath had tonight, in his day's clothes still: into his nightwear on the stair, out of sight, before
          // the room upstairs has him by her (OwnerBeside's figure dressed as he is))
          if (bd.phase === 'up' && !DRESS.yukata && bathedTonight(BATH_NIGHT, OWNER_BATH, minutesNow())) setBossYukata(true)
          // (item 1557: alone, to the room's free futon (still free: else down again and to his own down here))
          if (bd.phase === 'up' && bd.upAlone) {
            const k = upFutonOf(livingUpstairs(LODGERS.size))
            if (k >= 0) { bd.phase = 'upstairs'; bd.t = 0; DORM_FUTONS.k = k; DORM_FUTONS.on = true; DORM_FUTONS.at = performance.now(); BOSS_BODY.bed = lieAwake() ? 'laying' : 'asleep'; BOSS_BODY.since = performance.now() }
            else { bd.upAlone = false; backDown(); TO_BED.now = true }
          } else if (bd.phase === 'up') { bd.phase = 'upstairs'; bd.t = 0; NIGHT_WITH.up = true; NIGHT_WITH.at = performance.now(); BOSS_BODY.bed = 'asleep'; BOSS_BODY.since = performance.now() }
          // (item 1244: through the staff's door, up the stair to his bath: the room upstairs has him from here)
          else if (bd.phase === 'bathUp') { bd.phase = 'bathing'; bd.t = 0; BOSS_BATH.up = true; BOSS_BATH.upMin = minutesNow() }
          // (item 1639: through the staff's door, up the stair behind it to the safe: the room upstairs has him from here)
          else if (bd.phase === 'safeUp') { bd.phase = 'safing'; bd.t = 0; SAFE_TRIP.on = true; SAFE_TRIP.t = 0; SAFE_TRIP.put = false; SAFE_TRIP.back = 0; SAFE_TRIP.at = performance.now() }
          // (item 1960: up with those living in: the room upstairs has him from here)
          else if (bd.phase === 'visitUp') { bd.phase = 'visiting'; bd.t = 0; Object.assign(HOME_VISIT, { on: true, t: 0, leave: false, left: 0, gone: false }) }
          // (item 1343: through the staff's door, item 1366: up the stair behind it, through the opening at its top and past its wall:
          // changing there, out of sight (not drawn from this frame); down again and out in his clothes, before the door: his tenugui tied fast)
          // (item 1364: his futon in his arms put away there, as he goes out of sight with it)
          else if (bd.phase === 'toDress') { bd.phase = 'dressing'; bd.t = 0; m.visible = false; ff.on = false; ff.fold = 0; ff.cover = 0; ff.unroll = 0; ff.pillow = 0; ff.held = 0; ff.hug = 0 }
          // (item 1352: through the staff's door for the night: behind it, out of sight, into his nightwear)
          else if (bd.phase === 'toUndress') { bd.phase = 'undressing'; bd.t = 0; m.visible = false }
          // (item 1364: out from only putting his futon away, in his clothes all along: on at once, nothing to tie)
          else if (bd.phase === 'fromDress' && bd.stow) { bd.stow = false; bd.nightwear = false; bd.rush = false; offUp() }
          else if (bd.phase === 'fromDress') { bd.phase = 'tie'; bd.t = 0 }
          else if (bd.phase === 'go' && startPray()) { /* (item 1201: to the shrine first) */ }
          else if (bd.phase === 'go' || bd.phase === 'fromPray') {
            bd.phase = 'lay'; bd.t = 0; bd.bow = 0; bd.goPts = undefined; BOSS_BODY.bed = 'laying'; BOSS_BODY.since = performance.now(); ff.on = true
            // (item 1475: from its head)
            ff.head = true; ff.turned = 0; bd.onIt = false; bd.unlay = false; bd.pillowAt = undefined; bd.riseFrom = undefined; bd.bowFrom = undefined
          }
          else if (bd.phase === 'toPray') { bd.phase = 'pray'; bd.t = 0; bd.claps = 0; bd.prayHold = undefined }
          // (item 1213: at the cashier's place behind the chair: up onto it)
          else if (bd.phase === 'toTill' && tr) { bd.phase = 'till'; bd.t = 0; tr.stage = 'sit'; tr.t = 0; tr.yaw0 = s.yaw }
          // (item 1204: by the cat: down by it)
          else if (bd.phase === 'toCat' && ct) { bd.phase = 'cat'; bd.t = 0; ct.t = 0 }
          // (item 1225: home with the plate, putting it down on his table: his table's at his way's end only if his place is at it)
          else if (bd.phase === 'back' && ct && (ct.has || (ct.stow > 0 && ct.stow < STOW_S))) { /* (the stow, above) */ }
          else {
            bd.phase = 'off'; bd.home = false; bd.morning = false; BOSS_BODY.bed = 'off'; s.x = 0; s.z = 0; s.y = aisle?.step?.h ?? 0; s.phase = 0; s.t = 0
            // (item 1422: at his place up on its wooden step: down on the floor, in it, he was for a frame)
            // (item 1213: home from the till: off to his futon now if he's worn out, as he'd have been as the shop shut)
            // (item 1639: with the night's money in his bag, on up to the safe first)
            // (item 1741: not with any of those living in awake up there: the bag kept on him meanwhile, at his round)
            if (tr) {
              tillTrip.current = null
              // (item 1836: the hood over his fire off first, if he's not switched it off yet; then up with it from his place (above))
              const next = tr.minded ? 'none' : safeNext(bagToSafe(TILL_CASH.box), safeGo(safeWatch(open), getClock().minute), hoodWaits)
              if (next === 'up' && startSafe()) { /* (up to the safe) */ }
              else if (next === 'up' || next === 'later') setSay({ text: pick3('樓上還有人醒著，錢先帶在身上，晚點再收。', '上はまだ起きてるな。金は持っておいて後で仕舞おう。', "They're still up upstairs. I'll keep the money on me and put it away later."), key: Date.now() })
              else if (!tr.minded && next === 'none' && sleepsDown(BOSS_BODY.fatigue)) TO_BED.now = true
            }
            // (item 1741: down again with it, one come in on him at it: later, then)
            else if (bd.safeBack) {
              bd.safeBack = false
              if (bagToSafe(TILL_CASH.box)) setSay({ text: pick3('有人上來了，錢晚點再收進去。', '誰か来たな。金は後で仕舞おう。', "Someone came up. The money can wait."), key: Date.now() })
              else if (sleepsDown(BOSS_BODY.fatigue)) TO_BED.now = true
            }
            // (item 1204: in from the cat)
            if (ct) { catTrip.current = null; CAT_FEED.coming = false }
          }
          bedSpeed = 0
        }
      } else if (bd.phase === 'till' && tr) {
        // (item 1213: up onto the cashier's chair from their place behind it, turned to the counter; the bag out of his breast and laid by the
        // drawer as it comes out for him; a compartment at a time (game/staff/tillCount: notes taken hold of, lifted, counted, into the bag;
        // coins scooped into it; what's short of the float out of the bag into it), its money moving as his hand takes it; the drawer pushed
        // home and the bag back in his breast, the night's money said; down off the chair and home the way he came. Called away meanwhile (the
        // shop opening, the player at his fire): on with what's in his hand, then the same)
        tr.t += TILL_DUE.hold ? 0 : dt
        const called = BOSS_BED.wanted || BOSS_BED.callAt > tr.since
        if (tr.stage === 'pull' || tr.stage === 'push') {
          // (item 1546; item 1413: the low stool, in under the counter's top with nobody on it, pulled out by him stood beside it before he gets up onto it, and
          // pushed back in once he's down off it, his hands on its seat's edge (`atCounter`, below), turned to the counter as he'll sit; out already (left so),
          // straight on)
          const out = tr.stage === 'pull', S = TILL_STOOL_OUT, bt = tr.t / STOOL_SLOW
          if (tr.t <= dt) tr.fromK = S.k
          const k = stoolPullK(bt), from = tr.fromK ?? S.k
          S.k = out ? from + (1 - from) * k : from * (1 - k)
          S.at = performance.now()
          s.x = tr.stand.x; s.z = tr.stand.z; s.y = tr.stand.y
          // (turned to where he takes hold of it over the first of it, from how he stood)
          const to = m.parent && gripHands() ? m.parent.worldToLocal(GRIP_FACE.copy(GRIP_AT)) : null, aim = to ? Math.atan2(to.x - s.x, to.z - s.z) : tr.yaw
          s.yaw = tr.yaw0 + Math.atan2(Math.sin(aim - tr.yaw0), Math.cos(aim - tr.yaw0)) * easeIO(Math.min(1, bt / STOOL_TUCK.reach))
          if (bt >= STOOL_PULL_S || (out ? from >= 1 : from <= 0)) {
            S.k = out ? 1 : 0
            if (out) { tr.stage = 'sit'; tr.t = 0; tr.yaw0 = s.yaw; tr.lastK = 0 } else tillHome(m.parent, s.x, s.y, s.z, bd)
          }
        } else if (tr.stage === 'sit' || tr.stage === 'rise') {
          // (item 1546, the owner's 「老闆上椅子的時候有點怪」: from beside it on its left, as the stool is; a squash and stretch as he steps up off the floor and lands on
          // it, pushes off it and lands on his feet (BOSS_FACE.at: his jelly))
          const side = tr.minded === 'stool', k = Math.min(1, tr.t / (side ? TILL_SIT_S : TILL_CHAIR_S)), dir = tr.stage === 'sit' ? k : 1 - k, e = easeIO(dir)
          if (chairHop(tr.lastK ?? (tr.stage === 'sit' ? 0 : 1), dir)) BOSS_FACE.at = performance.now()
          tr.lastK = dir
          if (side) {
            // (item 1409: the stool's got off by its side: over first, then down, not through its edge)
            const over = sideOver(dir), up = sideUp(dir)
            s.x = tr.stand.x + (tr.seat.x - tr.stand.x) * over; s.z = tr.stand.z + (tr.seat.z - tr.stand.z) * over
            s.y = tr.stand.y + (tr.seat.y - tr.stand.y) * up + Math.sin(e * Math.PI) * TILL_HOP
            // (item 1546: turned round to it as he gets on, as he sat getting down)
            s.yaw = tr.stage === 'sit' ? tr.yaw0 + Math.atan2(Math.sin(tr.yaw - tr.yaw0), Math.cos(tr.yaw - tr.yaw0)) * e : tr.yaw
          } else {
            // (item 1859, the owner's 「我希望他能夠拉開椅子然後在坐上椅子」: a hand to its back, it pulled out from under the counter and round to him, up by its rail
            // onto its seat, and drawn in with him on it (counterCrew's chairBody); down off it, it's pushed back in, and he turns the way out)
            const c = chairBody(dir, tr.stand, tr.seat, tr.yaw, tr.stage === 'sit' ? tr.yaw0 : chairOffYaw(tr.yaw), TILL_ON)
            s.x = c.x; s.y = c.y; s.z = c.z; s.yaw = c.yaw
            holdChair(c.chair)
          }
          if (k >= 1 && tr.stage === 'sit' && tr.minded) {
            // (item 1546: put at the till by the player, up on its seat now: sat there a while from now, as let down onto it before (`sit`, below))
            s.x = tr.seat.x; s.z = tr.seat.z; s.y = s.ground = tr.seat.y; s.vy = 0; s.yaw = tr.yaw
            sit.current = { k: -1, x: tr.seat.x, z: tr.seat.z, y: tr.seat.y, yaw: tr.yaw, till: tr.minded === 'stool' ? 'helper' : 'cashier' }
            if (away.current?.till) away.current.since = performance.now()
            tillTrip.current = null
            bd.phase = 'off'; bd.t = 0
          } else if (k >= 1 && tr.stage === 'sit') { tr.stage = called ? 'rise' : 'pre'; tr.t = 0; tr.steps = tillSteps(TILL_CASH.drawer); tr.at = 0; tr.moved = false }
          else if (k >= 1 && side) { tr.stage = 'push'; tr.t = 0; tr.yaw0 = s.yaw }
          // (down: home the way the cashier comes (tillHome))
          else if (k >= 1) tillHome(m.parent, s.x, s.y, s.z, bd)
        } else {
          s.x = tr.seat.x; s.z = tr.seat.z; s.y = tr.seat.y; s.yaw = tr.yaw
          // (item 1899, the owner's 「老闆坐上椅子時會爆模型」: his chair where he drew it in, all the while he's at the drawer: with nobody's hand on it and
          // no cashier in it, it went back in under the counter by itself 0.3 s after he sat down, 13 cm, its back into his)
          holdChair(2)
          if (tr.stage === 'pre') {
            // (the drawer out for him (guestbar/register: TILL_COUNT.on), to the first compartment)
            tr.drawer = true
            TILL_COUNT.k = tr.steps[0]?.k ?? 0
            if (tr.t >= TILL_BEAT.bagOut) {
              // (no till drawn (the register gone from the room: it's said nothing of where its money is): nothing to take up)
              tr.stage = tr.steps.length && !called && performance.now() - TILL_COUNT.seen < 1000 ? 'step' : 'post'
              tr.t = 0; tr.at = 0; tr.moved = false; tr.flicks = 0
            }
          // (item 1978: another currency picked while he's at it: the drawer's that one's money now, gone through afresh)
          } else if (tr.stage === 'step' && tr.steps[tr.at].cur !== TILL_CASH.drawer.cur) {
            tr.steps = tillSteps(TILL_CASH.drawer)
            if (!tr.steps.length) tr.stage = 'post'
            tr.t = 0; tr.at = 0; tr.moved = false; tr.flicks = 0
          } else if (tr.stage === 'step') {
            const st = tr.steps[tr.at]
            TILL_COUNT.k = st.k
            // (the money moves as his hand takes hold of it (game/staff/tillCount's moneyAt): the compartment to its float, what came out of it
            // into the shop's cash (what went in, out of it: App's TILL_CASH.onSettle), the till's figure on the screen with it)
            if (!tr.moved && tr.t >= moneyAt(st)) {
              tr.moved = true
              const { drawer, amount } = settleKind(TILL_CASH.drawer, st.k)
              TILL_CASH.drawer = drawer
              // (item 1639: and into his bag, for the safe upstairs (game/money/safeBox: where it is, nothing booked by it))
              if (amount) { tr.took += amount; TILL_CASH.box = intoBag(TILL_CASH.box, amount); TILL_CASH.onSettle?.(amount) }
            }
            // (counting the notes: a soft snap of paper at each flick of his thumb)
            const sb = stepAt(st, tr.t)
            if (sb.beat === 'count') {
              const fl = Math.min(countFlicks(st.n), Math.floor(sb.k * countFlicks(st.n)) + 1)
              if (fl > tr.flicks) { tr.flicks = fl; noteFlick() }
            }
            if (tr.t >= stepLen(st)) {
              tr.at++; tr.t = 0; tr.moved = false; tr.flicks = 0
              if (tr.at >= tr.steps.length || called || performance.now() - TILL_COUNT.seen > 1000) tr.stage = 'post'
            }
          } else {
            // (done: what he's taken said over his head and in the shop's log (App's TILL_CASH.onSettle) as he pushes the drawer home)
            if (!tr.said) {
              tr.said = true; tr.saidAt = performance.now()
              if (tr.at > 0 || tr.took) {
                TILL_CASH.onSettle?.(0, tr.took)
                // (item 1639, the owner's 「下班後老闆會把錢都收走不會留...都會把錢拿到2樓保險箱」: the night's money's for the safe upstairs (rooms/
                // DormRoom's), and the stand's two drawers put back as they started (bar's restockSpare: the fixed float))
                restockSpare()
                const n = Math.abs(tr.took).toLocaleString()
                setSay({ text: tr.took > 0 ? pick3(`今天收了 ${money(n)}，拿上樓收進保險箱。`, `今日は ${money(n)}、二階の金庫にしまっておく。`, `${money(n)} tonight. Up to the safe with it.`)
                  : pick3('找零補好了，明天也能開。', '釣り銭を補充した、明日も開けられる。', "Change topped up. Ready for tomorrow."), key: Date.now() })
                if (tr.took > 0) setJoy((v) => v + 1)
              }
              if (tillSettled(TILL_CASH.drawer)) TILL_DUE.on = false
            }
            if (tr.t >= TILL_BEAT.shut * 0.5) tr.drawer = false
            if (tr.t >= TILL_BEAT.shut + TILL_BEAT.bagIn) { tr.stage = 'rise'; tr.t = 0 }
          }
        }
      } else if (bd.phase === 'cat' && ct) {
        // (item 1204: crouched by the cat where his way ended, turned to it (game/world/catFeed's beats): the fish put down before it, its head
        // stroked as it eats, a word to it, watched a moment; up and back in the way he came. Called away meanwhile (the shop opening, the
        // player at his fire): the fish down first, then up and in; the cat gone before it's down, up and in with it)
        // (item 1225: the fish on its plate, put down before it; watched till it's eaten it all, the plate taken up and taken in. Called away
        // after it's down, up and in without it (left there for him to fetch once he's free); the cat gone before it's down, up and in with
        // it; gone off before it's eaten it all, the plate taken up with what's left on it. Out only for the plate: down, up with it, in)
        const order = ct.order, feeding = order === FEED_ORDER, rise = beatAt('rise', order), take = beatAt('take', order)
        if (feeding && ct.t >= beatAt('watch') && ct.t <= take) ct.held += dt
        const called = BOSS_BED.wanted || BOSS_BED.callAt > ct.since
        ct.t = feedOn(ct.t, dt, CAT_FEED.eaten >= 1 || !CAT_FEED.call || ct.held >= WATCH_MOST, order, CAT_FEED.roll, called)
        const at = feedBeat(ct.t, order), hand = at.beat === 'rub' ? rubHand(at.k) : null
        CAT_FEED.rubbing = !!hand?.on && CAT_FEED.roll === 'belly'
        // (item 1367: it's rolled over for him once it's eaten, its belly up: he rubs it (and once he has, it gets up: CAT_FEED.rubbed))
        if (feeding && at.beat === 'rub' && CAT_FEED.roll === 'belly') ct.rubbed = true
        if (ct.rubbed && ct.t >= beatAt('rub', order) + RUB.reach + RUB.rub) CAT_FEED.rubbed = true
        s.x = ct.stand.x; s.z = ct.stand.z; s.y = ct.stand.y
        // (item 1851: up to it as he reaches out to its belly, and back)
        // (item 1893: and a little nearer as it eats, once it's stepping up to the plate, till he's stroked it; the shoulder of that hand leading)
        const nearer = hand ? rubNear(hand.out) : 0
        ct.near = THREE.MathUtils.clamp((ct.near ?? 0) + (feeding && !called && (at.beat === 'pet' || (at.beat === 'wait' && at.k > 0.4)) ? dt : -dt) / PET_IN, 0, 1)
        const come = easeIO(ct.near), by = Math.max(nearer * RUB_NEAR, come * PET_NEAR)
        if (by > 0 && m.parent) {
          const to = m.parent.worldToLocal(CAT_B.copy(CAT_FEED.at)), w = by / Math.max(RUB_NEAR, CAT_FEED.at.distanceTo(CAT_FEED.stand))
          s.x += (to.x - s.x) * w; s.z += (to.z - s.z) * w
        }
        toward(ct.yaw + catLead() * PET_TURN * Math.max(nearer, come), 6)
        if (feeding) {
          if (!CAT_FEED.call && !fishDown(ct.t) && ct.t < rise) ct.t = rise
          if (!CAT_FEED.call && fishDown(ct.t) && ct.t < take) ct.t = take
          if (called && fishDown(ct.t) && ct.t < take) ct.t = rise
          if (ct.has && fishDown(ct.t) && ct.t < take) { ct.has = false; CAT_FEED.down = true }
        } else if (called && !plateUp(ct.t, order) && ct.t < rise) ct.t = rise
        if (!ct.has && CAT_FEED.down && feedBeat(ct.t, order).beat === 'take' && plateUp(ct.t, order)) { ct.has = true; CAT_FEED.down = false }
        // (items 1226, 1306, the owner's 「老闆也沒講甚麼話，不夠生動」「老闆會說貓咪好可愛之類的話，然後冒愛心」: a word to it at each of his
        // beats (catFeed's feedTalkDue): the plate put down; a fond one as he strokes it, his hearts up (and its: CAT_FEED.petAt); as he watches
        // it eat; as he gets up to go. It was one word, as he stroked it. Called in, no more)
        if (called) ct.talk = FEED_TALK.length
        const due = feedTalkDue(ct.t, ct.talk, CAT_FEED.eaten, order, ct.rubbed)
        if (due) {
          ct.talk = due.said
          setSay({ text: catTalkText(due.kind, Math.random(), lang), key: Date.now() })
          // (item 1367: and as he rubs its belly (「哈哈，這隻貓也太可愛了。」), his hearts up and its)
          if (due.kind === 'pet' || due.kind === 'rub') { setLove((v) => v + 1); CAT_FEED.petAt = performance.now() }
        }
        if (ct.t >= feedLen(order)) {
          bd.phase = 'back'; bd.home = true; bd.pts = bd.pts.slice().reverse(); bd.d = 0; BOSS_BED.wayW = BOSS_BED.wayW.slice().reverse()
          CAT_FEED.coming = false; CAT_FEED.rubbing = false
        }
      } else if (bd.phase === 'pray') {
        // (item 1201: before the shrine, turned to it: two deep bows, two claps, his palms together as he prays (item 1295), one more bow (prayBeat); a
        // word of thanks under his breath after the claps; then back to his futon's foot the way he came)
        bd.t += dt
        toward(bd.prayYaw ?? s.yaw, 6)
        while ((bd.claps ?? 0) < CLAPS.length && bd.t >= CLAPS[bd.claps ?? 0]) {
          clapSound(m.getWorldPosition(new THREE.Vector3()))
          bd.claps = (bd.claps ?? 0) + 1
          // (item 1243: of a morning, a good day's trade asked for; item 1359, the owner's 「…神明是帶來豐收的惠比壽七福神。」: to Ebisu by name,
          // one of several, not the one said last time; of a night thanks for the day, or after a day with no one in (or no shop open: open
          // within the last 12 hours) the next one asked for. His palms together till it's all said, at his pace (prayHoldFor))
          if (bd.claps === CLAPS.length) {
            // (item 1614: a night with customers in that came out at a loss (its closing sheet's), not thanked for a good day's trade)
            const tw = talkWas.current, kind = prayerKind(!!bd.morning, ckNow.day * DAY_M + ckNow.minute - tw.lastOpen < 12 * 60, tw.firstIn,
              nightLost(BOOK_DAYS.days, businessDay(ckNow.day, ckNow.minute)))
            const i = prayerPick(PRAYERS[kind].length, Math.random(), PRAYED[kind]), text = lineIn(PRAYERS[kind][i], lang)
            PRAYED[kind] = i
            bd.prayHold = prayHoldFor(typedMs(text, crewPace('owner')))
            setSay({ text, key: Date.now() })
          }
        }
        if (!prayCalledOff() && bd.t >= praySFor(bd.prayHold ?? PRAY_HOLD)) {
          if (bd.morning) amHome()
          else { bd.phase = 'fromPray'; bd.pts = bd.pts.slice().reverse(); bd.d = 0 }
        }
      } else if (bd.phase === 'dressing') {
        // (item 1343: behind the staff's door, item 1366: up the stair behind it, past the opening at its top, out of sight; out of his
        // nightwear and into his clothes (morningBeatOf's 'change'), the door slid shut behind him; wanted meanwhile, quicker. Then down the
        // stair the way he went up and out through the door, slid open for him)
        bd.t += dt
        if (BOSS_BED.wanted || BOSS_BED.callAt > BOSS_BODY.since || open) bd.rush = true
        const at = bd.dressAt
        // (item 1364: or there only to put his futon away (stowS), in his clothes already)
        if (bd.t >= behindDoorS(!bd.stow, !!bd.rush) && at) {
          // (item 1366: down the stair from past the opening's wall at its top, the way he went up, and out through the door, turned along it)
          const door = staffDoorOf(m), down = door && m.parent ? stairWayDown(door, m.parent, at.door, STAFF_W / 2) : []
          bd.pts = [...down, at.door.clone(), at.front.clone()]
          bd.len = lengthOf(bd.pts); bd.d = 0; bd.t = 0
          bd.door = down.length ? doorAt(bd.pts, down.length, false) : doorFirst(bd.pts)
          s.x = bd.pts[0].x; s.z = bd.pts[0].z; s.y = bd.pts[0].y; s.yaw = Math.atan2(bd.pts[1].x - bd.pts[0].x, bd.pts[1].z - bd.pts[0].z)
          bd.phase = 'fromDress'
          if (m.parent) BOSS_BED.wayW = bd.pts.map((p) => m.parent!.localToWorld(p.clone()))
        } else if (!at) { bd.nightwear = false; bd.rush = false; bd.stow = false; offUp() }
      } else if (bd.phase === 'undressing') {
        // (item 1352: behind the staff's door (item 1391: up the stair behind it, past the opening at its top), out of his clothes and into his nightwear, his
        // tenugui off, as long as he takes to dress of a morning; then out and down to his futon as from his bath (downToFuton). Wanted
        // meanwhile (the shop opening, the player at his fire): out again the way he went in, in his clothes still, back to his fire)
        bd.t += dt
        const w = bd.bathW
        if (BOSS_BED.wanted || BOSS_BED.callAt > BOSS_BODY.since || open || !w) {
          backDown()
        } else if (bd.t >= changeS(false) && bd.upAlone && upFutonOf(livingUpstairs(LODGERS.size)) >= 0) {
          // (item 1557: changed up the stair behind it: on up to the room's free futon (the room upstairs has him from its head))
          setBossYukata(true)
          bd.phase = 'upstairs'; bd.t = 0
          DORM_FUTONS.k = upFutonOf(livingUpstairs(LODGERS.size)); DORM_FUTONS.on = true; DORM_FUTONS.at = performance.now()
          // (item 1635: and lying awake up there alone or not, as down here: the room upstairs draws it)
          BOSS_BODY.bed = lieAwake() ? 'laying' : 'asleep'; BOSS_BODY.since = performance.now()
          setSay({ text: pick3('換好了，上樓睡覺。', 'よし、着替えた。上で寝るか。', 'There. Up to bed.'), key: Date.now() })
        } else if (bd.t >= changeS(false) && downToFuton(w)) {
          bd.upAlone = false
          setSay({ text: pick3('換好了，睡覺睡覺。', 'よし、着替えた。寝るか。', 'There. Bed.'), key: Date.now() })
        }
      } else if (bd.phase === 'tie') {
        // (item 1343: out before the staff's door in his clothes, turned to the room as he came out: his tenugui's knot pulled tight behind his
        // head, his apron smoothed (tieHands, below); then on (the shrine of a morning, or his fire))
        bd.t += dt
        if (bd.t >= tieS(!!bd.rush)) { bd.nightwear = false; bd.rush = false; offUp() }
      } else if (bd.phase === 'safing') {
        // (item 1639: up at the safe (rooms/DormRoom draws him: game/staff/safeTrip's beats): the bag in as he lets go of it inside (the money's
        // place in the books with it: TILL_CASH.box, the shop's cash the same), down the stair once he's back at its head, and home)
        // (item 1741: one of those living in come in on him before the money's in (awake up there, or on their way up): back over what he'd
        // done, the bag still in his hand, and down again (game/staff/safeTrip's safeTurnBack, safeRewind); the money in, on as ever)
        const st = SAFE_TRIP
        st.t = st.back === 1 ? safeRewind(st.t, dt, st.walk) : st.t + dt; st.at = performance.now()
        if (st.back === 1 && st.t >= safeStartS('back', st.walk)) st.back = 2
        if (!st.put && !st.back && !st.forced && !safeClear(safeWatch(open))) {
          const tb = safeTurnBack(st.t, st.walk)
          if (tb) { st.t = tb.t; st.back = tb.rewind ? 1 : 2 }
        }
        if (!st.put && !st.back && st.t >= safeDropS(st.walk)) { st.put = true; TILL_CASH.box = intoSafe(TILL_CASH.box, SHOP_PURSE.cash()) }
        if (st.t >= safeTripS(st.walk)) {
          if (!st.put && !st.back) { st.put = true; TILL_CASH.box = intoSafe(TILL_CASH.box, SHOP_PURSE.cash()) }
          SAFE_TRIP.on = false
          backDown(); bd.safeBack = true
        } else if (wash && st.put && !BOSS_BED.wanted && st.t >= safeStartS('down', st.walk)) {
          // (item 2015: the washing's hour come by the time he's back at the stair's head: on to it first, he's up there as it is (the clock put on to four with last night's money in his bag still))
          SAFE_TRIP.on = false
          bd.phase = 'visiting'; bd.t = 0; bd.safeBack = true
          Object.assign(HOME_VISIT, { on: true, t: CLIMB_S, leave: false, left: 0, gone: false, errand: wash, late: 0, len: WASH_MOST_S, asked: -1e9, at: performance.now(), last: ckNow.day * 1440 + ckNow.minute, game: false, talk: null })
        }
      } else if (bd.phase === 'visiting') {
        // (item 1960: up with those living in, at something with them (rooms/dorm/OwnerVisit draws him: he's one of the room's people); his time up, or wanted down here (the shop
        // opening, the player at his fire), what he has put by, across and down the stair as the room shows it; not looked at, a moment later)
        const V = HOME_VISIT
        V.t += dt
        const called = BOSS_BED.wanted || BOSS_BED.callAt > V.at
        // (item 2015: at the washing as long as it takes: looked at, the room says when he's done; the last of it in before he's down, called for in the middle of it)
        if (V.errand && called) V.late += dt
        if (V.t > V.len || (V.errand ? (called && (V.errand === 'air' || V.late > WASH_LATE_S)) || (performance.now() - V.seen > 400 && V.t > WASH_S[V.errand]) : called)) V.leave = true
        if (V.leave) V.left += dt
        if (V.gone || (V.leave && V.left > (performance.now() - V.seen < 400 ? VISIT_LEAVE_S : UP_LEAVE_S))) {
          V.on = false
          if (V.errand) washTrip(V.errand, V.t - V.left)
          backDown()
        }
      } else if (bd.phase === 'bathing') {
        // (item 1244: up in the bath (the room upstairs draws him: in, undressed, his soak, his yukata on, out); his turn over, down the stair
        // in his yukata and through the staff's door to his futon (laid by it as every night, the shrine first some nights), or across the
        // room up there to hers (item 637); wanted, down as he is, back to his fire, his turn given up)
        bd.t += dt
        const nowB = minutesNow(), slot = bathOf(BATH_NIGHT, OWNER_BATH, nowB)
        const w = bd.bathW, frame = BOSS_BED.frame
        if (BOSS_BED.wanted || BOSS_BED.callAt > BOSS_BODY.since) {
          BOSS_BATH.up = false; setBossYukata(false)
          if (slot && slot.to > nowB) BATH_NIGHT.slots.delete(OWNER_BATH)
          backDown()
        } else if (!slot || nowB >= slot.to) {
          if (BOSS_BATH.then === 'her') {
            // (with her for the night: the room upstairs walks him across to her futon from the bath's door)
            bd.phase = 'upstairs'; bd.t = 0; bd.upAlone = false; NIGHT_WITH.up = true; NIGHT_WITH.at = performance.now(); BOSS_BODY.bed = 'asleep'; BOSS_BODY.since = performance.now()
          } else if (BOSS_BATH.then === 'up' && upFutonOf(livingUpstairs(LODGERS.size)) >= 0) {
            // (item 1557: the room's free futon: the room upstairs walks him across to it from the bath's door, and lays him down on it)
            bd.phase = 'upstairs'; bd.t = 0; bd.upAlone = true
            DORM_FUTONS.k = upFutonOf(livingUpstairs(LODGERS.size)); DORM_FUTONS.on = true; DORM_FUTONS.at = performance.now()
            BOSS_BODY.bed = lieAwake() ? 'laying' : 'asleep'; BOSS_BODY.since = performance.now()
            setSay({ text: pick3('啊～洗完澡真舒服，上床睡覺。', 'ああ～、いい湯だった。寝るか。', 'Ahh, a good soak. Bed.'), key: Date.now() })
          } else if (w && frame && m.parent) {
            bd.upAlone = false
            BOSS_BATH.up = false
            // (item 1287: from the door's mouth round all that's there to where he stands at its foot (bossBed's `down`), in his yukata)
            downToFuton(w)
            setSay({ text: pick3('啊～洗完澡真舒服。', 'ああ～、いい湯だった。', 'Ahh, that was a good soak.'), key: Date.now() })
          } else { BOSS_BATH.up = false; backDown() }
        }
      } else if (bd.phase === 'upstairs') {
        // (up there with her: rested as if asleep (App's bossRest); down the stair as she wakes, or wanted, and back the way he came)
        // (item 1557: on the room's free futon alone, asleep (App's bossRest): up and down it as he would off his own futon, rested or wanted
        // (wakesUp); or its futon wanted back meanwhile (one more living up there))
        bd.t += dt
        const wantedUp = BOSS_BED.wanted || BOSS_BED.callAt > BOSS_BODY.since
        const leave = () => {
          NIGHT_WITH.up = false
          DORM_FUTONS.on = false; DORM_FUTONS.wake = 0; bd.upAlone = false
          // (item 1244: out of his yukata up there before he's down)
          BOSS_BATH.up = false; setBossYukata(false)
          backDown()
        }
        const futonStays = DORM_FUTONS.on && upFutonOf(livingUpstairs(LODGERS.size)) === DORM_FUTONS.k
        // (item 1635: lying awake up there alone (lieAwake), from when he'd be under its quilt (UP_ABED_S): worked out here whether the room's
        // looked at or not (it's drawn only while it is), the room upstairs drawing it (BOSS_RESTLESS); asleep at last, his Zz from then)
        if (bd.upAlone && BOSS_RESTLESS.now && !(DORM_FUTONS.wake > DORM_FUTONS.at) && bd.t >= UP_ABED_S && restlessTick(dt, TOSS_DEV.off) === 'asleep') {
          BOSS_BODY.bed = 'asleep'; BOSS_BODY.since = performance.now()
        }
        if (bd.upAlone && DORM_FUTONS.wake > DORM_FUTONS.at) {
          // (item 1568, the owner's 「起床瞬間要有合適的動畫」: woken up there, the room upstairs has him wake on its futon (game/staff/bossWake), up
          // off it and back across to its stair (it vanished from under him before, and he was down the stair); down it once he's there, or
          // (the room unseen) as long after as that takes)
          const since = (performance.now() - DORM_FUTONS.wake) / 1000, seen = performance.now() - DORM_FUTONS.seen < 400
          if (DORM_FUTONS.left === DORM_FUTONS.wake || (!seen && since > wakeTotal(DORM_FUTONS.rush) + UP_LEAVE_S) || !futonStays) leave()
        } else if (bd.upAlone ? wakesUp(BOSS_BODY.fatigue, wantedUp) || !futonStays : wantedUp || dormDoing(getClock().minute) !== 'sleep') {
          // (item 1635: lying awake, his eyes open already: at the quick pace)
          if (bd.upAlone && futonStays) { DORM_FUTONS.wake = performance.now(); DORM_FUTONS.rush = wantedUp || !!BOSS_RESTLESS.now; BOSS_BODY.bed = 'rising'; BOSS_BODY.since = performance.now() }
          else leave()
        }
      } else if (bd.phase === 'lay') {
        bd.t += dt
        const beat = layBeat(bd.t)
        // (item 1475, the owner's 「不准穿模」: wanted while he's at it: off its head still, not stepped on, it's rolled up again there and taken up
        // from there (`unlay`); on it, up off it as of a morning, from where he is and as he is (the rise's stand from there: `riseFrom`), once
        // he's walked on to where he sits. Straight to folding it as it was (the rise's sit and stand skipped), he was put back off its foot in a
        // few frames from wherever he was)
        // (item 1489: up off it at its head now as of a morning, the pillow taken up from as far down as it's come: `riseFrom`'s pillow)
        if ((BOSS_BED.wanted || BOSS_BED.callAt > BOSS_BODY.since) && beat.phase !== 'asleep' && !bd.unlay) {
          if (!bd.onIt) bd.unlay = true
          else if (beat.phase !== 'step') {
            bd.riseFrom = { legs: bd.legs ?? 0, lie: bd.lie, cover: ff.cover, pillow: ff.pillow }
            bd.phase = 'rise'; bd.t = RISE_S.sit
          }
        }
        if (bd.phase !== 'lay') { /* (up off it: the rise has him from here) */ }
        else if (bd.unlay) {
          // (item 1475: rolled up again toward its head where he stands, as quick as it was spread, bowed over it as it lets him (the quilt's
          // fold back with it); then turned round as it lies, its foot where its head is (folded as of a morning, at its foot) and taken up in
          // his arms from there (the rise's lift))
          // (bowed as far as he folds it from by the time it's rolled up (the rise's lift has him so, bowed, as it begins): up to it from deeper
          // no quicker than he comes up to fold it of a morning, eased into it from not so far down (unlayBowStep); taken up once he's there)
          ff.unroll = Math.max(0, ff.unroll - dt / LAY_S.unroll); ff.pillow = 0; ff.head = true
          const back = Math.min(1, dt * 10)
          s.x += (bd.off.x - s.x) * back; s.z += (bd.off.z - s.z) * back; s.y = bd.off.y
          toward(hd + Math.PI, 8)
          const lim = layBow(m, ff) * THREE.MathUtils.smoothstep(Math.cos(hd + Math.PI - s.yaw), 0.9, 0.99)
          bd.bow = unlayBowStep(bd.bow ?? 0, lim, dt)
          if (ff.unroll <= 0 && Math.abs(bd.bow - Math.min(FOLD_BOW, lim)) < 0.01) {
            const foot = bd.foot; bd.foot = bd.head; bd.head = foot
            ff.foot.addScaledVector(HEAD_AT.set(Math.sin(ff.yaw), 0, Math.cos(ff.yaw)), FUTON.L * GRILL_SCALE); ff.yaw += Math.PI
            ff.head = false; ff.unroll = 1; ff.fold = 1; bd.unlay = false
            bd.phase = 'rise'; bd.t = RISE_S.sit + RISE_S.stand + RISE_S.fold
          }
        } else if (beat.phase === 'unroll') {
          // (stood at its foot, bent to it, spreading it out along to its head, then the pillow down at its head)
          // (item 1378, the owner's 「不准穿模」 after item 1364's 「還沒修的」: a step back off its foot (FOLD_BACK, where he folds it of a
          // morning), bowed once he's turned to its head, as far as the stack before him lets him (layBow: deeper as it's spread out and its
          // top comes down; eased down into it, never past it). Stood 0.14 off it bowed 0.5 all the while, his belly went 15 cm into the folded
          // stack and his left mitten 16)
          // (item 1455: up on the front of his round foot as he bows (below), bowed in as before (layBowStep))
          // (item 1475: off its head now, turned to its foot, spread from its head along to its foot (BossFuton's `head`); the pillow's put
          // down once he's on it and past where it goes (the step))
          ff.unroll = beat.k; ff.pillow = 0
          s.x = bd.off.x; s.z = bd.off.z; s.y = bd.off.y
          toward(hd + Math.PI, 8)
          const most = layBow(m, ff) * THREE.MathUtils.smoothstep(Math.cos(hd + Math.PI - s.yaw), 0.9, 0.99)
          bd.bow = layBowStep(bd.bow ?? 0, most, dt)
        } else if (beat.phase === 'step') {
          // (item 1475: up straight from his bow over it first (layFromHead's STRAIGHT_S); then on along it from its head to where he sits (his hips
          // over where they'll lie: SIT_BACK on from where his feet go), turned to its foot all the way, at his walk's pace and his waddle
          // (walkAlong); up onto it at its head's end as his round bottom comes to its edge (edgeUp); the pillow down at its head behind him
          // once he's past where it goes (PILLOW_FROM))
          ff.unroll = 1; ff.head = false
          const tk = beat.k * LAY_S.step
          bd.bowFrom ??= bd.bow ?? 0
          bd.bow = bd.bowFrom * straightBow(tk)
          const go = walkAlong(tk - STRAIGHT_S, LAY_S.step - STRAIGHT_S - STOP_S), sh = Math.sin(hd), ch = Math.cos(hd), back = hipJ.y + hipJ.z
          const sx = bd.feet.x + sh * back, sz = bd.feet.z + ch * back
          const nx = bd.off.x + (sx - bd.off.x) * go, nz = bd.off.z + (sz - bd.off.z) * go, moved = Math.hypot(nx - s.x, nz - s.z)
          s.x = nx; s.z = nz
          s.y = bd.off.y + edgeUp(((nx - bd.head.x) * sh + (nz - bd.head.z) * ch) / bd.bar, FUTON.top) * bd.bar
          toward(hd + Math.PI, 8)
          // (on his feet on it from there, stood there at the last a moment, his walk's lean eased off (STOP_S), before he sits)
          if (go > 0) { bd.onIt = true; s.stride += moved; bedSpeed = moved / Math.max(dt, 1e-4); walkOn = true }
          if (bd.pillowAt === undefined && ((nx - bd.foot.x) * sh + (nz - bd.foot.z) * ch) / bd.bar < PILLOW_FROM) bd.pillowAt = bd.t
          ff.pillow = pillowDown(bd)
        } else if (beat.phase === 'lie') {
          // (items 1110, 1111: down onto his bottom first, his legs out along it, then back onto the pillow (he went over backwards about his
          // feet, stiff); his glasses off as he goes back)
          // (item 1475: sat straight down where he stands, his hips where they'll lie, his feet going on out along it to where they go as his
          // legs go out (from where his feet go, turned to its foot, he sat SIT_BACK back behind them: his front 0.19 m off its foot there,
          // his legs and hips swept 15.7 cm into the quilt folded there as he came down); then back onto the pillow)
          ff.unroll = 1; ff.pillow = pillowDown(bd); bd.bow = 0
          bd.legs = easeIO(Math.min(1, beat.k / 0.45))
          bd.lie = easeIO(Math.max(0, (beat.k - 0.45) / 0.55))
          const back = (hipJ.y + hipJ.z) * (1 - bd.legs)
          s.x = bd.feet.x + Math.sin(hd) * back; s.z = bd.feet.z + Math.cos(hd) * back
          s.y = bd.off.y + FUTON.top * bd.bar
          toward(hd + Math.PI, 6)
          if (bd.lie > 0.3) bd.specs = true
        } else {
          ff.unroll = 1; ff.pillow = 1; bd.lie = 1; bd.legs = 1; bd.specs = true
          ff.cover = beat.phase === 'cover' ? easeIO(beat.k) : 1
          // (item 1287: asleep, the night's work behind him: none of its lines once he's up (bossLines' `worked`: 「收工的一杯最好喝。」 he said on his
          // way home to his fire woken at dawn, off his futon)
          if (beat.phase === 'asleep') {
            bd.phase = 'sleep'; bd.toss = undefined; bd.wakeRoll = 0; BOSS_BODY.since = performance.now(); talkWas.current.lastOpen = -1e9
            // (item 1635, the owner's 「當負債變得嚴重的時候，……且睡覺容易失眠。」: deep in the red, most nights down here alone he doesn't drop
            // off (lieAwake): eyes open under the quilt, rested as lying down is, not as asleep (game/staff/bossStamina's bossRest, App's), till
            // he does)
            if (lieAwake()) { BOSS_BODY.bed = 'laying'; setLyingAwake(true) } else { BOSS_BODY.bed = 'asleep'; setAsleep(true) }
          }
        }
      } else if (bd.phase === 'sleep') {
        // (item 624: shaken with nothing to get up for: he lifts a little and settles again, the quilt left over him (item 631: sat up
        // half way with it slid down, he came up through it))
        // (item 2030, the owner's 「棉被會蓋到鬍子以上一點」: the quilt up to just under his nose; each shake slips it a little further down off his face, and he
        // pulls it up there again (game/staff/sleepQuilt's slipOf). From here on turned back over itself as he comes up out of it)
        bd.lie = 1; bd.legs = 1; ff.cover = 1; ff.turned = 1; bd.slip = slipOf(shookOf(bd))
        let wasOver = 0
        const lyingUp = !!BOSS_RESTLESS.now
        if (lyingUp) {
          // (item 1635, the owner's 「……且睡覺容易失眠。」: lying awake (game/staff/bossWorry, restlessTick): over onto his side and back far
          // more often than asleep, a sigh or a word of it where his Zz would rise, up on his elbows a while (the quilt slipped down off his
          // chest with him) and back down; asleep at last, on his back, his Zz from then)
          const beat = restlessTick(dt, TOSS_DEV.off || performance.now() < Math.max(bd.stir ?? 0, bd.shake ?? 0))
          if (beat === 'sigh') { setSleepSay({ text: BOSS_RESTLESS.said.text, key: BOSS_RESTLESS.said.key }); sleepSayUntil.current = BOSS_RESTLESS.said.until }
          else if (beat === 'asleep') { BOSS_BODY.bed = 'asleep'; BOSS_BODY.since = performance.now(); setLyingAwake(false); setAsleep(true); bd.toss = undefined }
          if (BOSS_RESTLESS.now) ff.cover = 1 - (1 - ELBOWS_COVER) * Math.min(1, elbowsPose(BOSS_RESTLESS.now, EL_POSE).up)
          const rt = BOSS_RESTLESS.toss
          if (rt) wasOver = rollAt(rt.from, rt.to, rt.t, RESTLESS_TOSS)
        } else {
          // (item 1569, the owner's 「然後老闆睡眠時，會翻身說夢話。」: now and then over onto his side and back, and a few words in his sleep
          // (game/staff/sleepTurn); not as he's shaken or stirs, nor a word as he's turning)
          const ts = bd.toss ??= tossStart(Math.random(), Math.random(), Math.random())
          const still = !TOSS_DEV.off && performance.now() >= Math.max(bd.stir ?? 0, bd.shake ?? 0)
          if (TOSS_DEV.talk) { TOSS_DEV.talk = 0; ts.talk = 0; ts.t = Math.max(ts.t, TOSS.move) }
          tossOn(ts, dt, still, Math.random())
          const words = talkOn(ts, dt, still && ts.t >= TOSS.move, Math.random(), Math.random(), langNow())
          if (words) { setSleepSay({ text: words, key: Date.now() }); sleepSayUntil.current = performance.now() + typeTimes(words, 0.6, 1.6).end + SLEEP_TALK.up * 1000 }
          // (as he wakes, from as far over as he is: eased back onto his back as his eyes open)
          wasOver = rollAt(ts.from, ts.to, ts.t)
        }
        // (item 1568, the owner's 「起床瞬間要有合適的動畫」: woken, he wakes first (his eyes, the quilt back, up he sits, a stretch), then gets up;
        // wanted (the shop opening, called), quicker and no stretch. Item 1635: lying awake, his eyes open already: at the quick pace)
        if (wakesUp(BOSS_BODY.fatigue, BOSS_BED.wanted || BOSS_BED.callAt > BOSS_BODY.since)) {
          bd.wakeRush = lyingUp || BOSS_BED.wanted || BOSS_BED.callAt > BOSS_BODY.since
          bd.wakeRoll = wasOver; bd.toss = undefined
          bd.phase = 'waking'; bd.t = 0; bd.sitOnly = false; BOSS_BODY.bed = 'rising'; BOSS_BODY.since = performance.now(); setAsleep(false)
        }
        // (item 750: shaken enough, he sits up: the quilt thrown back, up he sits (the rise's sit), and there he waits for a word)
        else if (bd.wake) {
          bd.wakeRoll = wasOver; bd.toss = undefined
          bd.wake = false; bd.stir = 0; bd.phase = 'rise'; bd.t = 0; bd.sitOnly = true; BOSS_BODY.bed = 'rising'; BOSS_BODY.since = performance.now(); setAsleep(false)
          setSay({ text: pick3('……嗯？怎麼了？', '……ん？どうした？', '...Hm? What is it?'), key: Date.now() })
        }
      } else if (bd.phase === 'awake') {
        // (item 750: sat up, the quilt back, rubbing his eyes: asked (a click on him, the shop wanting him), up he gets and on with the rise
        // from its stand; asked nothing for AWAKE_WAIT_MS, he lies back down)
        bd.lie = SIT_LIE; bd.legs = 1; ff.cover = COVER_SIT; bd.slip = 0
        const nowA = performance.now(), asked = BOSS_BED.wanted || BOSS_BED.callAt > (bd.awakeAt ?? 0)
        if (asked) { bd.phase = 'rise'; bd.t = RISE_S.sit; bd.sitOnly = false }
        else if (sleepsAgain(bd.awakeAt ?? nowA, nowA, false)) {
          bd.phase = 'relie'; bd.t = 0
          setSay({ text: pick3('……沒事的話，我再睡一下……', '……用がないなら、もう少し寝る……', '...Nothing? Back to sleep, then...'), key: Date.now() })
        }
      } else if (bd.phase === 'relie') {
        // (item 750: back down onto his back, the quilt pulled up over him, and asleep again; wanted on the way down, up he sits again)
        // (item 2030: with the quilt's fold in his hands all the way, as he sat up out of it (coverSat): left at his lap till he'd lain down, his arms were drawn out to it half as
        // long again)
        bd.t += dt
        const beat = relieBeat(bd.t)
        if (BOSS_BED.wanted || BOSS_BED.callAt > BOSS_BODY.since) { bd.phase = 'rise'; bd.t = 0; bd.sitOnly = false }
        else if (beat.phase === 'lie') { const down = easeIO(beat.k); ff.cover = coverSat(1, 1 - down); bd.legs = 1; bd.lie = SIT_LIE + (1 - SIT_LIE) * down }
        else if (beat.phase === 'cover') { bd.lie = 1; bd.legs = 1; ff.cover = coverSat(1 - easeIO(beat.k), 0) }
        else { bd.lie = 1; bd.legs = 1; ff.cover = 1; bd.phase = 'sleep'; bd.toss = undefined; bd.wakeRoll = 0; BOSS_BODY.bed = 'asleep'; BOSS_BODY.since = performance.now(); setAsleep(true) }
      } else if (bd.phase === 'waking') {
        // (item 1568, the owner's 「起床瞬間要有合適的動畫」: woken of a morning (it was the quilt thrown back and up he sat in 0.9 s, his eyes open
        // at once): his eyes opening heavy, lying as he slept; the quilt pushed back to his lap, a breath drawn in, up he comes propped on his
        // hands, a touch past sitting and back; a stretch, his arms up over his head and a yawn (game/staff/bossWake). Then up off it from
        // where he sits (the rise from its stand). Wanted meanwhile: on from where he is at the quick pace, no stretch)
        bd.t += dt
        if (!bd.wakeRush && (BOSS_BED.wanted || BOSS_BED.callAt > BOSS_BODY.since)) {
          const was = wakeBeat(bd.t, false)
          bd.wakeRush = true
          bd.t = was.phase === 'open' ? WAKE_RUSH_S.open * was.k : was.phase === 'sit' ? WAKE_RUSH_S.open + WAKE_RUSH_S.sit * was.k : 1e3
        }
        const wb = wakeBeat(bd.t, !!bd.wakeRush)
        bd.legs = 1; bd.lean = 0; bd.bow = 0
        if (wb.phase === 'open') { bd.lie = 1; ff.cover = 1 }
        else if (wb.phase === 'sit') {
          // (item 2030: turned back off his face to his chest, and falling to his lap as he comes up out of it)
          ff.cover = coverSat(quiltBack(wb.k), sitUp(wb.k))
          bd.lie = 1 - (1 - SIT_LIE) * sitUp(wb.k)
        } else if (wb.phase === 'stretch') {
          bd.lie = SIT_LIE; ff.cover = COVER_SIT
          // (item 1675: his glasses taken up from by his pillow and put on as his arms come down out of his stretch)
          if (wb.k > WAKE_SPECS) bd.specs = false
        }
        else { bd.phase = 'rise'; bd.t = RISE_S.sit; bd.sitOnly = false; bd.riseFrom = undefined; bd.lie = SIT_LIE; ff.cover = COVER_SIT }
      } else if (bd.phase === 'rise') {
        bd.t += dt
        const beat = riseBeat(bd.t)
        // (item 1244 had him back in his clothes here as he sat up under the quilt; item 1343: in his nightwear still, till he's behind the
        // staff's door (morningBeatOf, below))
        // (item 750: shaken up with nothing to get up for, he sits up and no further: there he waits)
        if (bd.sitOnly && beat.phase !== 'sit') { bd.phase = 'awake'; bd.awakeAt = performance.now(); bd.sitOnly = false; bd.lie = SIT_LIE; bd.legs = 1; ff.cover = COVER_SIT }
        else if (beat.phase === 'sit') {
          // (the quilt thrown back off him first, as he lies, then up he sits (item 631, the owner's 「睡覺動畫有破綻」: he sat up as it was
          // thrown back, through it, his arms and his shirt out through its top))
          // (items 1110, 1111: the quilt pushed down to his lap, then up he sits about his middle, his legs along the futon under it)
          // (item 2030: from as far down off his face as it had slipped (bd.slip, below), turned back to his chest, falling to his lap as he comes up)
          const up = easeIO(Math.max(0, (beat.k - 0.45) / 0.55))
          ff.cover = coverSat(easeIO(Math.min(1, beat.k / 0.45)), up)
          bd.legs = 1
          bd.lie = 1 - (1 - SIT_LIE) * up
        } else if (beat.phase === 'stand') {
          // (items 1110, 1111: the quilt thrown back, leant forward, his legs drawn in under him as he comes up off it, his glasses on again)
          // (item 1475: wanted as he got onto it, from where he was and as he was: `riseFrom`)
          // (item 1489, the owner's 「不准穿模」 after item 1475's: off it at its head, the way he got on (game/staff/layFromHead's offBeat): up
          // where he sits, turned round, along it and down off its head to where he stood to lay it (bd.off), turned to it there. Up and back
          // off its foot as he was, over the quilt folded there, his hips went 14 cm through it, 3.7 cm under the mattress's top)
          const ob = offBeat(beat.k * RISE_S.stand), rf = bd.riseFrom, sh = Math.sin(hd), ch = Math.cos(hd), back = hipJ.y + hipJ.z
          // (turned round each way through the room's side: his face to it as he turns)
          const side = bd.roomSide ?? 1
          bd.bow = 0; ff.head = false
          if (ob.phase === 'up') {
            // (up onto his feet where he sits, as he sat down the other way round: his legs drawn in, his hips back over his feet toward its head
            // as they come (SIT_BACK), the quilt thrown back off his lap to its fold first; the pillow taken up off its head behind him, as it
            // was put down behind him. Leant forward over his feet as he comes up, less than he was getting up toward its foot (upLean))
            const legs0 = rf ? rf.legs : 1
            ff.cover = (rf ? rf.cover : COVER_SIT) * (1 - easeIO(Math.min(1, ob.k / 0.3)))
            bd.legs = legs0 * (1 - easeIO(ob.k))
            bd.lie = (rf ? rf.lie : SIT_LIE) * (1 - easeIO(Math.min(1, ob.k / 0.6)))
            bd.lean = upLean(ob.k) * legs0
            if (ob.k > 0.55) bd.specs = false
            ff.pillow = (rf ? rf.pillow : 1) * pillowLeft(ob.k)
            const at = back * (1 - bd.legs)
            s.x = bd.feet.x + sh * at; s.z = bd.feet.z + ch * at; s.y = bd.off.y + FUTON.top * bd.bar
            toward(hd + Math.PI, 6)
          } else {
            bd.legs = 0; bd.lie = 0; bd.lean = 0; bd.specs = false; ff.cover = 0; ff.pillow = 0
            // (turned round to its head where he stands, a step back toward it first (TURN_BACK: he's wider than he's deep, and turned where he
            // stood his side came over the quilt's fold); along it and down off its head, as he walked on the other way (walkAlong, edgeUp);
            // turned round to it there)
            const at = back + TURN_BACK * bd.bar * (ob.phase === 'turn' ? turnStep(ob.k) : 1)
            const fx = bd.feet.x + sh * at, fz = bd.feet.z + ch * at
            const go = ob.phase === 'walk' ? walkAlong(ob.k * OFF_S.walk, OFF_S.walk) : ob.phase === 'face' ? 1 : 0
            const nx = fx + (bd.off.x - fx) * go, nz = fz + (bd.off.z - fz) * go, moved = Math.hypot(nx - s.x, nz - s.z)
            s.x = nx; s.z = nz
            s.y = bd.off.y + edgeUp(((nx - bd.head.x) * sh + (nz - bd.head.z) * ch) / bd.bar, FUTON.top) * bd.bar
            if (ob.phase === 'turn') s.yaw = hd + Math.PI + side * Math.PI * turnRound(ob.k)
            else if (ob.phase === 'walk') toward(hd, 8)
            else s.yaw = hd - side * Math.PI * faceRound(ob.k)
            if (ob.phase !== 'face') { s.stride += moved; bedSpeed = moved / Math.max(dt, 1e-4); walkOn = true }
          }
        } else if (beat.phase === 'fold') {
          bd.lie = 0; bd.legs = 0; bd.lean = 0; bd.specs = false; ff.held = 0; ff.hug = 0; bd.riseFrom = undefined
          // (item 1364: bowed over it from a step back off its end (FOLD_BACK); bowed into it, not dropped to it all at once)
          // (item 1455: up on the front of his round foot as he bows, so bowed into it over 0.3 s, not 0.15 (futonBow's foldBow: his height
          // came up 1.4 cm a frame); come to it from laying it out, bowed deeper, up from there (foldBowStep), not stood up straight first)
          // (item 1489: off its head, turned to it: rolled up toward him there as it was spread out from there (BossFuton's `head`), the quilt's
          // fold going along with its rolling end to lie at its head, as when he's wanted laying it out (the lay's unlay). It was folded in three
          // toward its foot, the pillow put up onto the quilt's fold there; the pillow's taken up as he gets up now)
          ff.head = true; ff.fold = 0; ff.cover = 0; ff.pillow = 0; ff.unroll = Math.max(0, 1 - beat.k)
          const back = Math.min(1, dt * 10)
          s.x += (bd.off.x - s.x) * back; s.z += (bd.off.z - s.z) * back; s.y = bd.off.y
          bd.bow = foldBowStep(bd.bow ?? 0, beat.k, dt)
          toward(hd + Math.PI, 8)
        } else if (beat.phase === 'lift') {
          // (item 1364, the owner's 「折好的被子改成抱著走」: taken up in his arms (game/staff/bossStamina's liftPose): his hands out round its sides
          // to its far end as he's still bowed over it, up straight as it comes up off the floor level before him, drawn in to his belly; where
          // it is and his hands on it are worked out as he's drawn (futonHeld))
          // (item 1489: rolled up at its head: turned round as it lies first, its foot where its head is (as the lay's unlay has it), taken up
          // from there; turned to it as it now lies)
          if (ff.head) {
            const foot = bd.foot; bd.foot = bd.head; bd.head = foot
            ff.foot.addScaledVector(HEAD_AT.set(Math.sin(ff.yaw), 0, Math.cos(ff.yaw)), FUTON.L * GRILL_SCALE); ff.yaw += Math.PI
            ff.head = false; ff.unroll = 1
          }
          const hl = Math.atan2(bd.head.x - bd.foot.x, bd.head.z - bd.foot.z)
          bd.lie = 0; bd.legs = 0; bd.lean = 0; bd.specs = false; ff.fold = 1
          const pose = liftPose(beat.k), fa = FOLD_AT.copy(bd.foot).lerp(bd.head, -FOLD_BACK / FUTON.L), back = Math.min(1, dt * 10)
          ff.held = Math.max(1e-4, beat.k); ff.hug = pose.hug
          bd.bow = FOLD_BOW * pose.bend
          s.x += (fa.x - s.x) * back; s.z += (fa.z - s.z) * back; s.y = fa.y
          toward(hl, 8)
        } else {
          // (folded and in his arms (item 1364: it shrank away and was gone where it lay): to the staff's door with it, put away behind it as he
          // changes there out of his nightwear (item 1343: to bed in it from his bath), quicker if he's wanted; in his clothes already, there
          // all the same only to put it away (`stow`). No way there: put away, and on as he is (offUp: the shrine of a morning, or his fire))
          ff.on = true; ff.fold = 1; ff.held = 1; ff.hug = 1; bd.bow = 0
          BOSS_BODY.bed = 'off'
          const change = !!bd.nightwear && DRESS.yukata
          if (!toDress(open || BOSS_BED.wanted || BOSS_BED.callAt > BOSS_BODY.since, !change)) {
            ff.on = false; ff.fold = 0; ff.cover = 0; ff.unroll = 0; ff.pillow = 0; ff.held = 0; ff.hug = 0; bd.nightwear = false
            offUp()
          }
        }
      }
    }
    // (item 1343, the owner's 「起床衣服都沒換直接變工作服?」: to bed in his nightwear (out of his bath), in it as he sits up, gets up and
    // folds his futon, and on his way to the staff's door; into his clothes only once he's behind it, out of sight (nightwearAt). Gone to bed
    // in his clothes, he's in them all through)
    if (bd.phase === 'lay' || bd.phase === 'sleep') bd.nightwear = DRESS.yukata
    else if (bd.phase === 'off') bd.nightwear = false
    const mb = bd.nightwear && !edit ? morningBeatOf(bd) : null
    if (mb) setBossYukata(nightwearAt(mb, true))
    // (item 1213: the drawer out for him from his sitting down at it till he pushes it home (guestbar/register))
    TILL_COUNT.on =!edit && bd.phase === 'till' && !!tillTrip.current?.drawer
    // (item 1238: the night's leaving, the shop being shut up: his shut round, not his open one (at his tongs over an empty net, he stood still
    // half a minute at a time through it); `open` is App's ai, true all through it. Item 1347: and held from then on till `open` goes false:
    // the night done, autoPilot puts SHOP.leaving back false at once, a frame or more before the redraw brings `open` false, and in between
    // he was open again, his board taken for used (boardDirt) and wiped once more just as he went up to bed)
    if (!open) leftSeen.current = false
    else if (SHOP.leaving) leftSeen.current = true
    const closing = open && (SHOP.leaving || leftSeen.current)
    const ROUNDS = open && !closing ? ROUND_OPEN : ROUND
    if (edit) { s.phase = 0; s.t = 0; s.x = 0; s.z = 0; s.yaw = 0 }
    const ph = ROUNDS[s.phase % ROUNDS.length]
    s.t += edit ? 0 : dt
    // (where he's going: the far end on the walk out, home on the run back; what he's doing when he's there)
    // (swallowed: what he thinks of it, said as he turns back)
    if (BOSS_TASTE.verdict !== null) {
      setSay({ text: verdictLineText(tasteVerdict(BOSS_TASTE.verdict), Math.random(), lang), key: Date.now() })
      BOSS_TASTE.verdict = null
      chewSaid.current = false
    }
    // (item 1360: a word of his grilling himself a fish to try (Roasting's runSelfGrill): taking it out, finding it left on, binning it)
    if (SELF_GRILL.say) {
      setSay({ text: grillLineText(SELF_GRILL.say, SELF_GRILL.fish, Math.random(), lang), key: Date.now() })
      SELF_GRILL.say = null
    }
    let act: Phase['act'] | 'taste' | 'drink' | 'hold' | 'dab' | 'pierce' | 'wipe' | 'book' | 'look' | 'stretch' | 'cord' | 'lids' | 'bow' = ph.act
    // (item 652: stood where he was put, not at his fire: no tongs, no fan, no walk of his round from there; he looks about, waves, or has his
    // phone out as his round comes to it)
    if (away.current && (act === 'tongs' || act === 'fan' || act === 'walk' || act === 'run')) act = 'idle'
    // (item 2046: nor a step of it while he's out on a job of the floor's, his own figure here hidden: it waits where he set off from, and that's where he's back to. Walked on unseen meanwhile, he was
    // home at his fire by the time the one out came in where he'd been: up to 1.6 m in one frame)
    if (OWNER_OUT.on && !edit && (act === 'walk' || act === 'run')) { act = 'idle'; s.t = Math.max(0, s.t - dt) }
    // (item 1233, the owner's 「沒東西烤?」: his tongs and his fan by what's so at his fire (game/staff/bossChores); shut with it cold, the big
    // chopping board at his side wiped down, when it's there by him with nothing on it and he's at his place)
    let wipeBoard: THREE.Object3D | null = null
    // (item 1238, the owner's 「閉店時，有人物在店內時，應該要找事做。」: shut, or being shut up, every beat of his round something to do
    // (bossChores' shutAct): his fire as it is (let die down as the shop's shut up), the board wiped, his order book out; never stood easy or
    // waving at no one; his phone only with the shop to himself, every other round)
    if (!edit && (!open || closing) && (act === 'tongs' || act === 'fan' || act === 'wave' || act === 'idle' || act === 'phone')) {
      // (item 1915: and there to wipe it: out on a round, his place empty, his acts went on without him, the board wiped by no one)
      wipeBoard = (act === 'tongs' || act === 'fan') && m.visible && m.parent && Math.hypot(s.x, s.z) < 0.05 ? boardNear(sceneNow, m.parent) : null
      if (T - crewSeen.current.at > 0.5) { crewSeen.current.at = T; crewSeen.current.in = crewInShop() }
      act = shutAct(act, { alone: !crewSeen.current.in, closing, lit: OWNER_GRILL.lit, onFire: OWNER_GRILL.over, canWipe: !!wipeBoard && OWNER_GRILL.onBoard === 0,
        dirty: boardDirty.current > 0, round: s.rounds, need: boardDirty.current * BOARD_CLEAN_S, left: ph.len > 0 ? ph.len - s.t : Infinity,
        wiping: wiped.current, cooking: SELF_GRILL.on })
      // (item 1264: one of his staff having a word with him just now (staff/closedTalk's): the board left a moment (his cloth on it), stood
      // turned to them, back to it after; at his fire cooking, his eyes stay on it)
      if (act === 'wipe' && OWNER_CHAT.who && performance.now() >= OWNER_CHAT.from && performance.now() <= OWNER_CHAT.until) act = 'idle'
      if (act !== 'wipe') wipeBoard = null
    } else if (!edit && (act === 'tongs' || act === 'fan')) act = fireAct(act, open, OWNER_GRILL.lit, OWNER_GRILL.over, false)
    // (item 1360: his phone's had him, his own fish left on the fire (Roasting's runSelfGrill, now and then): turned from it, on his phone)
    if (!edit && SELF_GRILL.phone) act = 'phone'
    // (item 1977, its second stage: the stock's to be ordered and there's no manager free to be handed it: turned from what he's at to ring it in himself, his hands free (as they were a frame
    // ago, below), his round waiting for him)
    const ringsIn = !edit && TAKING.owner === 'free' && ringsHim()
    if (ringsIn && RINGS_FROM.has(act)) {
      act = 'phone'
      s.t = Math.max(0, s.t - dt)
    }
    // (item 1580: said he'll go and wash the rice (from over his book or his phone, as the line's read out): put away, looking round, as
    // GuestBar3D's walker comes to take him out on it (RICE_GO_AFTER_MS on, a moment over); held up there longer, back to it meanwhile)
    if (!edit && !ringsIn && RICE_ERRAND.saidAt > 0 && !RICE_ERRAND.on && performance.now() - RICE_ERRAND.saidAt < RICE_GO_AFTER_MS + RICE_LOOK_OVER_MS
      && (act === 'book' || act === 'phone')) act = 'look'
    // (item 1606: out of the research view's way, at his book there (or as shutAct has him: his phone with the place to himself, a look round,
    // a stretch); his tongs, his fan and the board's cloth are for his place. Back from it, his round's run home next)
    const asideTo = asideNow ? aside! : null
    if (asideTo) {
      if (Math.hypot(asideTo[0] - s.x, asideTo[1] - s.z) > 0.02) act = 'walk'
      else if (act === 'tongs' || act === 'fan' || act === 'wipe' || act === 'walk' || act === 'run' || act === 'idle' || act === 'wave') act = 'book'
    } else if (asideWas.current && !edit && !away.current && !carry.current && !sit.current && bd.phase === 'off' && !OWNER_OUT.on && Math.hypot(s.x, s.z) >= 0.05) {
      const runIx = ROUNDS.findIndex((x) => x.act === 'run')
      s.phase = runIx >= 0 ? runIx : 0; s.t = 0
      act = 'run'
    }
    // (item 1836: out on a job of the floor's as he's to go home from there, he goes once he's back from it)
    asideWas.current = !!asideTo || (asideWas.current && OWNER_OUT.on)
    // (item 1843: his tongs in his hand still, or it's at their rest with them: what else he'd do with it, or turned from his fire, once they're down; his round
    // waits for it)
    let waits: string | null = null
    if (!edit && TONGS_WAIT.has(act) && !tongsHome(ts)) { waits = act; act = 'idle'; wipeBoard = null; s.t = Math.max(0, s.t - dt) }
    // (round and round from where his cloth was left last time: it doesn't jump to start)
    if (act === 'wipe') wipeCloth.current.a = (wipeCloth.current.a + (dt / WIPE_LOOP) * Math.PI * 2) % (Math.PI * 2)
    const wipeA = wipeCloth.current.a
    let speed = 0
    // (asked to taste: down his aisle to where it passes nearest the bowl, turned to it, and there he eats it; then back to his round)
    // (or handed a drink: the same, and he drinks it)
    // (put down away from his place, not from there: he's off back to it first (he's `wanted`), and then it's from his place, along his aisle,
    // as ever (item 659a's second follow-up: it was a straight pull from where he'd been put, past whoever was between))
    const drinking = !BOSS_TASTE.at && !!BOSS_DRINK.at
    const want = BOSS_TASTE.at ?? BOSS_DRINK.at
    // (item 1843: what's in his tongs put where it goes first, and them on their rest)
    const asked = !edit && !!want && !!m.parent && !(AWAY_RULE.on && !!away.current)
    if (!asked) rh.since = -1; else if (rh.since < 0) rh.since = SEEN.ms
    const ask = asked && (putBy() || SEEN.ms - rh.since > REST_HAND.most + REST_HAND.last) ? m.parent!.worldToLocal(want!.clone()) : null
    // (at his fire through business: there to take things on and off it (Roasting's, while he's seen to be))
    // (item 1360: or shut, grilling himself a fish to try (Roasting's runSelfGrill): his hands take it on and off and salt it as through business)
    // (item 1943: or shut, the evening's charcoal to be lit with the torch (kitchen/torch))
    // (item 2025: or the last handful of salt to be thrown on it (kitchen/hearthStore's `last`))
    const onDuty = (open || SELF_GRILL.on || TORCH.light || HEARTH.last) && !edit && !ask && !OWNER_OUT.on
    // (but not while he's carried, put down away from it or on his way back from there (item 659a's second follow-up, the Tester window's:
    // let go in the room with something to come off the fire, Roasting had him at it still, and its carry pulled him straight over to it, 2.3
    // to 3.1 m/s for the second and a half before he set off home, past the customers sat at the bar 0.08 to 0.29 m from them); away from it,
    // the kitchen does without him as while he tastes or drinks something, the food off the fire waiting for him)
    const grill = onDuty && !(AWAY_RULE.on && (bedOn || away.current || carry.current))
    if (grill) OWNER_GRILL.seenAt = SEEN.ms
    // (his height on his way and at his futon as worked out above: the floor's under his way (the dining room's higher than the kitchen's),
    // not the ground's probe or the kitchen's floor his walk round keeps to)
    const bedY = s.y
    // (item 748: the keys only in his view and out of edit mode (left in another view, they're let go); walked by them while he's on his feet,
    // not in bed, carried, nor off to taste or drink something)
    const kk = keys.current
    if (VIEW_NOW.id !== 'boss' || edit) { kk.w = kk.a = kk.s = kk.d = kk.jump = false }
    // (item 1950: from behind him a step more as they're let go, pulling up)
    const eyes = ownEyes(), dg = driveGo.current, coasts = !eyes && VIEW_NOW.id === 'boss' && !edit && dg.pace > 0.06
    // (item 1386: nor while a figure of him's out on the floor's jobs (OWNER_OUT), his own hidden here: the keys walked this one off unseen,
    // and he'd come back from the job and be shown where they'd left it)
    const driving = (!noKeys(kk) || coasts) && !bedOn && !carry.current && !ask && !!m.parent && !OWNER_OUT.on, stopped = keysHeld.current
    if (!driving) { stopped.held = false; stopped.way = NaN }
    if (!driving) dg.spin = dg.pace = 0
    // (what the camera behind him goes by: app/bossView)
    OWNER_VIEW.phase = bd.phase
    OWNER_VIEW.stair = bedOn ? bd.door?.stair ?? null : null
    OWNER_VIEW.keys = driving
    // (item 1057: away from his place, for the floor's jobs to wait for him back at it (bar's BOSS_AWAY); item 1836: or with a hand up at the hood's cord)
    BOSS_AWAY.on = !edit && (!!carry.current || !!away.current || bedOn || driving || asked || !!cordPull.current)
    // (let go on his round's line: on with his round from there, not stood there and walked home; but only after a moment, stood as he was
    // left (item 802: let go between two keys, A to turn him and W to walk, he'd gone back to his round at once and turned back to the fire,
    // and the next key walked him the wrong way)
    if (kk.was && !driving && onRound(s.x, s.z)) away.current = { since: performance.now(), stay: DRIVE_GRACE, keys: true, round: true }
    kk.was = driving
    // (item 1836: at his place by the hood's cord with nothing else of his on; he sets out for it once his fan's not in his hand nor on its way)
    const cordFree = !edit && !bedOn && !asideTo && !carry.current && !sit.current && !away.current && !OWNER_OUT.on && !ringsIn && Math.hypot(s.x, s.z) < 0.05
    // (item 2023: a customer kept waiting seen to from where he stands (guestbar/calmRun): a bow to them, how far into it he is, his round held meanwhile; or a word, a hand up to them)
    const facesThem = !edit && !bedOn && !asideTo && !carry.current && !sit.current && !driving && !ask && !OWNER_OUT.on, bows = facesThem ? ownerCalmT('sorry') : -1, hails = facesThem ? ownerCalmT('greet') : -1
    // (no longer walked by the keys: the gates no longer swing for him (item 802))
    // (item 1204: but out to a cat at the door and back in, the first counter's gate swings for him as he comes to it; and where he is, for the
    // cat (guestbar/strayCat: it sees him coming, and he's not one of those passing it))
    if (catTrip.current && !edit && m.parent) {
      m.parent.localToWorld(CAT_FEED.boss.set(s.x, s.y, s.z))
      BOSS_BED.drivenAt = bd.phase === 'toCat' || bd.phase === 'back' ? DRIVEN_AT.copy(CAT_FEED.boss) : null
    } else if (!edit && m.parent && (bd.phase === 'go' || bd.phase === 'up' || bd.phase === 'bathUp' || bd.phase === 'safeUp' || bd.phase === 'visitUp' || bd.phase === 'back' || bd.phase === 'toPray'
      || bd.phase === 'fromPray' || bd.phase === 'toTill' || bd.phase === 'toDress' || bd.phase === 'toUndress')) {
      // (item 1243: and to the shrine of a morning and home from it, through the bar's gate; item 1287: and on all his own ways out of the
      // kitchen and back in through it (to his futon, up to his bath or to her, home after, to the till): it swung only for those, and he
      // went through its shut leaf, his legs in it to the knee; item 1352: and to the staff's door to change, of a morning (item 1343's way
      // there from his futon) and of a night (from his fire, through the bar's gate))
      BOSS_BED.drivenAt = m.parent.localToWorld(DRIVEN_AT.set(s.x, s.y, s.z))
    } else if (!driving) BOSS_BED.drivenAt = null
    // (item 635: carried by the pointer, or let go and settling where he's put: nothing else moves him meanwhile)
    const cr = carry.current
    if (cr && m.parent && !bedOn) {
      if (cr.on) {
        const rect = gl.domElement.getBoundingClientRect()
        RAY_NDC.set(((cr.px - rect.left) / rect.width) * 2 - 1, -((cr.py - rect.top) / rect.height) * 2 + 1)
        CARRY_RAY.setFromCamera(RAY_NDC, camera)
        // (item 1915: where he was taken hold of kept under the pointer, him as far from it as he was: his feet were put where it met the floor, most of a metre behind him)
        const par = m.parent, sc = par.getWorldScale(CARRY_OVER).y || 1
        CARRY_PLANE.set(UP, -Math.min(camera.getWorldPosition(CARRY_AT).y - HOLD_UNDER_EYE, cr.y))
        if (CARRY_RAY.ray.intersectPlane(CARRY_PLANE, CARRY_AT)) {
          par.worldToLocal(CARRY_AT)
          cr.off ??= [s.x - CARRY_AT.x, s.z - CARRY_AT.z]
          cr.at = [CARRY_AT.x + cr.off[0], CARRY_AT.z + cr.off[1]]
        }
        // (items 1103, 1104, the owner's 「老闆也可以拖至收銀台，且會發亮。」「候位長椅也要可以發亮。」: where he'd be put down if he were let
        // go now, lit as what the pointer's over is and named by the pointer: a waiting bench with a place free near him (he'd sit on it),
        // the till's counter and the seat he'd take at it; nothing else lights while he's carried (hoverGlow's HOVER.carry). Looked at as
        // his letting go is, so what's lit is where he goes)
        const at = par.localToWorld(DROP_W.set(cr.at[0], 0, cr.at[1]))
        const bench = benchSeat(at, par)
        const till = bench ? null : tillSeat(at, par)
        // (and held where he'd be put down: the nearest place he'd stand clear to where the pointer has him (BOSS_BED.drop's, as he's let go), not in a counter or the wall)
        const off = Math.hypot(cr.at[0] - cr.from[0], cr.at[1] - cr.from[1]) * sc, fr = BOSS_BED.frame, now = performance.now()
        if (off >= CARRY_HOLD.still && !bench && !till?.till && fr && BOSS_BED.drop && (Math.hypot(cr.at[0] - cr.sought[0], cr.at[1] - cr.sought[1]) * sc > 0.03 || now - cr.sought[2] > 200)) {
          cr.sought = [cr.at[0], cr.at[1], now]
          BOSS_BED.drop(fr.worldToLocal(at.clone()), (spot) => { if (spot) { par.worldToLocal(fr.localToWorld(CARRY_OVER.copy(spot))); cr.spot = [CARRY_OVER.x, CARRY_OVER.z] } })
        }
        cr.goal = carriedTo({ off, from: cr.from, seat: bench ? [bench.x, bench.z] : till?.till ? [till.x, till.z] : null, spot: cr.spot, last: cr.goal })
        // (over what stands between, lifted over it: not on over it till he's high enough)
        const far = Math.hypot(cr.goal[0] - s.x, cr.goal[1] - s.z) * sc, wide = far > 0.05 ? CARRY_HOLD.round : CARRY_HOLD.feet
        const stands = (x: number, z: number) => !!BOSS_BED.clear && !BOSS_BED.clear(par.localToWorld(CARRY_OVER.set(x, s.ground, z)), wide)
        const k = Math.min(1, dt * 16), nx = s.x + (cr.goal[0] - s.x) * k, nz = s.z + (cr.goal[1] - s.z) * k
        const there = !(off < CARRY_HOLD.still && far < 0.05) && stands(nx, nz)
        cr.up = heldUp(cr.up, there || (far > 0.05 && stands(s.x, s.z)), dt)
        if (mayGoOver(cr.up, there)) {
          b.rotation.z = Math.max(-0.5, Math.min(0.5, -(nx - s.x) * 18))
          s.x = nx; s.z = nz
        }
        const key = bench ? `bench${bench.k < BENCH_EACH ? 0 : 1}` : till?.till ? `till-${till.till}` : ''
        if (key !== dropKey.current) {
          dropKey.current = key
          const lit = bench ? [pieceRoot(bench.k < BENCH_EACH ? 'bench' : 'bench2')]
            : till ? [pieceRoot('till-counter'), pieceRoot(till.till === 'helper' ? 'till-stool-lo' : 'till-stool-hi')] : []
          dropGlow(lit.filter((o): o is THREE.Object3D => !!o))
          dropTip(bench ? dropSays('bench') : till?.till ? dropSays(till.till) : null)
        }
      } else {
        const k = Math.max(0, Math.min(1, 1 - (cr.until - performance.now()) / 260))
        s.x += (cr.to[0] - s.x) * k; s.z += (cr.to[1] - s.z) * k
        if (k >= 1) carry.current = null
      }
      act = 'idle'
      s.t = 0
    } else if (bedOn) {
      // (his futon (item 444): where he is and which way he faces worked out above; a walk's waddle while he walks (item 1476: backing too))
      speed = Math.abs(bedSpeed)
      act = 'idle'
    } else if (driving) {
      // (item 748: walked by the keys: turned by A and D, on along his facing by W, back by S; where the shop's walk map lets him stand (the room,
      // clear of what's on its floor, not the genkan), or on his round's line (his place in the cook table's notch, out to the aisle), or on
      // a gate's way through (item 802); into what's in his way at a slant, slid along it. Stood there a while once they're let go, then home
      // (item 652's way back))
      // (item 1950: from behind him W is on into the picture, S out toward it, A and D to its sides: where the camera looks, in his frame; through
      // the first gate, along the way through it (as he's kept to the line through it, below), not a little across it)
      const par = m.parent!, still = stopped.held
      if (still) { s.x = stopped.gx; s.z = stopped.gz }
      let want: number | null = null
      if (!eyes) {
        const e = par.matrixWorld.elements
        want = headingOf(kk, OWNER_VIEW.yaw - Math.atan2(e[8], e[10]))
        const g = gateBy(par, s.x, s.z)
        if (want !== null && g.k > 0) want += alongWay(want, g.way) * g.k * headingThrough(want, g.way)
      }
      const r = eyes ? driveStep(kk, s.yaw, dt) : driveToward(want, s.yaw, dg, dt)
      const faced = s.yaw
      s.yaw = r.yaw
      const here = kitchenDeep(m, s.x, s.z)
      const may = (x: number, z: number) => onRound(x, z) || onGate(m, x, z, here) || !!BOSS_BED.clear?.(par.localToWorld(DRIVE_V.set(x, 0, z)))
      let [nx, nz] = slide(s.x, s.z, r.dx, r.dz, may)
      // (item 1493: drawn in through the first gate and on along the till counter, kept to the line through it and turned along it as he
      // walks through (game/staff/firstGate), not while he's turned by A or D (round, if he will) nor heading across it: walked off it, or
      // turned across it, drawn in or not his head was in the bamboo lip's end or the till counter's marble. Item 1950: through the second too)
      const from = par.localToWorld(SUCK_B.set(s.x, 0, s.z)), fx = from.x, fz = from.z, to = par.localToWorld(SUCK_B.set(nx, 0, nz)), sx = to.x - fx, sz = to.z - fz
      const walked = Math.hypot(sx, sz), g = gateBy(par, nx, nz), k = walked > 0 ? g.k * headingThrough(s.yaw, g.way) : 0
      if (k > 0) {
        const by = keptTo(g.off, k, walked, g.aim) - g.off
        par.worldToLocal(to.set(to.x + g.offX * by, 0, to.z + g.offZ * by))
        nx = to.x; nz = to.z
        if (eyes && kk.a === kk.d) s.yaw = turnedAlong(s.yaw, g.way, k, walked)
      }
      // (item 1950: and anywhere else as far off what stands there as he's wide, down the middle where it's narrower: up against the plate rack a third of
      // his head was in it. Not in the cook table's notch, his own place in it)
      if (walked > 0 && k < 1 && BOSS_BED.near && !onRound(nx, nz, true)) {
        par.localToWorld(to.set(nx, 0, nz))
        keptOff(BOSS_BED.near, to.x, to.z, sx, sz, KEPT)
        par.worldToLocal(to.set(to.x + (KEPT[0] - to.x) * (1 - k), 0, to.z + (KEPT[1] - to.z) * (1 - k)))
        const kept = slide(nx, nz, to.x - nx, to.z - nz, may)
        nx = kept[0]; nz = kept[1]
      }
      // (item 1493: his turn at the first gate as he's walked to it by the keys, as on his own ways: coming up to it through its doorway, the
      // staff wait for him; someone else going through it first, he's held FIRST_GATE.hold short of its line (along it as you like, or back)
      // till they're by, or the turn's given up on (game/staff/gateTurn's GATE_TURN.most))
      const L = GATE_LINES[0], kt = keysTurn.current
      if (L) {
        const a = par.localToWorld(SUCK_A.set(s.x, 0, s.z)), b = par.localToWorld(SUCK_B.set(nx, 0, nz))
        const sa = (a.x - L.x) * L.lx + (a.z - L.z) * L.lz, sb = (b.x - L.x) * L.lx + (b.z - L.z) * L.lz
        const across = Math.abs((b.x - L.x) * L.ax + (b.z - L.z) * L.az)
        if (!kt.side && across <= L.half && Math.abs(sb) < Math.abs(sa) && Math.abs(sb) <= FIRST_GATE.wait) kt.side = sb < 0 ? -1 : 1
        if (kt.side && across > L.half + KEYS_TURN_OFF) { gatesLeft(GATE_TURNS, BOSS_TURN_ID); kt.side = 0 }
        if (kt.side) {
          turned = true
          // (item 1687: and a body behind any of the staff waiting there before him on his side, as on his own ways)
          const lag = waitLag(kt.side, sb * kt.side), to = sb * kt.side - lag
          if (!gateGo(GATE_TURNS[0], BOSS_TURN_ID, to, kt.side, performance.now() / 1000, dt, BOSS_TURN)) {
            const least = Math.min(FIRST_GATE.hold, Math.max(0, sa * kt.side - lag))
            if (to < least) { par.worldToLocal(b.set(b.x + L.lx * kt.side * (least - to), 0, b.z + L.lz * kt.side * (least - to))); nx = b.x; nz = b.z }
          }
          if (!GATE_TURNS[0].by.has(BOSS_TURN_ID) && !GATE_TURNS[0].waits.has(BOSS_TURN_ID)) kt.side = 0
        }
      }
      // (item 2026: and at the second, which swings out only, come at from the floor: drawn open by his own hand, a step up to it for that and back again along with it, the keys waiting on it meanwhile)
      const L1 = GATE_LINES[1], kd = keysDraw.current
      if (L1) {
        const b = par.localToWorld(SUCK_B.set(nx, 0, nz)), out = -((b.x - L1.x) * L1.lx + (b.z - L1.z) * L1.lz) / GRILL_SCALE, u = ((b.x - L1.x) * L1.ax + (b.z - L1.z) * L1.az) / GRILL_SCALE
        const now = performance.now(), on = kd.at > 0 && now - kd.at < 250, coming = comesUp(kd.near, -out, u, dt) && out > 0 && Math.abs(u) * GRILL_SCALE <= L1.half
        // (how far round from square to it he is; through his own eyes he looks where he will)
        const square = facesGate(L1), parYaw = Math.atan2(par.matrixWorld.elements[8], par.matrixWorld.elements[10])
        const at = on || coming ? atGate(1, m, on ? kd.to : out, -1, dt, byLine(b, eyes ? square : faced + parYaw, L1, GRILL_SCALE)) : null
        if (at?.hold) {
          if (!on) { kd.to = out; kd.along = u }
          kd.at = now
          standsAt(kd, b.set(L1.x + (L1.ax * kd.along - L1.lx * kd.to) * GRILL_SCALE, 0, L1.z + (L1.az * kd.along - L1.lz * kd.to) * GRILL_SCALE), L1, GRILL_SCALE, at)
          par.worldToLocal(b)
          nx = b.x; nz = b.z
          if (!eyes) s.yaw = turnEase(faced, square - parYaw, dt, 8)
        } else kd.at = 0
      }
      // (item 1950: at what he can't get by, stood still at it)
      if (heldStill(stopped, nx, nz, r.dx || r.dz ? Math.atan2(r.dx, r.dz) : NaN, dt) || still) { nx = stopped.x; nz = stopped.z }
      if (still) { s.x = stopped.x; s.z = stopped.z }
      // (where he is, for the gates to swing open for him as he comes up to one, as they do for the crew)
      BOSS_BED.drivenAt = par.localToWorld(DRIVEN_AT.set(nx, 0, nz))
      const moved = Math.hypot(nx - s.x, nz - s.z)
      s.x = nx; s.z = nz
      s.stride += moved
      speed = moved / Math.max(dt, 1e-4)
      act = 'idle'
      s.t = 0
      away.current = { since: performance.now(), stay: DRIVE_STAY, keys: true }
    } else if (ask) {
      // (the nearest he can come to it: on the aisle, by way of the notch's mouth; with no aisle given, along his walk's line, not behind it)
      let goal: [number, number]
      if (BOSS_TASTE.brought && !drinking) goal = [0, 0]
      else if (aisle) {
        const [mx, mz] = aisle.mouth, [ax, az] = aisle.dir
        const k = Math.max(aisle.range[0], Math.min(aisle.range[1], (ask.x - mx) * ax + (ask.z - mz) * az))
        goal = [mx + ax * k, mz + az * k]
      } else {
        const len = Math.hypot(to[0], to[1]) || 1
        const k = Math.max(0, Math.min(len, (ask.x * to[0] + ask.z * to[1]) / len))
        goal = [(to[0] / len) * k, (to[1] / len) * k]
      }
      const [wx, wz] = bossStep([s.x, s.z], goal, aisle)
      const dx = wx - s.x, dz = wz - s.z
      const d = Math.hypot(dx, dz)
      if (Math.hypot(goal[0] - s.x, goal[1] - s.z) > 0.03) {
        speed = RUN_SPEED
        const stepL = Math.min(d, speed * dt)
        if (d > 1e-6) { s.x += (dx / d) * stepL; s.z += (dz / d) * stepL }
        s.stride += stepL
        turnTo(s, Math.atan2(dx, dz), dt, 9)
        if (drinking) BOSS_DRINK.arrived = false
        else BOSS_TASTE.arrived = false
      } else if (drinking) {
        turnTo(s, Math.atan2(ask.x - s.x, ask.z - s.z), dt, 7)
        if (!BOSS_DRINK.arrived) {
          // (he picks it up off the table: it's in his hand now)
          BOSS_DRINK.arrived = true; BOSS_DRINK.since = T
          const i = FRIDGE_STOCK.out.indexOf(BOSS_DRINK.item as (typeof FRIDGE_STOCK.out)[number])
          if (i >= 0) { FRIDGE_STOCK.out.splice(i, 1); FRIDGE_STOCK.ver++ }
          setDrinkId(BOSS_DRINK.id)
        }
        if (T - BOSS_DRINK.since > DRINK_S.down && T - BOSS_DRINK.since - dt <= DRINK_S.down) setSay({ text: drinkLineText(Math.random(), lang), key: Date.now() })
        if (T - BOSS_DRINK.since > DRINK_S.end) { BOSS_DRINK.at = null; BOSS_DRINK.id = null; BOSS_DRINK.item = null; BOSS_DRINK.arrived = false; setDrinkId(null) }
        act = 'drink'
      } else {
        turnTo(s, Math.atan2(ask.x - s.x, ask.z - s.z), dt, 7)
        if (!BOSS_TASTE.arrived) { BOSS_TASTE.arrived = true; BOSS_TASTE.since = T; BOSS_TASTE.chewing = false; setSay({ text: tasteLineText(Math.random(), lang), key: Date.now() }) }
        // (once he bites in, what he says turns to munching)
        if (BOSS_TASTE.chewing && !chewSaid.current) { chewSaid.current = true; setSay({ text: munchLineText(Math.random(), lang), key: Date.now() }) }
        // (never left standing there: whatever it was is gone by now)
        if (T - BOSS_TASTE.since > TASTE_S + 6) { BOSS_TASTE.at = null; BOSS_TASTE.arrived = false }
        act = 'taste'
      }
      s.t = 0
      // (and when he's done, he runs back to his place and starts his round again from there)
      const runIx = ROUNDS.findIndex((x) => x.act === 'run')
      s.phase = runIx >= 0 ? runIx : 0
    } else if (bows >= 0) {
      // (item 2023: round to them and half a step back, then the bow (below); round and in to his fire again after)
      turnTo(s, bows < BOW_LEN + OWNER_TURN_S - 0.25 ? toThem(m, s.x, s.z) : 0, dt, 8)
      if (aisle) bowStep(s, aisle.mouth, bows, dt)
      s.t = Math.max(0, s.t - dt)
      act = 'bow'
    } else if (grill && OWNER_GRILL.on && m.parent) {
      // (a piece in his hands, the board to the fire or the fire to the plating place: stood where the carry has him in the notch, turned to
      // it, leaning in as he reaches and sets it)
      const at = m.parent.worldToLocal(HAND_AT.copy(OWNER_GRILL.stand))
      // (eased over, at a step's pace at most (the owner's: at x2 he shot across the notch in two or three frames, a jitter), never past it)
      const dx = at.x - s.x, dz = at.z - s.z, d = Math.hypot(dx, dz)
      if (d > 1e-4) { const go = Math.min(d, d * Math.min(1, dt * 8), dt * 1.4); s.x += (dx / d) * go; s.z += (dz / d) * go }
      const f = m.parent.worldToLocal(HAND_AT.copy(OWNER_GRILL.face))
      // (item 1843: to his tongs' rest first, them to be taken up off it for this (or, the torch's, put down))
      if (rh.turn !== null) turnTo(s, rh.turn, dt, 6); else swingTo(s, Math.atan2(f.x - s.x, f.z - s.z), goes.current, dt)
      act = 'hold'
    } else if (!edit && !OWNER_OUT.on && performance.now() < OWNER_GRILL.pierceUntil && m.parent && !asideTo) {
      // (the player skewering something on the board by hand (item 105): he stops where he is, turns to it and pushes the rod through with them)
      const f = m.parent.worldToLocal(HAND_AT.copy(OWNER_GRILL.pierceAt))
      swingTo(s, Math.atan2(f.x - s.x, f.z - s.z), goes.current, dt)
      act = 'pierce'
    } else if (asideTo && act !== 'walk' && !edit && performance.now() < OWNER_GRILL.pierceUntil && m.parent) {
      // (item 1606: out of the research view's way as the player skewers something by hand: turned to watch it, from there)
      const f = m.parent.worldToLocal(HAND_AT.copy(OWNER_GRILL.pierceAt))
      turnTo(s, Math.atan2(f.x - s.x, f.z - s.z), dt, 6)
      act = 'idle'
    } else if (grill && m.parent && performance.now() < OWNER_GRILL.dabUntil) {
      // (seasoning something on the fire: turned to it (item 1829: where it stands, not to the fire's middle), a hand out over it)
      const f = m.parent.worldToLocal(HAND_AT.copy(OWNER_GRILL.dabAt))
      swingTo(s, Math.atan2(f.x - s.x, f.z - s.z), goes.current, dt)
      act = 'dab'
    } else if (grill && performance.now() < OWNER_GRILL.fanUntil) {
      // (the coals fanned a moment, half way through something salted)
      swingTo(s, 0, goes.current, dt)
      act = 'fan'
    } else if (cordFree && (cordPull.current || ((hoodDo === 'on' || hoodDo === 'off') && !fs.move && fs.at !== 'hand'))) {
      // (item 1836) the hood's cord: turned round to his fire first if his back's to it, a hand up to the bead, drawn down till it clicks, let go;
      // switched by the player as he reaches, his hand down again
      const p = (cordPull.current ??= { t: 0, on: hoodDo === 'on', clicked: false, cut: 0, from: null })
      if (p.cut > 0 || (!p.clicked && hoodDo !== (p.on ? 'on' : 'off'))) p.cut += dt
      else if (p.t > 0 || Math.cos(s.yaw) > 0.8) p.t += dt
      pullPose(p.t, PULL_NOW)
      if (p.cut > 0) {
        const k = 1 - THREE.MathUtils.smoothstep(p.cut, 0, CORD_CUT_S)
        PULL_NOW.up *= k; PULL_NOW.drawn *= k; PULL_NOW.turn *= k; PULL_NOW.look *= k
        PULL_NOW.held = false; PULL_NOW.done = p.cut >= CORD_CUT_S
      } else if (!p.clicked && p.t >= PULL_CLICK) {
        p.clicked = true
        switchHood(p.on)
        if (p.on) hoodSay.current = performance.now()
      }
      turnTo(s, CORD.turn * PULL_NOW.turn, dt, 9)
      if (PULL_NOW.done) cordPull.current = null
      act = PULL_NOW.done ? 'idle' : 'cord'
    } else if (cordFree && !driving && !ask && TORCH.who !== 'owner' && lidsDue() && (lidsGoing() || (!fs.move && fs.at !== 'hand' && tongsHome(ts)))) {
      // (item 1972) the seasonings' lids on them, his fire out for the night, or off them again before the doors open: turned round to his fire first
      lidsGo(Math.cos(s.yaw) > 0.8 ? dt : 0)
      turnTo(s, 0, dt, 9)
      act = 'lids'
    } else if (act === 'walk' || act === 'run') {
      // (out along the aisle and back home, by way of the notch's mouth)
      const [gx, gz] = act === 'walk' ? asideTo ?? to : [0, 0]
      const [wx, wz] = bossStep([s.x, s.z], [gx, gz], aisle)
      const dx = wx - s.x, dz = wz - s.z
      const d = Math.hypot(dx, dz)
      speed = act === 'walk' ? WALK_SPEED : RUN_SPEED
      if (Math.hypot(gx - s.x, gz - s.z) < 0.02) {
        s.x = gx; s.z = gz
        // (item 1606: come out of the research view's way, his round goes on there, not on to its next beat)
        if (!asideTo) { s.phase = (s.phase + 1) % ROUNDS.length; s.t = 0; if (s.phase === 0) s.rounds++ }
        speed = 0
      } else {
        const step = Math.min(d, speed * dt)
        if (d > 1e-6) { s.x += (dx / d) * step; s.z += (dz / d) * step }
        s.stride += step
        turnTo(s, Math.atan2(dx, dz), dt, 9)
      }
    } else {
      // (at a stop he turns back to face the fire; on his phone (item 475), round the other way, his back to the work, facing the room (and
      // the player's views: from behind him the phone was hidden by him), a little slower, as one taking a break; and a moment into it,
      // something on it read out, with a face to it)
      // (left by the keys: facing as he was turned, no phone out (item 802: he turned back to the fire the moment they were let go))
      const kept = !!away.current?.keys
      const onPhone = act === 'phone' && !kept
      // (item 1264, the owner's 「在沒營業的狀態下，我發現老闆與員工之間沒甚麼交流」: at his book or looking about, turned to the one of his staff
      // he's having a word with (staff/closedTalk's), as they come in at the door and as they talk; not at the fire, nor wiping the board
      // down (his eyes on it, the word said over his shoulder). Free for a word at those, and wiping)
      const look = kept || edit ? null : ownerLook(sceneNow, m, s.x, s.z)
      const chatTo = act === 'book' || act === 'idle' || act === 'wave' || act === 'look' ? look : null
      if (!kept && !edit && !OWNER_OUT.on && (act === 'book' || act === 'idle' || act === 'wave' || act === 'wipe' || act === 'look')) OWNER_AT.freeAt = performance.now()
      // (item 1233: wiping the board at his side down, turned a little to it; item 1347: looking round the shop, turned to the room as on his
      // phone and a little either way of it)
      const turnFor = onPhone ? Math.PI : act === 'wipe' ? BOARD.yaw : act === 'look' ? Math.PI + LOOK.sweep * Math.sin(s.t * LOOK.rate) : 0
      // (item 1843: to his tongs' rest, his hand on its way there with them or for them)
      if (!kept) turnTo(s, rh.turn ?? chatTo ?? turnFor, dt, rh.turn !== null ? 6 : chatTo !== null ? 4 : onPhone || act === 'look' ? 3.5 : 5)
      // (not while two cats fight outside (item 1208): his ear on them, not what's on it; item 1264: nor while he's having a word with one of
      // his staff)
      // (item 1541: the line chosen as he took it out, its app on the screen since; item 1619: not over his word on being put down, still up
      // to be read (put down off his round he takes his phone out, and what he read off it came over 「我是老闆，不是招財貓啊。」 half a second
      // after it was whole): that time he reads it to himself)
      if (onPhone && !cellNow.current.call && !cellNow.current.order && s.t > 3.2 && s.t - dt <= 3.2 && !CAT_FIGHT.on && performance.now() > OWNER_CHAT.until && performance.now() > movedBy.current.quietTill) {
        const l = (feed.current.line ??= phoneLine(Math.random(), bossNow(false, talkWas.current), saidLast.current.phone))
        saidLast.current.phone = l.zh
        OWNER_CHAT.selfAt = performance.now()
        setSay({ text: lineIn(l, lang), key: Date.now() })
        feed.current.face = l.face; feed.current.faceTill = T + 2.2
      }
      // (item 1238: a moment into his order book, something in it said, with a face to it: no oftener than every BOOK_SAY seconds, beat after
      // beat of it as there are with his staff in)
      if (act === 'book' && !kept && s.t > 2.6 && s.t - dt <= 2.6 && !CAT_FIGHT.on && T - bookNow.current.saidAt > BOOK_SAY && performance.now() > OWNER_CHAT.until
        && performance.now() > movedBy.current.quietTill) {
        bookNow.current.saidAt = T
        OWNER_CHAT.selfAt = performance.now()
        const l = bookSay(Math.random(), bossNow(false, talkWas.current), SHOP_STOCK.count, SHOP_MENU.dishes.map((d) => d.id), saidLast.current.book)
        saidLast.current.book = l.zh
        setSay({ text: lineIn(l, lang), key: Date.now() })
        feed.current.face = l.face; feed.current.faceTill = T + 2.2
      }
      // (item 1951: a call's as long as what's said in it)
      if (s.t > (act === 'phone' && cellNow.current.call ? cellNow.current.len : ph.len)) { s.phase = (s.phase + 1) % ROUNDS.length; s.t = 0; if (s.phase === 0) s.rounds++ }
    }
    if (edit) act = 'idle'
    // (item 1836: taken from the cord before he's done (something to come off the fire, picked up): let go of, and gone back to if it hadn't
    // clicked; his line about it once what he's saying is said and read)
    if (act !== 'cord') { cordPull.current = null; HOOD_CORD.held = false }
    HOOD_NOW.free = cordFree && !driving && !ask && act !== 'hold' && act !== 'pierce' && act !== 'dab' && act !== 'fan'
    if (hoodSay.current > 0) {
      const at = performance.now(), since = at - hoodSay.current
      if (since > CORD.say[1] || !AIR.hood || !open) hoodSay.current = 0
      else if (since > CORD.say[0] && !sayRef.current && !STAFF_TALK.some((w) => (w.id === 'owner' || SPEAKERS.get(w.id) === SPEAKERS.get('owner')) && w.until > at)) {
        hoodSay.current = 0
        OWNER_CHAT.selfAt = at
        setSay({ text: HOOD_ON_LINES[lang][SHOP.day % HOOD_ON_LINES[lang].length], key: Date.now() })
      }
    }
    // ---- gravity: he stands on whatever's under him, and if he's left in the air (put up high in the editor) he drops onto it, with a
    // little bounce; walking, on the floor itself (his frame's), not on what the ray finds under him as he passes (a step's edge, a sack, a
    // door swung open), which had him bob up and down (the owner's); in the notch, on its wooden step, and stepping up onto it and down off
    // it smoothly as he walks
    const deck = aisle?.step
    const out = deck ? (s.x * aisle!.mouth[0] + s.z * aisle!.mouth[1]) / (Math.hypot(aisle!.mouth[0], aisle!.mouth[1]) || 1) : 0
    // (the notch's step under him only in the notch, on its stretch of his round's line (his place to its mouth): `out` is how far along its
    // mouth's way he is, anywhere, and walked by the keys or put down out of it (item 748; item 652's let-go too), along the aisle at the
    // kitchen's side counter it had him stand the step's height over the floor there)
    // (item 1457: walked by the keys, by the dais its edge's slope as his round bottom has it, frame after frame: `slope`)
    const onDeck = !!deck && out < deck.to && onRound(s.x, s.z, true), slope = driving && !onDeck && s.daisWas
    s.daisWas = driving && !onDeck
    if (onDeck) s.ground = deck!.h
    else if (driving) { s.ground = groundAt(m, s.x, s.z); DAIS_ON.on = true; DAIS_ON.up = DAIS_BOARDS.y - DAIS_STAND.top; DAIS_ON.keys = true }
    else if (speed > 0) s.ground = 0
    // (looked for again only when it may have changed: he's stopped somewhere new, or the editor's on (anything under him may be moved) or
    // has just gone off; standing at his place all through business, it was five rays a second through the room for the same answer)
    // (and, moved a little at a time out of the editor (eased about his place at the fire all through business, Roasting's hand on him a few
    // millimetres a frame), no more than PROBE_GAP apart: each a ray down through the whole room, 2.4% of a busy frame's work every frame
    // (item 804's profile); carried and let down, as ever, each frame, to land on what's under him where he's let go)
    else if (s.probeAt < 0 || edit !== s.probeEdit || (edit ? Math.hypot(s.x - s.probeX, s.z - s.probeZ) > 0.005 || T - s.probeAt > 0.2
      : Math.hypot(s.x - s.probeX, s.z - s.probeZ) > 0.005 && (!!carry.current || T - s.probeAt > PROBE_GAP))) {
      s.probeAt = T; s.probeX = s.x; s.probeZ = s.z; s.probeEdit = edit
      // (out of the editor, never up onto what's more than a step over his feet: what he's been put on in it (a table, a crate) he's on
      // already, and stays on; let down from being carried he's over what he drops onto)
      const g = groundBelow(m, s.x, s.z)
      if (edit || g <= s.y + STEP_UP) s.ground = g
    }
    // (item 1546: taken up off the low stool, it pushed back in by his foot as he goes up (stoolNudge))
    const nudge = stoolNudge.current
    if (nudge) {
      const t = (performance.now() - nudge.at) / 1000
      TILL_STOOL_OUT.k = nudge.from * (1 - stoolPullK(STOOL_TUCK.reach + t))
      TILL_STOOL_OUT.at = performance.now()
      if (t >= STOOL_TUCK.s) stoolNudge.current = null
    }
    // (item 1056: off the bench once he's no longer put there (taken up, off to bed from it at closing, sent back): not turned to it on his way)
    // (item 1103: and off the till's seat likewise)
    if (sit.current && (!(away.current?.bench || away.current?.till) || bd.phase !== 'off')) { offStool(); sit.current = null; BOSS_BENCH.k = -1 }
    // (item 1056: let down onto the bench, its seat's what's under him (its boards are in a batch: not found by a ray), turned to face the room)
    const sat = sit.current
    /** (item 1409) where his hands are sent, sat at the counter: a bag of his, a payment, or at rest on it */
    let atCounter: { left: THREE.Vector3; right: THREE.Vector3; arm?: number } | null = null
    if (sat && !carry.current?.on) {
      s.ground = sat.y; s.yaw = sat.yaw
      // (item 1103: in the cashier's chair, he's the one at the till: those paying rung up by him (bar's cashierIn: no one called round to
      // them), turned round to the takeaway stand behind him and back as he hands a bag over it, as the cashier is (Roasting's crewWalk))
      // (item 1409: on the stool by the tablet, the one who takes the cards; on either, turned to what his hands are at (till/paying))
      if (sat.till) {
        const chair = sat.till === 'cashier', bag = bagOf(counterSeat(sat.till))
        if (chair) { TAKEOUT_STAND.cashierAt = performance.now(); COUNTER_WHO.chair = 'owner' } else { COUNTER_WHO.stoolAt = performance.now(); COUNTER_WHO.stool = 'owner' }
        const mine = chair ? PAY_HANDS : STOOL_HANDS, rest = COUNTER_REST[counterSeat(sat.till)]
        atCounter = bag && BAG_OVER.hands ? BAG_HANDS : mine.on ? mine : rest.on ? rest : null
        payTurn.current += ((bag ? 0 : mine.turn) - payTurn.current) * Math.min(1, dt * 10)
        payLean.current += ((bag ? BAG_OVER.lean : mine.lean) - payLean.current) * Math.min(1, dt * 10)
        s.yaw += (bag ? BAG_OVER.turn : 0) + payTurn.current
      }
    }
    // (item 1546: his hands on the low stool's seat's edge, each side of where it's taken hold of (guestbar/register's till-stool-grip), as he pulls it out or
    // pushes it back in: turned to it (above), his left the counter's side of it)
    else if (bedOn && bd.phase === 'till' && (tr?.stage === 'pull' || tr?.stage === 'push') && gripHands()) atCounter = GRIP_HANDS
    // (item 1859: and both on the chair's back's rail as he pulls it out or pushes it in)
    else if (bedOn && bd.phase === 'till' && (tr?.stage === 'sit' || tr?.stage === 'rise') && tr.minded !== 'stool' && TILL_ON.hold > 0.5 && gripHands('chair')) atCounter = GRIP_HANDS
    // (up off it and down by it: his hands still over the counter's top as they rested, along with him; at his sides, one went through the marble's end and the
    // other the stool's leg)
    else if (bedOn && bd.phase === 'till' && tr?.minded && tr.stage === 'rise' && COUNTER_REST[tr.minded].on && m.parent) {
      const r = COUNTER_REST[tr.minded], d = m.parent.localToWorld(DOWN_D.set(s.x, s.y, s.z)).sub(m.parent.localToWorld(DOWN_S.copy(tr.seat))).setY(0)
      DOWN_HANDS.left.copy(r.left).add(d)
      DOWN_HANDS.right.copy(r.right).add(d)
      atCounter = DOWN_HANDS
    }
    if (!sat?.till) payTurn.current = payLean.current = 0
    // (from one of them to another, eased over from where they were in his own frame, to turn with him: after it at a rate, they were thrown 24 cm in a frame)
    if (reachAt.current !== atCounter) {
      reachAt.current = atCounter
      reachT.current = 0
      if (parts.handR) reachFrom.current.r.copy(parts.handR.position)
      if (parts.handL) reachFrom.current.l.copy(parts.handL.position)
    } else reachT.current += dt
    const scale = m.parent?.getWorldScale(new THREE.Vector3()).y || 1
    // (item 748: a jump asked for, on his feet: up he springs (the fall below brings him down, a little bounce as he lands))
    if (kk.jump) { kk.jump = false; if (!bedOn && !carry.current && !OWNER_OUT.on && canJump(s.y, s.ground, s.vy)) s.vy = DRIVE.jump / scale }
    // (walked by the keys, his height his own (a jump, a step down): not held to the floor as on his round's walk)
    if (speed > 0 && !driving) { s.y += (s.ground - s.y) * Math.min(1, dt * 14); s.vy = 0 }
    // (item 1457: on his feet down the dais's edge, as low each frame as his round bottom lets him be (groundAt): not let drop off it through the air
    // each time as off a step, a little bounce as he landed)
    else if (slope && s.vy === 0 && s.y > s.ground && s.y - s.ground < DAIS_FOLLOW) s.y = s.ground
    else if (s.y > s.ground + 1e-4 || s.vy > 0) {
      s.vy -= (9 / scale) * dt
      s.y += s.vy * dt
      if (s.y <= s.ground) { s.y = s.ground; s.vy = s.vy < -1.2 ? -s.vy * 0.28 : 0 }
    } else { s.y = s.ground; s.vy = 0 }
    if (bedOn) { s.y = bedY; s.vy = 0 }
    // (held up off the floor as he's carried (item 635); let go, his fall's the one above, a bounce as he lands)
    if (carry.current?.on) { s.y = s.ground + carry.current.up / scale; s.vy = 0 }
    // (item 1915: over the counters, not in them: the table's guard (HearthGuard) leaves him where he is)
    m.userData.heldOver = !!carry.current && (s.y - s.ground) * scale > CARRY_HOLD.clear * 0.8
    m.position.set(s.x, s.y, s.z)
    m.rotation.y = s.yaw
    // (item 1456: how fast he turned this frame, whatever at, for the turns on his way through his own eyes next frame: a turn he's in carried on
    // into them, not stopped dead; put round at a stroke (sat down at his till, set down where he was carried to), he isn't turning)
    const sp = spin.current
    sp.rate = spinOf(sp.yaw, s.yaw, dt, TURN_RATE)
    sp.yaw = s.yaw
    // (item 1829: swung round to something at his fire only while he's at it: turning some other way, from standing the next time)
    if (!goes.current.turning) goes.current.yaw = 0
    goes.current.turning = false
    // (item 1366: coming to the staff's door to go up the stair behind it, on it, down it and out: drawn in turn with its pane (stairTrip's
    // STAIR_DRAWN); wholly through, only where its doorway's seen, his shadow off (out on the lot behind that wall, where he really is))
    // (item 1391: one of those at it, the stair's pane as all of them have it (stairTrip's atStair: those of the staff who live upstairs too);
    // wholly through, drawn after its doorway's held, not with those at it still half in the room (stairTurn))
    const stairOn = stairBack > -STAIR_NEAR, stairDeep = stairBack > STAIR_DEEP + STAIR_DEEP_LEANT * stairCarry
    atStair('owner', stairOn, stairDeep)
    stairDeepNow.current = stairDeep
    drawnInTurn(m, stairOn ? stairTurn(stairDeep) : 0)
    shadowsCast(m, !stairDeep)
    // (item 1627: and how far behind its pane his feet are, his soft shadow gone before they're at it (scene/effects/BlobShadow): none out on
    // the lot behind that wall)
    m.userData.stairBack = stairBack
    // (item 1366: and his futon in his arms (item 1364's), the same)
    if (ff.obj) {
      const held = ff.on && ff.held > 0
      drawnInTurn(ff.obj, stairOn && held ? stairTurn(stairDeep) : 0); shadowsCast(ff.obj, !(stairDeep && held))
    }
    // (item 1264: where he is (last frame's, as drawn), and whether he's in the shop and his own just now, for a word with his staff with the
    // shop shut (staff/closedTalk's): not at his futon, the bath, the shrine or the till's seat on his way, not out to a cat, not carried, not
    // out on a job (another figure of him walks it), not in the editor)
    OWNER_AT.x = m.matrixWorld.elements[12]; OWNER_AT.y = m.matrixWorld.elements[13]; OWNER_AT.z = m.matrixWorld.elements[14]; OWNER_AT.act = act; OWNER_AT.yaw = Math.atan2(m.matrixWorld.elements[8], m.matrixWorld.elements[10])
    // (item 1347, the owner's 「老闆在閒置時一直在擦桌子?」: the board wants wiping once it's been used, something on it or the shop open (his
    // second cook at it); his wiping (what he's doing in the end, at the board: not taken off it to his futon, a carry, a word) sees it clean,
    // three rounds of his cloth, and it's left be till it's used again)
    if (!edit) boardDirty.current = boardDirt(boardDirty.current, OWNER_GRILL.onBoard > 0 || (open && !closing), act === 'wipe' && wipeBoard ? dt : 0)
    wiped.current = act === 'wipe' && !!wipeBoard
    BOSS_NOW.act = act; BOSS_NOW.t = s.t; BOSS_NOW.dirt = boardDirty.current
    BOSS_NOW.used = OWNER_GRILL.onBoard > 0 || (open && !closing); BOSS_NOW.bed = bedOn
    if (!bedOn && !edit && !OWNER_OUT.on && !catTrip.current && !carry.current) OWNER_AT.hereAt = performance.now()

    // ---- the body: a waddle (up at each step, rocking, leaning in) when moving, breathing when not
    // (item 1441: the waddle eased in as he sets off and out as he stops (game/staff/bossGait), his breathing and his idle sway coming in as it goes:
    // on or off with `moving`, he dropped up to 5.9 cm in the frame he stopped, 9.2 running, and jumped up as much setting off)
    const moving = speed > 0, gait = waddle.current
    gaitStep(gait, s.stride - gait.stride, speed, dt); gait.stride = s.stride
    // (his footfalls' puffs of dust (scene/DustPuffs); not the viewer's copy of him)
    if (!tall.current) { const bx = new THREE.Box3().setFromObject(m); if (!bx.isEmpty()) tall.current = bx.max.y - bx.min.y }
    if (tall.current && m.visible && !(stairBack > 0)) footDust(steps.current, m.getWorldPosition(FEET), moving && !walkOn ? Math.min(1, 0.6 + speed * 0.4) : 0, tall.current, dt, 'boss', Math.floor(gait.ph / Math.PI))
    const run = speed > RUN_FROM
    // (item 1430: down the door's steps to a cat and up them home, each his hop too, less of his bob (game/staff/doorSteps); `firm`, no squash
    // and stretch on them, nor on the bed, its curb or the stepping stone: higher than the earth he crouches on by it)
    const trip0 = bedOn ? catTrip.current : null, onSteps = trip0 ? THREE.MathUtils.smoothstep(trip0.door.at.y - s.y, 0.005, 0.03) : 0
    const firm = trip0 ? onSteps * THREE.MathUtils.smoothstep(s.y - trip0.stand.y, 0.002, 0.012) : 0
    // (and his soft shadow on the step under him, not at his feet; out on the street, on that)
    if (shade.current) {
      const d = trip0?.door, u = d ? d.out.length() : 1
      let over = 0
      if (d) {
        const street = CAT_FEED.groundW && m.parent ? m.parent.worldToLocal(m.getWorldPosition(FEET).setY(CAT_FEED.groundW(FEET))).y : s.y
        over = overTread(((s.x - d.at.x) * d.out.x + (s.z - d.at.z) * d.out.z) / (u * u), (s.y - d.at.y) / u, (street - d.at.y) / u)
      } else if (BOSS_BED.frame && m.parent) {
        // (item 1457: by the dais's edge, his middle off it, up over the customers' floor as his round bottom has him there: his shadow on that floor,
        // not up at his feet over it; walked by the keys, as far down as the customers' floor's boards, his feet's height there)
        daisIn(BOSS_BED.frame, m.parent)
        if (DAIS_ON.on && !overDais(DAIS_STAND, s.x, s.z)) over = Math.max(0, s.y - DAIS_FLOOR.y - (DAIS_ON.keys ? DAIS_BOARDS.y - DAIS_STAND.top : 0))
      }
      // (item 1915: on the floor under him as he's held up, not in the air at his feet)
      if (carry.current && s.y - s.ground > over) over = s.y - s.ground
      shade.current.position.y = -over * u; shade.current.scale.setScalar(shadeSize(over))
    }
    const bob = bobOf(gait) * (1 - (1 - STEPS_BOB) * onSteps)
    // (item 1493: off his turn at the first gate once he's on his way through it no longer, walked or by the keys)
    if (!turned && turnHeld.current) { gatesLeft(GATE_TURNS, BOSS_TURN_ID); keysTurn.current.side = 0 }
    turnHeld.current = turned
    // (item 1493: through the first gate and on along the till counter, drawn in (game/staff/firstGate), eased in and out by a spring; his
    // waddle, his idle sway and breathing and the puff of a face's squash held while he is: each of them his head or belly a few cm wider)
    const sk = suck.current, fg = firstGateLane(), pm = m.parent?.matrixWorld.elements
    let sqTo = 0
    if (fg && pm) {
      const ox = pm[0] * s.x + pm[4] * s.y + pm[8] * s.z + pm[12] - fg.x, oz = pm[2] * s.x + pm[6] * s.y + pm[10] * s.z + pm[14] - fg.z
      sqTo = firstGateIn(ox * fg.outX + oz * fg.outZ, ox * fg.offX + oz * fg.offZ)
    }
    // (item 1646: and through the way in's sliding door, out to a cat at it and in again (game/staff/firstGate's doorIn): his head's as wide as its open
    // way but for 6 cm either side, and it swayed 1.6 cm into the edge of its leaves slid open, his belly 1.8)
    const dl = doorLane()
    if (dl && pm) {
      const ox = pm[0] * s.x + pm[4] * s.y + pm[8] * s.z + pm[12] - dl.x, oz = pm[2] * s.x + pm[6] * s.y + pm[10] * s.z + pm[14] - dl.z
      sqTo = Math.max(sqTo, doorIn(ox * dl.outX + oz * dl.outZ, ox * dl.offX + oz * dl.offZ))
    }
    // (item 1546: and in along behind the low stool to the till's chair, up onto it and down off it, out again (tillTight): the way between the stool's back
    // and the takeaways' bags on the barrel is about as wide as he is, and his belly went 1.5 cm into the stool's back and 2 cm into the bags)
    if (!sat && !!tr && tr.minded !== 'stool' && tillTight(tr, bd.phase, s.x, s.z)) sqTo = 1
    // (item 1646: and where his own way's narrower than he is (game/staff/gateHands' snug, as his hands went along it last frame): between the food
    // waste bin and the prep counter, 0.76 apart, the towel at his waist went 4.6 cm into the bin on his way back from the till, 7.4 home from the
    // cat, turned a little to it, and his belly 2.6 into the prep counter's top. Item 1678: held still there, his waddle, rock and sway, no narrower)
    if (gateHold.current.snug > sqTo) sqTo = gateHold.current.snug
    suckStep(sk, sqTo, dt)
    // (item 1687: and going by one stood aside for him by the first gate closer than a body (roasting/hearthGuard's GATE_SQUEEZE: they turned
    // side on to him as they squeeze past, guestbar/passSqueeze), the owner's 「如果過窄人物就會縮腹彼此讓道」: his hands in by his belly (below) and
    // his waddle held; his size his own (item 1691: never sized)
    const ps = passSuck.current
    suckStep(ps, bedOn ? GATE_SQUEEZE.k : 0, dt)
    const loose = 1 - Math.min(1, Math.max(0, sk.at, ps.at))
    // (item 1458: less of his waddle in the narrow places on his way to the bar's first gate)
    const steady = waddleLeft(gateHold.current) * loose
    const squash = 1 - squashOf(gait) * steady + Math.sin(T * 1.6) * 0.012 * (1 - gait.walk) * loose
    b.position.z = 0
    if (parts.hips) { parts.hips.rotation.x = 0; parts.hips.scale.set(1, 1, 1) }
    // (and Overcooked's squash and stretch, as he starts to say something or his face changes (BOSS_FACE.at); item 1364: not with his futon in
    // his arms, his belly puffed out into it; item 1430: nor over the door's steps, his bottom out wide in them)
    const futonIn = bedOn && ff.on && ff.held > 0
    const [jw, jh] = futonIn ? [1, 1] : jelly((performance.now() - BOSS_FACE.at) / 1000), wide = (2 - squash) * (1 + (jw - 1) * (1 - firm) * loose)
    b.scale.set(wide, squash * (1 + (jh - 1) * (1 - firm)), wide)
    // (item 1225: bent a little to his cook table reaching out over it for the plate or putting it back; walked with upright; item 1430: and
    // over the door's steps as upright without it, called in before he's got to it: leant in, his front's in the step before him)
    const reach = bedOn ? tableLeanOf(ct, bd.phase) : 0, plateIn = bedOn && ((!!ct?.has && (bd.phase === 'toCat' || bd.phase === 'back')) || onSteps > 0)
    // (item 1561: reaching for a piece with his fan on its way, no further than FAN_LEAN: its ways are in his frame)
    const lean0 = bedOn && bd.phase === 'till' ? tillLean.current : sat && !carry.current?.on ? SIT_LEAN + payLean.current * PAY_LEAN : reach > 0 ? reach : moving ? (plateIn ? PLATE_WALK_LEAN : futonIn ? (run ? CARRY_RUN_LEAN : CARRY_LEAN) : LEANT[run ? 1 : 0]) : act === 'hold' ? (fs.move ? Math.min(OWNER_GRILL.lean, FAN_LEAN) : OWNER_GRILL.lean) : act === 'fan' ? 0.11 : act === 'dab' ? OWNER_GRILL.dabLean : act === 'pierce' ? 0.14 : act === 'wipe' ? 0.12 : act === 'phone' || act === 'book' ? 0.1 : act === 'stretch' ? STRETCH.lean * stretchUp(s.t) : 0
    // (item 1366: his futon in his arms up the stair: leant back with it as the stair rises under it (STAIR_LOAD), it over the treads before
    // him; that much where he is on it, not eased after: eased, he was leant back too little coming onto the stair, its far end lower, and
    // the more so hurrying)
    const leanUp = futonIn ? -STAIR_LOAD.lean * stairCarry : 0
    // (item 1972: bent over the ledge a little at the seasonings' lids)
    // (item 2012: and at the fire no further than he may be in all)
    const lean = act === 'lids' ? 0.14 : leanUp ? lean0 * (1 - stairCarry) : grill && !bedOn ? Math.min(lean0, LEAN.hearth) : lean0
    // (item 1827: nor what he's acting out leant him last frame)
    b.rotation.x -= stairLeant.current + actLeant.current
    actLeant.current = 0
    b.rotation.x += (lean - b.rotation.x) * Math.min(1, dt * 8)
    b.rotation.x += leanUp; stairLeant.current = leanUp
    // (item 1225: at his cook table for the plate, from there turning square to it till his hands are back at his sides from it, still where
    // he stands: his idle sway tipped his head 2 cm into his right hand's way up past it)
    const atPlate = bedOn && !!ct && ((bd.phase === 'toCat' && ct.grab < CAT_GRAB_S && bd.d >= ct.at - 1e-6) ||
      (bd.phase === 'back' && (ct.has || ct.stow > 0) && ct.stow < STOW_S && bd.d >= Math.max(0, bd.len - ct.at) - 1e-6))
    swayK.current += ((atPlate ? 0 : 1) - swayK.current) * Math.min(1, dt * 6)
    b.rotation.z = rockOf(gait) * (futonIn ? CARRY_ROCK : 1) * steady + Math.sin(T * 0.7) * 0.025 * swayK.current * (1 - gait.walk) * loose
    // (item 1836: over toward the hood's cord as he reaches up to it)
    if (act === 'cord') b.rotation.z += CORD.roll * PULL_NOW.up
    // (item 1441: on his feet and leant forward, up off them by his bob, or where that's less by as much as has the front of his round foot on the
    // floor (footLift): turned about its middle, leant into his run, that was up to 2 cm in it each time he came down, and in his step at the fire
    // as he leant in over it. Not as he's bent below, over his futon, at the shrine or by the cat, nor sat at the till.
    // Item 1366: on the stair, his hop a tread is his step up; item 1440: his bounce less and less coming to it, not cut off in the doorway)
    // (item 1475: and as he walks on along his futon from its head, its top under his feet)
    const onFeet = !bedOn || walkOn || (bd.phase !== 'lay' && bd.phase !== 'waking' && bd.phase !== 'rise' && bd.phase !== 'pray' && bd.phase !== 'cat' && bd.phase !== 'till')
    // (item 1457: and by the kitchen's dais, up off where he stands (that's for him upright: daisGround, groundAt) as much more as has none of him in its
    // edge as he's leant, rocked and squashed just now (game/world/daisEdge's daisNeed): leant into his run up to it, his front went 6 cm lower)
    b.position.y = Math.max(Math.max(bob, onFeet ? footLift(b.rotation.x, b.rotation.z, b.scale.x, b.scale.y) : 0) * bounceLeft(stairBack), onFeet ? daisLift(m, s, b) : 0)
    // (item 1440: leant by the staff's door and the stair's foot, rocked onto the back of his round foot (leant forward, its front), not about
    // its middle: up off the floor by as much of it as was in it, his futon with him (futonHeld))
    const stairDoor = stairOn ? staffDoorOf(m) : null
    if (stairDoor) b.position.y += heelLiftAt(stairDoor, m, stairBack, b.rotation.x, stairGait)
    // (a little hop of joy as he waves)
    if (act === 'wave') b.position.y += Math.max(0, Math.sin(s.t * 5)) * 0.015
    // (item 444: on his futon: lain back about his feet onto his back, lifted onto it by his back's depth; breathing slow asleep; bent over it
    // as he spreads it out and folds it up)
    // (item 1274: his head's nod, as he bows at the shrine; item 1285: and turned on his pillow as he sleeps)
    let nod = 0, turn = 0, tossRoll = 0
    // (item 1836: his face up and round to the hood's cord as he reaches for it, up at the hood as it starts)
    if (act === 'cord') { nod = CORD.up * PULL_NOW.look; turn = CORD.head * PULL_NOW.turn }
    else if (act === 'lids') nod = 0.2 * Math.max(lidsReach(true), lidsReach(false))
    // (item 1569: rolled about his length only as he's turned over asleep (below))
    b.rotation.y = 0
    // (item 1475: none of him under the quilt to lift it, but as he lies there (below))
    const Q = QUILT_UNDER
    Q.sit = 0; Q.heave = 0; Q.face = 0; Q.roll = 0; Q.slip = 0; Q.shakes.fill(Infinity)
    // (item 1616: bare-headed in his nightwear (item 1568), lain flatter and lower (layFromHead's LIE_BARE))
    const bare = DRESS.yukata, tilt = lieTiltOf(bare)
    // (item 1475: his breath asleep (below), eased in as he falls asleep and out as he wakes, 3 a second: put straight in and out, as he woke
    // he came up 1.6 cm in a frame and 1.7 % wider, as much as it had him just then (up to 1.9 cm and 2 %))
    // (item 1635: lying awake, a waking man's lighter breath)
    breathK.current += ((bedOn && bd.phase === 'sleep' ? (BOSS_RESTLESS.now ? AWAKE_BREATH : 1) : 0) - breathK.current) * Math.min(1, dt * 3)
    // (item 1635: lying awake down here: how he's turning over, and how far up on his elbows he is (game/staff/bossWorry's elbowsPose), for
    // his pose and his hands below)
    const restless = bedOn && bd.phase === 'sleep' ? BOSS_RESTLESS.now : null, restToss = restless ? BOSS_RESTLESS.toss : null
    const elbows = elbowsPose(restless, EL_POSE)
    if (bedOn) {
      // (item 1364: bowed over it as he folds it and takes it up, as far as the rise has him (bd.bow); item 1378: and as he lays it out, as far
      // as the stack before him lets him (the lay's: bowed 0.5 whatever was before him, his belly went into it))
      const bend = (bd.phase === 'lay' && bd.lie === 0) || bd.phase === 'rise' ? bd.bow ?? 0 : 0
      const legs = bd.legs ?? 0
      if (bd.lie > 0 || legs > 0) {
        // (item 624: stirring, he sits up a little and lies down again; shaken, he wobbles where he lies)
        // (items 1110, 1111, the owner's 「起來的樣子也很像不倒翁」: his body turned back about his feet as before, his hips' part turned forward
        // again by as much with his legs out, so it lies along the futon as he sits up; and his feet moved for his hips to stay where they lay:
        // sat up about his middle, not stood up stiff about his feet at the futon's foot)
        // (item 1475: lain back short of flat, his head up on his pillow (game/staff/layFromHead))
        // (item 1635: up on his elbows lying awake, as far of the way to sitting up as WORRY.elbows: sat up about his middle as he stirs)
        const th = bd.lie * (1 - stirUp(bd)) * (1 - WORRY.elbows * elbows.up) * (Math.PI / 2 - tilt) - (bd.lean ?? 0)
        b.rotation.x = -th
        // (item 1285: his face to the room as he's all but flat on his back, straight again as he sits up)
        // (item 1569, the owner's 「然後老闆睡眠時，會翻身說夢話。」: over on his side asleep (game/staff/sleepTurn): his round body rolled about
        // its length (none of it deeper into the mattress for it, the ball of him), his face round on its pillow to that side (its turn on
        // his neck what's left of that past his body's); eased back onto his back as he wakes)
        // (item 1635: lying awake, turned over as RESTLESS_TOSS has him; his face straight ahead as he comes up on his elbows)
        const flat = THREE.MathUtils.smoothstep(bd.lie * (1 - stirUp(bd)) * (1 - WORRY.elbows * elbows.up), 0.75, 1), side = bd.roomSide ?? 1
        const over = bd.phase === 'sleep' && TOSS_DEV.force !== null ? TOSS_DEV.force : restToss ? rollAt(restToss.from, restToss.to, restToss.t, RESTLESS_TOSS)
          : bd.phase === 'sleep' && bd.toss ? rollAt(bd.toss.from, bd.toss.to, bd.toss.t)
          : (bd.phase === 'waking' || bd.phase === 'rise') && bd.wakeRoll ? bd.wakeRoll * (1 - THREE.MathUtils.smoothstep(bd.t, 0, 0.6)) : 0
        // (back on it by then: none left over for a rise later, from its start)
        if (bd.wakeRoll && bd.t >= 0.6 && (bd.phase === 'waking' || bd.phase === 'rise')) bd.wakeRoll = 0
        tossRoll = side * over * TOSS.roll * flat
        // (item 2030, the owner's 「在搖醒老闆的時候，棉被被拉動的樣子很怪」: shaken, his shoulders rock over and back and settle (game/staff/sleepQuilt's
        // shoulderRock), his head a moment behind them, the quilt after them; it was a tremble of all of him, 7 a second, on and off)
        shookOf(bd)
        let rocked = 0, behind = 0
        for (const t of SHOOK) { rocked += shoulderRock(t); behind += shoulderRock(t - HEAD_LAG.s) }
        b.rotation.y = tossRoll - SHAKE.roll * rocked
        turn = side * faceTurn(over, SLEEP_TURN) * flat - tossRoll
        Q.sit = Math.max(0, Math.min(LAP.sat, Math.PI / 2 - lieTiltOf(true) - th))
        Q.face = -(turn + tossRoll); Q.roll = -tossRoll
        for (let i = 0; i < SHOOK.length; i++) Q.shakes[i] = SHOOK[i]
        // (slipped down off his face, it's back with the rest of it as it's put back to his lap)
        Q.slip = (bd.slip ?? 0) * THREE.MathUtils.clamp((ff.cover - COVER_SIT) / (1 - COVER_SIT), 0, 1)
        turn += SHAKE.roll * HEAD_LAG.of * (rocked - behind)
        if (parts.hips) parts.hips.rotation.x = -(Math.PI / 2 - th) * legs
        const c = Math.cos(th), sn = Math.sin(th)
        b.position.z = legs * (-hipJ.y - (-hipJ.y * sn + hipJ.z * c))
        b.rotation.z = SHAKE.sway * rocked
        // (item 1475: and up off the futon by as much as has none of him in it, sitting down and lying back (layFromHead's lieLift); asleep,
        // by as much again as his breath swells him down into it)
        // (item 1569: and heaved up a little as he goes over, the quilt with him)
        // (item 1635: lying awake, heaved up more as he goes over, quicker; and a sigh's breath drawn in and let out slow (bossWorry's sighBreath))
        const br = Math.sin(T * 1.3) * 0.02 * breathK.current
          + (restToss ? RESTLESS_TOSS.heave * heaveAt(restToss.t, RESTLESS_TOSS) : bd.phase === 'sleep' && bd.toss ? TOSS.heave * heaveAt(bd.toss.t) : 0)
          + (restless ? SIGH.depth * sighBreath((performance.now() - BOSS_RESTLESS.said.at) / 1000) : 0)
        b.position.y = Math.max(bd.lie, legs) * LIE_LIFT * bd.bar + legs * (hipJ.z - (hipJ.y * c + hipJ.z * sn))
          + (lieLift(legs, th / (Math.PI / 2 - tilt), bare) + BREATH_UP * br) * bd.bar
        // (item 1475: and of his size only his breath asleep, none of what he has standing (his idle sway, his waddle's squash, the squash and
        // stretch of his face changing: his eyes shut as he lies back, open as he wakes): down on his futon, widened by it, his back went 3.9 cm
        // into the mattress as he lay back)
        // (from his standing size as he begins to sit, all of it gone a fifth of the way down: put straight at it, he was as much shorter or
        // taller in a frame as his idle breath had him standing, 1.2 % at the most)
        const sat0 = THREE.MathUtils.smoothstep(Math.max(bd.lie, legs), 0, 0.2)
        b.scale.set(THREE.MathUtils.lerp(b.scale.x, 1 + br, sat0), THREE.MathUtils.lerp(b.scale.y, 1, sat0), THREE.MathUtils.lerp(b.scale.z, 1 + br * 1.4, sat0))
        // (item 1568: waking, a breath drawn in before he sits up, his chin tucked, squashed a little (the anticipation); stretched up as he
        // stretches, leant back a little)
        if (bd.phase === 'waking') {
          const wb = wakeBeat(bd.t, !!bd.wakeRush)
          const g = wb.phase === 'sit' ? wakeGather(wb.k) : 0, up = wb.phase === 'stretch' ? wakeStretchUp(wb.k) : 0
          b.scale.y *= 1 - WAKE_SIT.squash * g + WAKE_STRETCH.grow * up
          b.scale.x *= 1 + WAKE_SIT.squash * 0.5 * g
          b.scale.z *= 1 + WAKE_SIT.squash * 0.5 * g
          b.rotation.x -= WAKE_STRETCH.lean * up
          nod = WAKE_SIT.tuck * g
        }
        // (item 1635: up onto his elbows lying awake: a breath caught before he comes up, his chin tucked, squashed a little (the anticipation);
        // his round body settling into the mattress as he's back down (the follow-through))
        if (restless) {
          const g = elbows.gather + elbows.land
          b.scale.y *= 1 - WAKE_SIT.squash * g
          b.scale.x *= 1 + WAKE_SIT.squash * 0.5 * g
          b.scale.z *= 1 + WAKE_SIT.squash * 0.5 * g
          nod = WAKE_SIT.tuck * elbows.gather
        }
        // (item 1475: what's under the quilt, for its middle to go up and down with)
        Q.heave = CHEST_BY_BREATH * br
        quiltAs(QUILT_NOW, ff.cover, ff.turned, ff.fold, Q)
      } else if (bend) {
        // (item 1455, the owner's 「不准穿模」: up on the front of his round foot as he's bowed, by as much as has it on the floor (bossGait's
        // footLift, as leant into his run, item 1441), his bob's if that's more: bowed about its middle, its front went 5.6 to 5.9 cm into the
        // floor folding it, 6.4 to 6.8 laying it out. His bow eased in and out (futonBow's), his height goes with it)
        // (item 1475: laying it out, from the lean he's still in as it begins, eased out under it till his bow's the more (as crouching by
        // the cat): come to the futon's head end straight off his walk, leant into it 0.08 and that eased out over a third of a second, the
        // bow put straight at its own, 0 to begin with, had him upright in a frame and bowing again the next, 3 degrees. Folding it in the
        // morning as it was)
        // (item 1489: and rolling it up in the morning, come to its head off it walking now and turned round there: the same, as he bows into it.
        // Not as he comes up from it taking it up (liftPose's bend): as quick as that, not eased after it)
        b.rotation.x = bd.phase === 'lay' || (bd.phase === 'rise' && riseBeat(bd.t).phase === 'fold') ? Math.max(bend, b.rotation.x) : bend
        b.position.y = Math.max(b.position.y, footLift(b.rotation.x, b.rotation.z, b.scale.x, b.scale.y))
      } else if (bd.phase === 'pray') {
        // (item 1274, the owner's 「鞠躬的樣子過於生硬」: bent at his waist (as he crouches by the cat, without the squat), not tipped over
        // stiff about his feet: his hips' part kept upright, the joint between held where it is; his chest up a moment before each bow, down
        // quick and slowing, held, up slow to begin with and a touch past upright (prayBeat); his head a moment behind his body each way)
        const pb = prayBeat(bd.t, undefined, bd.prayHold), th = pb.bow * PRAY_BOW, cs = Math.cos(th), sn = Math.sin(th)
        b.rotation.x = th
        if (parts.hips) parts.hips.rotation.x = -th
        b.position.y += hipJ.y * (1 - cs) + hipJ.z * sn
        b.position.z = hipJ.z * (1 - cs) - hipJ.y * sn
        nod = pb.nod * PRAY_BOW * NOD_SHARE
      }
      // (item 1204: crouched by the cat: bent forward at his waist, his hips' part kept upright and folded down under him (shorter and wider: his
      // legs bent), the joint between held where it comes down to: nothing of him goes forward into the street, his feet stay on it)
      else if (bd.phase === 'cat' && ct) {
        const c = easeIO(crouchOf(ct.t, ct.order)), near = feedBeat(ct.t, ct.order), over = near.beat === 'rub' ? rubNear(rubHand(near.k).out) : 0
        const th = Math.max(CAT_LEAN * c + RUB_LEAN * over + PET_LEAN * easeIO(ct.near ?? 0), b.rotation.x), sq = 1 - CAT_SQUAT * c, cs = Math.cos(th), sn = Math.sin(th)
        b.rotation.x = th
        if (parts.hips) { parts.hips.rotation.x = -th; parts.hips.scale.set(1 + CAT_SQUAT * 0.5 * c, sq, 1 + CAT_SQUAT * 0.5 * c) }
        b.position.y += hipJ.y * (1 - cs) + hipJ.z * sn - hipJ.y * (1 - sq)
        b.position.z = hipJ.z * (1 - cs) - hipJ.y * sn
        // (item 1893: turned from it, that shoulder leading, his face still to it)
        turn = -HEAD_TO * Math.atan2(Math.sin(s.yaw - ct.yaw), Math.cos(s.yaw - ct.yaw)) * c
      }
    }
    // (item 2023: bowing to a customer kept waiting; or his head round to one as he says a word to them, a nod with it)
    if (act === 'bow') nod = bowBody(b, parts.hips, hipJ, bows, Math.hypot(s.x, s.z))
    else if (hails >= 0 && !moving) { const h = hailHead(hails, toThem(m, s.x, s.z) - s.yaw); nod += h.nod; turn += h.turn }
    // (item 1827, the owner's 「3D 人物，表情變化不太明顯，請做得活潑一點」: what's come over him acted out (game/staff/moodCues' bossCue,
    // data/moodActs), the whole of him with his face, as his staff's is: glad of the money in, cross telling one of them off, in a flurry as a customer
    // near him complains, in tears over the debt, jumping at the thunder. Over whatever he's at, as far as that leaves him room (his hands stay at
    // his fire, his phone, his book); not at his futon, the shrine, the cat, nor carried about, nor seen from out of his own eyes. Hidden while the copy
    // of him's out on the floor, he's at whatever that one's at: half way through a cheer as he's back at his fire, he's at it there too)
    const A = (actor.current ??= newActor(4.2, 'owner'))
    if (edit || (bedOn && bd.phase !== 'till') || carry.current || ownEyes()) CUE.mood = null
    else bossFeels(performance.now() < BOSS_FACE.until ? BOSS_FACE.face : null, m, A)
    {
      const work = act === 'hold' || act === 'dab' || act === 'pierce' || act === 'taste' || act === 'drink', easy = act === 'tongs' || act === 'fan' || act === 'book' || act === 'phone' || act === 'wipe'
      ACT_ROOM.head = act === 'taste' || act === 'drink' ? 0.3 : 1
      ACT_ROOM.dip = act === 'phone' || act === 'book' ? HELD_DIP : 1
      // (on the waiting bench the wall's right behind him, as those waiting)
      ACT_ROOM.near = BOSS_BENCH.k >= 0 ? 0 : sat ? BESIDE : 1
      ACT_ROOM.wide = moving ? 0 : 1
      ACT_ROOM.body = bedOn || act === 'stretch' || act === 'cord' || act === 'bow' ? 0 : work || sat ? 0.35 : moving ? 0.7 : easy ? 0.8 : 1
      ACT_ROOM.up = ACT_ROOM.body < 0.7 || loose < 0.9 ? 0 : ACT_ROOM.body
      ACT_ROOM.r = ACT_ROOM.l = handsFree.current && !sat && loose > 0.9 ? 1 : 0
      ACT_ROOM.spin = ACT_ROOM.body === 1 && ACT_ROOM.r ? TO_SIGHT.stand : 0
      CUE.mood = quietly(CUE.mood, ACT_ROOM.spin > 0, A.want)
    }
    sight(A, m, camera)
    const showing = actOut(A, 'owner', CUE.mood, ACT_ROOM, performance.now() / 1000, dt, CUE.size, CUE_IN.jolted ? 0 : undefined, false, CUE.weight)
    if (showing) { layBody(A.p, b, BOSS_TALL); actLeant.current = A.p.lean } else upright(b)
    // (item 1951: his phone's light on it, last frame's)
    washHead(skin.of, skin.wash, showing ? A.s.mood : null, showing ? A.p.tint : 0, 0, null, cell.e ? cell.glow : null)
    // (item 1364: his folded futon in his arms, taken up or carried: where it is as he's drawn this frame, his palms on it (futonHeld))
    const futonHands = futonIn && futonHeld(b, m, bd.phase === 'rise', stairCarry)
    // (item 1110, the owner's 「很像睜眼睡」: his glasses off as he lies back; item 1675, the owner's 「眼鏡放旁邊」: put down on the mattress at
    // his right of the pillow (staff/specsAside), not shrunk away, and taken up and put on again of a morning as he's done stretching; his
    // eyes a 3 each from as they come off to as they're on again)
    // (item 1773: his face bare by what's said of them each frame, here and in the room upstairs while it's drawn (bossSpecs))
    const sg = parts.glasses
    if (sg) {
      const off = bedOn && !!bd.specs, so = specsOff.current, now = performance.now()
      if (off !== so.off) {
        so.off = off
        putSpecs(sg, off, off ? scene.getObjectByName('boss-futon') ?? null : null, so, now)
      } else if (!off && specsAway(sg, so)) putSpecs(sg, false, null, so, now)
      stepSpecs(sg, so, now)
      const say = specsSay.current
      say.off = so.off; say.coming = !so.off && !!so.from
      bossSpecs('shop', say)
    } else bossSpecs('shop', null)
    // (item 1568, the owner's 「睡覺如果有更衣，頭巾要拆下」: his tenugui off with his day's clothes of a night, his hair over his crown then;
    // of a morning brought down over his head as his hands go up its sides before the staff's door, a little loose, settled onto it, the knot
    // pulled tight after (game/staff/bossBand)
    const bnd = bandOf({ yukata: DRESS.yukata, phase: bedOn ? bd.phase : 'off', changed: !!bd.nightwear,
      tie: bedOn && bd.phase === 'tie' ? bd.t / tieS(!!bd.rush) : 1 })
    if (parts.band) { parts.band.scale.setScalar(bnd.on > 0 ? bnd.size : 0); parts.band.position.set(bandAt.x, bandAt.y + bnd.lift, bandAt.z) }
    if (parts.nightHair) parts.nightHair.scale.setScalar(bnd.hair ? bnd.hairSize : 0)

    // ---- (item 1561) his fan: where it is and its move under way (game/staff/bossFan), by what he's at; drawn with his right hand below
    {
      const sd = OWNER_GRILL.stood, fp = parts.fan?.parent
      // (where its holder has it, his fan's node's frame: his own drawn just there as it's taken up or let go; kept while the player has it)
      if (sd && fp) { holderPose(sd, fp, FAN_FROM.holder); fh.known = true }
      // (near enough its holder to reach it: his feet's middle to its own, flat, the world's; and before him, not behind (below))
      let near = false
      if (sd && fh.known && m.parent) {
        m.parent.localToWorld(FAN_W.set(s.x, s.y, s.z))
        sd.getWorldPosition(FAN_W2)
        const d = Math.hypot(FAN_W.x - FAN_W2.x, FAN_W.z - FAN_W2.z)
        near = d < FAN_REACH
        if (import.meta.env.DEV) FAN_PIN.d = d
      }
      FAN_IS.dressed = !DRESS.yukata
      FAN_IS.seen = m.visible
      FAN_IS.business = open && !closing
      FAN_IS.bothHands = act === 'hold' || act === 'pierce'
      FAN_IS.free = !!sd
      // (at his place, nothing else out of his hand's way: off his waist into its holder only while he's free, not at his book or his phone)
      FAN_IS.atHolder = near && FAN_FROM.holder.p.z > 0 && !bedOn && !carry.current && !driving && !ask && !away.current && !OWNER_OUT.on
        && (fs.at !== 'waist' || fanLate || act === 'idle' || act === 'look' || act === 'wave' || act === 'tongs' || act === 'fan') && ts.move === null
      // (no fan to fan with: in the player's hand, or in its holder out of his reach. Stood easy instead; item 1843: or that hand at his tongs' rest)
      if (act === 'fan' && (ts.move !== null || !canFan(fs, FAN_IS))) act = 'idle'
      FAN_IS.fanning = act === 'fan'
      if (!edit) fanStep(fs, FAN_IS, FAN_PIN.on ? 0 : dt)
      if (import.meta.env.DEV) { FAN_PIN.st = fs; FAN_PIN.is = FAN_IS }
      // (his right hand busy with it: what else it would be at waits)
      if (fs.move && FAN_WAITS.has(act)) act = 'idle'
    }

    // ---- (item 1843) his tongs: on their rest by his place, in his hand, or put down there and taken up off it by his hand (game/staff/tongsRest), by what he's
    // at; that hand drawn with it below
    {
      const own = parts.tongs?.parent, F = REST_FOR
      const far = own && lieAt(own, REST_AT, REST_Q) ? Math.hypot(REST_AT.x, REST_AT.z) : Infinity
      REST_IS.near = far < (ts.move ? REST_HAND.on : REST_HAND.reach)
      F.at = act === 'idle' && waits ? waits : act === 'bow' ? 'idle' : act
      F.duty = onDuty; F.closing = closing
      F.has = ts.at === 'hand'; F.takes = ts.move === 'up'
      F.other = TORCH.who === 'owner' || OWNER_OUT.on
      // (asked for on the floor or somewhere else, and nothing left at his fire for him to see to first; kept from what he's to taste or drink too long by it, no
      // more of it)
      F.asked = isDue(OWNER_DUE, SEEN.ms) || seenLately(rh.asked, DUE.kept)
      F.done = !OWNER_GRILL.toDo || (rh.since >= 0 && SEEN.ms - rh.since > REST_HAND.most)
      F.near = REST_IS.near
      REST_IS.want = tongsWanted(F)
      REST_IS.apart = !REST_IS.near && Number.isFinite(far) && Math.hypot(s.x, s.z) < 0.6
      REST_IS.seen = m.visible && !edit
      const can = !fs.move && fs.at !== 'hand' && goes.current.over <= 0 && !bedOn && !carry.current && !driving && !sat
      REST_IS.free = can && Math.abs(Math.atan2(REST_AT.x, REST_AT.z)) < REST_HAND.round
      tongsStep(ts, REST_IS, dt)
      TONGS_HAND.busy = ts.move !== null || ts.at === 'hand'; TONGS_HAND.move = ts.move; TONGS_HAND.t = ts.t
      // (turned toward it on his way there, and back again only once his hand's up over the seasonings beside it)
      const goesTo = ts.move === null ? can && REST_IS.near && REST_IS.want !== (ts.at === 'hand') : turnedToRest(ts)
      rh.turn = null
      if (goesTo && REST_IS.seen && own && m.parent) {
        m.parent.worldToLocal(own.localToWorld(REST_AT))
        rh.turn = Math.atan2(REST_AT.x - s.x, REST_AT.z - s.z) * REST_HAND.turn
      }
      // (what the floor's jobs wait for as they ask for him: his hands empty, or he's not to be seen here; item 1977: and the stock there is for him to ring in rung in: that before the next of
      // them, home from the last)
      OWNER_DUE.clear = !ringsHim() && (!REST_IS.seen || (tongsDone(ts) && !OWNER_GRILL.toDo && !fs.move && fs.at !== 'hand' && !cordPull.current && act !== 'lids' && act !== 'bow'))
    }

    // ---- (item 1829, the owner's 「目前的動作太過拘束、死板，尤其是正在燒烤的時候」) what he acts out over it (staff/bossActing): the whole of him first, before
    // his hands are put where they're to be, so they're there whatever he leans; then up off his round foot again as far as he's leant now. Not
    // the camera's own body through his eyes (his hands and his head as ever)
    const acts = (acting.current ??= newBossActing())
    ACTS_NOW.him = m; ACTS_NOW.clock = T
    ACTS_NOW.duty = grill && !moving && !sat && !bedOn && !carry.current && !driving && !asideTo && !fs.move && fs.at !== 'hand' && !ts.move
    ACTS_NOW.tongs = ts.at === 'hand' && !ts.move
    ACTS_NOW.feels = showing
    ACTS_NOW.fanning = fs.at === 'hand' && !fs.move
    // (item 2026: at a door, his hand on it; up the stair and down it; over the cat with its supper; up to the hood's cord; at his phone)
    ACTS_NOW.said = bedOn ? doorWalk.current?.act ?? stairSaid ?? (bd.phase === 'cat' && catTrip.current && crouchOf(catTrip.current.t, catTrip.current.order) > 0.6 ? FEEDS : null)
      : act === 'cord' && cordPull.current && !cordPull.current.cut ? pullActs(cordPull.current.t)
        : act === 'phone' && cell.k > 0.5 && !cell.laid ? (cell.does.ear > 0.5 ? CALLS : SWIPES) : null
    const a = bossActs(acts, act, ACTS_NOW, edit ? 0 : dt), rest = acts.rest.id, acted = !atEase(acts.player)
    if (bedOn) unbent(ACTS_NOW.said?.id, a)
    if (acted && !ownEyes()) {
      layBodyActing(a, b, null)
      actLeant.current += a.nod + a.bend * 0.6
      b.position.y = Math.max(b.position.y, onFeet ? footLift(b.rotation.x, b.rotation.z, b.scale.x, b.scale.y) : 0, onFeet ? daisLift(m, s, b) : 0)
    }
    bossLooks(acts, b, grill && !moving && !bedOn && (act === 'hold' || act === 'dab' || act === 'fan' || (!rest && (act === 'tongs' || act === 'idle'))), dt)

    // ---- his phone (item 1951: a spell at it by everybody's own table of it; now and then a call to the market instead, its lines as he comes to them; anything else for him to be at and
    // it's on its way to his pocket as his hands go to that (scene/people/crewPhone's phoneStep))
    const cn = cellNow.current, toRing = ON_ORDER.orders.asked?.by === 'owner' ? ON_ORDER.orders.asked : null
    // (item 1977: how he is to ring an order in: free, at what he can leave (stood out of the research view's way, what's on the fire is the player's; his own fish on it, while that wants
    // nothing of his hands: his phone's had him by it before); down at the market; gone to bed or upstairs; else his hands are full. Asked to, his phone out for it (up from what he was
    // reading on it to his ear, if it's in his hand), each supplier told what's wanted of them, hung up: ordered. Taken from it in the middle, it's put through as it is. Asked with his
    // hands full, he says he'll get to it)
    if (!edit) {
      TAKING.ownerAt = performance.now()
      TAKING.owner = MARKET.trip.phase === 'away' ? 'market' : bedOn && !SOON_BACK.has(bd.phase) ? 'off'
        : !bedOn && !sat && !carry.current && !driving && !ask && !OWNER_OUT.on && !TORCH.light && (SELF_GRILL.on ? OWNER_GRILL.over > 0 && !OWNER_GRILL.toDo : asideTo || !OWNER_GRILL.over) && RINGS_FROM.has(act) ? 'free' : 'busy'
      if (toRing && toRing.call === null && cn.asked !== toRing.at) {
        cn.asked = toRing.at
        const l = orderWords(lang).busy
        if (TAKING.owner === 'busy' && MARKET.trip.phase !== 'coming') STAFF_TALK.push(crewWord(performance.now() + 0.4, 'owner', l[Math.floor(Math.random() * l.length)], 1800))
      }
    }
    if (toRing && !cn.order && act === 'phone' && TAKING.owner === 'free') {
      ringUp()
      const vans = vansOf(toRing.goods), n = vans.length
      cn.call = null
      cn.order = { vans, told: -1, hung: false, e: { seed: Math.floor(Math.random() * 1e6), at: CREW_PHONE.has('owner') ? orderCall(n)[0][1] : 0, len: callS(n), habit: 'any', own: true, call: 'out', who: CALLED.market, round: orderCall(n) } }
      CREW_PHONE.set('owner', cn.order.e)
    }
    const ro = cn.order
    if (ro) {
      // (out of the research view's way with it at his ear, the player just come to the grill)
      const there = (act === 'phone' || (act === 'walk' && !!asideTo)) && CREW_PHONE.get('owner') === ro.e, told = toldOf(ro.vans.length, ro.e.at).n
      if (there) TAKING.seen = performance.now()
      if (there && told > ro.told && toRing) {
        ro.told = told
        OWNER_CHAT.selfAt = performance.now()
        setSay({ text: orderWords(lang).call(ro.vans[told], goodsSaid(partOf(toRing.goods, ro.vans[told]), lang, 2), minutesNow() % 1440), key: Date.now() })
      }
      if (!ro.hung && (!there || ro.e.at >= hungUpAt(ro.vans.length))) { ro.hung = true; if (toRing) hangUp() }
      if (!there || ro.e.at >= ro.e.len) { CREW_PHONE.delete('owner'); cn.order = null }
    } else if (act === 'phone' && !CREW_PHONE.has('owner')) {
      const seed = Math.floor(Math.random() * 1e6), calls = !SELF_GRILL.phone && callsMarket(cn.nth++)
      const one = calls ? dealFit(cn.packs, PHONE_CALLS.market.length, (i) => callFits(PHONE_CALLS.market[i], getClock().minute), Math.random) : -1
      cn.call = one >= 0 ? PHONE_CALLS.market[one] : null
      cn.line = 0; cn.beat = -9
      cn.len = cn.call ? callLen(cn.call, 'out') : SELF_GRILL.phone ? 90 : ph.len
      CREW_PHONE.set('owner', { seed, at: 0, len: cn.len, habit: 'news', own: true, reads: !cn.call, call: cn.call ? 'out' : undefined, who: CALLED.market })
    } else if (act !== 'phone') CREW_PHONE.delete('owner')
    const phoning = phoneStep(cell, 'owner', dt, true, HIS_OWN_TIME, b)
    if (phoning && cn.call && act === 'phone' && cell.span.n !== cn.beat) {
      cn.beat = cell.span.n
      const b = cell.span.beat, l = b === 'hello' ? cn.call.hello : b === 'bye' ? cn.call.bye : b === 'talk' ? cn.call.says[cn.line++] ?? CALL_MORE[deal(cn.more, CALL_MORE.length, Math.random)] : null
      if (l) { OWNER_CHAT.selfAt = performance.now(); setSay({ text: l[lang === 'zh' ? 0 : lang === 'ja' ? 1 : 2], key: Date.now() }) }
    }
    // (over it a little, his shoulders going as it makes him laugh, his weight to one side and the other as he talks into it)
    if (phoning) {
      const d = cell.does, k = cell.k
      b.rotation.x += cell.pose.lean * k; b.rotation.z += 0.02 * d.pace * k
      b.position.y += 0.006 * (1 + d.shake) * Math.min(1, Math.abs(d.shake) * 4) * k + 0.022 * d.step * k
    }
    b.position.x = phoning && !cell.laid ? PHONE_STEP * cell.does.pace * cell.k : 0

    // ---- the hands
    // (item 1951: from where he has them, not where his phone had them last frame)
    cellUndo(cell, parts.handR, parts.handL)
    // (item 1827: from where he has them, not where what he acted out last frame had them)
    if (actHands.current.on) {
      const k = actHands.current
      parts.handR?.position.sub(k.r); parts.handL?.position.sub(k.l)
      if (k.turned) { parts.handR?.quaternion.copy(k.qr); parts.handL?.quaternion.copy(k.ql) }
      k.on = k.turned = false
    }
    const R = new THREE.Vector3(), L = new THREE.Vector3()
    // (at the fire, how high their palms are is so far over the cook table's top (OWNER_GRILL.top) in the world, not from his own middle:
    // he stands on the kitchen's floor, the table's top at his chest (he stood up on it before (the owner saw), and these were his own);
    // worked out below (palmTo), NaN: the pose's own)
    let wantR = NaN, wantL = NaN
    // (item 1452: nothing of his to do with them: swinging as he walks, or at his sides)
    let hang = false
    const at = (over: number) => OWNER_GRILL.top + over
    // (item 1732: his tongs out to what he takes or where it goes)
    const tongsAim = act === 'hold' && TONGS_AIM.aim && TONGS_TIP.on && TORCH.who !== 'owner' && !!parts.handR
    goes.current.aim = tongsAim ? goes.current.aim + dt : 0
    // (item 1213: at the till, from the bag coming out of his breast to its going back in)
    const tillHands = bedOn && bd.phase === 'till' && !!tr && (tr.stage === 'pre' || tr.stage === 'step' || tr.stage === 'post') && !!parts.handR && !!parts.handL
    if (!tillHands) tillLean.current = 0
    if (tillHands && tr) {
      // (his palms where the drawer's money, the bag and his counting have them, in the world (tillPalms); the bones put for them to come there
      // (palmAt), eased quicker than his other poses (handRate))
      palm.current ??= drawnCentre(root, parts.handR!)
      palmL.current ??= drawnCentre(root, parts.handL!)
      tillLean.current = tillPalms(tr, TW_R, TW_L)
      palmAt(parts.handR!, palm.current, TW_R, R)
      palmAt(parts.handL!, palmL.current, TW_L, L)
    } else if (atCounter && parts.handR && parts.handL) {
      // (item 1409: at a payment of his at the counter, or a takeaway's bag's handles: as the cashier's (guestbar/register's PAY_HANDS, STOOL_HANDS);
      // the money and the invoice went about by themselves, his hands at his sides)
      palm.current ??= drawnCentre(root, parts.handR)
      palmL.current ??= drawnCentre(root, parts.handL)
      palmAt(parts.handR, palm.current, atCounter.right, R)
      palmAt(parts.handL, palmL.current, atCounter.left, L)
      // (there already, getting down off the seat with them where they rested: nothing to ease, and eased as he sat up they dipped 2 cm into the marble)
      if (!reachT.current && R.distanceTo(parts.handR.position) < REACH_AT && L.distanceTo(parts.handL.position) < REACH_AT) reachT.current = REACH_S
    } else if (bedOn && bd.phase === 'pray') {
      // (item 1201: at his sides as he bows; up together before his chest, palms meeting, drawn apart a hand's width for each clap. Item 1295,
      // the owner's 「要有拜拜合掌的樣子」: palm to palm (合掌), their inner faces met at his middle (GASSHO): they stopped 0.3 apart (0.5 in the
      // world), a hand's width and more each side of it, and never met, not even as they clapped)
      const pb = prayBeat(bd.t, undefined, bd.prayHold)
      // (item 1274: and as he bends, hanging down from his shoulders, so forward and a little up his body: not held stiff along his sides)
      const th = Math.max(0, pb.bow) * PRAY_BOW, hang = PRAY_HANG * (1 - pb.join), fwd = hang * Math.sin(th), lift = hang * (1 - Math.cos(th))
      R.set((GASSHO.r + pb.apart * GASSHO.spread) * pb.join, (GASSHO.up - GASSHO.low * pb.clap) * pb.join + lift, GASSHO.fwd * pb.join + fwd)
      L.set((GASSHO.l - pb.apart * GASSHO.spread) * pb.join, GASSHO.up * pb.join + lift, GASSHO.fwd * pb.join + fwd)
    } else if (bedOn && bd.phase === 'tie') {
      // (item 1343: out from behind the staff's door, his tenugui's knot pulled tight behind his head, both hands up round his head to it, two
      // tugs, down his front smoothing his apron, back to his sides (TIE: round his head and body, not through them); his head bowed a little
      // to it)
      nod = tieHands(bd.t / tieS(!!bd.rush), R, L)
    } else if (moving) {
      // (swinging, opposite each other, forward and back with each step, a little up as they come forward)
      handSwing(R, gait, 1, run)
      handSwing(L, gait, -1, run)
      hang = true
    } else if (act === 'tongs' || (act === 'idle' && ACTS_NOW.duty && (acts.rushed || rest))) {
      // (both hands out in front, the tongs in the right. Item 1829: as he waits, what's on the fire turned by the turn itself (Roasting's
      // CHEF_TURN: a flick in the air every 2.86 s, at nothing, before); and at one of the small things he does with a moment to himself, his hands
      // from where that one has them; with a lot on, kept up between two turns of his round as well)
      const [up, upL] = acts.out
      if (up) { R.set(-0.08, 0, 0.27); wantR = at(0.3) }
      if (upL) { L.set(0.1, 0, 0.28); wantL = at(0.18) }
    } else if (act === 'hold') {
      // (both hands out before him: low and forward reaching for it, up holding it over the table, down with it to its place: as high in the
      // world as Roasting has them (OWNER_GRILL.handY))
      wantR = wantL = Number.isFinite(OWNER_GRILL.handY) ? OWNER_GRILL.handY : at(OWNER_GRILL.hold ? 0.2 : 0.1)
      if (OWNER_GRILL.hold) { R.set(-0.07, 0, 0.3); L.set(0.07, 0, 0.3) } else { R.set(-0.05, 0, 0.34); L.set(0.06, 0, 0.3) }
      // (item 1973: the torch's can changed: a hand on its head, the other with the can (kitchen/torch))
      if (TORCH.who === 'owner' && TORCH.swap >= 0 && parts.handR && parts.handL) {
        palmAt(parts.handR, palm.current ??= drawnCentre(root, parts.handR), TORCH.hands.right, R); palmAt(parts.handL, palmL.current ??= drawnCentre(root, parts.handL), TORCH.hands.left, L); wantR = wantL = NaN
      }
      // (item 1732: with his tongs, his right hand out where their teeth come to it from over it (bossTongs' handFor), his left at his chest; held as he
      // carries it)
      if (goes.current.held && TORCH.who !== 'owner' && parts.handR && m.parent) {
        L.set(0.08, 0, 0.18); wantL = at(0.12)
        if (tongsAim) {
          // (item 1829: turned in his hand from however he had them to come at it by TONGS_AIM.by, round it as far as he has it round (`wind`))
          const g = goes.current
          if (g.aim <= dt) g.tongs.copy(g.drawn)
          const was = THREE.MathUtils.smoothstep(g.aim - dt, 0, TONGS_AIM.by)
          const by = was < 1 ? (THREE.MathUtils.smoothstep(g.aim, 0, TONGS_AIM.by) - was) / (1 - was) : 1
          handFor(parts.handR.parent!, OWNER_GRILL.beat.wind, g.tongs, by, R).sub(REST.R)
          // (no further out than an arm's length from his shoulder (where his hand hangs at rest, R's 0): out before him as far as it was
          // from where he carries them, and to his side and behind him too (a plate behind him: from before his chest it was 1.0 off))
          const d = Math.hypot(R.x, R.z)
          if (d > TONGS_ARM) { R.x *= TONGS_ARM / d; R.z *= TONGS_ARM / d }
          wantR = NaN
        }
      }
      // (item 1843: them on their way up off their rest or down onto it still: from there to where he has them standing by, over the seasonings' rack before him;
      // not out to it yet, low among its pots)
      if (ts.move) { R.set(-0.08, 0, 0.27); wantR = at(0.3) }
    } else if (act === 'dab') {
      // (the right hand out over the fire: the fingers rubbing salt off in quick little flicks, a brush drawn to and fro, a spoon tapped;
      // the left held at his chest)
      // (item 1866: to where the pot stands, over the food with what's in his hand, and back: roasting/handDabs sends it)
      const k = OWNER_GRILL.dab, told = OWNER_GRILL.dabHandOn
      // (up at what's on the skewers, near his own head's height (they stand near as tall as he does): salt from up over it. Item 1829: out toward
      // the very one he's seasoning, as far as he comes, over the top of it (his glaze at its side); what his fingers do is the motion's: a tremble
      // of the hand at one place before him, whichever it was)
      b.updateWorldMatrix(true, false)
      b.worldToLocal(DAB_V.copy(told ? OWNER_GRILL.dabHand : OWNER_GRILL.dabAt))
      const flat = Math.hypot(DAB_V.x, DAB_V.z) || 1, out = Math.min(told ? TONGS_ARM : DAB_REACH, told ? flat : flat - 0.1) / flat
      R.set(DAB_V.x * out - REST.R.x, 0, DAB_V.z * out - REST.R.z)
      // (over the seasonings' rack to one on the fire; low over one lying on the tray by it)
      const up = OWNER_GRILL.dabAt.y - OWNER_GRILL.top
      wantR = at(THREE.MathUtils.clamp(up + DAB_OVER[k], up < DAB_LYING ? DAB_LOW : DAB_UP[0], DAB_UP[1]))
      // (told: his very palm there (palmAt), no further than his arm)
      if (told && parts.handR) {
        palm.current ??= drawnCentre(root, parts.handR)
        DAB_V.x *= out; DAB_V.z *= out
        b.localToWorld(DAB_V).setY(THREE.MathUtils.clamp(OWNER_GRILL.dabHand.y, at(DAB_LOW), at(DAB_UP[OWNER_GRILL.dabHigh ? 2 : 1])))
        palmAt(parts.handR, palm.current, DAB_V, R)
        wantR = NaN
      }
      L.set(0.08, 0, 0.16); wantL = at(0.15)
    } else if (act === 'pierce') {
      // (the left hand down on what's on the board, holding it; the right out at its side pushing the rod in across it, in two shoves (as the
      // second cook's at the board: StaffFigure's pierce))
      const k = 1 - Math.max(0, OWNER_GRILL.pierceUntil - performance.now()) / 900
      const shove = Math.min(1, k * 2) * 0.5 + Math.max(0, Math.min(1, k * 2 - 1)) * 0.5
      L.set(0.06, 0, 0.32); wantL = at(0.08)
      R.set(-0.24 + 0.2 * shove, 0, 0.3); wantR = at(0.1)
    } else if (act === 'fan') {
      // (item 1135, the owner's 「看起來也不像再煽木炭」: the fan stood up by his face, its face to the front, rocked to and fro. The seasonings'
      // rack stands between him and his fire, as high as his chin (its top 0.49 over the table's, 0.3 to 0.45 out past his hands; the coals
      // from 0.65 on: tests/e2e/_profile1135.mjs), the whole fire's width: so the hand goes up over the rack, the fan's paper out past it
      // and down at the coals, flicked down at them and lifted back (scene/uchiwa's fanStroke), the forearm going a little with it; the
      // left hand down on the table's edge)
      const st = fanStroke(T) * acts.stroke
      R.set(-0.1, 0, BOSS_FAN_OUT + st * 0.012); wantR = at(BOSS_FAN_UP) - st * 0.025
      L.set(0.09, 0, 0.22); wantL = at(0.03)
    } else if (act === 'taste') {
      // (the bowl held up under his chin in the left hand; the right with the chopsticks bringing a bite up from it to his mouth, chewing)
      // (item 1933: up with each bite of the dish, his head down a little with each chew; it was the hand going up and down over once a second)
      R.set(-0.06, 0.24 + BOSS_TASTE.lift * 0.03, 0.2)
      L.set(0.05, 0.16, 0.22)
      nod += 0.07 * jawAt(BOSS_TASTE.mouth, OWN_JAW).dip
    } else if (act === 'drink') {
      // (the bottle up to his mouth in the right hand, tipped up as he drinks, then down with a sigh; the left on his belly)
      const N = drinkNow(T - BOSS_DRINK.since, BOSS_DRINK.id)
      R.set(-0.05, 0.12, 0.2).lerp(HAND_AT.copy(DRINK_PALM).sub(REST.R), N.up)
      nod -= N.back
      L.set(0.04, 0.02, 0.1)
    } else if (act === 'book') {
      // (item 1238: his account book held up before his chest on his left palm; the right with the pen over its page writing: along a word, lifted a
      // little off the page between words, a line further down the page every few seconds, and up to the top again off it, not drawn up across it.
      // Item 1898: each palm put where it's held (BOOK_AT, PEN_WAY), however it's turned)
      const f = bookRef.current?.parent
      if (f && parts.handL && parts.handR) {
        palmL.current ??= drawnCentre(root, parts.handL)
        palm.current ??= drawnCentre(root, parts.handR)
        // (item 1949: it scribbled down the page over whatever was there, a line every half second. Its words can be read now: he goes down them line by
        // line, over to each sum, rules twice under the total, then writes on the first blank line, his hand off what's written)
        const nib = nibAt((bookNow.current.t += dt))
        f.updateWorldMatrix(true, false)
        palmAt(parts.handL, palmL.current, f.localToWorld(BOOK_W.copy(BOOK_AT).addScaledVector(BOOK_N, -BOOK_UNDER).addScaledVector(BOOK_UP, -BOOK_LOW)), L)
        palmAt(parts.handR, palm.current, f.localToWorld(BOOK_W.copy(BOOK_AT).addScaledVector(BOOK_X, nib.x).addScaledVector(BOOK_UP, nib.y)
          .addScaledVector(BOOK_N, nib.z).addScaledVector(PEN_WAY, PEN_HELD)), R)
        BOOK_LIE.d.set(0, 0, 1).transformDirection(f.matrixWorld)
      }
    } else if (act === 'phone') {
      // (item 1951: at his sides; the phone has them from there (cellHands, below))
      R.set(0, 0.012 * Math.sin(T * 1.6), 0)
      L.set(0, 0.012 * Math.sin(T * 1.6 + 1), 0)
    } else if (act === 'wipe' && wipeBoard && parts.handR) {
      // (item 1233: his tongs hand round and round on the cloth on the board, its palm a mitten's half its height over the cloth (in the world,
      // the bone put for it: palmAt); the other at his side)
      palm.current ??= drawnCentre(root, parts.handR)
      wipeBoard.localToWorld(wipeOn(wipeBoard, wipeA, WIPE_CLOTH[1] + WIPE_PALM, WIPE_HAND))
      palmAt(parts.handR, palm.current, WIPE_HAND, R)
      L.set(0, 0.012 * Math.sin(T * 1.6 + 1), 0)
    } else if (act === 'cord' && parts.handL) {
      // (item 1836: his hand on the cord's side up to its bead, from where it was, round his head, turning over on the way; right on the bead
      // while it's his, drawn down and a little toward him; then back to his side. The other as it hangs, his tongs in it through business)
      const p = cordPull.current, hl = parts.handL, k = PULL_NOW.up, par = hl.parent!
      palmL.current ??= drawnCentre(root, hl)
      m.updateWorldMatrix(true, false)
      if (HOOD_CORD.mark) m.worldToLocal(CORD_O.copy(HOOD_CORD.mark.getWorldPosition(CORD_W)))
      const near = !!HOOD_CORD.mark && Math.hypot(CORD_O.x, CORD_O.z) < CORD.far && CORD_O.y > CORD.low && CORD_O.y < CORD.high
      if (!near) m.localToWorld(CORD_W.fromArray(CORD.air))
      m.getWorldPosition(CORD_O).sub(CORD_W).setY(0).setLength(PULL_D * 0.3 * PULL_NOW.drawn)
      CORD_W.add(CORD_O); CORD_W.y -= PULL_D * PULL_NOW.drawn
      HOOD_CORD.held = near && PULL_NOW.held
      HOOD_CORD.hand.copy(CORD_W)
      // (his palm's place in his own frame: from there to the bead's, and the bone put for it, turned as it is by then)
      if (p && !p.from) p.from = CORD_P.copy(palmL.current).multiply(hl.scale).applyQuaternion(hl.quaternion).add(hl.position).clone()
      par.updateWorldMatrix(true, false)
      par.worldToLocal(CORD_W)
      CORD_O.copy(palmL.current).multiply(hl.scale)
      CORD_P.copy(p?.from && p.t < PULL_LET ? p.from : CORD_O).lerp(CORD_W, k)
      const bow = Math.sin(Math.PI * k)
      CORD_P.x -= CORD.out * bow; CORD_P.z += CORD.fwd * bow
      hl.quaternion.setFromAxisAngle(CORD_X, CORD.tip * k)
      L.copy(CORD_P).sub(CORD_O.applyQuaternion(hl.quaternion))
      R.set(0, 0.012 * Math.sin(T * 1.6), 0)
    } else if (act === 'lids' && parts.handR && parts.handL) {
      // (item 1972: put to them below, once they're turned to lie on them: kitchen/lidsStore)
      palm.current ??= drawnCentre(root, parts.handR)
      palmL.current ??= drawnCentre(root, parts.handL)
      lidsLie()
    } else if (act === 'bow') {
      bowHands(R, L, bows)
    } else if (act === 'wave') {
      const w = Math.sin(s.t * 9)
      R.set(0.02 + w * 0.04, 0.32, 0.06)
      L.set(0, 0.012 * Math.sin(T * 1.6 + 1), 0)
    } else if (act === 'stretch') {
      // (item 1347: both hands up over his head, swayed a little side to side at the top, down again, his shoulders let go of after)
      const k = stretchUp(s.t), sway = Math.sin(s.t * 2.4) * 0.03 * k
      const shrug = Math.sin(Math.PI * THREE.MathUtils.clamp((s.t - STRETCH.shrug[0]) / (STRETCH.shrug[1] - STRETCH.shrug[0]), 0, 1)) * 0.035
      R.set(-STRETCH.inX * k + sway, STRETCH.upY * k + shrug, STRETCH.back * k)
      L.set(STRETCH.inX * k + sway, STRETCH.upY * k + shrug, STRETCH.back * k)
    } else {
      R.set(0, 0.012 * Math.sin(T * 1.6), 0)
      L.set(0, 0.012 * Math.sin(T * 1.6 + 1), 0)
      // (item 1475: lying back, down at his sides toward the mattress as he goes (his own frame's back) and out from them first (HAND_LIE):
      // as they hung, at his sides under the quilt's slope, they came up through its top; let straight down, into his round sides)
      if (bedOn && bd.lie > 0) {
        const out = handsOut(bd.lie), back = HAND_LIE.back * bd.lie
        R.x += out; L.x -= out; R.z -= back; L.z -= back
      }
      // (item 1568: waking, his hands pressed down by his hips as he comes up (propped on them), and up over his head as he stretches,
      // swayed a little at the top (as his stretch standing: straight up in the room, he's leant back sat))
      if (bedOn && bd.phase === 'waking') {
        const wb = wakeBeat(bd.t, !!bd.wakeRush)
        if (wb.phase === 'sit') {
          const p = Math.sin(Math.PI * THREE.MathUtils.clamp((wb.k - WAKE_SIT.quilt) / (1 - WAKE_SIT.quilt), 0, 1))
          R.x += 0.03 * p; L.x -= 0.03 * p; R.y -= 0.05 * p; L.y -= 0.05 * p
        } else if (wb.phase === 'stretch') {
          const k = wakeStretchUp(wb.k), sway = Math.sin(bd.t * 2.4) * 0.03 * k, th = SIT_LIE * (Math.PI / 2 - tilt)
          const up = STRETCH.upY * k * Math.cos(th), fwd = STRETCH.back * k + STRETCH.upY * k * Math.sin(th) * 0.5
          R.set(R.x - STRETCH.inX * k + sway, R.y + up, R.z + fwd)
          L.set(L.x + STRETCH.inX * k + sway, L.y + up, L.z + fwd)
        }
      }
      // (item 1635: up on his elbows lying awake, his hands pressed down by his hips, propped on them (as he sits up waking))
      if (restless && elbows.up > 0) {
        const p = Math.min(1, elbows.up)
        R.x += 0.03 * p; L.x -= 0.03 * p; R.y -= 0.05 * p; L.y -= 0.05 * p
      }
      // (item 1569: turned over asleep, his hands kept where they lay under the quilt, his body turned under them)
      if (bedOn && tossRoll) { counterRoll(R, HAND_HANG_R, tossRoll); counterRoll(L, HAND_HANG_L, tossRoll) }
      hang = true
    }
    // (item 2023: the hand without the tongs up to a customer kept waiting as he says a word to them)
    if (hails >= 0 && !moving && act !== 'bow' && hailHand(hails, L)) { wantL = NaN; hang = false }
    // (item 1204: out with the cat, his hands where his beats have them (catPalms); item 1225: the plate in both of them, from taking it off his
    // table till he's put it down before the cat, and from taking it up again till it's down on his table again (walking with nothing in his
    // hands, they're his walk's own); aimed in the world, the bones put for them (palmAt))
    const trip = catTrip.current
    // (item 1733: out to the cat and back, he slides the door himself (not opened for him as he comes up to it); his hand off it otherwise)
    if (trip?.gate && !trip.gate.none && bedOn && (bd.phase === 'toCat' || bd.phase === 'cat' || bd.phase === 'back')) DOOR_PULLERS.add(m)
    else { DOOR_PULLERS.delete(m); if (DOOR_PULL.by === m) frontGateLet(trip?.gate, m) }
    let catHands = false
    PLATE_HELD.on = false
    // (item 1851: down by the cat, his arms reach all the way to his hands: scene/people/sleeves)
    // (item 1954: and at the till's phone, on its marble)
    // (item 2030: his hands to the quilt, and to it at his lap as he sits in it: his arms out to them there, under it as he lies)
    const onQuilt = bd.hold = bedOn && ff.on ? THREE.MathUtils.clamp((bd.hold ?? 0) + (holdsQuilt(bd, ff.cover) ? dt / HANDS.reach : -dt / HANDS.let), 0, 1) : 0
    const atLap = onQuilt > 0 && ff.turned ? lapOf(ff.cover) : 0
    if (onQuilt > 0) { palm.current ??= drawnCentre(root, parts.handR!); palmL.current ??= drawnCentre(root, parts.handL!) }
    const armsOut = bedOn && trip && bd.phase === 'cat' ? easeIO(crouchOf(trip.t, trip.order)) : onQuilt > 0 ? onQuilt * crestOf(ff.cover, ff.turned ? 1 : 0) : atCounter?.arm ?? 0
    // (item 2012: and his right on the front door's leaf, a short arm to it as well)
    const doorArm = bedOn ? easeIO(trip?.gate?.hand ?? 0) : 0
    reachArm(parts.handR, act === 'lids' ? LIDS_LIE.R.k : Math.max(armsOut, doorArm)); reachArm(parts.handL, act === 'lids' ? LIDS_LIE.L.k : armsOut)
    if (bd.phase !== 'cat') CAT_FEED.rubbing = false
    if (bedOn && trip && parts.handR && parts.handL && (bd.phase === 'toCat' || bd.phase === 'cat' || bd.phase === 'back')) {
      palm.current ??= drawnCentre(root, parts.handR)
      palmL.current ??= drawnCentre(root, parts.handL)
      catHands = catPalms(trip, bd.phase, Math.sin(gait.ph) * gait.walk, CW_R, CW_L)
    }
    // (item 1321: his mittens turned in to the plate's rim either side of it as catPalms has them, before they're put there (palmAt turns
    // their palms' places with them); otherwise back to as they hang. BossHandR's thumb is on its own -x, BossHandL's on its +x)
    if (parts.handR && parts.handL && palm.current && palmL.current) {
      // (holding the plate, turned as it's held this frame (their turns there eased by catPalms' own beats); let go of, eased back)
      const gw = catHands ? GRIP_POSE.w : 0, rate = catHands ? 1 : dt * 14
      gripTurn(parts.handR, palm.current, gw * GRIP_POSE.oR, GRIP_POSE.sR, -1, rate, catHands ? GRIP_POSE.R : act === 'lids' ? LIDS_LIE.R : undefined)
      // (item 1836: turned over as it's at the hood's cord (above))
      if (act !== 'cord') gripTurn(parts.handL, palmL.current, gw * GRIP_POSE.oL, GRIP_POSE.sL, 1, rate, catHands ? GRIP_POSE.L : act === 'book' ? BOOK_LIE : act === 'lids' ? LIDS_LIE.L : undefined)
      if (act === 'lids') lidsHands(parts.handR, palm.current, parts.handL, palmL.current, R, L)
      if (catHands) { palmAt(parts.handR, palm.current, CW_R, R); palmAt(parts.handL, palmL.current, CW_L, L) }
      // (item 1364: his futon taken up and carried: his palms on its far end low down either side, on their way out to it round its side as
      // he takes it up (futonHeld), the bones put for them; nothing of his walk's swing, his hands are full)
      if (futonHands) { palmAt(parts.handR, palm.current, FH_R, R); palmAt(parts.handL, palmL.current, FH_L, L) }
      // (item 2030: his hands on the quilt (holdsQuilt): out from under it round its edge and hold of it there, on its fold as it's turned back off him; up
      // off it as he stretches)
      if (onQuilt > 0) {
        const k = onQuilt * onQuilt * (3 - 2 * onQuilt), wb = bd.phase === 'waking' ? wakeBeat(bd.t, !!bd.wakeRush) : null
        const w = holdW(k, atLap) * (wb?.phase === 'stretch' ? 1 - wakeStretchUp(wb.k) : 1), on = BOSS_BED.futon.obj
        palmOnQuilt(on, QUILT_NOW, parts.handR, palm.current, -1, k, w, R); palmOnQuilt(on, QUILT_NOW, parts.handL, palmL.current, 1, k, w, L)
      }
    }
    // (item 1452: through the bar's gates, and by what stands at them, his empty hands drawn in round his belly to before it (staff/ownerHands);
    // the plate, his futon, the till's bag: where those have them. Where he is this frame, and his right hand's side, the world's)
    const gh = gateHold.current, pw = m.parent?.matrixWorld.elements
    if (catHands || futonHands || onQuilt > 0) hang = false
    if (pw) {
      const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), rx = pw[0] * cy - pw[8] * sy, rz = pw[2] * cy - pw[10] * sy, rl = Math.hypot(rx, rz) || 1
      // (item 1458: going over to his cook table for the cat's plate isn't on his way yet: drawn in before him, his hands were in it)
      const going = driving || !!away.current || (bedOn && !(bd.phase === 'toCat' && !!trip && bd.d < trip.at))
      const before = !!parts.handR && !!parts.handL && Math.min(parts.handR.position.z, parts.handL.position.z) > HANDS_BEFORE
      // (item 1476: stepped aside for one coming by, or stepping aside or back: both drawn in before him; item 1493: and drawn in through the
      // first gate and along the till counter)
      // (item 1546: and in along behind the low stool to the till's chair, up onto it, down off it and out again (tillTight))
      const gvH = giving.current, squeeze = Math.hypot(gvH.x, gvH.z) > GIVE_SQUEEZE || Math.hypot(gvH.wantX, gvH.wantZ) > GIVE_SQUEEZE || suck.current.at > SUCK_HANDS || passSuck.current.at > SUCK_HANDS
        || (!sat && !!tr && tillTight(tr, bd.phase, s.x, s.z))
      // (item 1950: and walked by the keys, or left there by them, by anything at his sides: and his waddle held)
      const wx = pw[0] * s.x + pw[4] * s.y + pw[8] * s.z + pw[12], wz = pw[2] * s.x + pw[6] * s.y + pw[10] * s.z + pw[14]
      const beside = (driving || !!away.current?.keys) && !carry.current ? byHands(wx, wz, rx / rl, rz / rl) : HAND_ROOM, narrow = beside < HAND_ROOM
      atGates(gh, wx, wz, rx / rl, rz / rl, hang, dt, going, before, squeeze || narrow, narrow)
      if (beside < HAND_SNUG) gh.snug = 1
      if (hang) { drawIn(gh, true, R); drawIn(gh, false, L) }
    }
    // (the palms to their heights at the fire: eased there in the world, and held there whatever his lean (leaning in, his body tips his
    // hands down with it, and eased in his own frame they lagged, dipping into the table's edge as he reached))
    // (item 1829: off gently and settling (fireActs' sprung), and from where that very hand is (from half way between the two, one at his side and the
    // other up at the fire, each jumped half the way))
    const sm = palmY.current, g = goes.current
    if (!Number.isFinite(wantR)) { sm.r = NaN; if (!tongsAim) g.hr = 0 }
    else if (!Number.isFinite(sm.r)) sm.r = palmHeight(parts.handR, palm.current)
    else { const n = sprung(sm.r, g.hr, wantR, dt, HAND_W); sm.r = n.x; g.hr = n.v }
    if (!Number.isFinite(wantL)) { sm.l = NaN; g.hl = 0 }
    else if (!Number.isFinite(sm.l)) { sm.l = palmHeight(parts.handL, palmL.current); g.hl = 0 }
    else { const n = sprung(sm.l, g.hl, wantL, dt, HAND_W); sm.l = n.x; g.hl = n.v }
    const holdR = Number.isFinite(sm.r) && parts.handR && palm.current ? palmTo(parts.handR, palm.current, R, sm.r) : NaN
    const holdL = Number.isFinite(sm.l) && parts.handL && palmL.current ? palmTo(parts.handL, palmL.current, L, sm.l) : NaN
    // (item 1225: on their way out to the plate on his cook table and back, lifting it off and putting it down, his palms close on their aims
    // (eased at 22 they lagged up to 10 cm behind on their way up his sides and over the table, cutting its corners), eased in from where
    // they were over the first moment)
    const atTable = catHands && !!trip && ((bd.phase === 'toCat' && trip.grab > 0 && trip.grab < CAT_GRAB_S) || (bd.phase === 'back' && trip.stow > 0 && trip.stow < STOW_S))
    // (item 1321: the plate in them, right where they're aimed: it's drawn where it's to be, and his palms eased after it lagged up to 1.8 cm
    // behind it either way as he waddled along with it (one off its rim, the other into it))
    // (item 1343: tying his tenugui, right on their way round his head (eased after it, they cut in through it), eased in from his walk's swing
    // over the first moment)
    const tieing = bedOn && bd.phase === 'tie'
    // (item 1364: on his futon, right where they're aimed, as it's drawn where it's to be this frame (on their way out to it round its side from
    // as they hung, the way itself eased out of where they were))
    // (item 1409: at the counter, right where they're aimed, the way out to it eased itself: what's in them is drawn where they're sent; and the way from it to
    // whatever he's at next: at a rate, they dropped half a metre in a frame as he walked off)
    const reachS = atCounter ? REACH_S : REACH_OFF_S, reaching = reachT.current < reachS
    if (reaching) {
      overTo(R, reachFrom.current.r, reachT.current / reachS)
      overTo(L, reachFrom.current.l, reachT.current / reachS)
    }
    const handRate = atCounter || reaching || act === 'lids' ? 1e3 : futonHands || onQuilt > 0 ? 1e3 : tieing ? (bd.t < 0.12 ? 20 : 1e3) : atTable && trip ? 22 + 38 * Math.min(1, (bd.phase === 'toCat' ? trip.grab : trip.stow) / 0.15) : catHands && PLATE_HELD.on ? 1e3 : tillHands || catHands ? 22 : 12
    // (item 1452: a hand coming in, close on its way round his belly: eased after it at 12 it cut in through his side)
    const inR = hang ? 24 * closeOn(gh, true) : 0, inL = hang ? 24 * closeOn(gh, false) : 0
    // (item 1561: from where his act had it last frame, not from where his fan took it: kept apart (fanHand.own) while the fan has it)
    // (item 1829: at his fire off gently and settling from one thing to the next (fireActs' sprung): at their quickest in the first frame of it before)
    const settling = grill && handRate === 12 && (act === 'hold' || act === 'dab' || act === 'pierce' || act === 'fan' || act === 'tongs' || act === 'idle' || act === 'bow')
    if (parts.handR) {
      // (item 1829: and as the fan's done with it, on from where it left it: with his hands wanted that's as soon as it's out of it, by its holder or his waist)
      // (item 1843: and as it's done at his tongs' rest)
      if ((fh.on || rh.on) && (fs.move || ts.move)) parts.handR.position.copy(fh.own)
      else if (fh.on || rh.on) { parts.handR.position.subVectors(fh.shown, REST.R); g.r.set(0, 0, 0) }
      if (tongsAim) {
        // (item 1829: right where the tongs have it, their way begun from where they were; how fast it's going kept, for his hand to go on from as it's done
        // with that (stopped dead before))
        HAND_WAS.copy(parts.handR.position)
        parts.handR.position.copy(R)
        if (dt > 1e-4) {
          g.r.subVectors(parts.handR.position, HAND_WAS).divideScalar(dt)
          const h = palmHeight(parts.handR, palm.current)
          g.hr = g.aim > dt ? (h - g.high) / dt : 0
          g.high = h
        }
      } else if (settling) handTo(parts.handR.position, g.r, R, dt, act === 'dab' && OWNER_GRILL.dabHandOn ? DAB_W : HAND_W)
      else { parts.handR.position.lerp(R, Math.min(1, dt * (handRate + inR))); g.r.set(0, 0, 0) }
      if (Number.isFinite(holdR)) parts.handR.position.y = holdR
      fh.own.copy(parts.handR.position)
    }
    if (parts.handL) {
      if (settling) handTo(parts.handL.position, g.l, L, dt)
      else { parts.handL.position.lerp(L, act === 'cord' ? 1 : Math.min(1, dt * (handRate + inL))); g.l.set(0, 0, 0) }
      if (Number.isFinite(holdL)) parts.handL.position.y = holdL
    }
    // (item 1827: his arms with what he's acting out, nothing in his hands and nothing to do with them (the next frame's to go by))
    handsFree.current = hang && !reaching && !fs.move && !ts.move && act !== 'cord'
    // (item 1829: and with what goes over his work at the fire, his wrists turned with it; none of it on the hand with the tongs while they're at
    // something (where it is then is theirs, and it set out from where what he acted out had it), nor on the one his fan's on its way to; item 1843: nor out to
    // his tongs' rest)
    const outTo = fs.move !== null || ts.move !== null
    g.loose = tongsAim ? 0 : g.loose + ((outTo ? 0 : 1) - g.loose) * (1 - Math.exp(-dt * 20))
    if (acted) { a.rx *= g.loose; a.ry *= g.loose; a.rz *= g.loose; a.rw *= outTo ? 0 : g.loose }
    if ((showing || acted) && parts.handR && parts.handL) {
      const k = actHands.current
      k.r.copy(parts.handR.position); k.l.copy(parts.handL.position)
      if (showing) { layHand(A.p, parts.handR, 1, REST.R); layHand(A.p, parts.handL, -1, REST.L) }
      if (acted) {
        k.qr.copy(parts.handR.quaternion); k.ql.copy(parts.handL.quaternion); k.turned = true
        layHandActing(a, 1, parts.handR, REST.R); layHandActing(a, -1, parts.handL, REST.R)
      }
      k.r.subVectors(parts.handR.position, k.r); k.l.subVectors(parts.handL.position, k.l)
      k.on = true
    }
    // (item 2026: his hand on the stair's door, where it has it this frame: his own right hangs at his -x)
    const onDoor = bedOn ? doorWalk.current : null
    if (onDoor && onDoor.grip > 0 && parts.handR && parts.handL) {
      palm.current ??= drawnCentre(root, parts.handR)
      palmL.current ??= drawnCentre(root, parts.handL)
      const his = (REST.R.x < 0) === (onDoor.side > 0)
      DOOR_PIN.at.copy(onDoor.at); DOOR_PIN.k = onDoor.grip; DOOR_PIN.palm = his ? palm.current : palmL.current; DOOR_PIN.into = onDoor.into
      pinHand(his ? parts.handR : parts.handL, DOOR_PIN)
    }
    // (and on the second gate's leaf as he draws it open: roasting/barGate has where)
    const leafPin = onDoor ? undefined : (m.userData.pin as Pin | undefined)
    if (leafPin && leafPin.k > 0) pinHand((leafPin.side > 0) === (REST.R.x > 0) ? parts.handR : parts.handL, leafPin)
    // (item 1233: the cloth on the board under his hand as he wipes it down (where his rounds have his hand going), its long side along the
    // board's, turned a little to and fro as it goes round; left lying there folded after, till the shop opens or something's put on it)
    // (item 1238: wiped as the shop's shut up too, the night's leaving (`open` true all through it): it was taken away with the shop open, his
    // hand going round and round on the bare board)
    const wc = wipeCloth.current, cl = clothRef.current
    if (act === 'wipe' && wipeBoard) wc.left = true
    if ((open && !closing) || edit || OWNER_GRILL.onBoard > 0) wc.left = false
    const clothOn = wc.left ? boardProxy(sceneNow) : null
    if (cl) {
      cl.visible = !!clothOn
      if (clothOn) {
        // (item 1915, the owner's 「嗯?怎移動會?」: the board's, not his: in his own group it lit up with him under the pointer, and went along with him through the air as he was carried)
        const lies = cl.parent!
        clothOn.updateWorldMatrix(true, false)
        lies.updateWorldMatrix(true, false)
        clothOn.localToWorld(wipeOn(clothOn, wc.a, WIPE_CLOTH[1] / 2, WIPE_CLOTH_W))
        cl.position.copy(lies.worldToLocal(WIPE_CLOTH_W))
        clothOn.getWorldQuaternion(WIPE_Q).multiply(WIPE_Q2.setFromAxisAngle(UP, Math.sin(wc.a * 2) * 0.12))
        cl.quaternion.copy(lies.getWorldQuaternion(WIPE_Q2).invert().multiply(WIPE_Q))
        cl.scale.setScalar(1 / (lies.getWorldScale(WIPE_S).x || 1))
        if (act === 'wipe') { const k = Math.sin(wc.a * 2) * WIPE_WORK; cl.scale.x *= 1 + k; cl.scale.z *= 1 - k * 0.6 }
      }
    }
    // (item 1225: the plate in his hands, the fish on it; or put back on his table)
    catPlateHeld(camera, open)
    if (grill) carriedAt()
    // ---- (item 1561) his fan, at his waist, in his hand at the fire, or on its way between them and its holder, his right hand with it
    // on its way (staff/bossFanPose): after where his hands are for what he carries (OWNER_GRILL.hand) is taken, so a piece taken up off the
    // fire as he puts his fan down goes to where his hand's coming to, not off toward his waist
    const fanBusy = fs.move !== null || fs.at === 'hand'
    if (parts.fan && parts.handR) {
      // (in his hand at the fire as his act has it: its paper out past the seasonings' rack and down at the coals, flicked down at them and
      // lifted back three times a second (item 1135, scene/uchiwa's fanStroke))
      FAN_FROM.own.copy(REST.R).add(fh.own)
      // (item 1829: and where what he acts out at it has that hand)
      if (acted && !fs.move) { FAN_FROM.own.x += a.rx; FAN_FROM.own.y += a.ry; FAN_FROM.own.z += a.rz }
      // (a move just begun: his hand out to the fan from where it was drawn last frame, not from where his act now has it (at his fire, over
      // the rack at once: his hand dived from above his head to his waist in a sixth of a second))
      if (fs.move && (fs.move !== fh.mv || (!FAN_PIN.on && fs.t < fh.mt && !fs.back))) fh.start.copy(fh.shown)
      // (going back the way it came, he's left off fanning (game/staff/bossFan's back): his hand back to where his act has it now, not to where
      // it was as the move began)
      if (fs.move && fs.back) fh.start.lerp(FAN_FROM.own, Math.min(1, dt * 14))
      fh.mv = fs.move; fh.mt = fs.t
      FAN_FROM.start.copy(fh.start)
      // (put away from where it last was in his hand as he fanned: his next act's hand can be where it's wanted in a frame (at the counter),
      // and the fan went with it, 0.25 of the shop; going back the way it came, from there too: drawn on into his hand as it reached out for a
      // piece off the fire, the fan was brought down to the piece as if to fan it, its paper into the fire)
      if (fs.move && (FAN_MOVES[fs.move].from === 'hand' || !FAN_IS.fanning)) { FAN_FROM.hand.p.copy(fh.held.p); FAN_FROM.hand.q.copy(fh.held.q) }
      else {
        FAN_FROM.hand.p.copy(FAN_FROM.own).add(FAN_W.set(0, 0, 0.02))
        FAN_FROM.hand.q.setFromEuler(FAN_EUL.set(BOSS_FAN_TILT + fanStroke(T) * FAN_FLICK * acts.stroke - (acted ? a.rw : 0), 0, -0.1))
        fh.held.p.copy(FAN_FROM.hand.p); fh.held.q.copy(FAN_FROM.hand.q)
      }
      FAN_FROM.hand.s = 1
      // (item 1561: on its way while he's not fanning (put down, tucked in, gone back the way it came), its end at his hand kept where it was
      // in the shop as he left off, not turned and leant with him as he turns to what's next: turned to a piece off the fire and leant in to
      // it, the fan as it was in his hand went into the seasonings' ledge and down into the ash. Walking or running, it comes along with him,
      // back to his frame in a sixth of a second)
      const fanFrame = parts.fan.parent
      if (fanFrame) {
        fanFrame.updateWorldMatrix(true, false)
        const kept = !!fs.move && !FAN_IS.fanning && act !== 'walk' && act !== 'run'
        fh.w = kept ? 0 : Math.min(1, fh.w + dt * 6)
        if (fh.w < 1) {
          FAN_M.copy(fanFrame.matrixWorld).invert().multiply(fh.anchor).decompose(FAN_AP, FAN_AQ, FAN_SC)
          FAN_FROM.hand.p.lerpVectors(FAN_AP, FAN_FROM.hand.p, fh.w)
          FAN_FROM.hand.q.slerpQuaternions(FAN_AQ, FAN_FROM.hand.q, fh.w)
        }
        if (!kept) fh.anchor.copy(fanFrame.matrixWorld).multiply(FAN_M.compose(FAN_FROM.hand.p, FAN_FROM.hand.q, FAN_ONE))
      }
      FAN_FROM.me.set(0, REST.R.y, 0)
      let onHim = fs.at !== 'holder'
      fh.on = !!fs.move
      if (fs.move) {
        fanBeat(fs.move, fs.t, FAN_BEAT)
        fanMoving(fs.move, FAN_BEAT, FAN_FROM, FAN_POSE, FAN_HAND)
        parts.handR.position.copy(FAN_HAND).sub(REST.R)
        onHim = !FAN_BEAT.inHolder
      } else fanRest(fs.at, FAN_FROM, FAN_POSE)
      parts.fan.visible = onHim
      parts.fan.scale.setScalar(onHim ? FAN_POSE.s : 0)
      parts.fan.position.copy(FAN_POSE.p)
      parts.fan.quaternion.copy(FAN_POSE.q)
      // (the one in its holder hidden or shown this same frame (item 522: left to its own frame, which comes before his, it was a frame late))
      OWNER_GRILL.fanOut = onHim
      if (OWNER_GRILL.stood) OWNER_GRILL.stood.visible = !onHim
      FAN_WORN.on = fs.at === 'waist' && !fs.move
      fh.shown.copy(REST.R).applyQuaternion(actHands.current.turned ? parts.handR.quaternion : NO_TURN).add(parts.handR.position)
    }
    // ---- (item 1843) his right hand out to his tongs' rest, them in it or to be: from where it was drawn as that began, round before him and down onto it;
    // and back from there to where he has it otherwise (by now: his act's, eased on its own way meanwhile)
    rh.on = false
    if (ts.move && parts.handR && parts.tongs?.parent && lieAt(parts.tongs.parent, REST_AT, REST_Q)) {
      if (ts.move !== rh.mv || (ts.t < rh.mt && !ts.back)) { rh.start.copy(fh.shown); rh.q.copy(g.drawn) }
      REST_OWN.copy(REST.R).add(fh.own)
      if (ts.back) rh.start.lerp(REST_OWN, Math.min(1, dt * 14))
      tongsBeat(ts.move, ts.t, REST_BEAT)
      restWay(REST_BEAT.held ? REST_BEAT.over : REST_BEAT.reach, REST_BEAT.held === (ts.move === 'down') ? rh.start : REST_OWN, REST_AT.sub(REST_UNDER), REST_WAY_AT)
      parts.handR.position.copy(REST_WAY_AT).sub(REST.R)
      fh.shown.copy(REST.R).applyQuaternion(actHands.current.turned ? parts.handR.quaternion : NO_TURN).add(parts.handR.position)
      rh.on = true
    }
    rh.mv = ts.move; rh.mt = ts.t
    // ---- (item 1951) his phone in his right hand and his other's finger at its screen, over wherever they'd be otherwise; at his ear on a call
    if (phoning && parts.handR && parts.handL) cellHands(cell, cell.laid ? 'counter' : 'stand', parts.handR, parts.handL, parts.head, (parts.head?.userData.nod as { neck: number[] } | undefined)?.neck)
    // ---- (item 2012) his hands no further off than a short arm goes, his body after them; what's in them below, where they are now
    // (at the fire one hand's out over it, the other as he holds it before his chest: that's no reason to stay back)
    short.own[0] = grill && !moving && (tongsAim || act === 'dab' || act === 'tongs')
    short.into = (onDoor?.grip ?? 0) > 0 ? onDoor!.into : leafPin?.into ?? null
    HIS_NOTCH.x = s.x; HIS_NOTCH.z = s.z; HIS_NOTCH.yaw = s.yaw
    applyReach(short, dt, (onDoor?.grip ?? 0) > 0 || (leafPin?.k ?? 0) > 0 ? AT_THE_DOOR : bedOn && (trip?.gate?.hand ?? 0) > 0.02 ? AT_THE_DOOR : atCounter ? SAT : (OWN_POSES.has(act) && !tillHands) || Math.abs(b.rotation.x) > 0.9 || onQuilt > 0 ? POSED : moving ? CARRYING : grill && !bedOn ? (act === 'cord' || act === 'lids' ? OVER_THE_LEDGE : AT_THE_FIRE) : AT_WORK)
    // (item 1213: his bag and the money in his hand at the till, where his palms now are; item 2012: as what he carries and seasons with is, his arm no longer than it is)
    tillHeld(tr, tillHands, s.yaw)
    if (grill && !fs.move) carriedAt()
    // ---- what's in his hand: the tongs at the fire, the fan down the aisle; held at the right hand, swinging with it
    // (item 1829: its middle where its wrist, turned with what he acts out, has it)
    const hand = HAND_NOW.copy(REST.R)
    if (parts.handR) hand.applyQuaternion(actHands.current.turned ? parts.handR.quaternion : NO_TURN).add(parts.handR.position)
    // (the drink in his hand, tipped up to his mouth as he drinks)
    // (gulping while the bottle's tipped up: a glug every half second or so, and 咕嚕咕嚕～♪ floating up, once a drink)
    if (act === 'drink') {
      // (item 1868: a 咕嚕 as each mouthful goes down)
      const gp = gulps.current, down = gulpsDown(DRINK_NOW.u, GULPER.owner.n)
      if (down > gp.n) { gulpSound(); if (!gp.n) setGulu((v) => v + 1) }
      gp.n = down
    }
    // (the till's money taken: a line of delight, a hop, coins and hearts; item 1614: with the cash in hand still in the red after it, a
    // step out of it, not 「有錢賺囉」 (App's books are drawn again on the click, before this frame: SHOP_PURSE has it as it is now))
    if (BOSS_FX.joyAt !== joySeen.current) {
      joySeen.current = BOSS_FX.joyAt
      setSay({ text: cashLineText(Math.random(), lang, inRed(SHOP_PURSE.cash())), key: Date.now() })
      setJoy((v) => v + 1)
      // (item 1827: but as he jumps for joy with all of him (above), that's the hop)
      if (s.vy === 0 && speed === 0 && ACT_ROOM.up < 0.5) s.vy = 1.9 / scale
    }
    const joyU = (performance.now() - BOSS_FX.joyAt) / 1000
    if (joyU < 1.2 && !showing) b.position.y += Math.abs(Math.sin(joyU * Math.PI * 3)) * 0.04 * (1 - joyU / 1.2)
    if (drinkRef.current) {
      drinkRef.current.visible = act === 'drink'
      if (act === 'drink') {
        const N = DRINK_NOW
        // (in his right hand, where the hand really is (the hand's place in the model's own units was a body's width off it, up in his
        // head: he drank from an empty hand, the owner saw); stood in his palm, tipped back toward his mouth some 55 degrees as he drinks)
        const dr = drinkRef.current
        if (parts.handR && dr.parent) {
          parts.handR.updateWorldMatrix(true, false)
          palm.current ??= drawnCentre(root, parts.handR)
          dr.position.copy(dr.parent.worldToLocal(parts.handR.localToWorld(HAND_AT.copy(palm.current)))).add(DRINK_IN_PALM)
        } else dr.position.copy(hand).add(DRINK_IN_PALM)
        // (item 1868: its mouth on his, his hand a hair off it or not)
        dr.position.lerp(DRINK_AT, THREE.MathUtils.smoothstep(N.up, 0.5, 1))
        dr.rotation.x = -N.tilt
      }
    }
    // (his phone in his right palm, tipped up to his eyes; a flick every second or so, the page on down it, eased (item 475). Item 1541: as he
    // takes it out, what he'll read out off it chosen (bossNow as it is then), its app painted on it (again only as its clock's minute turns,
    // the day or the language changes), at its top (what he reads out is there); his thumb still till he's read it out (a moment into it), then
    // on down the page; put away, chosen afresh next time)
    // (item 1951: in his hand as everybody's is, its page as far down as his finger takes it, a message or a call over it: ./bossCell, ./bossPhone)
    if (phoneRef.current) {
      const pr = phoneRef.current, on = act === 'phone', out = phoning && !cell.laid && cell.pose.shown > 0.02 && !!parts.handR?.parent
      if (on && !feed.current.on) feed.current.line ??= phoneLine(Math.random(), bossNow(false, talkWas.current), saidLast.current.phone)
      else if (!on && !phoning) feed.current.line = null
      feed.current.on = on
      pr.visible = out
      if (out) {
        if (feed.current.line) paintBossPhone(feed.current.line.app, getClock(), lang)
        showBossPhone(cell.does, T)
        cellPlace(cell, pr, parts.handR!.parent!)
      }
      if (cell.finger.parent !== parts.handL?.parent && parts.handL?.parent) parts.handL.parent.add(cell.finger)
      if (!phoning) cell.finger.visible = false
    }
    // (item 1238: his account book on his left palm, its pages tipped up to his eyes; the pen in his right, its nib down at the page)
    if (bookRef.current && penRef.current) {
      const bk = bookRef.current, pen = penRef.current, on = act === 'book' && !!parts.handL && !!parts.handR
      bk.visible = pen.visible = bookNow.current.on = on
      if (on && bk.parent && pen.parent) {
        parts.handL!.updateWorldMatrix(true, false); parts.handR!.updateWorldMatrix(true, false)
        palmL.current ??= drawnCentre(root, parts.handL!)
        palm.current ??= drawnCentre(root, parts.handR!)
        bk.position.copy(bk.parent.worldToLocal(parts.handL!.localToWorld(HAND_AT.copy(palmL.current)))).addScaledVector(BOOK_N, BOOK_UNDER).addScaledVector(BOOK_UP, BOOK_LOW)
        bk.rotation.set(BOOK_TIP, Math.PI, 0, 'YXZ')
        pen.position.copy(pen.parent.worldToLocal(parts.handR!.localToWorld(HAND_AT.copy(palm.current)))).addScaledVector(PEN_WAY, PEN_LEN / 2 - PEN_HELD)
        pen.quaternion.copy(PEN_TURN)
      }
    }
    // (tasting: the bowl in his left palm, the chopsticks in his right, their tips up toward his mouth; where the tips are, for what's held)
    {
      const tasting = act === 'taste' && !!parts.handR && !!parts.handL
      const bw = bowlRef.current, ch = chopsRef.current
      if (bw && ch) {
        bw.scale.setScalar(tasting ? 1 : SHRUNK)
        ch.scale.setScalar(tasting ? 1 : SHRUNK)
        if (tasting && bw.parent && ch.parent) {
          parts.handR!.updateWorldMatrix(true, false); parts.handL!.updateWorldMatrix(true, false)
          palm.current ??= drawnCentre(root, parts.handR!)
          palmL.current ??= drawnCentre(root, parts.handL!)
          bw.position.copy(bw.parent.worldToLocal(parts.handL!.localToWorld(HAND_AT.copy(palmL.current)))).add(BOWL_IN_PALM)
          ch.position.copy(ch.parent.worldToLocal(parts.handR!.localToWorld(HAND_AT.copy(palm.current)))).add(CHOPS_IN_PALM)
          // (pointing forward and in across him toward the bowl, their tips a little up; lifted toward his mouth on each bite: turned about the
          // vertical first, then tipped (his model stands turned half round in the body's frame: its front is the frame's -z))
          ch.rotation.set(-0.25 - BOSS_TASTE.lift * 0.45, Math.PI + 0.55, 0, 'YXZ')
          ch.updateWorldMatrix(true, false)
          ch.localToWorld(BOSS_TASTE.tip.copy(TIP_LOCAL))
        }
      }
      BOSS_TASTE.tipOn = tasting
    }
    if (parts.tongs) {
      // (kept in his hand through the breath between turning things at his fire (item 203: put out of being every 8.5 s, at each change of
      // his round, and back))
      // (and in his hand still where he's been taken from it in business: he didn't put them down)
      // (item 1561: put out of it while his fan's in it, or his hand's on its way to it or back)
      // (item 1732: his good tongs (bossTongs) where the plain pair in his model was held, that pair never drawn; opened and shut by what
      // he's doing (game/staff/tongsBeat); put down on their rest by his place at the fire the rest of the time, while his fan's busy, and
      // while the torch is his)
      parts.tongs.scale.setScalar(0)
      // (item 1829: his right hand wanted for the salt or the glaze, or for his fan: passed over to his left and back, not onto their rest in a frame, out
      // of his hand, and into it again; or for a moment to himself (bossActing's `over`: a change of hands))
      // (item 1843: a rod pushed through what's on the board by it too, them down on it in his left)
      const left = act === 'dab' || act === 'fan' || act === 'pierce' || fanBusy || acts.over
      if (rh.on && REST_BEAT.held && parts.tongs.parent) {
        // (item 1843: on the way to their rest or up off it, in his hand: from how they're held turned to how they lie there, their tips up over what's before him
        // half way; under his palm there. Where they lie, his frame's (REST_Q), as his hand was put above)
        const over = REST_BEAT.over
        if (ts.move === 'up') g.tongs.setFromEuler(TONGS_ROT.set(TONGS_BY.tip, -TONGS_BY.round, 0))
        turnTongs(TONGS_Q.copy(ts.move === 'up' ? g.tongs : rh.q), REST_Q, over)
        REST_AXIS.set(0, 0, 1).applyQuaternion(TONGS_Q).cross(UP).normalize()
        TONGS_Q.premultiply(WRIST_Q.setFromAxisAngle(REST_AXIS, REST_HAND.tip * Math.sin(Math.PI * over)))
        TONGS_POS.copy(TONGS_OFF).lerp(REST_UNDER, over).add(hand)
        g.held = true; g.over = 0
        g.drawn.copy(TONGS_Q)
        if (ts.move === 'down') g.tongs.copy(TONGS_Q)
        holdTongs(parts.tongs.parent, TONGS_M.compose(TONGS_POS, TONGS_Q, TONGS_ONE), 0, false)
      } else if (ts.move === null && ts.at === 'hand' && parts.tongs.parent) {
        TONGS_POS.copy(hand).add(TONGS_OFF)
        // (item 1829: at something, as they came to be with his hand above; else held up before him, turned to that from how he had them, not put so in a
        // frame; and with his wrist)
        if (!tongsAim) {
          TONGS_Q.setFromEuler(TONGS_ROT.set(TONGS_BY.tip, -TONGS_BY.round, 0))
          if (g.held) turnTongs(g.tongs, TONGS_Q, 1 - Math.exp(-dt * TONGS_RATE)); else { g.tongs.copy(TONGS_Q); g.over = 0 }
        }
        g.held = true
        TONGS_Q.copy(g.tongs)
        if (acted && a.rw && !tongsAim) TONGS_Q.premultiply(WRIST_Q.setFromAxisAngle(WRIST_X, -a.rw * 0.5))
        g.drawn.copy(TONGS_Q)
        g.over = THREE.MathUtils.clamp(g.over + (left ? dt / TONGS_BY.pass : -dt / TONGS_BY.back), 0, 1)
        if (g.over > 0 && parts.handL) {
          const e = THREE.MathUtils.smoothstep(g.over, 0, 1)
          TONGS_G.copy(REST.L).applyQuaternion(actHands.current.turned ? parts.handL.quaternion : NO_TURN).add(parts.handL.position).add(TONGS_OFF).setX(TONGS_G.x - TONGS_OFF.x * 2)
          TONGS_POS.lerp(TONGS_G, e).setY(TONGS_POS.y + TONGS_BY.toss * Math.sin(Math.PI * e))
          TONGS_Q.slerp(WRIST_Q.setFromEuler(TONGS_ROT.set(TONGS_BY.tip, TONGS_BY.round, 0)), e)
        }
        // (item 2012: his arm short, his hand's back from where their teeth would have been at what he's after: held out to it from where the hand is, by their end)
        holdTongs(parts.tongs.parent, tongsTo(parts.tongs.parent, TONGS_POS, TONGS_Q, dt, tongsAim && g.over <= 0, TONGS_M), act === 'hold' && TONGS_AIM.holding ? openOn(TONGS_AIM.rod) : acts.open, g.over <= 0)
      } else { g.held = false; restTongs() }
    }
    // (his uchiwa the one from the holder on the table, fanning with it just now (his fan drawn above, item 1561); and while it's on its way
    // to his hand or back (item 1561: the torch waits till it's put away (kitchen/torch's ownerFree): taken up as he tucked it in, its
    // stance had him stepped in over the seasonings' rack, his mitt into it on the way to his waist)
    OWNER_GRILL.fanning = act === 'fan' || !!fs.move

    // ---- his face (setExpression): what he's doing says it (focused at the fan and the tongs, a squeezed-shut gulp as he drinks and a
    // satisfied "ha" between gulps, munching as he tastes, alarm as a customer complains of the wait (RUSH), proud at the till's money), a
    // moment's face asked for over it (BOSS_FACE); while a line's up over his head his mouth flaps open and shut in syllables; a blink every
    // few seconds, now and then twice
    // (a word to the shop over his head now (a greeting, a welcome): his muttering's bubble gives way, one bubble at a time)
    if (sayRef.current && STAFF_TALK.some((w) => (w.id === 'owner' || SPEAKERS.get(w.id) === SPEAKERS.get('owner')) && w.until > performance.now())) { sayRef.current = null; setSay(null) }
    const now = performance.now()
    // (item 1088: his mouth going only while his line's coming out, a character at a time, from when it went up, at its pace)
    const sayNow = sayRef.current
    if (sayNow && sayNow.key !== typed.current.key) typed.current = { key: sayNow.key, at: now, till: now + typedMs(sayNow.text, paceOf.current.pace), mouth: mouthOf(sayNow.text, paceOf.current.pace, 1, crewLoud('owner')) }
    const talking = !!sayNow && now < typed.current.till
    const gape = talking && Math.sin(T * 17) + Math.sin(T * 7.3) * 0.6 > 0.2
    let face: CrewFace = act === 'fan' || act === 'tongs' || act === 'hold' || act === 'dab' || act === 'wipe' ? 'focused' : act === 'taste' ? tasteFace()
      : act === 'drink' ? (T - BOSS_DRINK.since < DRINK_S.off + 0.15 ? 'drink' : 'happy') : heardRush(now, m) ? 'panic' : now - BOSS_FX.joyAt < 2000 ? 'proud'
      // (item 1951: at his phone, a smile or a laugh at what's on it; on a call, his mouth the call's)
      : act === 'wave' ? 'happy' : act === 'phone' && T >= feed.current.faceTill ? (cell.span.beat === 'laugh' ? 'laugh' : cell.does.smile > 0.5 ? 'happy' : cell.does.ear > 0.5 ? 'idle' : 'focused')
      : act === 'phone' || act === 'book' ? (T < feed.current.faceTill ? feed.current.face : 'focused')
      // (item 1347: stretched, his eyes half shut at its top, pleased after; looking round the shop, at ease, his eyes ahead of his turn (below))
      : act === 'stretch' ? (stretchUp(s.t) > 0.6 ? 'half' : s.t > STRETCH.down[1] ? 'happy' : 'idle')
      // (item 1836: intent on the hood's cord, pleased as it runs)
      : act === 'cord' ? (cordPull.current?.clicked ? (cordPull.current.on ? 'happy' : 'idle') : 'focused') : act === 'bow' ? bowsFace(bows) : 'idle'
    if (BOSS_FACE.face && now < BOSS_FACE.until) face = BOSS_FACE.face
    // (item 444: asleep, his eyes shut; worn out, or getting up off his futon, tired)
    const bedPhase = bed.current.phase
    // (item 750: shaken in his sleep, his face screwed up tight, eyes squeezed shut, brows pressed down (the gulp's face), as long as he's
    // shaken; sat up awake, a yawn first, then sleepy; lying back down, his eyes shut as his head comes down)
    if (bedPhase === 'sleep' && now < (bed.current.struggle ?? 0)) face = 'drink'
    // (item 1635: lying awake, his eyes open and worn (no sleeping face), wide a moment as a thought of the money jolts him up onto his elbows)
    else if (bedPhase === 'sleep' && BOSS_RESTLESS.now) face = restlessFace(BOSS_RESTLESS.now)
    else if (bedPhase === 'sleep' || (bedPhase === 'lay' && bed.current.lie > 0.6) || (bedPhase === 'relie' && bed.current.lie > 0.8)) face = 'blink'
    // (item 1568: waking, his eyes opening heavy, a yawn as he stretches (game/staff/bossWake))
    else if (bedPhase === 'waking') { const wb = wakeBeat(bed.current.t, !!bed.current.wakeRush); face = wb.phase === 'done' ? 'tired' : wakeFace(wb.phase, wb.k) }
    else if (bedPhase === 'awake' && now - (bed.current.awakeAt ?? 0) < 900) face = 'talkWide'
    else if ((bedPhase !== 'off' && !tillTrip.current && !catTrip.current && !bed.current.morning) || (bossWorn(BOSS_BODY.fatigue) && face === 'idle')) face = 'tired'
    // (item 1243: at the shrine of a morning, his eyes shut as his hands are together; item 1295: of a night too)
    if (bedPhase === 'pray' && prayBeat(bed.current.t, undefined, bed.current.prayHold).praying) face = 'blink'
    // (item 1213: at the till, intent on the money as he takes it up; pleased with the night's as he's said what it came to)
    const trF = tillTrip.current
    if (trF && bedPhase === 'till') face = now - trF.saidAt < 2200 ? 'proud' : trF.stage === 'pre' || trF.stage === 'step' ? 'focused' : face
    // (item 1204: pleased, out to the cat with its fish and crouched by it)
    if (catTrip.current && (bedPhase === 'toCat' || bedPhase === 'cat') && !(BOSS_FACE.face && now < BOSS_FACE.until)) face = 'happy'
    const base = face
    // (the face's life over it (item 368, game/faceLife): a blink at no fixed beat that closes and opens, now and then twice; a new face
    // through a blink; the mouth in syllables while a line of his is up (his muttering or a word to the shop), at that line's pace (item 1099);
    // a glance aside, idle)
    const spoken = talking ? undefined : STAFF_TALK.find((w) => w.id === 'owner' && now < w.out)
    const word = talking || !!spoken
    const F = faceTime(), fl = (bossLife.current ??= newFaceLife(4.2, face, F))
    // (item 1347: looking round the shop, his eyes ahead of his turn as the crew's go (faceLife's `turn`, his yaw's pace as theirs is taken,
    // StaffFigure): first his face itself set to look the way he turned, each change of it came through a blink, two a turn, and it was
    // seldom seen)
    const yawNow = Math.atan2(m.matrixWorld.elements[8], m.matrixWorld.elements[10])
    let dYaw = yawNow - yawWas.current
    while (dYaw > Math.PI) dYaw -= 2 * Math.PI
    while (dYaw < -Math.PI) dYaw += 2 * Math.PI
    yawWas.current = yawNow
    // (item 1827: what he's acting out has its own face, at once)
    if (showing && A.face) { holdFace(fl, F, A.face); face = A.face } else {
      // (item 1855: and now and then off his work, at his fire)
      const atFire = face === 'focused' && (act === 'tongs' || act === 'fan')
      // (item 1933: a bite's come to his lips, or his teeth are in it: at once, no blink between)
      if (act === 'taste' && (face === 'laugh' || face === 'drink')) holdFace(fl, F, face)
      const lifeNow = faceNow(fl, F, face, { free: atFire || (face === 'idle' && (act === 'idle' || act === 'look')), work: atFire, turn: act === 'look' && dt > 0 ? dYaw / dt : 0, talk: word,
        mouth: talking ? mouthAt(typed.current.mouth, now - typed.current.at) : spoken && mouthAt(spoken.mouth, now - spoken.at) })
      face = crewFrame(lifeNow.face as CrewFace, lifeNow)
      if (act === 'taste' && face === 'focused' && jawAt(BOSS_TASTE.mouth, OWN_JAW).shut < 0.5) face = 'idle'
    }
    BOSS_NOW.face = face
    void gape
    // (a new face (not a blink, not the flap of a word) sets off a squash and stretch; so does starting to talk. Item 1072, the owner's
    // 「老闆的樣子抖動的太劇烈」: the face set against last frame's is the one his doing sets (`base`, before faceLife's blink, glance and
    // mouth go over it): it was the face shown, the blink, glance and mouth taken for 'idle', and at his fire (focused) each syllable of a
    // word up (talk, talkWide: 'idle' against 'focused') set it off afresh, 3.6 a second shut, 14.6 in a rush (the Optimization window's
    // count, tests/e2e/_facelog1072), each time from its stretch (1.08 high) back to 1 in a frame, his head 12 to 19 cm. And one under way
    // runs out (SQUASH_S): set off again mid-stretch it jumped the same way)
    // (item 1827: nor while he's acting something out: its own squash and stretch)
    // (item 1933: nor as he tastes: his face a new one three times a bite)
    const fresh = now - BOSS_FACE.at > SQUASH_S * 1000 && !showing && act !== 'taste'
    if (base !== baseWas.current && fresh) BOSS_FACE.at = now
    if (sayRef.current && sayRef.current.key !== saidKey.current) { saidKey.current = sayRef.current.key; if (fresh) BOSS_FACE.at = now }
    baseWas.current = base
    setFace(root, face)
    // (item 1868: his cheeks out with a mouthful; item 1933: and with each chew)
    const chews = act === 'taste' ? jawAt(BOSS_TASTE.mouth, OWN_JAW) : null
    const puff = act === 'drink' ? GULPER.owner.big * DRINK_NOW.g.puff : chews?.chewing ? 0.75 * chews.shut : 0
    if (parts.head && (puff || puffed.current)) { puffed.current = puff; parts.head.scale.set(1 + 0.045 * puff, 1 - 0.022 * puff, 1 + 0.018 * puff) }
    // (his moustache bobbing: with each breath, and up and down as he talks)
    if (parts.moustache) parts.moustache.position.set(tache.x, tache.y + Math.sin(T * 1.6) * 0.003 + (face === 'talk' ? 0.006 : face === 'talkWide' ? 0.012 : 0), tache.z)
    // (item 2030: pressed down under the quilt, out again as it's off it)
    pressTache(parts.moustache, tacheAt.current, bedOn && ff.on && bd.lie > 0.5 ? edgeShort(QUILT_NOW) : Infinity, dt)
    // (item 1274: his head nodded on his neck as he bows, his moustache with it; upright again otherwise)
    // (item 1827: thrown back, shaken and tipped with what he's acting out)
    // (item 1829: and round and down to what he's at, the most of it left out while he's acting something out; nodded and tipped with his work)
    // (item 1951: down to his phone's screen, over to it at his ear)
    const neckNow = phoning ? (parts.head?.userData.nod as { neck: number[] } | undefined)?.neck : undefined
    if (neckNow) cellHead(cell, neckNow, CELL_HEAD)
    // (item 2002: up from what he's at to somebody come by him: round to them as far as it goes, and a nod)
    const hd = OWNER_HEED, hdMs = performance.now()
    hd.k += ((hdMs < hd.until ? 1 : 0) - hd.k) * (1 - Math.exp(-dt * 8))
    const heeds = hd.k > 1e-3, hdA = heeds ? Math.atan2(hd.x - OWNER_AT.x, hd.z - OWNER_AT.z) - OWNER_AT.yaw : 0
    const hdYaw = heeds ? Math.max(-HEED_MOST, Math.min(HEED_MOST, Math.atan2(Math.sin(hdA), Math.cos(hdA)))) * hd.k : 0, hdNod = heeds && hd.nod ? nodDip((hdMs - hd.at) / 1000 - 0.25) * 1.6 : 0
    if (showing || acted || neckNow || heeds || Math.abs(acts.yaw) + Math.abs(acts.dip) > 1e-3) {
      const H = HEAD_SUM, look = showing ? 0.3 : 1
      H.nod = (showing ? A.p.nod : 0) + (acted ? a.hn : 0) + acts.dip * look + (neckNow ? CELL_HEAD.nod : 0) + hdNod
      H.shake = (showing ? A.p.shake : 0) + (acted ? a.ht : 0) + acts.yaw * look + hdYaw
      H.tip = (showing ? A.p.tip : 0) + (acted ? a.hs : 0) + (neckNow ? CELL_HEAD.tip : 0)
      nodHead(parts.head, parts.moustache, nod + H.nod, turn * (showing ? 1 - A.round : 1) + H.shake, -H.tip)
      const neck = (parts.head?.userData.nod as { neck: number[] } | undefined)?.neck
      if (neck) { const give = headGive(H, neck[1]); parts.head!.position.add(give); parts.moustache?.position.add(give) }
    } else nodHead(parts.head, parts.moustache, nod, turn)
  })
  /** (item 624) shaken where he sleeps: up if there's something to get up for (the shop opening, someone at his fire: BOSS_BED.wanted),
   * else he stirs, mutters and sleeps on */
  // (item 750: and his face screwed up as he's shaken; WAKE_SHAKES shakes close together (game/staff/bossStamina) sit him up awake, where he
  // waits AWAKE_WAIT_MS for a word (callUp) before he lies down again)
  const poke = () => {
    const bd = bed.current, now = performance.now()
    bd.shake = now + 380
    bd.struggle = now + 700
    // (item 2030: each of the last three kept, for his shoulders and the quilt after them: shookOf)
    bd.shook = [...(bd.shook ?? [-Infinity, -Infinity, -Infinity]).slice(1), now]
    if (BOSS_BED.wanted) { BOSS_BED.callAt = now; return }
    bd.shakes = shaken(bd.shakes ?? 0, bd.shakeAt ?? -1e9, now)
    bd.shakeAt = now
    if (shakenAwake(bd.shakes)) { bd.shakes = 0; bd.wake = true; return }
    bd.stir = now + STIR_MS
    if (bd.shakes === 1) setSay({ text: pick3('嗯……還沒開店吧……讓我再睡一下……', 'んん……まだ開店前だろ……もうちょっと……', 'Mm... not open yet... five more minutes...'), key: Date.now() })
  }
  /** (item 1635) lying awake, a click on him: awake already, he answers and up he gets (as called: the quick pace, his futon folded away) */
  const heardUp = () => {
    BOSS_BED.callAt = performance.now()
    setSay({ text: pick3('……我還沒睡。怎麼了？', '……まだ起きてるよ。どうした？', '...Still awake. What is it?'), key: Date.now() })
  }
  /** (item 750) sat up awake: a click on him is the word he waited for: up he gets, folds his futon away and back to his fire */
  const callUp = () => {
    BOSS_BED.callAt = performance.now()
    setSay({ text: pick3('好好好，起來了起來了。', 'はいはい、起きるよ。', "All right, all right, I'm up."), key: Date.now() })
  }
  /** (item 635) whether he can be taken up just now: up and about at his round, not mid-task (a piece in his hands, tasting, drinking,
   * away from his fire) */
  // (item 652: and on his way back from where he was put, he can be taken up again)
  // (item 1950: nor in his own view: the camera's after him there, and a drag that starts on him, the middle of the picture, turns it round him)
  const canCarry = useMemo(() => () => !getEdit().on && VIEW_NOW.id !== 'boss' && (bed.current.phase === 'off' || (bed.current.phase === 'back' && !!bed.current.home)) && !OWNER_GRILL.on
    && !OWNER_OUT.on && !BOSS_TASTE.at && !BOSS_DRINK.at && !catTrip.current, [])
  // (item 1635: lying awake, awake: a click has him up)
  const bossHint = useMemo(() => () => (bed.current.phase === 'sleep' && BOSS_RESTLESS.now ? pick3('睡不著｜按一下叫他起來', '眠れない｜クリックで起こす', "Can't sleep | click to get him up")
    : bed.current.phase === 'sleep' ? pick3('睡著了｜多搖幾下把他搖醒（沒事的話會再睡）', '眠っている｜何度か揺すると起きる（用がなければまた寝る）', 'Asleep | shake him a few times to wake him (nothing to do, he sleeps on)')
    : bed.current.phase === 'awake' ? pick3('醒了｜按一下叫他起來（三秒內不叫就再睡）', '起きた｜クリックで起こす（3秒以内に呼ばないとまた寝る）', 'Awake | click to get him up (3 s, or he lies back down)')
    : canCarry() ? pick3('按住拖著走，放在哪裡就站在哪裡', 'ドラッグで運べる（下ろした所に立つ）', "Drag to carry him (he stands where he's put)") : ''), [canCarry])
  // (held, the closed hand: the pointer back onto him as he's carried, it had turned to the open one)
  // (item 1635: lying awake, a hand to call him up, not to shake him)
  const bossCursor = useMemo(() => () => (carry.current?.on ? CURSOR_HOLD : bed.current.phase === 'sleep' ? (BOSS_RESTLESS.now ? CURSOR_GRAB : CURSOR_SHAKE) : bed.current.phase === 'awake' ? CURSOR_GRAB : canCarry() ? CURSOR_GRAB : null), [canCarry])
  /** (item 635) taken up by the pointer: carried after it, held off the floor, swinging; let go, down on his round's line near there and on
   * with his round from it; (item 652) let go anywhere else in the shop, down there (or as near it as he'd stand clear), where he stays a
   * while before he finds his way back */
  const takeUp = (x: number, y: number, el: HTMLElement | null, held: number) => {
    const s = st.current
    // (item 1619) what he was at, for his word on it as he's let go: at his fire (his place) with something on it, with nothing on it, sat
    const atFire = Math.hypot(s.x, s.z) < 0.05
    movedBy.current.from = sit.current ? 'seat' : atFire && OWNER_GRILL.over > 0 ? 'fish' : atFire && OWNER_GRILL.lit ? 'grill' : 'other'
    // (taken up again on his way back: that way's off, he's carried from where he is)
    const bd0 = bed.current
    if (bd0.phase === 'back' && bd0.home) { bd0.phase = 'off'; bd0.home = false }
    away.current = null
    // (taken up off the bench, item 1056, or the till's seat, item 1103)
    offStool()
    if (sit.current) { sit.current = null; BOSS_BENCH.k = -1 }
    tillDown.current = null
    dropStop.current?.()
    dropStop.current = null
    const feet = Math.max(0, s.y - s.ground) * (mover.current?.parent?.getWorldScale(CARRY_OVER).y ?? 1)
    carry.current = { on: true, px: x, py: y, from: [s.x, s.z], to: [s.x, s.z], until: 0, y: held, off: null, at: [s.x, s.z], goal: [s.x, s.z], spot: null, sought: [1e9, 1e9, 0], up: feet }
    // (items 1103, 1104: while he's carried, only where he'd be put down lights up and is named (hoverGlow's HOVER.carry, the frame's look at
    // it): his own tag down, and the closed hand kept over whatever he's carried across (bar's handOver leaves a person's own pointer be))
    HOVER.carry = true
    dropKey.current = ''
    window.clearTimeout(dropOut.current)
    dropGlow([])
    dropTip(null)
    FIGURE_CURSOR.cursor = CURSOR_HOLD
    // (gone from his fire this moment, not a second on (Roasting's grace for him: a piece it took up for him meanwhile went to where his
    // hands had been))
    if (AWAY_RULE.on) OWNER_GRILL.seenAt = -1e9
    if (controls) controls.enabled = false
    GRABBING.on = true
    if (el?.style) el.style.cursor = CURSOR_HOLD
    document.body.style.cursor = CURSOR_HOLD
    const move = (ev: PointerEvent) => { const c = carry.current; if (c) { c.px = ev.clientX; c.py = ev.clientY } }
    const up = () => {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up)
      if (controls) controls.enabled = true
      GRABBING.on = false
      endDrop()
      document.body.style.cursor = ''
      if (el?.style && el.style.cursor === CURSOR_HOLD) el.style.cursor = ''
      const c = carry.current
      if (!c) return
      // (item 652, the owner's 「老闆被拖曳是可以放下位置的」: he comes down where he's let go, or the nearest place round it he'd stand clear
      // (BOSS_BED.drop: a stool, a table, a wall there, beside it; over the bar, its aisle or the kitchen); only with nowhere near to stand, back
      // where he was taken from. (Item 635 had him down on the nearest point of his round's line, or back where he was, 「我的位子在這邊啦」.)
      c.on = false
      c.until = performance.now() + 260
      // (down where he's held first; where he's to stand worked out over the next few frames (the Optimization window's: done as he was let
      // go it held that frame, 32 ms here, some 130 on a slower laptop), and he steps over to it if it isn't there)
      // (from where he's drawn, not where the pointer had him: held over the cook table, its guard draws him at its edge (HearthGuard), and
      // slid on from inside it he went through it, the guard's nearest edge turning over on the way, 0.3 to 0.4 m in a frame (the Tester
      // window's))
      const mv = mover.current, fr = BOSS_BED.frame
      if (mv) { st.current.x = mv.position.x; st.current.z = mv.position.z }
      c.to = [st.current.x, st.current.z]
      // (item 1915: let go by where he was taken up: there still, as he was)
      if (c.goal[0] === c.from[0] && c.goal[1] === c.from[1]) {
        c.to = c.from
        if (Math.hypot(c.from[0], c.from[1]) >= 0.05) away.current = { since: performance.now(), stay: 60 }
        return
      }
      // (put down where he's held for, not where he'd got to on his way over to it)
      const goalAt = (v: THREE.Vector3) => mv!.parent!.localToWorld(v.set(c.goal[0], 0, c.goal[1]))
      // (stood there meanwhile, not off on his round's walk from it)
      away.current = { since: performance.now(), stay: 60 }
      // (item 1056, the owner's 「拖曳過去老闆也可以坐」: let go over a free place on the waiting bench, he sits down on it: onto its seat (the
      // fall's, a little bounce), turned to face into the room as those waiting do, a word; there a while (a short sit with the shop open),
      // then off it and back to his fire as from anywhere he's put)
      const seatAt = mv?.parent ? benchSeat(goalAt(SIT_A), mv.parent) : null
      if (seatAt) {
        dropStop.current?.()
        dropStop.current = null
        ++dropToken.current
        sit.current = seatAt
        BOSS_BENCH.k = seatAt.k
        c.to = [seatAt.x, seatAt.z]
        const [least, more] = openRef.current ? SIT_OPEN : SIT_SHUT
        away.current = { since: performance.now(), stay: least + Math.random() * more, bench: true }
        const r = Math.floor(Math.random() * 3)
        setSay({ text: [pick3('哦，坐一下也好。', 'おっ、ちょっと座るか。', 'Oh, a sit-down. Why not.'),
          pick3('嘿咻……腳歇一下。', 'よっこいしょ……足を休めるか。', 'Hup... rest the feet a bit.'),
          pick3('等位子的椅子，坐起來還不錯嘛。', '待合のベンチ、座り心地いいな。', 'Not bad, this waiting bench.')][r], key: Date.now() })
        return
      }
      // (item 1103, the owner's 「老闆也可以拖至收銀台，且會發亮。」: let go over the till, he sits at it: in the cashier's chair with no
      // cashier on tonight, those paying rung up by him and the takeaways' bags handed over it; with one on, on the stool by the tablet beside her
      // chair, taking the cards (item 1409: he only kept her company). A while, longer while anyone's still to pay (game/money/ownerTill), then
      // back to his fire as from anywhere)
      const tillAt = mv?.parent ? tillSeat(goalAt(DROP_W), mv.parent) : null
      if (tillAt?.till) {
        dropStop.current?.()
        dropStop.current = null
        ++dropToken.current
        // (item 1546, the owner's 「老闆上椅子的時候有點怪」: down on the floor beside its seat first, where it's got onto from (as its cashiers do: roasting/crew's
        // counterStand), and up onto it from there once he's landed (below, his till trip's 'pull' and 'sit'). Let down onto it straight from being carried, he
        // was put up onto its seat, 43 cm, in a frame, turned to the counter at a stroke, and slid over to it through its back)
        // (item 1646: his own place by the chair, a little further back than its cashiers')
        const stand = fr && mv?.parent ? mv.parent.worldToLocal(fr.localToWorld(counterStand(counterSeat(tillAt.till), true))) : null
        if (stand) { tillDown.current = tillAt; c.to = [stand.x, stand.z] } else { sit.current = tillAt; c.to = [tillAt.x, tillAt.z] }
        const [least, more] = openRef.current ? TILL_MIND.open : TILL_MIND.shut
        away.current = { since: performance.now(), stay: least + Math.random() * more, till: tillAt.till }
        const r = Math.floor(Math.random() * 3)
        // (item 1635: what he calls out to the customers (this way to pay) as ever, not nervous in front of them)
        ;(tillAt.till === 'cashier' && r === 1 ? setSayAsIs : setSay)({ text: tillAt.till === 'cashier'
          ? [pick3('好，收銀我來顧！', 'よし、レジは任せとけ！', "Right, I'll mind the till!"),
            pick3('來來，要結帳的這邊請～', 'はいはい、お会計はこちらへ〜', 'This way to pay, folks~'),
            pick3('偶爾坐坐收銀台也不錯。', 'たまには帳場に座るのもいいな。', 'The till, for a change. Not bad.')][r]
          : [pick3('刷卡的我來，現金你收。', 'カードはこっちで受けるよ。', "I'll take the cards, you take the cash."),
            pick3('收銀辛苦了，我來幫忙刷卡。', 'レジお疲れさん、カードは手伝うよ。', 'Good work at the till. Let me do the cards.'),
            pick3('嗯，從這裡看得到整間店。', 'うん、ここから店がよく見える。', 'Hm, you see the whole shop from here.')][r], key: Date.now() })
        return
      }
      const ask = mv?.parent && fr ? fr.worldToLocal(goalAt(new THREE.Vector3())) : null
      const token = ++dropToken.current
      const settle = (spot: THREE.Vector3 | null) => {
        // (taken up again meanwhile: this let-go's done with)
        if (token !== dropToken.current || carry.current?.on) return
        dropStop.current = null
        // (item 1619) his word on it: the run of let-gos counted on (this one), the line by it and by what he was at (game/staff/bossMoved)
        const mb = movedBy.current
        mb.run = movedRun(mb.run, performance.now() / 1000)
        const saidMoved = (kind: 'cant' | 'moved') => {
          const r = movedLine(kind, mb.from, mb.run.length, mb.last, Math.random)
          mb.last = movedKey(r.set, r.i)
          const l = BOSS_MOVED[r.set][r.i]
          setSay({ text: pick3(l.zh, l.ja, l.en), key: Date.now() })
          mb.quietTill = performance.now() + MOVED_QUIET_S * 1000
        }
        const m2 = mover.current, f2 = BOSS_BED.frame
        let to: [number, number] = c.from
        if (spot && m2?.parent && f2) { const q = m2.parent.worldToLocal(f2.localToWorld(spot)); to = [q.x, q.z] }
        else saidMoved('cant')
        const s2 = st.current
        // (down beside where he was let go over something, in the landing's quarter second, as he comes down (walked out of it, he was in the
        // serving counter a while); nowhere to stand near, back where he was as quickly, as a thing put where it can't go springs back)
        const over = Math.hypot(to[0] - s2.x, to[1] - s2.z)
        if (over > 0.005) carry.current = { ...c, on: false, to, until: performance.now() + 260 }
        // (on his round's line where he's come down (his place to the aisle's mouth, and along the aisle), he's on his round from there; off
        // it, he's been put somewhere: he stays a while, then finds his way back)
        const segs: [number, number, number, number][] = []
        if (aisle) {
          const [mx, mz] = aisle.mouth, [ax, az] = aisle.dir
          segs.push([0, 0, mx, mz], [mx + ax * aisle.range[0], mz + az * aisle.range[0], mx + ax * aisle.range[1], mz + az * aisle.range[1]])
        } else segs.push([0, 0, to[0], to[1]])
        let off = Infinity
        for (const [x0, z0, x1, z1] of segs) {
          const dx = x1 - x0, dz = z1 - z0, l2 = dx * dx + dz * dz || 1
          const k = Math.max(0, Math.min(1, ((to[0] - x0) * dx + (to[1] - z0) * dz) / l2))
          off = Math.min(off, Math.hypot(x0 + dx * k - to[0], z0 + dz * k - to[1]))
        }
        away.current = null
        if (off > ON_ROUND) {
          away.current = { since: performance.now(), stay: 10 + Math.random() * 6 }
          if (spot) saidMoved('moved')
        }
      }
      dropStop.current?.()
      if (ask && BOSS_BED.drop) dropStop.current = BOSS_BED.drop(ask, settle)
      else settle(null)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    // (the pointer taken away (a touch turned into a scroll, the window left): let go of him there as if it were let up (item 643: he went
    // on following the pointer till the next press and release))
    window.addEventListener('pointercancel', up)
  }
  return (
    <>
    <group ref={mover} name="BossFollow">
      <group ref={shade}>{children}</group>
      {/* (item 1213: his bank bag and the money in his hand at the till after closing: hidden till then, made with him (their programs with
          the rest's: the bag's warmLater, the money's the drawer's own)) */}
      <group ref={bagRef} name="boss-till-bag" visible={false}>
        <mesh geometry={BAG_GEO} material={BAG_MAT} position-y={BAG_H / 2} castShadow />
        <mesh geometry={BAG_ZIP_GEO} material={BAG_ZIP_MAT} position={[0, BAG_H + 0.0006, BAG_ZIP_Z]} />
        <mesh geometry={BAG_TAG_GEO} material={BAG_TAG_MAT} position={[BAG_W * 0.24, BAG_H + 0.0006, BAG_TAG_Z]} />
      </group>
      <group ref={wadsRef} name="boss-till-money" visible={false}>
        <mesh raycast={NO_RAY} castShadow />
      </group>
      {/* (item 1204: the sardine he takes out to a cat at the door, hanging from his hand: hidden till he takes it off his table) */}
      {catFish && <primitive object={catFish} />}
      {/* (item 1225: the plate it's on, in both his hands: hidden till he takes it up) */}
      {catPlate && <primitive object={catPlate} />}
      {/* (named as the pointer's over him; never to be dragged) */}
      {/* (clicked: his clothes to choose (item 376, App's panel)) */}
      {/* (item 624: asleep, a press shakes him awake, his own hand over him; item 635: up and about, taken hold of and carried; item 636: his
          clothes are upstairs, a click on him opened them) */}
      <FigureHit title={bossName} hint={bossHint} cursor={bossCursor} grabbable={canCarry} onPointerDown={(e) => {
        if ((e.nativeEvent as PointerEvent).button !== 0 || getEdit().on) return
        e.stopPropagation()
        const woken = () => {
          if (bed.current.phase === 'sleep') { if (BOSS_RESTLESS.now) heardUp(); else poke() }
          else if (bed.current.phase === 'awake') callUp()
          else return false
          return true
        }
        // (item 1950: in his own view a click does it, as it's let go: a drag that starts on him turns the camera round him)
        if (VIEW_NOW.id === 'boss') { tapped(e.nativeEvent, woken); return }
        if (woken()) return
        if (canCarry()) takeUp(e.nativeEvent.clientX, e.nativeEvent.clientY, e.nativeEvent.target as HTMLElement | null, e.point.y)
      }} />
      {/* (what he's muttering, over his head; item 1797: off the screen, on its edge his way (scene/interact/edgeAnchor), behind the camera
          too (drei hid it there), brought in from it (StaffWords' spreadBubbles)) */}
      {say && !getEdit().on && (
        <Hung usual={1.42}>
          <Html center zIndexRange={zr(20, 10)} style={NO_POINTER} calculatePosition={edgeAnchor} onOcclude={stayShown}>
            <div className="g3-label" ref={floatEl}><span key={say.key} className="g3-bubble g3-say boss-say"><b className="say-who">{SPEAKERS.get('owner') ?? '老闆'}</b><Typed text={say.text} pace={sayPace} /></span></div>
          </Html>
        </Hung>
      )}
      {gulu > 0 && !getEdit().on && (
        <Html position={[0.18, 1.2, 0]} center zIndexRange={zr(20, 10)} style={NO_POINTER}>
          <span key={gulu} ref={floatEl} className="boss-float boss-gulu">{lang === 'ja' ? 'ゴクゴク〜' : lang === 'en' ? 'Glug glug~' : '咕嚕咕嚕～'}<Glyph id="note" size="0.95em" /></span>
        </Html>
      )}
      {joy > 0 && !getEdit().on && (
        <Html position={[0, 1.3, 0]} center zIndexRange={zr(20, 10)} style={NO_POINTER}>
          <span key={joy} ref={floatEl} className="boss-joy" aria-hidden="true">
            {(['coin', 'heart', 'coin', 'heart', 'coin', 'heart'] as const).map((c, i) => <i key={i} className={`is-${c}`} style={{ '--i': i } as React.CSSProperties}><Glyph id={c} size={18} /></i>)}
          </span>
        </Html>
      )}
      {love > 0 && !getEdit().on && (
        <Html position={[0, 1.3, 0]} center zIndexRange={zr(20, 10)} style={NO_POINTER}>
          <span key={love} ref={floatEl} className="boss-joy" aria-hidden="true">
            {LOVE_BITS.map((i) => <i key={i} className="is-heart" style={{ '--i': i } as React.CSSProperties}><Glyph id="heart" size={18} /></i>)}
          </span>
        </Html>
      )}
      <group ref={body}><primitive object={root} />
        <Suspense fallback={null}><HeldUmbrella carry={brolly} /></Suspense>
        {/* (asleep on his futon (item 444): Zz rising off his head, as he lies) */}
        {/* (item 1635: lying awake, no Zz: his sighs where they'd rise, as he says them awake) */}
        {(asleep || (lyingAwake && sleepSay)) && !getEdit().on && (
          <Html position={[0, 1.3, 0]} center zIndexRange={zr(20, 10)} style={NO_POINTER}>
            {/* (item 1569: his words asleep where his Zz rise, slow and trailing off; the Zz again after) */}
            {sleepSay
              ? <div className="g3-label" ref={floatEl}><span key={sleepSay.key} className="g3-bubble g3-say boss-say"><b className="say-who">{SPEAKERS.get('owner') ?? '老闆'}</b><Typed text={sleepSay.text} pace={asleep ? 0.6 : AWAKE_SAY.pace} breath={asleep ? 1.6 : AWAKE_SAY.breath} /></span></div>
              : <span ref={floatEl} className="boss-zz" aria-hidden="true"><i>Z</i><i>z</i><i>z</i></span>}
          </Html>
        )}
        <group ref={drinkRef} name="boss-drink-held" visible={false}>{drinkId && <DrinkBottle id={drinkId} wet open />}</group>
        <group ref={phoneRef} name="boss-phone" visible={false}>
          <primitive object={bossPhone()} />
        </group>
        <group ref={bookRef} name="boss-book" visible={false}>
          <primitive object={LEDGER.book} />
        </group>
        <group ref={penRef} name="boss-pen" visible={false}>
          <primitive object={LEDGER.pen} />
        </group>
        <group ref={bowlRef} name="boss-taste-bowl" scale={SHRUNK}>
          <mesh geometry={TASTE_BOWL_GEO} material={TASTE_BOWL_MAT} /><mesh geometry={TASTE_BAND_GEO} material={TASTE_BAND_MAT} />
        </group>
        <group ref={chopsRef} name="boss-chopsticks" scale={SHRUNK}>
          <mesh geometry={CHOP_GEO} material={CHOP_MAT} position-x={-0.006} /><mesh geometry={CHOP_GEO} material={CHOP_MAT} position-x={0.006} rotation-y={-0.04} />
        </group>
      </group>
    </group>
      {/* (item 1233: the folded cloth he wipes the big chopping board down with, the shop shut and his fire cold: hidden till then (its
          program the chopsticks' own, made with him; warmLater too)) */}
      <mesh ref={clothRef} name="boss-wipe-cloth" geometry={WIPE_CLOTH_GEO} material={CLOTH_MAT} visible={false} raycast={NO_RAY} />
    </>
  )
}

/** scratch for drawnCentre: the binding's way into a bone's frame, a vertex there */
const TO_BONE = new THREE.Matrix4(), BOUND = new THREE.Vector3()
/** the middle of the vertices a bone carries as they're drawn, in the bone's own frame (a rigidly skinned figure: each vertex one bone's):
 * from his binding alone (the bone's inverse as bound, the binding's matrix), the same in any pose and on any frame. (Item 1233: worked
 * out through the world as he's drawn, on a frame before the page's first draw (his binding not yet squared with where he stands) it came
 * out 1.8 off, and kept (Boss's palm) it flung his hand 2.6 m off the board he was wiping; as drawn, the two agree to 0.0003) */
export function drawnCentre(root: THREE.Object3D, bone: THREE.Object3D) {
  let sm: THREE.SkinnedMesh | null = null
  root.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!sm && m.isSkinnedMesh && m.skeleton.bones.includes(bone as THREE.Bone)) sm = m })
  const out = new THREE.Vector3()
  if (!sm) return out
  const m = sm as THREE.SkinnedMesh
  const bi = m.skeleton.bones.indexOf(bone as THREE.Bone), si = m.geometry.attributes.skinIndex, pos = m.geometry.attributes.position
  TO_BONE.multiplyMatrices(m.skeleton.boneInverses[bi], m.bindMatrix)
  let n = 0
  for (let i = 0; i < pos.count; i++) {
    if (si.getX(i) !== bi) continue
    out.add(BOUND.fromBufferAttribute(pos, i).applyMatrix4(TO_BONE))
    n++
  }
  return n ? out.divideScalar(n) : out
}
/** whether a mesh is something to stand on: shown (it and all above it), not see-through or a shadow, not part of him, not the editor's handles */
/** whether a mesh's material is something to stand on: not a shadow (the floor's shadow-catching sheet, blob shadows and other see-through
 * decals laid over things), not unseen */
function solidStuff(o: THREE.Mesh) {
  const mat = o.material as THREE.Material | THREE.Material[]
  // (each of a list asked in turn, no list made for one: asked of every mesh in the room each time he looks for the ground)
  if (!Array.isArray(mat)) return solidMat(mat)
  for (let i = 0; i < mat.length; i++) if (!solidMat(mat[i])) return false
  return true
}
const solidMat = (mm: THREE.Material) =>
  !(!mm.visible || !mm.colorWrite || (mm as THREE.ShadowMaterial).isShadowMaterial || (mm.transparent && (mm.opacity < 0.2 || !mm.depthWrite)))
/**
 * (item 804) The ground under him found with less: each mesh's sphere in the world (its shape's sphere set by its world matrix) kept as it was
 * when its world matrix was last worked out (its mark, scene/render/hiddenMatrices' worldMark; the shape's own sphere's centre and size kept
 * with it), and a mesh whose sphere the straight line down from where he looks misses, or that's all above where the line starts, not handed
 * to three's raycast at all: three worked each one's sphere out afresh as it tested it, a matrix and three roots, for every mesh in the room
 * each time. The same test three makes first, so the same meshes tested; only those with three's own raycast (one of its own may test another
 * shape) and not an instanced one (its sphere is its copies'). The room gone through by index, nothing made for it (the Origin window's list
 * of the garbage, item 804)
 */
type GroundSphere = { mark: number | null; geo: THREE.BufferGeometry; lx: number; ly: number; lz: number; lr: number; s: THREE.Sphere }
const GROUND_SPHERES = new WeakMap<THREE.Mesh, GroundSphere>()
const GROUND_FROM = new THREE.Vector3(), GROUND_DOWN = new THREE.Vector3(0, -1, 0), GROUND_AT = new THREE.Vector3()
const GROUND_HITS: THREE.Intersection[] = []
const MESH_RAYCAST = THREE.Mesh.prototype.raycast
const byDistance = (a: THREE.Intersection, b: THREE.Intersection) => a.distance - b.distance
/** its sphere in the world, made again if its world matrix or its shape's sphere has changed since */
function groundSphere(mesh: THREE.Mesh) {
  const g = mesh.geometry
  if (!g.boundingSphere) g.computeBoundingSphere()
  const b = g.boundingSphere!, mark = worldMark(mesh)
  let c = GROUND_SPHERES.get(mesh)
  if (c && mark !== null && c.mark === mark && c.geo === g && c.lx === b.center.x && c.ly === b.center.y && c.lz === b.center.z && c.lr === b.radius) return c.s
  if (!c) GROUND_SPHERES.set(mesh, (c = { mark, geo: g, lx: 0, ly: 0, lz: 0, lr: 0, s: new THREE.Sphere() }))
  c.mark = mark; c.geo = g; c.lx = b.center.x; c.ly = b.center.y; c.lz = b.center.z; c.lr = b.radius
  return c.s.copy(b).applyMatrix4(mesh.matrixWorld)
}
/** whether the line straight down from (x, y, z) can meet the mesh's sphere: within its round across, and not all of it above the start */
function underLine(mesh: THREE.Mesh, x: number, y: number, z: number) {
  const s = groundSphere(mesh), dx = s.center.x - x, dz = s.center.z - z
  return dx * dx + dz * dz <= s.radius * s.radius && s.center.y - s.radius <= y
}
/** whether the line straight down from (x, y, z) can meet a sphere in the world */
const sphereUnder = (s: THREE.Sphere, x: number, y: number, z: number) => {
  const dx = s.center.x - x, dz = s.center.z - z
  return dx * dx + dz * dz <= s.radius * s.radius && s.center.y - s.radius <= y
}
const INSTANCED_RAYCAST = THREE.InstancedMesh.prototype.raycast
/**
 * (item 767) An instanced mesh's copies under the line, each asked as three's InstancedMesh.raycast asks it (a mesh standing for the copy,
 * its matrix the copy's in the world, tried through its shape's box tree: three's own answer), and its hits as three's (the copy's number, the instanced mesh the
 * object); the copies whose sphere the line down misses not asked at all. Three's goes through every copy whose whole mesh's sphere the
 * line meets, its matrix made and its triangles tried as its own sphere's met: under the boss at the fire (the coals, the skewers, the
 * racks) some 10,000 triangles a look, two looks a second, found nothing, and as that code's seldom run its numbers were each a heap
 * object, 4 MB of garbage a second (tests/e2e/alloc.mjs, _groundhits767.mjs outside git)
 */
const COPY = new THREE.Mesh(), COPY_M = new THREE.Matrix4(), COPY_S = new THREE.Sphere()
const COPY_HITS: THREE.Intersection[] = []
function groundCopies(im: THREE.InstancedMesh, ray: THREE.Raycaster, hits: THREE.Intersection[], x: number, y: number, z: number) {
  if (im.material === undefined) return
  // (the whole mesh's sphere first, as three tests it)
  if (im.boundingSphere === null) im.computeBoundingSphere()
  if (!sphereUnder(COPY_S.copy(im.boundingSphere!).applyMatrix4(im.matrixWorld), x, y, z)) return
  const g = im.geometry
  if (!g.boundingSphere) g.computeBoundingSphere()
  const own = g.boundingSphere!, arr = im.instanceMatrix.array
  COPY.geometry = g
  treeLater(g)
  COPY.material = im.material
  for (let i = 0, n = im.count; i < n; i++) {
    COPY_M.fromArray(arr, i * 16)
    COPY.matrixWorld.multiplyMatrices(im.matrixWorld, COPY_M)
    if (!sphereUnder(COPY_S.copy(own).applyMatrix4(COPY.matrixWorld), x, y, z)) continue
    treeRaycast.call(COPY, ray, COPY_HITS)
    for (let k = 0; k < COPY_HITS.length; k++) { const h = COPY_HITS[k]; h.instanceId = i; h.object = im; hits.push(h) }
    COPY_HITS.length = 0
  }
}
/** what's under him, tested (Boss's groundBelow): the room gone through as before, by index; each mesh asked as three's intersectObject asks
 * it (its layers, then its raycast), not sorting what's been found after each one as it does: all of it sorted once, at the end (the same
 * order: a stable sort, the ties as they were found); one that takes no rays (NO_RAY: the merged meshes) not asked at all */
function groundLook(o: THREE.Object3D, him: THREE.Object3D, ray: THREE.Raycaster, hits: THREE.Intersection[], x: number, y: number, z: number) {
  if (!o.visible || o === him || o.userData.editHandle || o.name === 'edit-gizmo') return
  const mesh = o as THREE.Mesh
  if (mesh.isMesh && !(mesh as THREE.SkinnedMesh).isSkinnedMesh) {
    const cast = mesh.raycast
    if (cast !== NO_RAY && solidStuff(mesh) && mesh.layers.test(ray.layers)) {
      // (an instanced one with three's own: its copies under the line only (groundCopies))
      if (cast === INSTANCED_RAYCAST && (mesh as THREE.InstancedMesh).isInstancedMesh) groundCopies(mesh as THREE.InstancedMesh, ray, hits, x, y, z)
      // (item 767: a mesh with three's own raycast tried through its box tree (scene/render/rayTree: three's own answer, the triangles in the
      // boxes the line goes through only; three's own for a small or not plain one): the cook table under him wherever he stands in the
      // kitchen, 8,000 to 12,000 of its triangles tried one by one a look)
      else if (cast === MESH_RAYCAST && !(mesh as THREE.InstancedMesh).isInstancedMesh) { if (underLine(mesh, x, y, z)) { treeLater(mesh.geometry); treeRaycast.call(mesh, ray, hits) } }
      else cast.call(mesh, ray, hits)
    }
  }
  const ch = o.children
  for (let i = 0; i < ch.length; i++) groundLook(ch[i], him, ray, hits, x, y, z)
}
/** turn toward a heading, the short way round, `rate` of what's left each second and no faster than anyone turns (commuteWalk's turnEase,
 * item 242: a share of it each frame, he turned a quarter round in one slow frame) */
function turnTo(s: { yaw: number }, to: number, dt: number, rate: number) {
  s.yaw = turnEase(s.yaw, to, dt, rate)
}
/** (item 1829) turned round to something at his fire: off gently, gathering and settling there (fireActs' sprung), never quicker than anyone turns
 * (TURN_RATE); `g`, how fast he's going round */
function swingTo(s: { yaw: number }, to: number, g: { yaw: number; turning: boolean }, dt: number) {
  const n = sprung(0, g.yaw, Math.atan2(Math.sin(to - s.yaw), Math.cos(to - s.yaw)), dt, TURN_W)
  s.yaw += THREE.MathUtils.clamp(n.x, -TURN_RATE * dt, TURN_RATE * dt)
  g.yaw = THREE.MathUtils.clamp(n.v, -TURN_RATE, TURN_RATE)
  g.turning = true
}
/** (item 1829) a hand on its way to where he's to have it, off gently and settling; `v`, how fast it's going */
function handTo(p: THREE.Vector3, v: THREE.Vector3, to: THREE.Vector3, dt: number, w = HAND_W) {
  let n = sprung(p.x, v.x, to.x, dt, w); p.x = n.x; v.x = n.v
  n = sprung(p.y, v.y, to.y, dt, w); p.y = n.x; v.y = n.v
  n = sprung(p.z, v.z, to.z, dt, w); p.z = n.x; v.z = n.v
}
/** (item 1829) how high a hand's palm is as it's put now (the world's) */
function palmHeight(bone: THREE.Object3D | undefined, palm: THREE.Vector3 | null) {
  if (!bone || !palm) return OWNER_GRILL.hand.y
  bone.updateWorldMatrix(true, false)
  return bone.localToWorld(PALM_A.copy(palm)).y
}
useGLTF.preload(URL)
