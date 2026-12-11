import { batchSeconds, FINISH_S, kitchenBatch, leftToCook, LOAD_S, prepSeconds, stationOf } from '@/game/kitchen/station'
import type { Station } from '@/data/kitchenDishes'
import { KitchenDishes, dishOnTray } from '@/shops/grill/kitchen/Stove'
import { memo, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { SKEWER_WASH_S, WASH_LOW, pickUpDirty, putBackClean, washAll, washGoes, washUrgent } from '@/game/kitchen/skewers'
import { holdOn, stepFrame, stepStop, waitsForStep } from '@/game/guests/genkanStep'
import { tillWait, upAhead } from '@/game/guests/tillQueue'
import { type Folk, type Going, WALK_MOST, addFolk, crowdFrame, newCrowd, stepAside } from '@/game/guests/stepAside'
import { rattleSound } from '@/shops/grill/sounds/skewerSound'
import { getClock, minutesNow } from '@/ui/kit/clockStore'
import { crewBehind, crewCall, crewHandOff, crewThanks, crewWelcome } from '@/shops/grill/staff/crewTalk'
import { joinAt, leaveAt } from '@/game/staff/aisleCut'
import { CROSS_S, LOOK_S, nextClean, sweeps, sweepStand, SWEEP_S, WIPE_S as FLOOR_WIPE_S, type FloorPt, type StoolAt, type SweepPart } from '@/game/service/spills'
import { strayHomeOf, strayMutters, strayPair, strayReady } from '@/game/service/strayDrinks'
import { SIP_FIZZ, SIP_HOLD, SIP_MOST, ownerLate, sipAfterWork, sipBeat, sipChoice, sipDue, sipHad, sipPlanAt, sipTip, type SipBeat, type SipLook, type SipPlan, type SipWho } from '@/game/service/selfDrink'
import { binOf, toss, type BinKind } from '@/game/service/bins'
import { FigureHit } from '@/scene/people/FigureHit'
import { restingMaterial } from '@/scene/interact/hoverGlow'
import { BOX_SHEETS, sheetsFor, takeSheets } from '@/game/stock/tissues'
import { takeOne, takesTowel } from '@/game/guests/washroom'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import {
  COAT_OFF_S, COAT_ON_S, STAND_SLOTS as UMB_SLOTS, UMB_CLOSE_AT, UMB_DOOR_S, UMB_IN_S, UMB_PUT_S, UMB_TAKE_S, coatOffBeat, coatOnBeat,
  freeSlot, newCoatPose, umbInBeat, umbOutBeat, umbOutS
} from '@/game/guests/rainGear'
import { QUALITY } from '@/scene/render/quality'
import type { GuestView } from '@/game/types'
import { guestLabel, kindOf } from '@/data/guests'
import { FOLK_HEIGHT, FolkFigure, FolkWarm, SEAT as FOLK_SEAT, BENCH_SEAT, folkSpec, FOLK_HAND_REST } from '@/scene/people/FolkFigure'
import { delayOf, FADE_S, paceOf } from '@/game/staff/commute'
import { COMMUTERS, makeTrip, mayTurnBack, offTrip, tripStep, turnBack, turnSmooth, turnToward, type Trip } from '@/shops/grill/staff/commuteWalk'
import { StaffWords, TiredBadges } from '@/shops/grill/staff/StaffWords'
import { GAZE, STAFF_GAZE, STAFF_SAY, STAFF_TALK, idleTick, paceOfStaff } from '@/game/world/shopState'
import { crewWord } from '@/game/world/speechPace'
import { PILE_LINE, bossCleans, pileLeft, staffSink } from '@/game/service/sinkPile'
import { HAND_WASH_LINES, SPONGE_S, beatLength, handClean, handSays, handStops, scrubbed, washBeat, washPlateS, type HandAt } from '@/game/service/handWash'
import { POUR_TOTAL, SAKE_SET_S, SAKE_UP_S, STREAM_FROM, STREAM_TO, pourBeat, pouredBy, streaming } from '@/game/kitchen/sakePour'
import { SAKE_BOTTLE_ML, STATION_GO, TOKKURI_ML, stationGo } from '@/game/kitchen/sakeStand'
import { PLATE_NAME, plateSays } from '@/game/service/plateTip'
import { newWashPose, spongePose, washPose, type WashPoints } from '@/scene/people/washMotion'
import { PLATE_DIMS, PLATE_SPREAD, plateSide, type PlateKind } from '@/game/service/plateSize'
import { PathMap } from '@/shops/grill/editor/PathMap'
import { Drips, drip } from '@/scene/effects/Drips'
import { ServeCounter } from '@/shops/grill/kitchen/ServeCounter'
import { PathVias, PathZones } from '@/shops/grill/editor/PathZone'
import { StaffFigure, TRAY_AT as HELD_AT, OBON_AT, TRAY_FLOOR, TRAY_FOOT, TRAY_RIM, SHAPE_HAND, SWEEP_TIP, ownerSweepPose } from '@/scene/people/StaffFigure'
import { BAR_DEPTH } from './roasting/common'
import { SHIKI_MAT, SHIKI_QUARTERS, SHIKI_STACK_GEO, SHIKI_W, SHIKI_D, SHIKI_Z, SHIKI_ALONG, heldShikiSide } from './roasting/barTableware'
import { DISHES_ASIDE } from './guestbar/dishAside'
import { OBON_OUT, PLATE_FW, bowlWithPlate, homeRengeSpot, obonDown, offObon, pairSpot, PAIR_SIDE, plateSpot, setSpot, withDish } from '@/game/service/obon'
import { paperAt, paperLen, paperStackDelta, paperStart, paperWhere, paperWipe } from '@/game/service/barPaper'
import { BAR_APART, CLEAR_BEAT, CLEAR_LEN, DISH_BACK, DISH_OFF, HAND_UP, PAIR_BY, PAIR_FROM, PAPER_BY, PAPER_FROM, PASS, PUT, SQUARE_BACK, clearAt, clearSkip, clearStart, clothInHand, crumpleAt, dishAway, handLow,
  holdBehind, newClothAt, newCrumple, pairOut, paperDown, passHand, passNext, passSpeed, passStart, passStroke, putAt, putOver, putUp, roundUp, sidePace, slowIn, slowOut,
  strokeAt, trayFrom, type WipePass } from '@/game/service/barWipe'
import { barReady, closeJob, layJob, papersToLay, prepStart, sweepJob, TIDY_S, wipeJob, type BarRound } from '@/game/service/barPrep'
import { SET_DOWN, SET_UP, setAt, setAwayAt, setDown, setJob, setLen, setLoadIndex, setLoadS, setLoaded, setReach, setSteps, wantsSet, type SetRound, type SetStep,
  type SettingOff } from '@/game/service/barSet'
import { CLOTH_WASH, CLOTH_WASH_S, HOOK_BEAT, WAIST_BEAT, WAIST_S, clothAny, clothLift, clothNeed, clothOf, clothPick, clothRoll, clothWashed, clothWet, clothsHeld, hookAt, hookLen, newHookAt,
  ragTurn, waistMoved, waistReach, type ClothNeed, type Rag } from '@/game/service/barCloth'
import { CLOTHS, CLOTH_HOOKS, drawRack, heldOf } from './guestbar/cloths'
import { foldEase, foldQuarter, gripOf, paperFrame, quarterMid } from './guestbar/paperFold'
import { PAPER_BALL_GEO, BALL_NONE, BALL_R, BALL_TURN, BALL_UP_AT, BALL_UP_S, CRUMPLE_AT, CRUMPLE_S, TOSS_S, ballOnTray, ballSqueeze } from './guestbar/paperBall'
import { CRATE, CRATE_FULL } from '@/shops/grill/decor/Decor'
import { COAL_PER_ADD } from '@/game/kitchen/coalPile'
import { moodOf, walkSpeedOf } from '@/scene/people/people'
import { hash as hashOf } from '@/scene/people/Person3D'
import { BlobShadow } from '@/scene/effects/BlobShadow'
import { type Look as StaffLook } from '@/data/staff'
import type { Lang } from '@/data/i18n'
import { sayTip, setTip, shownOver } from '@/scene/interact/hoverTip'
import { pourSakeAt } from '@/shops/grill/sounds/shrineSound'
import { getLights, setLightSwitch } from '@/scene/render/lightsStore'
import { Later } from '@/scene/render/Later'
import { designOf } from '@/shops/grill/kitchen/wareDesigns'
import { oribeLong, roundGlaze } from '@/shops/grill/kitchen/wareGlazes'
import { DiningWall, ShopProps } from './DiningRoom'
import { SakeCup } from './dining/cups'
import { cupped, SHELF_TILT, riseAt, SLIDE_S } from './dining/drinkKinds'
import { rankStep, shelfLayout, shelfTall } from './dining/shelves'
import { drinksAt } from './dining/drinkChill'
import { FridgeGlow, FRIDGE_GLOW_OUT } from './dining/fridge'
import { Tokkuri } from '@/shops/grill/kitchen/Tokkuri'
import { SakeStation, STATION, STATION_OBJ, stationPose, STATION_STREAM_TO } from '@/shops/grill/kitchen/SakeStation'
import { drawerOpens, paysByCard, tabletActive, tenderOf } from '@/game/money/till'
import { CARRIER, hasCarrier, invoiceTimes, payK, paySpan, payU, RUNG_K, rungLines, TORN_K, totalAt } from '@/game/money/invoice'
import { payPace, seatFor, type CounterSeat } from '@/game/staff/counterCrew'
import { BAG_GRIP, BAG_S, TAKE_AT, TAKE_S, alongWay, bagFrom, bagPose, bagReady, bagStep, carriedAt, ease as eased, newBagClock, newBagPose, reaches, takeWay, type BagClock, type BagFrom, type Giver, type Pt } from '@/game/guests/bagGive'
import { BAG_OVER, TILL_FRAME, bagDone, bagSeat, bagsIn, seatIn } from '@/shops/grill/till/bagOver'
import { COUNTER_WHO, payAt as payingAt, PAYING, stepUp, stoolIn, takesPay } from '@/shops/grill/till/paying'
import { PHONE, phoneFirst, phoneSeat, phoneStep, phoneStop } from '@/shops/grill/till/phoneState'
import { platformOf } from '@/data/platforms'
import { ANSWER_S, hasCome, phoneEnd } from '@/game/guests/phoneOrders'
import type { TakeoutOrder } from '@/game/guests/takeout'
import { Movable } from '@/shops/grill/editor/Movable'
import { getEdit, offsetOf, setLocked } from './edit'
import { WASH_GUIDE, basinHint, guideOff, guideOn } from '@/shops/grill/kitchen/Sink'
import { paysAtTill } from '@/game/money/till'
import { dryerPhase, DRY_S, DRYER_CAP, LOW_FULL, PLATES_ALL, STACK_CAP, dryerTick, dutyOf, lowGoes, lowToBring, nextChore, nextToTake, onTheWay, plateSource, platerGoes, platesToBring, playerLoad, putBack, rackAtStart, START_DIRTY, START_DRAIN, unload, washOne, DRAIN_CAP, drainTick, handOne, unbasket, CLEAN_AT, DIRT_BASE, handTime, plateDirt, soakStep, washerCalls } from '@/game/service/plates'
import { kitchenPath, kitchenPathThrough, midNarrowsAt, outOfPieces, reachSpot, reachableNear, standClear, type Rect } from '@/game/kitchen/kitchenPath'
import { PER_RACK } from '@/shops/grill/kitchen/PlateRack'
import { RICE_FULL, SCOOP_S, SHAPE_EACH, TRAY_MAX, WASH_S, emptyKama, kamaTick, riceGoes, setOn, takeRice, trayWants } from '@/game/kitchen/rice'
import { MAKE_S, SOUP_BOWLS, emptyPot, heatNow, heatRate, potTick, setSoup, soupGoes, soupReady, takeBowl, topUpGoes } from '@/game/kitchen/soup'
import { SeatBowls, fillRice, fillSoup, ladleRest, leftOf, riceFillPose, soupFillPose, useSideProps, type FillAt, type FillPose, type WareAt } from '@/shops/grill/kitchen/SideBowls'
import { addWares, canFill, layPlace, leftAdded, noWares, takeForFill, wareCount, wareIntoWasher, wareOut, wareTrip, wareUrgent, wareWashNow, type Wares } from '@/game/service/ware'
import { canTip, coatSound, umbrellaSound } from '@/shops/grill/sounds/restroomSound'
import { bottleClink, lightSwitchSound, plateClink, plateDownSound, scrubSound, stoolSound, washSplash } from '@/shops/grill/sounds/restroomSound'
import { binDropSound, binLidSound, drinkOpenSound, sipGulp } from '@/shops/grill/sounds/restroomSound'
import { LAST_CALL, LATE_IN, LODGERS, ON_DUTY, SHOP, clockIn, comeInNow, staffAtDoor } from '@/game/world/shopState'
import { flowerBuffs } from '@/game/world/shrineFlowers'
import { murmur } from '@/game/kitchen/fireSound'
import { crowdAmbience } from '@/shops/grill/sounds/fireAmbience'
import { LINES } from '@/data/lines'
import { looksOf, openRoom, penaltyOf, visitRoom } from '@/game/guests/restroom'
import { HELP_AFTER, HELP_FILL, bowlRunGoes, bowlsBeforeFood, bowlsByServers, helperJobs, platerFree, sakeOverdue } from '@/game/kitchen/kitchenCrew'
import { WARE, SEAT_LEFT, CHOPS_USED, CHOPS_OFF, CHOPS_LOOSE, SETTING_OFF, SEATS_UNCLEARED, FLOOR_CHECK, type PathCross, BOSS_BED, BASKETS } from './bar'
import { drawCarried } from './guestbar/carried'
import { BALL_SHEETS, BALLS_UP, BASKET_S, DISH_GRAB, DISH_S, PAIR_GRAB, PAIR_S, REST_GRAB, REST_S, ballsFor, basketOf, cabinetOvernight, chopsPlace, chopsWashS, onPlace,
  pairToTake } from '@/game/service/closeUp'
import { BASKET_TOP, TISSUE_R } from './roasting/bins'
import { SWEEP_KIT, STORE_PASS, STORE_STATE } from './bar'
import { bossAway, OWNER_GRILL, CARRIED_NODES, BOSS_BENCH, DRAIN_KINDS, PLATE_FACES, SEATS_SAT, DRAWER_KICK, seatTurn, GRATING, ONIGIRI_TRAY, HAND_WASH, FIGURES, CARRIED, SOY_DISH_AT, FETCHER, FIRE_TEND, SKEWERS, SEAT_PULL, STOOL_TUCK, SHOE_CELLS, aisleCornerOf, aisleOf, SHOP_PURSE, STOCKER_WC, SUPPLIES, CHOPS_UP, FED, ON_ITS_WAY, IN_HAND, BENCH, BENCH_SEATS, BENCH_EACH, BENCH_PLACE, BENCH2_ALONG, TAKEOUT_STAND, STAND_AT, cashierIn, gripe, setTissues, tissuesAt, meterWater, OWNER_OUT, OWNER_SPOT, OWNER_YAW, FIRE_SHIFT, KITCHEN_ROUTE, PATH_MAP, type PathRoute, SERVE_COUNTER, PLACE, SICK, SHRINE_FLOWERS, PLATING, READY_SLOTS, PLATE_STACK_ALONG, PLATE_STACK_ACROSS, readyAlong, PLATES_OUT, PLATER_OUT, DRYER, DRAIN, PLATE_COUNT, SINK_BIN, SEAT_STICKS, SEAT_BONES, RICE, SOUP, SOUP_SEATS, SAKE, SAKE_SEATS, SAKE_AT, SAKE_MIN, HELPER_OUT, LOW_RACK, takeDrink, KITCHEN_DROP, kitchenOf, FLOOR_FAR, FLOOR_NEAR, PLATES_SET, SINK, PILE, KITCHEN_FOLK, GENKAN, inGenkan, sauceSide, SEATS_TAKEN, SERVICE, BAR_GATES, TILL, TILL_CASH, anyInStock, batchOf, payIn, TILL_STATE, PLATE_RACK, GUEST_BILLS, DRINKS, yen, payOf, TAKEOUT, takeoutOf, tipOver, TOILETS, WC_GRUMBLE, DRINK_BACK, FRIDGE, FRIDGE_AT, FRIDGE_STATE, isCan, drinkFor, farOf, fridgesOf, storeOf, fridgeUnitOf, gateOf, toiletsOf, type DrinkId, platingOf, alongPath, doorOf, wayInOf, doorAt, doorOutOf, DOOR_LANE, pathLength, pathTo, seatsOf, singleCounter, type Counter, SPILLS, IRONS, type Spill, genkanY, soapPlate, scrubDose, SAY_SEATED, BOWLS, RICE_SEATS, sakeLeft, ownerAway, ownerFree, ownerBack, DRINK_COMING, KITCHEN, DRINK_FRIDGE_TEMP, BAG_HANDS, PAY_HANDS, PAY_REACH, SHIKI, SHIKI_MID, bathAfterWork, FRIDGE_STOCK, FRIDGE_UNITS, STRAY, placesOf, putBack as putDrinkBack, stowBack } from './bar'
import { CAT_FEED, SELF_DRINK, drinkGone, emptyOf, pullOut } from './bar'
import { CALM_ASK, kidTreat } from './bar'
import { TREAT_GULP } from '@/game/guests/calm'
import { HANDS_BUSY } from '@/game/guests/pastime'
import { servedWarm } from '@/game/stock/fridgeTemp'
import { arrivals, buyCase, caseCost } from '@/game/stock/drinkStock'
import { GAME_SPEED, tick } from '@/scene/kit/speed'
import { COUNTER, Register } from './guestbar/register'
import { SOUND_AT, LAY, ALONG, SPEED, RAKE_S, SERVER_SPEED, rampedAlong, STOCKER_KEY, LANE_TAKEN, BOSS_KEY, BOSS_AT, SITTER_KEY, crewKey, visitorKey, onWay, wayOf } from './guestbar/walking'
import { firstThrough, offDoor, offWall, roomAtDoor, staffThrough } from './guestbar/crowd'
import { type WallKeep, WALL_PAST, measureWall, SERVER_HALF, BESIDE_LEAST, BESIDE_MOST, aisleShort, aisleSqueeze, squeezeBy, squeezePath } from './guestbar/aisle'
import { Part } from './guestbar/part'
import { PEOPLE_SCALE, STAFF_SCALE, BALL_GEO, BALL_NORI_GEO, STATION_POSE, SAKE_HANDS, SAKE_HANDS_ON, BOWL_HANDS, BOWL_HANDS_ON, STIR_HANDS, STIR_HANDS_ON, COOK_HANDS, COOK_HANDS_ON, GRATE_HANDS, GRATE_ON, BOWL_PASS, RICE_LEN, SOUP_LEN, BOWL_PUT_S, BOWL_UP_S, BOWL_SET_S, PASS_MAX, PASS_Z, TRAY_SETS, SAKE_TRAY, SAKE_TRAY_YAW } from './guestbar/staffPoses'
import { OwnerWalker } from './guestbar/ownerWalker'
import { STAFF_DOOR_AT, koiHang, FOLK_FIT } from './guestbar/decorTex'
import { STOCKER_FIG, Stocker } from './guestbar/stocker'
import { PESTS, Pests } from './guestbar/pests'
import { SEEN_WITHIN } from '@/game/world/pests'
import { DOOR_BOUND, DOOR_INV, DOOR_OPEN, DOOR_PULL, DOOR_PULLERS, RAIN_NOW } from './guestbar/shopFront'
import { DOOR_PULL_S, doorPullBeat } from '@/game/world/slideDoor'
import { DOOR_STOPS, SHOE_ROW, thanksLean } from '@/game/world/doorGround'
import { offTill, seatGuest, shadeUnder, staffStand, standAt, standGuest, standOf, standStaff } from './guestbar/doorStand'
import { CompanionAtBar } from './staff/CompanionAtBar'
import { OWNER_WAY, ownerSolids, ownerWay } from './staff/ownerWay'
import { Entrance } from './guestbar/entrance'
import { SHOE_CUBBIES, BenchShoes } from './guestbar/genkan'
import { shoeKey } from '@/game/guests/shoes'
import { holdsStool } from '@/game/guests/stoolHold'
import { STOOLS_HELD } from './guestbar/stoolsHeld'
import { GENKAN_SUNK, DiningFloor, RoomFloor } from './guestbar/floors'
import { STOOL_STAND, STOOL_OUT, STOOL_LEAVE, STOOL_TOP, STOOL_TRAY_NEAR, STOOL_TRAY_EASE, SEAT_MARKS, BENCH_MARKS, SEAT_SHIFT, BENCH_AT, BENCH_A, BENCH_B, STOOL_PULL_S, STOOL_STEP_S, STOOL_SLIDE_S, STOOL_HOME_AT, backOf, type Shown, shoesS, shoesOutS, DOOR_STEP_IN_S, DOOR_SLIDE_S, NO_SHOES, PayFloat, PAY_S, PAY_HURRY, QUEUE_GAP, STEP_TURN, billFor, TRAY_ERRANDS, placedOnce, withPause, UMB_STAND, standGrip, gearFor, gearAtOf, COAT_POSE, GEAR_P, GEAR_Q, shoeStep, SeatBits, Fridges, Stools } from './guestbar/seats'
import { HER, DOOR_PULL_BACK, WC_TO_SEAT, WC_SIT_LIFT, wcStayOf, HAND_S, HAND_DRY_S, REFILL_RATE, DRINKS_MAX, drinkRate, wcRate, DRINK_STAY, type PlateRun, STACK_GAP, NEST_GAP, SURFACE_RAY, SURFACE_HITS, TOP_FROM, DOWN_Y, UP_Y, binThrow, SERVE_S, CLEAR_S, CLEAR_DELAY, FLY_PER, HOME_S, READY_S, ON_TABLE, X_AXIS, COAL_STICK_GEO, COAL_STICK_MAT, DIPPER_CUP_GEO, DIPPER_HANDLE_GEO, DIPPER_MAT, DIPPER_WATER_GEO, DIPPER_WATER_MAT, SOUP_EVERY, STIR_S, GRATE_EVERY, GRATE_S, DIP_NEAR, DIP_REACH, RICE_BOWL_GEO, BOWL_HOLD, RICE_WASH_PHASES, WASH_BOWL_HANDS, WASH_BOWL_ON, riceBowlHands, RICE_IN_GEO, PAPER_HANDS, STACK_ON, WIPE_IN, PAPER_LEAN, LEAN_FROM, LEAN_FULL, STACK_EACH, PAPER_LIFT, CLOTH_UNDER, RAG_UP, ROUND_SHOW, CHOP_ON, WARE_LEFT, WARE_RINSE, SINK_BOWLS_SHOWN, POT_PAIRS_SHOWN, POT_RENGE_SHOWN, BOWL_NEST, CLEAR_HANDS, SINK_HANDS, CLEAR_SIDE, HAND_DOWN, PASS_STACK_SHOWN, IN_SINK, SINK_SHOWN, IN_DRAIN, WASH_EACH, frontOf, KITCHEN_BLOCKS, PASS_ROOM, HEAD_HIGH, NAMED_BLOCKS, HEAD_ROOM, BELLY_ROOM, HOME_ROOM, NARROW_SOLIDS, TRAY_REACH, SINK_BACK, TILL_WAIT_MAX, TILL_BY_PLATER, TAKEOUT_WAIT, TAKEOUT_OUT_Z, TAKEOUT_OUT_X, TAKE_REACH_S, THANK_S, WAIT_TURN_S, WAIT_LEANS, SHOE_OFF_S, SHOES_BACK, STOOL_HALF, STOOL_STEP, STOOL_CLIMB, PLATE_R, PLATE_GEO, DISH_ALONG, DISH_STEP, DISH_LAY, DISH_HALF_ROUND, DISH_HALF, DISH_TRAY_TURN, turnBy, PASS_YAW, FOAM_AT, FOAM_GEO, FOAM_MAT, DRIP_GEO, DRIP_MAT, WASH_SHIFT, WORK_IN, WORK_UP, WORK_BELOW, WASH_FWD, SPOUT_AT, STREAM_W, HAND_TO, HAND_TO_BASKET_S, STATION_POUR_AT, HAND_STREAM, HAND_NDC, HAND_PLANE, HAND_HIT, HAND_TOP, HAND_W, HAND_BOX, UNDER_MAX, PILE_STEP, PILE_AT, SPONGE_BACK_S, RUB_BOX, RUB_C, CARRY_UP, CARRY_CLEAR, CARRY_RAY, CARRY_FROM, CARRY_DOWN, DRIP_LOW, smearOpacity, GLASS_ON, TISSUE_ON, WIPE_MOUTH_MS, SIP_S, SOUP_SIP_S, SIP_GAP, SIPS, PHONE_CALL } from './guestbar/service'
import { LONG_GEO, ROUND_GEO, Plate, PlateKinds, showKind, smearsOf, pickupReady } from './guestbar/plates'
import { WaitingBench, KraftBag, TakeoutStandModel, STAND_TOP, STAND_SLOTS, WARM_TUB_Z, WarmTub, HeldKraftBag, RiderHelmet, RiderPack, heldBagTurn } from './guestbar/takeoutStand'
import { GuestLabel, CUP_AHEAD, CUP_SIDE, SeatDrink, PersonClock } from './guestbar/labels'
// (item 1381: a server at the bins by the sink with what they've cleared: the rubbish lid lifted by hand, the plates scraped into it, the
// empties pushed in through the recycling's hole)
import { tossLid, tossPlan, beatAt as tossBeatAt, endOf as tossEnd } from '@/game/staff/binRound'
import { GATE_LINES, GATE_SWITCH, GATE_TURN, GATE_TURNS, gatesGo, type GateLine } from '@/game/staff/gateTurn'
import { binLidTurn } from '@/shops/grill/kitchen/Sink'
import { lipOf } from '@/scene/kit/lidLip'
import { BIN_LIFT_IN, BIN_LIFT_OUT, EMPTY_IN, EMPTY_TAKE, HOLE_IN, HOLE_OVER, HOLE_Y, HOLE_Z, SCRAPE_FALL, SCRAPE_TAKE, TOSS_ALONG, TOSS_BIN_HALF, TOSS_OUT, TOSS_OVER, TOSS_TURN,
  TOSS_TURN_FIRST, TOSS_WAIT_MOST, TOSS_WAIT_OUT, bottleOf, carryTo as tossCarry, emptyK, goneIn, holdOf, putBack as tossPutBack, scrapeK, scrapsOf,
  tossHand, type TossAt, type TossJob } from './guestbar/binToss'
import { atSinkBins, sinkBinsBusy } from './bar'

/** (item 676, the owner's 「客人會穿越」) whether each hand of a customer, where it hangs at their side, has something standing there on the
 * shop's floor map (a finger's breadth round it): [left, right], 1 drawn in as they walk by it, 0 not; their figure's hands' frame found
 * once; dev `__tuck.on = false` as before */
const TUCK = { on: true }
const TUCK_HALF = 0.03, TUCK_P = new THREE.Vector3(), TUCK_OUT: [number, number] = [0, 0], TUCK_NONE: [number, number] = [0, 0]
/** (item 1219) both hands drawn in (going through the doorway) */
const TUCK_BOTH: [number, number] = [1, 1]
const TUCK_FRAMES = new WeakMap<THREE.Object3D, THREE.Object3D | null>()
/** (item 687) how long a hand drawn in is kept in after it was last up against something (ms), and when each was last, left and right */
const TUCK_HOLD = 300
/** (item 693) how long where a hand's drawn to must have had something there for it to be let out (ms): the map's edge before them comes and
 * goes a frame at a time as they walk */
const FRONT_GRACE = 150
/** (left, right) when each was last up against something, and since when (or -1) where each's drawn to has had something there */
const TUCK_SEEN = new WeakMap<THREE.Object3D, [number, number, number, number]>()
/** (item 687) where a hand's drawn in to, across and before them (the body's frame: FolkFigure's and StaffFigure's TUCK_X, TUCK_Z) */
const TUCK_AT: [number, number] = [0.15, 0.29]
/** (item 693) how far before where a hand hangs it's looked at too (the body's frame; 0.15 is about 25 cm, a tenth of a second at a server's
 * pace): drawn in before it gets to what's there, not once it's in it */
const TUCK_AHEAD = 0.15
/** (item 1219) the doorway's way through, in the door's own frame (shopFront's DOOR_INV): x across it, z either side of its leaves' line;
 * how far past the fixed leaf's edge a hand sliding it open from inside stays (of the leaf's run, 0.56) */
// (and how far in from its pull's face that hand is, of a hand's breadth (DOOR_PULL.face): at one, it was in the leaf 1 cm, the hand being a
// good 5 cm round, at 2.5 it rests on it; the edge 6.7 cm out past the fixed leaf's, the hand's own half clear of it)
const DOOR_TUCK = { x: [-0.32, 0.62], z: [0.18, 0.66] }, PULL_EDGE = 0.12, PULL_IN = 2.5, DOOR_TUCK_P = new THREE.Vector3()
const tuckOf = (o: THREE.Object3D): [number, number] => {
  const taken = BOSS_BED.taken
  if (!TUCK.on || !taken || !o.visible) return TUCK_NONE
  // (item 1219, the owner's 「這類爆模不能讓角色穿出木門模型」: going through the doorway, both hands drawn in: its way's 0.56 across, a body with
  // its hands hanging 0.5 to 0.6, their hands went into the leaves stacked at its side and its post, the body itself clear of them)
  // (DOOR_INV is the door's once it's been drawn (the world's scale in it, its determinant an eighth); the identity before that, the world's
  // own frame: nothing then)
  o.getWorldPosition(DOOR_TUCK_P).applyMatrix4(DOOR_INV)
  if (Math.abs(DOOR_INV.elements[15] - 1) < 1e-9 && Math.abs(DOOR_INV.determinant() - 1) > 1e-6 && DOOR_TUCK_P.x > DOOR_TUCK.x[0] && DOOR_TUCK_P.x < DOOR_TUCK.x[1] && DOOR_TUCK_P.z > DOOR_TUCK.z[0] && DOOR_TUCK_P.z < DOOR_TUCK.z[1]) return TUCK_BOTH
  let hp = TUCK_FRAMES.get(o)
  if (hp === undefined || (hp && !hp.parent)) { hp = o.getObjectByName('handL')?.parent ?? null; TUCK_FRAMES.set(o, hp) }
  if (!hp) return TUCK_NONE
  // (item 687, the Tester window's: a hand drawn in and let out again a frame or two later, most of the times (where it'd hang along the edge of
  // what's there, a few centimetres of the map's): drawn in, kept in till TUCK_HOLD after it was last up against something)
  const now = performance.now()
  let seen = TUCK_SEEN.get(o)
  if (!seen) { seen = [-1e9, -1e9, -1, -1]; TUCK_SEEN.set(o, seen) }
  // (and only where it's drawn in to is clear: up against something before them too (stood at the sink's cabinet), a hand drawn in before
  // their belly went into it, 27 cm, where hanging it was clear of it)
  // (item 691: and let out, kept or not, once where it's drawn to has had something there a while (FRONT_GRACE): turned to face the sink's
  // cabinet with it in. Item 693, the Tester window's 692: let out the first frame of it, it went in and out with the map's edge before
  // them, a frame or two at a time, 48% of the times (0.2% before), and nearer what's there than not drawn in at all)
  const frontL = taken(hp.localToWorld(TUCK_P.set(-TUCK_AT[0], FOLK_HAND_REST.L.y, TUCK_AT[1])), TUCK_HALF)
  const frontR = taken(hp.localToWorld(TUCK_P.set(TUCK_AT[0], FOLK_HAND_REST.R.y, TUCK_AT[1])), TUCK_HALF)
  seen[2] = frontL ? (seen[2] < 0 ? now : seen[2]) : -1
  seen[3] = frontR ? (seen[3] < 0 ? now : seen[3]) : -1
  // (item 693: and where it'll hang a step on, TUCK_AHEAD before them: asked only where it hung, it was drawn in once it was already in what
  // it came up to (a server on the straight way to the sink, past the washer's front corner, the hand 0.13 to 0.4 m in it as it came in))
  const sideL = taken(hp.localToWorld(TUCK_P.copy(FOLK_HAND_REST.L)), TUCK_HALF) || taken(hp.localToWorld(TUCK_P.set(FOLK_HAND_REST.L.x, FOLK_HAND_REST.L.y, FOLK_HAND_REST.L.z + TUCK_AHEAD)), TUCK_HALF)
  const sideR = taken(hp.localToWorld(TUCK_P.copy(FOLK_HAND_REST.R)), TUCK_HALF) || taken(hp.localToWorld(TUCK_P.set(FOLK_HAND_REST.R.x, FOLK_HAND_REST.R.y, FOLK_HAND_REST.R.z + TUCK_AHEAD)), TUCK_HALF)
  if (!frontL && sideL) seen[0] = now
  if (!frontR && sideR) seen[1] = now
  TUCK_OUT[0] = !(seen[2] >= 0 && now - seen[2] > FRONT_GRACE) && now - seen[0] < TUCK_HOLD ? 1 : 0
  TUCK_OUT[1] = !(seen[3] >= 0 && now - seen[3] > FRONT_GRACE) && now - seen[1] < TUCK_HOLD ? 1 : 0
  return TUCK_OUT
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __tuck: TUCK })
/** how far out from the bar top's edge on the guests' side a sweeper's feet keep (the bar's frame, item 951): stooped over the hand broom
 * (OWNER_BEND about their feet) their head reaches this far forward of them at the top's height (shot from the side, tests/e2e/_sweep951.mjs:
 * at 0.4 the owner's face touched the top's edge, at 0.48 his glasses' rim did), and a few centimetres more; the straw's tip (SWEEP_TIP out)
 * still reaches 2 cm in under the lip */
const STOOP_CLEAR = 0.52
/** (item 1298) which of his cross words the owner's at (data/lines' whoBroke, each in turn: never the same twice running) */
const WHO_BROKE = { n: Math.floor(Math.random() * 3) }
/** (item 1329, scratch) a broken glass's place in the bar's frame; a place to stand to sweep it up */
const SPILL_AT = new THREE.Vector3(), SWEEP_AT = new THREE.Vector3()
/** (item 1329) what of a sweeper's kept clear of the bar's stools where they stand to sweep glass up (their upright frame before their scale,
 * StaffFigure's ownerSweepPose): the hand on the broom at either end of its stroke, the hand on the pan's grip, the pan (two balls along it),
 * their feet. Not the broom's straw: that goes where the glass is. A hand's ball SWEEP_HAND_R round its grip: its mesh is 0.13 across each
 * way about it (tests/e2e/_stoolclear1329.mjs, outside git: the left x -0.20..-0.07, y 0.02..0.15, z 0.53..0.65; at 0.04 the planner saw
 * 2 cm of air where the left hand was 2.3 cm into a stool's leg) */
const SWEEP_HAND_R = 0.07
const SWEEP_PARTS: SweepPart[] = (() => {
  const out: SweepPart[] = []
  for (const t of [0.25 / 1.1, 0.75 / 1.1]) { const f = ownerSweepPose(t); out.push({ x: f.upper.x, y: f.upper.y, z: f.upper.z, r: SWEEP_HAND_R }) }
  const f = ownerSweepPose(0)
  out.push({ x: f.lower.x, y: f.lower.y, z: f.lower.z, r: SWEEP_HAND_R }, { x: f.pan.x - 0.035, y: 0.02, z: f.pan.z, r: 0.05 },
    { x: f.pan.x + 0.035, y: 0.02, z: f.pan.z, r: 0.05 }, { x: 0, y: 0.05, z: 0.02, r: 0.1 })
  return out
})()
/** (item 1329, dev) the last place worked out to sweep from: where, its turn and how clear, the glass, the aisle, the stools gone by
 * (`__sweepPlan`) */
const SWEEP_PLAN: { last: unknown } = { last: null }
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __sweepPlan?: typeof SWEEP_PLAN }).__sweepPlan = SWEEP_PLAN
/** (item 659 d's next, the bar's frame) a server walking holds back for the owner on his way home ahead of them on their line: from
 * SERVER_HOLD_AHEAD ahead (1.1 m in the world) to a stand at SERVER_HOLD_STOP (a body's width and a little), he within SERVER_HOLD_SIDE of
 * their line; SERVER_HOLD_MOST at most at a time; dev `__serverHold.on = false` as before */
const SERVER_HOLD = { on: true }
const SERVER_HOLD_AHEAD = 0.55, SERVER_HOLD_STOP = 0.28, SERVER_HOLD_SIDE = 0.22, SERVER_HOLD_MOST = 1.5
const SERVER_HOLD_AT = new THREE.Vector3()
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __serverHold: SERVER_HOLD })
/** (item 722) how long (s) the floor's server stands at their place with nothing to do before going down to wait by the takeaway stand: a
 * moment, so one plate after another doesn't send them there and back between */
const WAIT_AFTER = 2
/** (item 680) a sink plate's half across (the bar's frame), as last measured where one was let go into the basin: two lying nearer than it
 * are on each other, and one is under the tap's stream if the stream comes down within it */
const SINK_PLATE_R = { v: 0.1 }
const RUB_SWAP = new THREE.Vector3()
/** (item 1342) worked out in these, not in new vectors, every frame: each is filled and read off (copied onto a figure or a plate, or read as
 * numbers) before the next use of it, never kept. A point less the first counter's middle (flat; inKitchenArea; whether a server's on the
 * kitchen's dais); a server's tray off their body, and up or down the dais's step; a plate's place at its seat (a plate's run, a server
 * setting it down); a stool's way back for one sliding in on it; the step out in front of the bench; where a server holds a plate; the
 * crowd's middle for the room's murmur */
const FLAT_D = new THREE.Vector3(), KITCHEN_D = new THREE.Vector3(), DAIS_D = new THREE.Vector3(), STAND_P = new THREE.Vector3()
const TRAY_OFF = new THREE.Vector3(), TRAY_UP = new THREE.Vector3()
const PLATE_TO = new THREE.Vector3(), SEAT_BACK = new THREE.Vector3(), BENCH_BEFORE = new THREE.Vector3(), HOLD_AT = new THREE.Vector3()
const MURMUR_AT = new THREE.Vector3()
/** (item 675) a server's tray lifted over the sink's top (the bar's units): eased up over LIFT_UP of their way up to it, up by LIFT_END short
 * of where they stand at it (their hands, before them, as far again from its front as they'd be in it there); kept up LIFT_HOLD of the way
 * back, then eased down over LIFT_DOWN; the hands' undersides (LIFT_HANDS of their own frame under the tray's height) LIFT_CLEAR over it.
 * (Item 691, the Tester window's 690: over 0.35 each way, at their 2.1 a second, it came down in a tenth of a second, as if dropped. Item
 * 693: over 0.9 and 1.2 it still came down in 0.43 s; up over 1.1 now, about half a second, down over 1.6, about three quarters) */
const LIFT_UP = 1.1, LIFT_DOWN = 1.6, LIFT_END = 0.25, LIFT_HOLD = 0.25, LIFT_CLEAR = 0.03, LIFT_HANDS = 0.13
const LIFT_BOX = new THREE.Box3(), LIFT_P = new THREE.Vector3()
/** (item 675) the skewers washed in the basin: in the right hand as it scrubs, held in its grip (the bar's units under the hand's middle) */
const SK_WASH_DOWN = 0.02, SK_AT = new THREE.Vector3()
/** (item 1032) the third cook's hands on his bundle of skewers as it's held up over the sink's top on the way to it and from it (the world's);
 * whether they're set this frame; his right, across him; how far apart the hands hold it (his frame's) */
const SK_HANDS = { left: new THREE.Vector3(), right: new THREE.Vector3() }, SK_HANDS_ON = { v: false }, SK_SIDE = new THREE.Vector3(), SK_GRIP = 0.06
/** (item 1032) how long into his way from the sink the scrub's held where it last was (his seconds), and where that was */
const SK_LEAVE_S = 0.4, SK_SCRUB = { t: 0 }
/** (item 1035) the third cook's hands under the bowls he carries from the cooker and the pot to the counter (the world's), whether they're set
 * this frame, and how far apart under one bowl (the bar's units); his hands down in the binchotan sack's mouth as he lifts an armful (the
 * world's), till how far into it (his seconds), how much further off it he stands than its reach (the bar's units: his body's foot 10 cm
 * into it as he bent), and the frame's scratch */
const BOWL_CARRY = { left: new THREE.Vector3(), right: new THREE.Vector3() }, BOWL_CARRY_ON = { v: false }, BOWL_GRIP = 0.03
const SACK_PL_HANDS = { left: new THREE.Vector3(), right: new THREE.Vector3() }, SACK_PL_ON = { v: false }, SACK_REACH_T = 0.45, SACK_STEP_OFF = 0.07
const SACK_BOX = new THREE.Box3(), SACK_C = new THREE.Vector3(), SACK_P = new THREE.Vector3(), SACK_DIR = new THREE.Vector3(), SACK_ACR = new THREE.Vector3()
/** (item 1035) how long the rice's bowl takes to go down into the sink's basin and up out of it as it's washed (his seconds) */
const WASH_DIP_S = 0.35
/** (dev, item 670) how many of the kitchen's ways had no way round what's there, even squeezed past it, and went through the least of it */
const KITCHEN_THROUGH = { n: 0 }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __kitchenThrough: KITCHEN_THROUGH })

/** the counter itself (for the shops that don't draw their own): hinoki top, panelled dark front, a lip */
function Counter({ length }: { length: number }) {
  const top = useMemo(() => new THREE.BoxGeometry(length + 0.3, 0.07, 0.62), [length])
  const front = useMemo(() => new THREE.BoxGeometry(length + 0.2, 0.4, 0.5), [length])
  return (
    <group rotation-y={Math.atan2(-ALONG.z, ALONG.x)}>
      <Part geo={top} color="#d9b884" outline={1.02} position={[0, 0.43, 0]} />
      <Part geo={front} color="#3a2a1e" outline={1.01} position={[0, 0.2, 0]} />
      {Array.from({ length: Math.round(length / 0.6) }, (_, k) => (
        <mesh key={k} position={[-length / 2 + 0.3 + k * 0.6, 0.2, 0.252]}>
          <boxGeometry args={[0.46, 0.3, 0.01]} />
          <meshToonMaterial color="#4a3626" />
        </mesh>
      ))}
    </group>
  )
}

/** (items 1031, 1034) a kitchen's way is narrow where what stands either side of it is nearer together than a server's round body and
 * the room left round a piece on both sides (kitchenPath's midNarrows: drawn down its middle there) */
const NARROW_WAY = 2 * (SERVER_HALF + PASS_ROOM)
/** (item 1023) the phases a server has someone's food in hand in, on the way out to their place or putting it down there (made once, not
 * each time the bar's drawn) */
const IN_HAND_PHASES: ReadonlySet<string> = new Set(['go', 'set', 'bowlGo', 'bowlSet', 'sakeGo', 'sakeSet'])
/** (item 1211) how far short of where they're going a server with their empty tray hugged against them (StaffFigure's HUG_AT) holds it out
 * flat again, ready for what's put on it there (the bar's units) */
const HUG_AHEAD = 0.45
function GuestBar3DImpl({ guests, at, length = 3.6, drawCounter = true, lang, top = 0.465, people = true, mark = '食堂', counters: given, scale = 1, offset,
  servers = [], plater: platerNow = null, stocker = null, helper = null, omiki, onDrink, onSay, open = true }:
  { guests: GuestView[]; at: THREE.Vector3; length?: number; drawCounter?: boolean; lang: Lang
    /** where the customers sit (the first counter's middle is at, and its door past its far end); one of four if not given */
    counters?: Counter[]
    /** what's dyed on the noren at the door (its first character in the middle) */
    mark?: string
    /** a guest's word (what they made of the toilet) */
    onSay?: (who: 'chef' | 'guest', text: string, guest?: number) => void
    /** the height of the bar top, where the plates go */
    top?: number
    /** draw the customers themselves (a phone shows them in 2D instead; the plates still come and go) */
    people?: boolean
    /** a customer's taken a drink from the fridge (it's paid for) */
    onDrink?: (guest: number, drink: DrinkId) => void
    /** the shop's open: shut, nobody's in the room and the plates are back where they started */
    open?: boolean
    /** the omiki (御神酒) offered at the shrine by the door (poured when, and offering it again) */
    omiki?: { pouredAt: number | null; onPour: () => void }
    /** the servers on the floor: they carry what's plated at the plating place to the customers, clear the plates done with, and wash them.
     * (Item 1393: by their place (game/staff/handover's floorPlaces), null one with nobody at it; `off`, here and below: no longer wanted
     * today, what they're at finished and then home) */
    servers?: ({ id: string; look: StaffLook; off?: boolean } | null)[]
    /** who plates in the kitchen, fetching plates from the racks for the plating place (the third cook, or the second): none, the owner does */
    plater?: { id: string; role: 'chef' | 'sous'; look: StaffLook; off?: boolean } | null
    /** the stocker, once one's hired (none: no one by the crates, and the fridges aren't filled from the back) */
    stocker?: { id: string; look: StaffLook; off?: boolean } | null
    /** (item 845) the second cook, with a third cook at the plating: out from his board to lend the floor a hand when what's plated, or a
     * customer's bowls or tokkuri, have waited with both servers busy (none: no third cook, so he plates himself; or no servers) */
    helper?: { id: string; look: StaffLook } | null
    /** drawn this much bigger, all of it */
    scale?: number
    /** and moved by this (after scaling) */
    offset?: THREE.Vector3 }) {
  const [shown, setShown] = useState<Shown[]>([])
  const guestsRef = useRef(guests)
  guestsRef.current = guests
  if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __guestStates?: typeof guestsRef }).__guestStates = guestsRef
  const groups = useRef(new Map<number, THREE.Group>())
  /** everyone about stepping aside for each other (game/guests/stepAside, item 1462): each one's way and step aside off it from frame to frame (keyed by id: a customer's, a
   * server's -1 - i, the stock keeper's, visitorKey's, SITTER_KEY's); how long the frame before this was, for those moved after it */
  const crowd = useRef(newCrowd())
  const crowdStep = useRef(0)
  /** what stands against the first counter's wall behind its aisle, that nobody stepping aside for another goes into (measureWall) */
  const wallKeep = useRef<WallKeep>({ at: -9, boxes: [], roots: new Map(), sig: NaN, full: 0, looked: -1e9 })
  if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __guestGroups?: typeof groups }).__guestGroups = groups
  const clock = useRef(0)
  /** (item 1181) since the customers last looked about for pests (s); those who've seen one (minded once); whether the chef's said so of each kind */
  const pestLook = useRef(0)
  const pestSeen = useRef(new Set<number>())
  const pestSaid = useRef({ roach: false, rat: false })
  const counters = useMemo(() => given ?? singleCounter(at, length), [given, at, length])
  const seats = useMemo(() => seatsOf(counters), [counters])
  /** the first counter's stools as they stand sat at, for those passing behind them (item 193): the stretch of its aisle they're along (a
   * stool's half width past the end ones) and how far toward the aisle their backs come (a stool's half width, 0.21, behind where it stands:
   * tests/e2e/_clash193.mjs's hits on them, -0.79) */
  const stoolLine = useMemo(() => {
    const c = counters[0], at = seats.filter((st) => st.counter === 0).map((st) => st.stool.clone().sub(c.at))
    if (!at.length) return null
    const al = at.map((d) => d.dot(c.along))
    return { a0: Math.min(...al) - 0.21, a1: Math.max(...al) + 0.21, back: Math.min(...at.map((d) => d.dot(c.lay))) - 0.21 }
  }, [counters, seats])
  /** (item 857) a server's way in or out, along the first counter's aisle to the front door (the side counter's server's from its corner,
   * past the cats' stand): bent in past it as their errands' ways are (go's squeezePath; it walked them straight by it) */
  const commuteWay = (way: THREE.Vector3[]) => {
    const c0 = counters[0], line = -aisleOf(c0)
    const zones = stoolLine && wallKeep.current.boxes.length ? aisleSqueeze(wallKeep.current.boxes, line, stoolLine.back, SERVER_HALF) : []
    return squeezePath(way, c0, line, zones)
  }
  const wcs = useMemo(() => (given ? toiletsOf(counters) : null), [counters, given])
  const fridges = useMemo(() => (given ? fridgesOf(counters) : null), [counters, given])
  // (item 1128: their light just out in front of their glass, between the two, at half their height)
  const fridgeGlowAt = useMemo(() => {
    if (!fridges) return null
    const mid = fridges[0].at.clone().lerp(fridges[1].at, 0.5), glass = fridges[0].glass.clone().lerp(fridges[1].glass, 0.5)
    return glass.addScaledVector(glass.clone().sub(mid).setY(0).normalize(), FRIDGE_GLOW_OUT).setY(FRIDGE.H * 0.5)
  }, [fridges])
  // (the stretches of the side wall kept clear for the fridges: one array, so the wall (memo'd) isn't drawn again with every redraw here)
  // (the stock room behind the side wall (items 430, 431): its doorway, its two ends, how deep it is, and the fridges set into the wall; one
  // object, as the clear stretches are, so the wall isn't drawn again with every redraw here)
  const store = useMemo(() => (given ? storeOf(counters) : null), [counters, given])
  const storeWall = useMemo(() => (store && fridges ? { door: store.door, room: store.room, deep: store.deep,
    fridges: fridges.map((f) => [f.z - FRIDGE.W / 2 - 0.004, f.z + FRIDGE.W / 2 + 0.004] as [number, number]) } : undefined), [store, fridges])
  // (and nothing hung over its doorway)
  const fridgeClear = useMemo(() => (fridges ? [...fridges.map((f) => [f.z - FRIDGE.W / 2 - 0.1, f.z + FRIDGE.W / 2 + 0.1] as [number, number]),
    ...(store ? [[store.door[0] - 0.1, store.door[1] + 0.1] as [number, number]] : [])] : undefined), [fridges, store])
  /** a couple sat side by side turn to talk: the one at the next stool along is on the left (+1), the one before on
   * the right (-1); 0 while the other isn't sat there yet (or has gone) */
  const talkSide = (s: Shown) => {
    const g = guests.find((x) => x.id === s.id)
    const o = g?.partner !== undefined ? shown.find((x) => x.id === g.partner && x.phase === 'sit') : undefined
    return s.phase === 'sit' && o ? Math.sign(o.seat - s.seat) : 0
  }
  /** where the customers come in at the door: where a customer's figure stands as it's put in the scene (one called off the bench, where they
   * sat), till their walk puts it on their way (put at the frame's middle, it stood there, in the kitchen, between being put in and its first
   * frame: tests/e2e/paths.mjs saw it, and one called off the bench was drawn there for a frame, put in after the walk's frame was done:
   * dayaudit.mjs RUSH=1, 13 of them, from the door to the bench when it was the door) */
  const wayIn = useMemo(() => wayInOf(counters), [counters])
  /** in from outside (item 410, the owner's 「客人進來的時候會先開拉門再脫鞋」): shown out on the step past the sliding door, where they stand while
   * it's slid open (game/slideDoor: a moment after they show), then just in through its open way; put before the way in from the door's place
   * (doorOf), walked back going out. `len` its length (going out, they slide it open just in from it) */
  // (item 832, the owner's 「客人進門會從外面顯示，再進來。」: shown out in the street (DOOR_LANE.street, on the earth past the bed before the
  // door), they walk in over it and up the steps to the door, which slides open as they come (game/slideDoor: one walking in from out past
  // it); `waitD` how far along it the door is, where they stop a moment, or close their umbrella)
  const doorLead = useMemo(() => {
    // (item 1431: the door a hair further back (DOOR_STOPS): their front was in the upper step)
    const pts = given ? [doorAt(counters, DOOR_LANE.x, DOOR_LANE.street), doorAt(counters, DOOR_LANE.x, DOOR_LANE.wait + DOOR_STOPS.back), doorAt(counters, DOOR_LANE.x, DOOR_LANE.in)] : []
    // (where they're first put: there, at the ground's height there (item 410: put at the floor's, they dropped onto the step the next frame))
    const start = pts[0]?.clone().setY(genkanY(counters, pts[0]))
    // (item 1134: and where a takeaway waits out before it, the genkan's corner by the till taken: to the side of the way in, past the bed
    // (TAKEOUT_OUT_Z, TAKEOUT_OUT_X); the way in by it, how far along that it is and the door)
    const outside = pts.length ? doorAt(counters, DOOR_LANE.x + TAKEOUT_OUT_X, TAKEOUT_OUT_Z) : null
    const via = outside ? [pts[0], outside, ...pts.slice(1)] : pts
    return { pts, len: pathLength(pts), start, waitD: pts.length ? pts[0].distanceTo(pts[1]) : 0,
      outside, via, outD: outside ? pts[0].distanceTo(outside) : 0, viaWaitD: outside ? pts[0].distanceTo(outside) + outside.distanceTo(pts[1]) : 0 }
  }, [counters, given])
  const paths = useMemo(() => seats.map((st) => {
    const path = [...doorLead.pts.map((v) => v.clone()), ...pathTo(counters, st)]
    return { path, len: pathLength(path) }
  }), [counters, seats, doorLead])
  // the way out: the same way back, but by the till, where they stop to pay (door first, like the way in)
  const leavePaths = useMemo(() => seats.map((st) => {
    const base = pathTo(counters, st)
    if (!given) return { path: base, len: pathLength(base), payD: 0 }
    const { spot, lane, aisle } = payOf(counters)
    const path = [...doorLead.pts.map((v) => v.clone()), base[0], spot, lane, aisle, ...base.slice(1)]
    return { path, len: pathLength(path), payD: pathLength([...doorLead.pts, base[0], spot]) }
  }), [counters, seats, given, doorLead])
  const plateAt = (n: number) => seats[n].plate.clone().setY(top)
  /** how far along a way in (from the door) the genkan's step up into the room is (found once for each way: it was walked out in a hundred
   * steps for every walker twice a frame) */
  const stepMemo = useMemo(() => new WeakMap<THREE.Vector3[], number>(), [counters, given])
  const stepAt = (path: THREE.Vector3[]) => {
    if (!given) return 0
    const known = stepMemo.get(path)
    if (known !== undefined) return known
    // (from out past the sliding door now (item 410): where it leaves the genkan having come into it)
    // (item 1139: along the whole way, not its first 3: since they come in from the street (item 832, DOOR_LANE.street) the step was past 3
    // along it for most of the stools, found nowhere, 0: their shoes changed out in the street, drawn off it to their cubby and back (3 to 4
    // in a frame or two at x2, dayaudit's 311 leaps), slippers on outside; going, the shoes changed out in the street past the door)
    let at = 0, seen = false
    const len = pathLength(path)
    for (let d = 0; d < len; d += 0.02) {
      if (inGenkan(counters, alongPath(path, d).p)) seen = true
      else if (seen) { at = d; break }
    }
    stepMemo.set(path, at)
    return at
  }
  /** the chef's plating place on the cook table beside him (bar's platingOf; the owner's: no pass on the bar): the table's top, where a plate
   * ready for a server stands, its stack of clean plates; a place in it from the ready plate's */
  const plating = useMemo(() => platingOf(), [])
  const platingTop = plating.top
  const platingPlace = (along: number) => plating.at.clone().addScaledVector(plating.dir, along).setY(platingTop)
  // where a server stands to take what's set out there: in the aisle across the bar from it
  /** where a server stands in the kitchen, in front of the chef's plating place, to take a ready plate up */
  const pickupSpot = useMemo(() => plating.out.clone().setY(0), [plating])
  /** where the first counter's aisle meets another's */
  const aisleCorner = (c: Counter) => aisleCornerOf(counters, c)
  // the servers wait in the kitchen, each just inside a gate in the bar (the first counter's, by the till, and the side
  // counter's), so they go out through it on every trip and come back in by it, the door swinging for them; a shop
  // without gates has them waiting by the plating place
  const homes = useMemo(() => {
    if (!given) {
      const c0 = counters[0]
      return [0, 1].map((k) => {
        const at = c0.at.clone().addScaledVector(c0.along, -c0.length / 2 - 0.25 - k * 0.42).addScaledVector(c0.lay, -0.75 - k * 0.12)
        return { at, yaw: Math.atan2(c0.lay.x, c0.lay.z), counter: 0, way: [at] }
      })
    }
    return counters.slice(0, BAR_GATES.length).map((c, i) => {
      const g = BAR_GATES[i]
      const { mid } = gateOf(c, g)
      const at = mid.clone().addScaledVector(c.lay, 0.85).addScaledVector(c.along, -g.end * 0.3)
      // (in to the doorway square on, through it, and out to the aisle)
      const way = [at, mid.clone().addScaledVector(c.lay, 0.42), mid.clone().addScaledVector(c.lay, -0.5), mid.clone().addScaledVector(c.lay, -aisleOf(c) - 0.08)]
      return { at, yaw: Math.atan2(-c.lay.x, -c.lay.z), counter: i, way }
    })
  }, [counters, given])
  /** no server hired: the owner serves (nothing flies); his place along the aisle in front of the cook table (in the bar's frame), his way
   * out across the kitchen to the first counter's gate and through it, found once a day */
  const ownerServes = !!given && servers.length === 0 && homes.length > 0
  /** (item 845, the Tester window's 872) the second cook, one more on the servers' list after them while there's a third cook at the plating:
   * he only carries out (what's plated, the bowls, a tokkuri) what's waited with both servers busy (late at night, tired, at half their pace,
   * the food stood at the plating place as long as an hour), and only between his own rounds of the orders, none waiting for him */
  // (kept as he was while the shop's open: the crew's list a moment without him (the rota's day turning as the opening's counted, as it was
  // at 18:00 in tests/e2e/_helper845.mjs) took him off the servers' list and made it afresh, every server sent back to their place mid-run
  // with what they carried; whether he may go out is the crew's as it is now, `helper`)
  const helperKept = useRef<typeof helper>(null)
  if (!open) helperKept.current = null
  else if (helper && helper.id !== helperKept.current?.id) helperKept.current = helper
  const aide = helperKept.current
  const H = !ownerServes && !!given && !!aide ? Math.min(homes.length, servers.length) : -1
  /** (item 845) where he goes out by for a seat: the inner side of its counter's gate (the server's own place beside it is theirs), and the way
   * out through it from there */
  const helperDoors = useMemo(() => homes.map((h) => (h.way.length > 1
    ? { at: h.way[1].clone(), yaw: h.yaw, counter: h.counter, way: h.way.slice(1).map((v) => v.clone()) }
    : { ...h, way: h.way.map((v) => v.clone()) })), [homes])
  /** (item 845) the gate he's out by this time (the seat's counter's), so the way back is the way he went */
  const helperGate = useRef(0)
  const gateFor = (n: number) => Math.max(0, Math.min(homes.length - 1, seats[n]?.counter ?? 0))
  /** (item 845) his place at the board, in the servers' frame (CrewWalk keeps it, the world's, in HELPER_OUT): his "home", the way out from it
   * across the kitchen to the gate he's out by and through it, found once a day for each gate */
  const helperHomes = useRef(new Map<number, (typeof homes)[number]>())
  const boardOf = (out: THREE.Vector3) => {
    const f = waiterObjs.current[H]?.parent
    if (!f || !HELPER_OUT.homeSet) return null
    return f.worldToLocal(out.copy(HELPER_OUT.home)).setY(0)
  }
  const boardYaw = () => {
    const f = waiterObjs.current[H]?.parent
    if (!f) return 0
    const d = HELPER_DIR.copy(HELPER_OUT.face).transformDirection(HELPER_INV.copy(f.matrixWorld).invert())
    return Math.atan2(d.x, d.z)
  }
  const helperHome = () => {
    const gi = helperGate.current, kept = helperHomes.current.get(gi)
    if (kept) return kept
    const door = helperDoors[gi] ?? helperDoors[0]
    const board = boardOf(new THREE.Vector3())
    if (!board || !door) return door ?? homes[0]
    const across = kitchenRoute(board, door.at)
    const made = { at: board, yaw: boardYaw(), counter: door.counter, way: [board.clone(), ...across.slice(1), ...door.way.slice(1).map((v) => v.clone())] }
    helperHomes.current.set(gi, made)
    return made
  }
  /** who's walking as the server `wi` (the helper after the servers) */
  const crewAt = (wi: number) => (wi === H ? aide : servers[wi])
  /** (item 1393) how many of the floor's two places have a server on today: not an empty one, nor one whose server's off (finishing up to go home);
   * and whether the server `wi` is off */
  const floorN = servers.reduce((n, s) => n + (s && !s.off ? 1 : 0), 0)
  const offToday = (wi: number) => wi !== H && !!servers[wi]?.off
  const ownerHome = useRef<(typeof homes)[number] | null>(null)
  const ownerAt = () => OWNER_SPOT.clone().add(FIRE_SHIFT).sub(offset ?? new THREE.Vector3()).divideScalar(scale).setY(0)
  // (a server's place stood clear of what's on the kitchen's floor, as it is today (the miso pot by the rice tub was on one, the owner saw her
  // standing in it); worked out once the floor's been looked at, and again the next day)
  const clearHomes = useRef(new Map<number, (typeof homes)[number]>())
  const clearHome = (wi: number) => {
    const h = homes[wi]
    if (!h) return h
    const kept = clearHomes.current.get(wi)
    if (kept) return kept
    const blocks = kitchenBlocks()
    if (!blocks.length) return h
    // (further off than a passer-by's room (item 590): stood waiting by the sink's end, a server's hand hanging at their side (StaffFigure's
    // REST, 0.51 out from their middle) was in its side panel 9 to 14 cm all the while)
    let [a0, l0] = standClear(flat(h.at), blocks.map((r) => ({ x0: r.x0 - HOME_ROOM, z0: r.z0 - HOME_ROOM, x1: r.x1 + HOME_ROOM, z1: r.z1 + HOME_ROOM })))
    // (and a place they can walk out of to their gate (item 670: a piece put down on a server's place or round it, the nearest place clear
    // of it was a nook shut in by the warmer and the miso pot, and every way of theirs went through the warmer): the nearest that is)
    if (h.way.length > 1) {
      const k = kitchenOf(counters), area = { x0: k.along[0], z0: k.lay[0], x1: k.along[1], z1: k.lay[1] }
      const near = reachableNear([a0, l0], flat(h.way[1]), area, blocks, HOME_ROOM)
      if (near) [a0, l0] = near
    }
    // (and what they hold before them (their tray, TRAY_REACH out) clear of what's there itself (a block less its passing room): stood waiting
    // facing the sink's end, the second server's tray and hands were in it all the while (item 590); stepped back from it till they're clear)
    const c0 = counters[0]
    const fwd = new THREE.Vector3(Math.sin(h.yaw), 0, Math.cos(h.yaw)), fa = fwd.dot(c0.along), fl = fwd.dot(c0.lay)
    const solid = blocks.map((r) => ({ x0: r.x0 + PASS_ROOM, z0: r.z0 + PASS_ROOM, x1: r.x1 - PASS_ROOM, z1: r.z1 - PASS_ROOM }))
    const held = (k: number) => solid.some((r) => { const x = a0 + fa * (TRAY_REACH - k), z = l0 + fl * (TRAY_REACH - k); return x > r.x0 - 0.02 && x < r.x1 + 0.02 && z > r.z0 - 0.02 && z < r.z1 + 0.02 })
    let back = 0
    while (back < 0.3 && held(back)) back += 0.02
    const a = a0 - fa * back, l = l0 - fl * back
    const at = c0.at.clone().addScaledVector(c0.along, a).addScaledVector(c0.lay, l).setY(h.at.y)
    const made = { ...h, at, way: [at, ...h.way.slice(1)] }
    clearHomes.current.set(wi, made)
    return made
  }
  // (his way out found only once he first goes, the kitchen's floor and what's on it in the scene by then)
  const homeOf = (wi: number) => {
    if (wi === H) return helperHome()
    if (!ownerServes) return clearHome(wi)
    if (!ownerHome.current) {
      const at = ownerAt()
      const g = homes[0]
      const across = g.way.length > 1 ? kitchenRoute(at, g.way[1]) : [at.clone()]
      ownerHome.current = { at, yaw: OWNER_YAW, counter: 0, way: [at.clone(), ...across.slice(1), ...g.way.slice(2).map((v) => v.clone())] }
    }
    return ownerHome.current
  }
  /** (item 1380, the owner's 「老闆拿飲料可以走這一道比較快，動線規劃要自然」) the owner's way out across the kitchen and through the gate `gi`:
   * the first counter's, by the till, his own (homeOf); the second's, at its far end by the drinks' fridges, for a drink of his own and back
   * (sipOut, sipToBin). Found as his own is, once a day; laid for him (hisWay) */
  const ownerVia = useRef(new Map<number, (typeof homes)[number]>())
  const ownerHomeBy = (gi: number) => {
    const g = homes[gi]
    if (gi === 0 || !g) return homeOf(0)
    const kept = ownerVia.current.get(gi)
    if (kept) return kept
    const at = ownerAt()
    const across = g.way.length > 1 ? kitchenRoute(at, g.way[1]) : [at.clone()]
    const made = { at, yaw: OWNER_YAW, counter: g.counter, way: hisWay([at.clone(), ...across.slice(1), ...g.way.slice(2).map((v) => v.clone())]) }
    ownerVia.current.set(gi, made)
    return made
  }
  /** (item 1380) a way of the owner's across the kitchen laid for him (staff/ownerWay: as wide as he is, the cook table open where his notch is
   * cut into it): the crew's set off from his place pushed out of the cook table at its far end, a metre the wrong way and back to the gate by the
   * fridges. `walks`: the way he sets off on now, his hands drawn in along it by what stands beside it (ownerWay keeps that for the last it laid:
   * guestbar/ownerWalker's atGates, as his own walks'); else (one only looked at) what it had left as it was */
  const hisWay = (path: THREE.Vector3[], walks = false) => {
    const kept = OWNER_WAY.hands
    const laid = ownerWay(path)
    if (!walks) OWNER_WAY.hands = kept
    else sipHandsSet.current = OWNER_WAY.hands
    return laid
  }
  /** (item 1380, as the window doing item 1476 saw: the floor's figure of him draws his hands in by the last way laid for him (OWNER_WAY.hands);
   * his ways on the floor's jobs aren't laid for him, so it's his own walks' as a rule, and a drink's way left in it after, his hands weren't
   * drawn in on his next way through the first gate) what it was as he set off for a drink of his own, put back as he's at his place again or
   * off to anything else (handsBack); and what his drink's ways left in it last: put back only over that, not over a newer way laid for him in
   * the meantime (his own walks', or the first gate's as he's set going by the keys: Boss's onGate) */
  const sipHandsKept = useRef<typeof OWNER_WAY.hands | undefined>(undefined)
  const sipHandsSet = useRef<typeof OWNER_WAY.hands | undefined>(undefined)
  const handsBack = () => {
    if (sipHandsKept.current === undefined) return
    // (none laid on the way: it's as he set off, or someone else's since)
    if (sipHandsSet.current !== undefined && OWNER_WAY.hands === sipHandsSet.current) OWNER_WAY.hands = sipHandsKept.current
    sipHandsKept.current = undefined
    sipHandsSet.current = undefined
  }
  /** from a server's place (inside their gate) across the kitchen to the chef, for a plate he's set out ready: round what stands on its floor */
  const fetchPath = (wi: number) => kitchenRoute(homeOf(wi).at, pickupSpot)
  /** a takeaway's way (the owner's: the customer, or the rider, waits in the genkan in their shoes, by the till): in from the front door to just
   * short of the step up into the room (`wait`); where the server stands on the step to give them their box (`hand`); and the server's way from
   * their place out through their gate, along the aisle to its corner by the till and on to the step */
  const takeoutWay = useMemo(() => {
    if (!given || !seats.length) return null
    // (item 1356: where they hand it over found from where those paying stood before (bar's payOf `front`), as it was: those paying went on
    // along the till to its change tray)
    const door = pathTo(counters, seats[0])[0], { front, aisle } = payOf(counters)
    const line = [door, front], len = pathLength(line)
    let edge = 0
    for (let d = 0; d < len; d += 0.02) if (!inGenkan(counters, alongPath(line, d).p)) { edge = d; break }
    // (across the line in, for a second one waiting beside the first)
    const side = new THREE.Vector3(-(front.z - door.z), 0, front.x - door.x).normalize()
    // (where they wait (item 1134, guestbar/service's TAKEOUT_WAIT): in the genkan's own terms, off every way through it; the step where a
    // server hands a bag over from the room, as before)
    const c0 = counters[0], inGenkanAt = (p: readonly [number, number]) => c0.at.clone().addScaledVector(c0.along, c0.length / 2 + p[0]).addScaledVector(c0.lay, p[1]).setY(0)
    const wait = inGenkanAt(TAKEOUT_WAIT), hand = alongPath(line, Math.min(len, edge + 0.3)).p.setY(0)
    // (the waiting bench (BENCH): against the wall by the genkan, where BENCH_PLACE has it; its places along it, those sat there facing into the room)
    // (and the second along the wall from it (BENCH2_ALONG); three places on each, the first bench's filled first)
    const bench = new THREE.Vector3(BENCH_PLACE.x, 0, BENCH_PLACE.z), u = new THREE.Vector3(Math.cos(BENCH_PLACE.yaw), 0, -Math.sin(BENCH_PLACE.yaw))
    const bench2 = bench.clone().addScaledVector(u, BENCH2_ALONG)
    const benchSpots = Array.from({ length: BENCH_SEATS }, (_, k) => (k < BENCH_EACH ? bench : bench2).clone()
      .addScaledVector(u, ((k % BENCH_EACH) - (BENCH_EACH - 1) / 2) * BENCH_PLACE.pitch))
    // (item 1356: the server's way out from the aisle's corner straight on to where they hand it over: up past the till's front and back, the
    // way those paying used to go to it, they went 3 cm off the one paying there now, and neither steps aside for the other (the one paying
    // keeps their place, the staff to their way): through them, with no cashier in to hand it over the till)
    return { door: door.clone(), wait, hand, side, out: [aisle.clone(), hand.clone()], bench, bench2, benchYaw: BENCH_PLACE.yaw, benchSpots }
  }, [counters, seats, given])
  /** the cashier's chair's mark and the stool's (Register's: they may be moved), found once they're there */
  const seatMark = useRef<THREE.Object3D | null>(null), stoolMark = useRef<THREE.Object3D | null>(null)
  const seatMarkOf = (seat: CounterSeat) => {
    const fb = frame.current, mark = seat === 'stool' ? stoolMark : seatMark
    if (!mark.current?.parent && fb) { let root: THREE.Object3D = fb; while (root.parent) root = root.parent; mark.current = root.getObjectByName(COUNTER[seat].mark) ?? null }
    return mark.current
  }
  /** a customer waiting at the till with no cashier sat at it (item 203): who, since when (the bar's clock), the server on their way to ring
   * them up (their place in the line) and whether they're there behind it */
  const tillCall = useRef<{ who: number; since: number; staff: number; there: boolean }>({ who: -1, since: 0, staff: -1, there: false })
  /** when the liquor shop's deliveries were last looked for (the bar's clock) */
  const deliveryLook = useRef(0)
  /** where a server stands behind the till to ring someone up: the cashier's chair's place on the floor */
  const tillStaffSpot = () => {
    const fb = frame.current, m = seatMark.current
    if (m && fb) { m.updateWorldMatrix(true, false); return fb.worldToLocal(m.getWorldPosition(new THREE.Vector3())).setY(0) }
    return cashierHands().setY(0)
  }
  /** where the hands are of whoever's sat at the till, facing it, in the bar's frame (item 1409: or of the second's, on the stool) */
  const cashierHands = (seat: CounterSeat = 'chair') => {
    const fb = frame.current, m = seatMarkOf(seat)
    if (!m || !fb) return new THREE.Vector3(1.25, 0.7, -2.79)
    m.updateWorldMatrix(true, false)
    const at = fb.worldToLocal(m.getWorldPosition(new THREE.Vector3()))
    const ahead = fb.worldToLocal(new THREE.Vector3(0, 0, -1).applyMatrix4(m.matrixWorld)).sub(at).setY(0).normalize()
    return at.addScaledVector(ahead, 0.28).setY(at.y + 0.12)
  }
  /** (item 1409) whoever at the counter hands a bag out, where they sit and which way their seat faces, in the till's frame (game/guests/bagGive) */
  const giverOf = (seat: CounterSeat): Giver | null => {
    const root = TILL_FRAME.root, m = seatMarkOf(seat)
    if (!root || !m) return null
    m.updateWorldMatrix(true, false); root.updateWorldMatrix(true, false)
    const at = root.worldToLocal(m.getWorldPosition(new THREE.Vector3())), ahead = root.worldToLocal(new THREE.Vector3(0, 0, -1).applyMatrix4(m.matrixWorld)).sub(at)
    return { seat, x: at.x, z: at.z, faces: Math.atan2(ahead.x, ahead.z), rest: COUNTER[seat].other }
  }
  /** (item 1409) a bag's place on the takeaways' table, and how it stands there, in the till's frame, the way round with it from there */
  const bagAt = (seat: CounterSeat, b: THREE.Object3D): BagFrom => {
    const root = TILL_FRAME.root!
    b.updateWorldMatrix(true, false)
    const at = root.worldToLocal(b.getWorldPosition(new THREE.Vector3())), front = root.worldToLocal(new THREE.Vector3(0, 0, 1).applyMatrix4(b.matrixWorld)).sub(at)
    return bagFrom(seat, [at.x, at.y - TILL_FRAME.top, at.z], Math.atan2(front.x, front.z))
  }
  /** where a takeaway's customer looks as they wait: toward the cashier's chair, as far as the genkan goes */
  const tillSide = (from: THREE.Vector3) => {
    const to = cashierHands().setY(0), dir = to.clone().sub(from).setY(0)
    const len = dir.length()
    dir.normalize()
    let d = 0
    while (d < len && inGenkan(counters, from.clone().addScaledVector(dir, d + 0.02))) d += 0.02
    return from.clone().addScaledVector(dir, Math.max(0, d - 0.08))
  }
  /** (item 722) whether a server on `duty` waits by the takeaway stand when there's nothing to do: the floor's server (or the only one), in
   * a shop with its gates and the stand, open, not the owner serving it himself; the dishes' server stays by the sink's side, their place */
  const waitsByStand = (duty: string) => !!given && !ownerServes && duty !== 'dish' && !!standTop.current && open && !SHOP.leaving
  /** the takeaway stand (where it's been put): its middle on the floor, where a server stands at its side nearest the kitchen to set a bag on
   * it, and the kitchen's edge nearest that (the route there) */
  const standSpots = () => {
    const fb = frame.current, top = standTop.current
    const at = top && fb ? fb.worldToLocal(top.getWorldPosition(new THREE.Vector3())).setY(0) : new THREE.Vector3(STAND_AT.x, 0, STAND_AT.z)
    // (0.53 out from its middle: at 0.45 their round body was 7 cm into its top as they set a bag on it, item 387)
    const reach = at.clone().add(pickupSpot.clone().sub(at).setY(0).setLength(0.53))
    const c0 = counters[0], d = reach.clone().sub(c0.at)
    const a = THREE.MathUtils.clamp(d.dot(c0.along), kitchen.along[0] + 0.2, kitchen.along[1] - 0.2)
    const l = THREE.MathUtils.clamp(d.dot(c0.lay), kitchen.lay[0] + 0.2, kitchen.lay[1] - 0.2)
    return { at, reach, edge: c0.at.clone().addScaledVector(c0.along, a).addScaledVector(c0.lay, l).setY(0) }
  }
  /** from a server's place out to the step where the takeaway's handed over (walked backwards, the way back) */
  const tillPath = (wi: number) => {
    const h = homeOf(wi), way = takeoutWay!
    return [...h.way.map((v) => v.clone()), ...(h.counter ? [aisleCorner(counters[h.counter])] : []), ...way.out.map((v) => v.clone())]
  }
  /** how far along the counter from a customer's middle a server stands beside them (item 591): half way to the next stool along, between
   * the two customers; at 0.24 (their body 0.22 round) they stood against the customer's own stool, 5 to 6 cm into it, their tray over its
   * seat as they turned to the plate (tests/e2e/sinkin.mjs). At least where it was, at most BESIDE_MOST (the counter's last seat: no stool
   * past it) */
  // (the counter's end seat, no stool past it: the other side, between it and the one before (the Tester's: stood past the door's end seat,
  // a server's body went 12 cm into the cats' stand there, in the narrow way beside it))
  const besideAlong = useMemo(() => seats.map((st) => {
    let next = Infinity, before = Infinity
    for (const o of seats) {
      if (o === st || o.counter !== st.counter) continue
      const d = o.stool.clone().sub(st.stool).dot(st.along)
      if (d > 0.05 && d < next) next = d
      if (d < -0.05 && -d < before) before = -d
    }
    if (next !== Infinity) return THREE.MathUtils.clamp(next / 2, BESIDE_LEAST, BESIDE_MOST)
    if (before !== Infinity) return -THREE.MathUtils.clamp(before / 2, BESIDE_LEAST, BESIDE_MOST)
    return BESIDE_LEAST
  }), [seats])
  /** beside a customer, where a server stands to set their plate down: between them and the next one along, in toward the bar */
  const besideSeat = (n: number) => {
    const st = seats[n]
    return st.aisle.clone().lerp(st.stool, 0.45).addScaledVector(st.along, besideAlong[n] ?? BESIDE_LEAST)
  }
  /** the place on the aisle square behind where a server stands beside a customer: in from there, straight (from the customer's own place
   * on the aisle, the way in went past the side of their stool) */
  const aisleBeside = (n: number) => seats[n].aisle.clone().addScaledVector(seats[n].along, besideAlong[n] ?? BESIDE_LEAST)
  /** a server beside a customer facing the bar square (setting a plate down, taking one up): turned to the plate itself, their tray in front
   * went over the customer's stool (item 591); the plate's reached for */
  const faceBar = (w: { pos: THREE.Vector3; yaw: number }, n: number) => {
    const into = seats[n].stool.clone().sub(seats[n].aisle).setY(0)
    if (into.lengthSq() > 1e-8) w.yaw = Math.atan2(into.x, into.z)
  }
  /** (item 1420) that way, as a turn (nothing made: called every frame for what's on the trays) */
  const barYaw = (n: number) => { const st = seats[n]; return Math.atan2(st.stool.x - st.aisle.x, st.stool.z - st.aisle.z) }
  /** (item 1420) a plate of a place's on a tray, its turn: as it lies at its place (PASS_YAW + seatTurn) when the tray's square to the bar
   * there, turned with the tray from that (its long side across the tray, whichever way they face) */
  const plateOnTray = (n: number, trayYaw: number) => PASS_YAW + seatTurn(n) + wrapPi(trayYaw - barYaw(n))
  /** (item 1420) how far along the counter the next place is either way from each place (null: none that way), for its tray put down between */
  const pitchOf = useMemo(() => seats.map((st) => {
    let plus: number | null = null, minus: number | null = null
    for (const o of seats) {
      if (o === st || o.counter !== st.counter) continue
      const d = o.mid.clone().sub(st.mid).dot(st.along)
      if (d > 0.05 && (plus === null || d < plus)) plus = d
      if (d < -0.05 && (minus === null || -d < minus)) minus = -d
    }
    return { plus, minus }
  }), [seats])
  /** from the chef to a seat, the plate in their hands: back across the kitchen to their place, out through their gate, along the aisle
   * (round the corner, for the other counter) and in beside the customer */
  const routeTo = (n: number, wi: number) => {
    const path = outWay(wi, pickupSpot, n)
    return { path, len: pathLength(path) }
  }
  /** from where they are in the kitchen out to a seat: across it to their place, out through their gate, along the aisle and in beside it; the
   * second cook (item 845) across to the gate straight from wherever he is, not round by his board, and back the same way (helperGate) */
  const outWay = (wi: number, from: THREE.Vector3, n: number) => {
    if (wi === H) helperGate.current = gateFor(n)
    const h = wi === H ? helperDoors[helperGate.current] ?? homeOf(wi) : homeOf(wi)
    const out = h.way.length < 2 ? [aisleBeside(n), besideSeat(n)] : backPathOf(h, n).slice(1)
    return [...kitchenRoute(from, h.at), ...out]
  }
  /** from a server's place to a seat the shortest way (out through their gate): walked backwards, it's their way back */
  const backPath = (wi: number, n: number) => backPathOf(homeOf(wi), n)
  /** (item 1406, the owner's 「員工在擦桌子時，不是平移，而是有種先進來再出去的感覺」) where they stand to clear a place, wipe it, take its paper up or lay
   * a new one: square behind it, its stool tucked in under the bar (game/service/barWipe's SQUARE_BACK), and stay for all of it. From beside
   * the seat out behind the stools, each wipe took them 35 cm in to the bar's edge and back out */
  const squareAt = (n: number) => { const st = seats[n]; return st.mid.clone().addScaledVector(st.lay, -SQUARE_BACK).setY(st.aisle.y) }
  /** how far from there a point is */
  const offSquare = (p: THREE.Vector3, n: number) => { const st = seats[n]; return Math.hypot(p.x - st.mid.x + st.lay.x * SQUARE_BACK, p.z - st.mid.z + st.lay.z * SQUARE_BACK) }
  /** the point on a place's counter's aisle square behind one at the bar */
  const behind = (p: THREE.Vector3, n: number) => { const st = seats[n]; return st.aisle.clone().addScaledVector(st.along, (p.x - st.aisle.x) * st.along.x + (p.z - st.aisle.z) * st.along.z) }
  /** a way to beside a seat (backPath, outWay: its last two the aisle there and in beside it) taken square up to the bar instead, to `to` */
  const upToBar = (path: THREE.Vector3[], n: number, to = squareAt(n)) => [...path.slice(0, -2), behind(to, n), to.clone()]
  /** from where they stand at the bar at place `a` to it at `n` by the aisle (round the corner for the other counter's, as seatToSeat) */
  const barToBar = (from: THREE.Vector3, a: number, n: number, to = squareAt(n)) => {
    const ca = seats[a].counter, cn = seats[n].counter, turn = ca === cn ? [] : [aisleCorner(counters[ca === 0 ? cn : ca])]
    return [from.clone(), behind(from, a), ...turn, behind(to, n), to.clone()]
  }
  /** whether they can go sideways along the bar from where they stand at place `a` to `to` at `n`: the next one along, no stool out and none of
   * the floor's others between or by either end */
  const sideways = (wi: number, from: THREE.Vector3, a: number, n: number, to: THREE.Vector3) => {
    const sa = seats[a]
    if (sa.counter !== seats[n].counter) return false
    const at = (p: THREE.Vector3) => (p.x - sa.mid.x) * sa.along.x + (p.z - sa.mid.z) * sa.along.z
    const x0 = at(from), x1 = at(to), lo = Math.min(x0, x1) - BAR_SIDE, hi = Math.max(x0, x1) + BAR_SIDE
    if (Math.abs(x1 - x0) > SIDE_MOST) return false
    for (let s = 0; s < seats.length; s++) if (seats[s].counter === sa.counter && SEAT_PULL.has(s) && at(seats[s].mid) > lo && at(seats[s].mid) < hi) return false
    return !waiters.current.some((x, j) => {
      if (j === wi || !waiterObjs.current[j]?.visible) return false
      const along = at(x.pos), back = -((x.pos.x - sa.mid.x) * sa.lay.x + (x.pos.z - sa.mid.z) * sa.lay.z)
      return along > lo && along < hi && back > 0 && back < SQUARE_BACK + 0.25
    })
  }
  /** how far back from the bar's middle line they are, by a place (Infinity: not by the bar) */
  const barBack = (p: THREE.Vector3) => {
    let best = Infinity
    for (const st of seats) {
      const dx = p.x - st.mid.x, dz = p.z - st.mid.z
      if (Math.abs(dx * st.along.x + dz * st.along.z) > BAR_NEAR) continue
      const back = -(dx * st.lay.x + dz * st.lay.z)
      if (back > 0 && back < best) best = back
    }
    return best
  }
  /** which way along the bar their right is, facing it (+1 the seats' `along`) */
  const barRight = (n: number) => (seats[n].lay.z * seats[n].along.x - seats[n].lay.x * seats[n].along.z >= 0 ? 1 : -1)
  /** whether someone's sat at a place, or its stool's still out */
  const satAt = (s: number) => SEAT_PULL.has(s)
  /** whether a place can be wiped going along the bar: its paper up, its stool in */
  const passable = (s: number) => SHIKI.away.has(s) && !SEAT_PULL.has(s)
  /** where they begin at a place going along the bar wiping it, `dir` along it: a little before its middle */
  const wipeSpot = (n: number, dir: number) => squareAt(n).addScaledVector(seats[n].along, -dir * PASS.lead)
  /** where their tray goes down on the bar as they clear a place: between it and the next (besideAlong's side), or on its other side with
   * another's there already; which way along the bar that is from the place's middle */
  // (item 1420: the oblong tray, 36 by 26: half way between this place's paper and the next one's, in the gap where it fits (the long counter's),
  // else before the papers, a few centimetres of it out over the counter's edge (the side counter's places, 0.835 apart: 23.5 cm between
  // their papers); game/service/obon's obonDown. The round one went 0.2 in from the place's middle line, beside it)
  const putFor = (wi: number, n: number) => {
    const st = seats[n], c = st.counter, edge = COUNTER_EDGE[c] ?? COUNTER_EDGE[0]
    const spot = (side: 1 | -1) => {
      const d = obonDown(side, side > 0 ? pitchOf[n].plus : pitchOf[n].minus, edge, PAPER_SPAN, PAPER_NEAR)
      return st.mid.clone().addScaledVector(st.along, d.along).addScaledVector(st.lay, d.lay).setY(top)
    }
    let side: 1 | -1 = (besideAlong[n] ?? BESIDE_LEAST) >= 0 ? 1 : -1, at = spot(side)
    if (waiters.current.some((x, i) => i !== wi && x.put && x.put.at.distanceTo(at) < OBON_OUT.w + 0.01)) { side = side > 0 ? -1 : 1; at = spot(side) }
    return { seat: n, side, at }
  }
  /** whether a place is still being cleared, for a customer sent to it: what was left on it there yet, a server on it or on their way, or their
   * tray still by it */
  const beingCleared = (n: number) => runs.current.some((r) => r.seat === n && r.phase === 'dirty')
    || waiters.current.some((x) => (x.seat === n && (x.phase === 'clearGo' || x.phase === 'clearTake')) || x.put?.seat === n)
  /** where the clean pair's taken up from as a place is laid again (the stick's end, as pairBetween has it): by the tray's rim on the place's
   * side, clear of the plates on it */
  // (item 1420: lying out along the oblong tray by its short end toward the place, a layer over the cleared pairs there (PAIR_SIDE: its sticks
  // along the tray's side, from `out` back toward them: turned PAIR_TURN from the tray))
  const layFrom = (w: { put?: { seat: number; side: 1 | -1 } }, tn: { at: THREE.Vector3; yaw: number }, out: THREE.Vector3) => {
    const R = w.put ? w.put.side * barRight(w.put.seat) : 1, s = -R * PAIR_SIDE, c = Math.cos(tn.yaw), sn = Math.sin(tn.yaw)
    return out.set(tn.at.x + c * s + sn * CHOP_MID, tn.at.y + 0.006 + PAIR_UP + CH_PAIR.layer, tn.at.z - sn * s + c * CHOP_MID)
  }
  /**
   * (item 1237, the owner's 「這邊需要注意一下，外場在整理的時候是店一結束外場會把桌檯上的餐桌紙都收光，等到要開業時才會擦過一遍再全部鋪上。」)
   * Where a floor server goes next along the bar as the shop shuts (every place's paper taken up) and in the getting ready (the bar wiped all
   * along first, then the new papers laid): all the floor's servers off one list (game/service/barPrep), the nearest place still to do that
   * no one else is on, their own counter's first (the other's is round the aisle's corner). Item 1117 gave each their own half, wiped and
   * laid a place at a time: the one in first stood idle with theirs done while the other, in late, was laying after the doors had opened.
   * One for the shop's life, `at.me` the one choosing (nothing made each frame they stand free)
   */
  const barRound = useMemo(() => {
    const at = { me: 0, close: false, sweep: false }
    const r: BarRound = {
      seats: 0, away: SHIKI.away, wiped: SHIKI.wiped,
      claimed: (s) => {
        // (item 1392: as the shop shuts, a place's paper isn't taken up from under its soy dish: the round for the pairs takes the dish up
        // first, its pair and its rest with it, the papers behind it)
        if (at.close && onPlace(s, SETTING_OFF.dish)) return true
        // (item 1406: nor is one wiped or its paper changed with someone sat at it (the owner's companion, the shop shut): done once they're gone)
        if (!at.sweep && SEAT_PULL.has(s)) return true
        const ws = waiters.current
        for (let i = 0; i < ws.length; i++) {
          const x = ws[i]
          if (i === at.me || (x.seat !== s && x.pass?.next !== s)) continue
          // (item 1304: and on their way for the broom and the pan in the stock room to sweep it)
          if (at.close ? x.phase === 'closeGo' || x.phase === 'closeTake' || x.phase === 'chGo' || x.phase === 'chTake' : at.sweep ? x.phase === 'tidyGo' || x.phase === 'tidy' || (x.kitNext === 'tidy' && KIT_LANE.has(x.phase))
              // (item 1392: and the one setting the places out, at one or on their way to it)
              || x.phase === 'setTo' || x.phase === 'setPut'
            : x.phase === 'prepGo' || x.phase === 'prepWipe' || x.phase === 'prepPass' || x.phase === 'prepLay') return true
        }
        return false
      },
      far: (s) => {
        const w = waiters.current[at.me], st = seats[s]
        if (!w || !st) return Infinity
        // (their own counter's the one by their gate, wherever they are: one who's gone round to help wipe the other's comes back to lay
        // their own, the other's left to its own server; it took both round the corner and back again, the length of the bar each way)
        return Math.hypot(st.aisle.x - w.pos.x, st.aisle.z - w.pos.z) + (st.counter === (homes[at.me]?.counter ?? 0) ? 0 : 1000)
      },
    }
    return { at, r }
  }, [seats, homes])
  /** (item 1237) as the shop shuts, the nearest place whose paper's still down that no other floor server is on; -1 none left */
  const closeNext = (wi: number) => {
    const b = barRound
    b.at.me = wi; b.at.close = true; b.at.sweep = false; b.r.seats = seats.length; b.r.away = SHIKI.away; b.r.wiped = SHIKI.wiped
    return closeJob(b.r)
  }
  /** (item 1349) a place's pair still on its rest, to be taken up as the shop shuts (not off it, not in a hand) */
  const pairHere = (s: number) => pairToTake(s, CHOPS_OFF, CHOPS_UP)
  /** (item 1392) and its rest, its soy dish, still on it */
  const restHere = (s: number) => onPlace(s, SETTING_OFF.rest)
  const dishHere = (s: number) => onPlace(s, SETTING_OFF.dish)
  /** each counter's places (the baskets one at each two of a counter's) */
  const seatsPer = useMemo(() => counters.map((c) => c.seats), [counters])
  /** (item 1349) the basket a place shares with the next, if there's anything in it that no other floor server's emptying; -1 none */
  const basketHere = (s: number, wi: number) => {
    const b = basketOf(seatsPer, s)
    if (b < 0 || (BASKETS.n.get(b) ?? 0) <= 0) return -1
    return waiters.current.some((x, j) => j !== wi && x.phase === 'chTake' && x.chX?.basket === b) ? -1 : b
  }
  /** (item 1349, the owner's 「下班時，筷子得洗、得收，垃圾桶也得清」) as the shop shuts: the nearest place (their own counter's first, as
   * closeNext) with its pair still on its rest or its basket with something in it, no other floor server at it or on their way to it; -1 none.
   * Item 1392: or its rest or its soy dish still on it; before its paper's taken up now (the dish stands on it), not after */
  const chNext = (wi: number) => {
    const w = waiters.current[wi]
    if (!w) return -1
    let best = -1, bd = Infinity
    for (let s = 0; s < seats.length; s++) {
      if (!pairHere(s) && !restHere(s) && !dishHere(s) && basketHere(s, wi) < 0) continue
      if (waiters.current.some((x, j) => j !== wi && x.seat === s && (x.phase === 'chGo' || x.phase === 'chTake' || x.phase === 'closeGo' || x.phase === 'closeTake'))) continue
      const st = seats[s]
      const d = Math.hypot(st.aisle.x - w.pos.x, st.aisle.z - w.pos.z) + (st.counter === (homes[wi]?.counter ?? 0) ? 0 : 1000)
      if (d < bd) { bd = d; best = s }
    }
    return best
  }
  /** (item 1349) whether a floor server sets off on the round for the pairs: something left on it, and no one else on it (one tray tipped
   * into the sink, one pair of hands washing, at a time: one does the round, the other goes home) */
  const chFor = (wi: number) => !waiters.current.some((x, j) => j !== wi && (CH_PHASES.has(x.phase) || !!x.chUnload)) && chNext(wi) >= 0
  /** (item 1392) what's off the places just now, as barSet asks it (a place wanting only its pair wants it only while there's a clean one in
   * the cabinets: none, it's laid once there is (relayBare)) */
  const setOff = useMemo<SettingOff>(() => ({ get away() { return SHIKI.away }, get rest() { return SETTING_OFF.rest },
    get pair() { return WARE.cab.chops > 0 ? CHOPS_OFF : NO_PLACES }, get dish() { return SETTING_OFF.dish } }), [])
  /** (item 1392) whether a place's rest, pair or soy dish is on the tray of the one setting the places out (they set it as they go) */
  const onSetTray = (s: number) => waiters.current.some((x) => SET_PHASES.has(x.phase)
    && (!!x.trayRests?.includes(s) || !!x.trayPairs?.includes(s) || !!x.trayDishes?.includes(s)))
  /** (item 1392) the places a floor server takes the settings out for (their papers down, something of their setting off them, not on
   * another's tray), in the order they're gone to: their own counter's first, from their gate along, then the other's, each the nearest to
   * the last (barSet's setJob) */
  const setOrderFor = (wi: number) => {
    const h = homes[wi], left = new Set<number>(), order: number[] = []
    for (let s = 0; s < seats.length; s++) if (wantsSet(setOff, s) && !onSetTray(s) && !satAt(s)) left.add(s)
    let from = h ? (h.way.length ? h.way[h.way.length - 1] : h.at) : undefined
    const r: SetRound = {
      seats: seats.length,
      onTray: (s) => left.has(s),
      far: (s) => (from ? Math.hypot(seats[s].aisle.x - from.x, seats[s].aisle.z - from.z) : 0) + (seats[s].counter === (h?.counter ?? 0) ? 0 : 1000),
    }
    for (let n = setJob(r); n >= 0; n = setJob(r)) { order.push(n); left.delete(n); from = seats[n].aisle }
    return order
  }
  /** (item 1392) whether a floor server sets off with the settings: the bar's papers all down, a place wanting its setting, and no one else
   * on it (one tray of them at a time) */
  const setFor = (wi: number) => {
    if (!barReady(prepAs(wi), satAt) || !seats.some((_, s) => wantsSet(setOff, s) && !satAt(s))) return false
    const ws = waiters.current
    for (let j = 0; j < ws.length; j++) if (j !== wi && SET_PHASES.has(ws[j].phase)) return false
    return true
  }
  /** (item 1392) a place's setting out on it at once (the doors opened before it was set): its rest and its soy dish, and on the rest a
   * clean pair out of the cabinets (relay: none, it's left bare till there is one) */
  const setNow = (s: number) => {
    const r = SETTING_OFF.rest.delete(s), d = SETTING_OFF.dish.delete(s)
    if (r || d) SETTING_OFF.ver++
    if (CHOPS_OFF.has(s) && !waiters.current.some((x) => x.phase === 'clearTake' && x.seat === s)) relay(s)
  }
  /** (item 1392) as the doors open: every place whose paper's down set at once, but for those on a server's tray (they set them as they go) */
  const setBare = () => { for (let s = 0; s < seats.length; s++) if (!SHIKI.away.has(s) && !onSetTray(s)) setNow(s) }
  /** (item 1349) when the shop began to be left (performance.now(); -1 not leaving): the floor's close-up waited for CH_HOLD_MS from it at most */
  const closeFrom = useRef(-1)
  /** (item 1238) once the bar's ready before the doors open, the nearest place whose stretch of the aisle no floor server has swept yet or
   * is on; -1 none left */
  const tidyNext = (wi: number) => {
    const b = barRound
    b.at.me = wi; b.at.close = false; b.at.sweep = true; b.r.seats = seats.length
    return sweepJob(b.r, SHIKI.swept)
  }
  /** (item 1237) the bar as a floor server sees it in the getting ready (the places others are on their way to or at, to wipe or to lay) */
  const prepAs = (wi: number) => {
    const b = barRound
    b.at.me = wi; b.at.close = false; b.at.sweep = false; b.r.seats = seats.length; b.r.away = SHIKI.away; b.r.wiped = SHIKI.wiped
    return b.r
  }
  /** (item 1273) the nearest place not wiped yet no one else is on; -1 none */
  const wipeNext = (wi: number) => wipeJob(prepAs(wi))
  /** (item 1406) and where they begin with it: at the end of a stretch of bare places, from there sideways along the bar wiping as they go
   * (`pass`: barWipe's passStart); none such, the nearest place by itself (its paper still down, to take up first) */
  const wipeFrom = (wi: number) => {
    const w = waiters.current[wi], r = prepAs(wi)
    if (w && passStart(r, seatsPer, passable, WIPE_PASS)) { w.pass = { dir: WIPE_PASS.dir, v: 0, t: 0, done: -1, next: -1 }; return WIPE_PASS.seat }
    if (w) w.pass = undefined
    return wipeJob(r)
  }
  /** (item 1291) the papers in hand: the nearest place wiped and still bare no one else is on; -1 none */
  const layNext = (wi: number) => layJob(prepAs(wi))
  /** (item 1237) from beside one place to beside another along the aisle, round the corner where the counters' aisles meet for the other
   * counter's (as backPathOf goes out to it from a gate) */
  const seatToSeat = (from: THREE.Vector3, a: number, n: number) => {
    const ca = seats[a].counter, cn = seats[n].counter
    const turn = ca === cn ? [] : [aisleCorner(counters[ca === 0 ? cn : ca])]
    return [from.clone(), aisleBeside(a), ...turn, aisleBeside(n), besideSeat(n)]
  }
  const backPathOf = (h: (typeof homes)[number], n: number) => {
    const st = seats[n]
    if (h.way.length < 2) return [h.at.clone(), aisleBeside(n), besideSeat(n)]
    const turn = st.counter === h.counter ? [] : [aisleCorner(counters[st.counter === 0 ? h.counter : st.counter])]
    return [...h.way.map((v) => v.clone()), ...turn, aisleBeside(n), besideSeat(n)]
  }
  /**
   * From a server's place to glass broken on the floor (bar.ts's SPILLS, in the scene's frame): out through their gate, along the aisle to the
   * seat nearest it, and over to stand before it, the broom's reach short of its middle (StaffFigure's sweepPose: its foot that far out); walked
   * backwards, it's their way back
   */
  /** the seat whose place on the aisle is nearest a point (the bar's frame) */
  const nearestSeat = (p: THREE.Vector3) => {
    let best = 0, bd = Infinity
    seats.forEach((st, n) => { const d = Math.hypot(st.aisle.x - p.x, st.aisle.z - p.z); if (d < bd) { bd = d; best = n } })
    return best
  }
  const spillPath = (wi: number, s: Spill) => {
    const f = frame.current
    if (!f || !seats.length) return null
    const p = f.worldToLocal(new THREE.Vector3(s.at[0], s.at[1], s.at[2]))
    let best = 0, bd = Infinity
    seats.forEach((st, n) => { const d = Math.hypot(st.aisle.x - p.x, st.aisle.z - p.z); if (d < bd) { bd = d; best = n } })
    const a = seats[best].aisle
    // (as far back as the broom's straw reaches: the hand broom's tip, SWEEP_TIP out in their upright frame (item 951, the owner's 「老闆再清掃得
    // 時候頭會穿模型」: stood the old long broom's 0.36 short of it, they stood so close that, stooped, their head went into the bar's top over
    // glass under its lip); and never nearer the top's edge on the guests' side (their -lay) than their stooped head reaches (STOOP_CLEAR),
    // the straw then a little short of glass right under the counter)
    const reach = SWEEP_TIP * STAFF_SCALE, c = counters[seats[best].counter]
    const settle = (q: FloorPt) => {
      const out = -SWEEP_AT.set(q.x, a.y, q.z).sub(c.at).dot(c.lay) - BAR_DEPTH / 2
      if (out < STOOP_CLEAR) { q.x += c.lay.x * (out - STOOP_CLEAR); q.z += c.lay.z * (out - STOOP_CLEAR) }
    }
    // (straight on from the aisle, unless their hands, the pan or their feet would come within 2 cm of a stool there (item 1329: the hand on
    // the pan's grip went 1.5 to 2.3 cm into a stool's leg): turned round the glass 15 degrees at a time, out to 45, the broom's reach the same)
    const stools = stoolsNow(), at = sweepStand(p.x, p.z, a.x, a.z, reach, STAFF_SCALE, SWEEP_PARTS, stools, settle)
    if (import.meta.env.DEV) SWEEP_PLAN.last = { at, glass: [p.x, p.z], aisle: [a.x, a.z], stools }
    return [...backPath(wi, best).slice(0, -1), new THREE.Vector3(at.x, a.y, at.z)]
  }
  /** (item 1329) each bar stool where it's drawn just now (the bar's frame): tucked under the bar, or pulled out (SEAT_PULL) with someone on it */
  const stoolsNow = (): StoolAt[] => seats.map((st, n) => {
    const k = SEAT_PULL.get(n) ?? -STOOL_TUCK, bx = st.aisle.x - st.stool.x, bz = st.aisle.z - st.stool.z, bl = Math.hypot(bx, bz) || 1
    return { x: st.stool.x + (bx / bl) * k, z: st.stool.z + (bz / bl) * k, yaw: st.yaw, k: PEOPLE_SCALE }
  })
  /** (items 1299, 1303) a drink off the floor's middle (the bar's frame) as it's drawn just now; none not drawn (yet, or any more) */
  const strayMid = (sd: StrayDrink, v: THREE.Vector3) => {
    const g = STRAY.drawn.get(sd), f = frame.current
    if (!g || !f) return null
    g.updateWorldMatrix(true, false)
    return f.worldToLocal(g.localToWorld(v.set(0, shelfTall(sd.id) / 2, 0)))
  }
  /** (items 1299, 1303) where a drink off the floor goes back (game/service/strayDrinks' strayHomeOf): its fridge (the one it was taken out
   * of, if its kind's kept there, else the one that keeps it; that full, the other if it keeps it too), its shelf and its place; null: every
   * place of its kind full (put away in the stock room, stowAt) */
  const strayHome = (sd: StrayDrink): [number, number, number] | null => {
    const own = STRAY_HOMES[sd.unit]?.some((row) => row.includes(sd.id)) ? sd.unit : fridgeUnitOf(sd.id)
    return strayHomeOf(STRAY_HOMES.map((home, n) => ({ p: placesOf(n), home })), own, sd.id, own === sd.unit ? sd.from : undefined)
  }
  /**
   * (items 1299, 1303) where to stand to take a drink up off the floor (the bar's frame): beside it along the fridges' front (the way the
   * aisle runs there), on the side toward `from`, its middle STRAY_AHEAD before them; kept off the fridges' glass (their doors swing out over
   * it) and short of the stools (STRAY_Z, the fridge's frame). None for one in under the stools (out of reach) or not drawn
   */
  const strayStand = (sd: StrayDrink, from: THREE.Vector3) => {
    const host = STRAY.hosts[sd.unit], f = frame.current, mid = strayMid(sd, STRAY_V)
    if (!host || !f || !mid || !seats.length) return null
    host.updateWorldMatrix(true, false)
    const m = host.worldToLocal(f.localToWorld(STRAY_W.copy(mid))), mx = m.x, mz = m.z
    if (mz > STRAY_Z[1] + 0.25) return null
    const side = host.worldToLocal(f.localToWorld(STRAY_W.copy(from))).x >= mx ? 1 : -1
    const stand = f.worldToLocal(host.localToWorld(new THREE.Vector3(mx + side * STRAY_AHEAD * STAFF_SCALE, 0, THREE.MathUtils.clamp(mz, STRAY_Z[0], STRAY_Z[1]))))
    stand.y = seats[nearestSeat(stand)].aisle.y
    return stand
  }
  /** (items 1299, 1303) the nearest drink lying still on the floor before the fridges that no one's on and that has a place to go back to (or,
   * `stow`, none: put away in the stock room), and where to stand to it */
  const strayNear = (from: THREE.Vector3, stow: boolean) => {
    let best: StrayDrink | undefined, stand: THREE.Vector3 | null = null, bd = Infinity
    for (const sd of FRIDGE_STOCK.out) {
      if (!strayReady(sd) || sd.held || (!stow && !strayHome(sd))) continue
      const at = strayStand(sd, from)
      if (!at) continue
      const d = Math.hypot(at.x - from.x, at.z - from.z)
      if (d < bd) { bd = d; best = sd; stand = at }
    }
    return best && stand ? { sd: best, stand } : null
  }
  /** (item 1346, the owner's 「老闆跟員工都有一定的偵測範圍，根據這範圍來行事」) another lying on the floor within reach of `sd` (STRAY_REACH:
   * game/service/strayDrinks' strayPair, the nearest to it) that no one's on, to be taken up with it on the same round in the other hand: one
   * with a place to go back to in a fridge, as `sd` must have too (one for the stock room is taken alone), and one that can be stood to */
  const strayPairOf = (sd: StrayDrink) => {
    const a = strayHome(sd) ? strayMid(sd, STRAY_V) : null
    if (!a) return undefined
    const first = { x: a.x, z: a.z }, from = new THREE.Vector3(a.x, a.y, a.z)
    const list = FRIDGE_STOCK.out.map((o) => {
      if (o === sd || !strayReady(o) || o.held || o.sip || !strayHome(o)) return null
      const m = strayMid(o, STRAY_V)
      if (!m) return null
      const at = { x: m.x, z: m.z }
      return strayStand(o, from) ? at : null
    })
    const i = strayPair(first, list)
    return i >= 0 ? FRIDGE_STOCK.out[i] : undefined
  }
  /** (item 1346) a drink lying whole near broken glass (within STRAY_REACH of it, the nearest) that no one's on and that has a place to go back
   * to in a fridge: put back first, their hands still free, before the sweeping things are fetched for the glass */
  const strayNearSpill = (sp: Spill) => {
    const f = frame.current
    if (!f) return undefined
    const p = f.worldToLocal(new THREE.Vector3(sp.at[0], sp.at[1], sp.at[2]))
    const list = FRIDGE_STOCK.out.map((o) => {
      if (!strayReady(o) || o.held || o.sip || !strayHome(o)) return null
      const m = strayMid(o, STRAY_V)
      if (!m) return null
      const at = { x: m.x, z: m.z }
      return strayStand(o, p) ? at : null
    })
    const i = strayPair({ x: p.x, z: p.z }, list)
    return i >= 0 ? FRIDGE_STOCK.out[i] : undefined
  }
  /** (items 1299, 1303) a drink off the floor let go of where it is (its picker called off it): stood on the floor under where it was held,
   * for the next to take up */
  const strayDown = (sd: StrayDrink) => {
    const g = STRAY.drawn.get(sd)
    sd.by = undefined
    if (!sd.held) return
    sd.held = undefined
    if (g) { sd.x = g.position.x; sd.z = g.position.z }
    sd.tipped = false; sd.tip = 0; sd.roll = 0; sd.lift = undefined; sd.base = undefined
  }
  /** (items 1299, 1303) where they stand to put a drink back in its place (`to`: fridge, shelf, place; the bar's frame): before its fridge
   * STRAY_PUT_Z out from its glass, across from the place by as far as their right hand's out to their side (their right, facing it, its -x),
   * between its two doors swung open; (item 1300) or `z` out, where they stand to drink a drink of their own taken out of it; (item 1380)
   * no further to either side of its middle than `side` (the owner's OWN_PUT_X) */
  const strayPutSpot = (to: [number, number, number], z = STRAY_PUT_Z, side = STRAY_PUT_X) => {
    const host = STRAY.hosts[to[0]], f = frame.current
    if (!host || !f || !seats.length) return null
    host.updateWorldMatrix(true, false)
    const x = THREE.MathUtils.clamp(shelfLayout(to[0], to[1]).xs[to[2]] + STRAY_CARRY.x * STAFF_SCALE * 0.5, -side, side)
    const at = f.worldToLocal(host.localToWorld(new THREE.Vector3(x, 0, z)))
    at.y = seats[nearestSeat(at)].aisle.y
    return at
  }
  /**
   * (items 1299, 1303) a picker's hands this frame, and the drink in them: the right hand to it where it lies; once taken hold of, lifted
   * to their side as they straighten (turned from how it lay to upright, its front to them), carried so; at its fridge up before its place
   * and in over its shelf's front edge, turned to stand as its shelf stands them (SHELF_TILT); in its place, the hand on it as it slides back
   * with the others it pushed. All in their own frame (`o`'s, as it's drawn this frame); the drink put where the hand's asked to be this
   * frame (their figures put their hands there this same frame: STRAY_LAG)
   */
  const strayPose = (wi: number, w: { phase: string; t: number; stray?: StrayDrink; strayTo?: [number, number, number]; strayPutAt?: number; strayPush?: boolean
    stray2?: StrayDrink }, o: THREE.Object3D) => {
    const sd = w.stray!, S = STRAY_HELD[wi], H = STRAY_HANDS[wi], carry = ownerServes ? STRAY_CARRY_OWNER : STRAY_CARRY
    const g = STRAY.drawn.get(sd), gHost = STRAY.hosts[sd.unit], out = FRIDGE_STOCK.out.includes(sd), holdY = shelfTall(sd.id) * STRAY_HOLD_AT
    o.updateWorldMatrix(true, false)
    const oQ = o.getWorldQuaternion(STRAY_OQ)
    if (w.phase === 'strayUp' && !sd.held) {
      // (out to it where it lies: on its middle)
      if (g) { g.updateWorldMatrix(true, false); o.worldToLocal(g.localToWorld(S.at.set(0, holdY, 0))) }
      S.set = false
    } else if (sd.held && out && g && !S.set) {
      // (just taken hold of: as it lay, to lift it from)
      g.updateWorldMatrix(true, false)
      o.worldToLocal(g.localToWorld(S.from.set(0, holdY, 0)))
      S.qFrom.copy(oQ).invert().multiply(g.getWorldQuaternion(STRAY_GQ))
      S.at.copy(S.from); S.q.copy(S.qFrom); S.was.copy(S.from); S.qWas.copy(S.qFrom)
      S.set = true
    }
    if (S.set && w.phase === 'strayUp') {
      // (up to their side as they straighten: up first, then in to them; turned upright on the way)
      const k = clamp01((w.t - STRAY_GRAB - 0.05) / (STRAY_UP_S - STRAY_GRAB - 0.2)), e = k * k * (3 - 2 * k), up = 1 - (1 - k) * (1 - k)
      S.at.set(S.from.x + (carry.x - S.from.x) * e, S.from.y + (carry.y - S.from.y) * up, S.from.z + (carry.z - S.from.z) * e)
      S.q.slerpQuaternions(S.qFrom, STRAY_TURN, e)
    } else if (w.phase === 'strayCarry' || w.phase === 'strayGo2' || w.phase === 'strayUp2' || STRAY_STOWING.has(w.phase)
      || (w.phase === 'strayPut' && w.t < STRAY_DOOR && w.strayPutAt === undefined)) {
      // (item 1346: and on to another near by with it, and stooped to that one: held at their side)
      S.at.copy(carry); S.q.copy(STRAY_TURN)
    } else if (w.phase === 'strayPut' && w.strayTo && STRAY.hosts[w.strayTo[0]]) {
      const [n, r, k] = w.strayTo, host = STRAY.hosts[n]!, step = rankStep(sd.id), x = shelfLayout(n, r).xs[k], y = FRIDGE_UNITS[n].shelves[r].y
      host.updateWorldMatrix(true, false)
      // (how its shelf stands its drinks, in their own frame; a place's drink's held point `lift` over where it stands at `z`)
      STRAY_SQ.copy(oQ).invert().multiply(host.getWorldQuaternion(STRAY_HQ)).multiply(STRAY_TILT_Q)
      const placeAt = (z: number, lift: number) => o.worldToLocal(host.localToWorld(STRAY_P.set(0, holdY, 0).applyQuaternion(STRAY_TILT_Q)
        .add(STRAY_P2.set(x, y + riseAt(z) + lift, z))))
      if (w.strayPutAt !== undefined) {
        // (in its place: on it as it slides back with the others it pushed)
        const s = clamp01((performance.now() - w.strayPutAt) / (SLIDE_S * 1000)), e = s * s * (3 - 2 * s)
        S.at.copy(placeAt(0.16 + (w.strayPush ? step * (1 - e) : 0), 0)); S.q.copy(STRAY_SQ)
      } else {
        const zIn = 0.16 + ((FRIDGE_STOCK.counts[n]?.[r]?.[k] ?? 0) > 0 ? step : 0)
        if (w.t < STRAY_FRONT) {
          // (up before its place, turned as its shelf has them on the way)
          const q = clamp01((w.t - STRAY_DOOR) / (STRAY_FRONT - STRAY_DOOR)), e = q * q * (3 - 2 * q)
          S.at.lerpVectors(carry, placeAt(STRAY_FRONT_Z, STRAY_OVER), e)
          S.q.slerpQuaternions(STRAY_TURN, STRAY_SQ, e)
        } else {
          // (in over its shelf's front edge, down in front of the others of its kind)
          const q = clamp01((w.t - STRAY_FRONT) / (STRAY_IN - STRAY_FRONT)), e = q * q * (3 - 2 * q)
          S.at.copy(placeAt(STRAY_FRONT_Z + (zIn - STRAY_FRONT_Z) * e, STRAY_OVER * (1 - e * e)))
          S.q.copy(STRAY_SQ)
        }
      }
    }
    const f = frame.current
    if (S.set && w.phase === 'strayStow' && stowAt && f) {
      // (item 1299: put away in the stock room: lifted up over the crate's front wall (STOW_FIT: as it stands before them), up first so it
      // clears it, then on in over it; let down into it, into its empty front among the others, and let go of)
      const F = STOW_FIT, at = (y: number) => o.worldToLocal(f.localToWorld(STRAY_P.copy(stowAt.stand).addScaledVector(stowAt.dir, F.front + STRAY_STOW_INTO)
        .setY(stowAt.stand.y + y)))
      const over = Math.max(F.rim, F.floor) + STRAY_STOW_CLEAR + holdY, low = F.open ? Math.max(F.floor + holdY + 0.01, F.rim - 0.05) : F.floor + holdY + 0.005
      // (lifted up at their side first and only then on over the wall: brought on as it went up, its front edge came over the wall still
      // below the rim)
      if (w.t < STRAY_STOW_OVER) {
        const k = clamp01((w.t - 0.1) / (STRAY_STOW_OVER - 0.1)), h = clamp01((k - 0.55) / 0.45), e = h * h * (3 - 2 * h), up = 1 - (1 - k) * (1 - k) * (1 - k)
        at(over)
        S.at.set(carry.x + (STRAY_P.x - carry.x) * e, carry.y + (STRAY_P.y - carry.y) * up, carry.z + (STRAY_P.z - carry.z) * e)
      } else {
        const k = clamp01((w.t - STRAY_STOW_OVER) / (STRAY_STOW_AT - STRAY_STOW_OVER)), e = k * k * (3 - 2 * k)
        S.at.copy(at(over)).lerp(at(low), e)
      }
      S.q.copy(STRAY_TURN)
    }
    if (S.set && sd.held && out && g && gHost) {
      gHost.updateWorldMatrix(true, false)
      const at = STRAY_LAG.on ? S.was : S.at, q = STRAY_LAG.on ? S.qWas : S.q
      g.quaternion.copy(gHost.getWorldQuaternion(STRAY_HQ).invert().multiply(STRAY_WQ.copy(oQ).multiply(q)))
      g.position.copy(gHost.worldToLocal(o.localToWorld(STRAY_P.copy(at)))).sub(STRAY_P2.set(0, holdY, 0).applyQuaternion(g.quaternion))
    }
    S.was.copy(S.at); S.qWas.copy(S.q)
    // (the right hand where it's asked now; the left on the knee stooped to it, hanging at rest once they're up; item 1346: or on another,
    // reached for, in hand, passed over to the right: strayPose2)
    o.localToWorld(H.right.copy(S.at))
    const sd2 = w.stray2
    if (sd2 && (w.phase === 'strayUp2' || sd2.held)) strayPose2(wi, w, o, sd2, oQ)
    else {
      const kl = w.phase === 'strayUp' ? clamp01((w.t - STRAY_GRAB - 0.1) / 0.35) : 1
      o.localToWorld(H.left.lerpVectors(STRAY_KNEE, STRAY_REST_L, kl * kl * (3 - 2 * kl)))
    }
  }
  /**
   * (item 1346) the other drink, in the left hand (taken up near the first: STRAY_REACH): the hand out to it where it lies as they stoop to
   * it, the first held at their right side; up to their left side with it as they straighten, carried so to the first's fridge. Once the
   * first's in, brought up before the chest, the right hand come out of the fridge to it there and taking it over (strayPass), on to their
   * right side as the left goes back to hang at rest: in the right as the first was, for its own place. Their own frame, as strayPose's
   */
  const strayPose2 = (wi: number, w: { phase: string; t: number }, o: THREE.Object3D, sd: StrayDrink, oQ: THREE.Quaternion) => {
    const S = STRAY_HELD2[wi], H = STRAY_HANDS[wi], carry = ownerServes ? STRAY_CARRY_OWNER : STRAY_CARRY, carryL = ownerServes ? STRAY_CARRY_OWNER_L : STRAY_CARRY_L
    const g = STRAY.drawn.get(sd), gHost = STRAY.hosts[sd.unit], out = FRIDGE_STOCK.out.includes(sd), holdY = shelfTall(sd.id) * STRAY_HOLD_AT
    if (w.phase === 'strayUp2' && !sd.held) {
      // (out to it where it lies: on its middle)
      if (g) { g.updateWorldMatrix(true, false); o.worldToLocal(g.localToWorld(S.at.set(0, holdY, 0))) }
      S.set = false
    } else if (sd.held && out && g && !S.set) {
      // (just taken hold of: as it lay, to lift it from)
      g.updateWorldMatrix(true, false)
      o.worldToLocal(g.localToWorld(S.from.set(0, holdY, 0)))
      S.qFrom.copy(oQ).invert().multiply(g.getWorldQuaternion(STRAY_GQ))
      S.at.copy(S.from); S.q.copy(S.qFrom); S.was.copy(S.from); S.qWas.copy(S.qFrom)
      S.set = true
    }
    let pass = false
    if (S.set && w.phase === 'strayUp2') {
      // (up to their left side as they straighten: up first, then in to them; turned upright on the way)
      const k = clamp01((w.t - STRAY_GRAB - 0.05) / (STRAY_UP_S - STRAY_GRAB - 0.2)), e = k * k * (3 - 2 * k), up = 1 - (1 - k) * (1 - k)
      S.at.set(S.from.x + (carryL.x - S.from.x) * e, S.from.y + (carryL.y - S.from.y) * up, S.from.z + (carryL.z - S.from.z) * e)
      S.q.slerpQuaternions(S.qFrom, STRAY_TURN, e)
      S.pass = false
    } else if (S.set && w.phase === 'strayPass') {
      // (the right hand from where it let go of the first in its place)
      const M = ownerServes ? STRAY_PASS_OWNER : STRAY_PASS
      if (!S.pass) { S.r0.copy(STRAY_HELD[wi].at); S.pass = true }
      pass = true
      if (w.t < STRAY_PASS_OVER) {
        // (up before the chest in the left, the right out to it there, on it over the left)
        const e = kitEase(w.t / STRAY_PASS_IN)
        S.at.lerpVectors(carryL, M, e)
        STRAY_PR.copy(S.r0).lerp(STRAY_P3.copy(M).add(STRAY_PASS_R), e)
        STRAY_PL.copy(S.at).addScaledVector(STRAY_PASS_L, e)
      } else {
        // (taken over: on to their right side in the right, the left let go of it and back to hang at rest)
        const e = kitEase((w.t - STRAY_PASS_OVER) / (STRAY_PASS_S - STRAY_PASS_OVER))
        S.at.lerpVectors(M, carry, e)
        STRAY_PR.copy(S.at).addScaledVector(STRAY_PASS_R, 1 - e)
        STRAY_PL.copy(M).add(STRAY_PASS_L).lerp(STRAY_REST_L, e)
      }
      S.q.copy(STRAY_TURN)
    } else if (S.set) { S.at.copy(carryL); S.q.copy(STRAY_TURN); S.pass = false }
    if (S.set && sd.held && out && g && gHost) {
      gHost.updateWorldMatrix(true, false)
      const at = STRAY_LAG.on ? S.was : S.at, q = STRAY_LAG.on ? S.qWas : S.q
      g.quaternion.copy(gHost.getWorldQuaternion(STRAY_HQ).invert().multiply(STRAY_WQ.copy(oQ).multiply(q)))
      g.position.copy(gHost.worldToLocal(o.localToWorld(STRAY_P.copy(at)))).sub(STRAY_P2.set(0, holdY, 0).applyQuaternion(g.quaternion))
    }
    S.was.copy(S.at); S.qWas.copy(S.q)
    if (pass) { o.localToWorld(H.right.copy(STRAY_PR)); o.localToWorld(H.left.copy(STRAY_PL)) }
    else o.localToWorld(H.left.copy(S.at))
  }
  /**
   * (item 1300) what one of the shop's own takes out of the fridges for themselves (game/service/selfDrink's sipChoice: what they like, of what
   * there is within their reach) and the place they take it from (fridge, shelf, place): of the places of its kind that have any, the one
   * nearest its fridge's middle (they stand before it between its doors swung open, as to put a drink back); null: nothing there for them.
   * Within reach: its front one's middle, where the hand takes hold of it, no higher over the floor they stand on than a hand goes (OWN_REACH:
   * the top two shelves are over it, the cans of beer and the highballs on the alcohol's top one)
   */
  const sipPlace = (who: SipWho, look: SipLook | null, late: boolean): { id: DrinkId; to: [number, number, number] } | null => {
    const f = frame.current
    const reach = (n: number, r: number, k: number, id: DrinkId) => {
      const host = STRAY.hosts[n]
      if (!host || !f) return false
      host.updateWorldMatrix(true, false)
      f.updateWorldMatrix(true, false)
      // (the world's heights: its front one's middle over the floor before its fridge (the fridge's own floor, its frame's 0))
      const x = shelfLayout(n, r).xs[k] ?? 0, y = FRIDGE_UNITS[n].shelves[r]?.y ?? 0
      const held = host.localToWorld(OWN_V.set(x, y + riseAt(0.16) + shelfTall(id) * STRAY_HOLD_AT, 0.16)).y
      return held - host.localToWorld(OWN_V2.set(x, 0, STRAY_PUT_Z)).y <= OWN_REACH
    }
    const placeOf = (id: string): [number, number, number] | null => {
      let best: [number, number, number] | null = null, bx = Infinity
      for (let n = 0; n < FRIDGE_STOCK.units.length; n++) {
        if (!STRAY.hosts[n]) continue
        const rows = FRIDGE_STOCK.units[n]
        for (let r = 0; r < rows.length; r++) {
          const xs = shelfLayout(n, r).xs
          for (let k = 0; k < rows[r].length; k++) {
            if (rows[r][k] !== id || (FRIDGE_STOCK.counts[n]?.[r]?.[k] ?? 0) <= 0 || !reach(n, r, k, id as DrinkId)) continue
            const x = Math.abs(xs[k] ?? 9)
            if (x < bx) { bx = x; best = [n, r, k] }
          }
        }
      }
      return best
    }
    const id = sipChoice(who, look, late, (d) => placeOf(d) !== null)
    const to = id ? placeOf(id) : null
    return id && to ? { id: id as DrinkId, to } : null
  }
  /** (item 1300) whether a point (the bar's frame) is over the kitchen's floor, as onDais has it for where one stands */
  const inKitchenAt = (p: THREE.Vector3) => {
    const c0 = counters[0], dx = p.x - c0.at.x, dz = p.z - c0.at.z
    const a = dx * c0.along.x + dz * c0.along.z, l = dx * c0.lay.x + dz * c0.lay.z
    return a > kitchen.along[0] && a < kitchen.along[1] && l > kitchen.lay[0] && l < kitchen.lay[1]
  }
  /** (item 1457) how far under the kitchen's dais's top what one of the staff holds is (held as up on the dais, 0; a step lower off it): as high as they stand
   * by it (guestbar/doorStand: up onto it and down off it as their round bottom has them), no lower than the floor (not down into the genkan) nor over it */
  const daisHas = (o: THREE.Object3D | null | undefined) => {
    if (KITCHEN_DROP >= 0) return 0
    const rise = -KITCHEN_DROP / scale, y = o ? standOf(o)?.y ?? 0 : 0
    return Math.min(rise, Math.max(0, y)) - rise
  }
  /**
   * (item 1300) the bins by the sink for a drink's empty (the bar's frame): where they stand to them, as the stock keeper does (a step along
   * from between the two away from the sink's cabinet: stocker's BIN_SHIFT, between them his body went into it) and a step out before that,
   * come in to it straight (BIN_APPROACH); its bin's mouth, the empty held over it (its middle `hold` over its foot, the bar's units, clear of
   * the rim) and how deep in it the empty comes to lie (from its floor to under its mouth, by how full it is); null: the bins not found
   */
  const binSpot = (kind: BinKind, hold: number) => {
    const f = frame.current, front = markOf('SinkBinFront'), mR = markOf('SinkBinTop'), mC = markOf('SinkBinRecTop'), fl = markOf('SinkBinFloor')
    if (!f || !front || !mR || !mC) return null
    f.updateWorldMatrix(true, false)
    const at = (q: THREE.Object3D) => f.worldToLocal(q.getWorldPosition(new THREE.Vector3()))
    const fr = at(front), r = at(mR), c = at(mC)
    const m0 = mR.getWorldScale(OWN_V).x / Math.max(1e-6, f.getWorldScale(OWN_V2).x)
    const towardCab = r.clone().sub(c).setY(0).normalize()
    const stand = fr.clone().setY(0).addScaledVector(towardCab, -OWN_BIN_SHIFT * m0)
    const out = fr.clone().sub(OWN_V.copy(r).add(c).multiplyScalar(0.5)).setY(0).normalize()
    const before = stand.clone().addScaledVector(out, OWN_BIN_APPROACH)
    const mouth = kind === 'recycle' ? c : r
    const floor = fl ? at(fl).y : mouth.y - 0.4
    const land = floor + (mouth.y - floor) * (0.15 + 0.6 * clamp01(SINK_BIN.b[kind]))
    return { stand, before, mouth, over: mouth.clone().setY(mouth.y + OWN_CLEAR + hold), land }
  }
  /** (item 1381) where a server with a tray of cleared plates stands to the bins by the sink (guestbar/binToss), the bar's frame: out from the
   * bins' fronts and along them from the rubbish bin's middle, turned from facing them square toward the recycling; the step out before it
   * they wait at and come in from. Null: the bins not found */
  const tossSpot = () => {
    const f = frame.current, front = markOf('SinkBinFront'), mR = markOf('SinkBinTop'), mC = markOf('SinkBinRecTop')
    if (!f || !front || !mR || !mC) return null
    f.updateWorldMatrix(true, false)
    const at = (q: THREE.Object3D) => f.worldToLocal(q.getWorldPosition(new THREE.Vector3())).setY(0)
    const fr = at(front), r = at(mR), c = at(mC)
    const along = c.clone().sub(r)
    if (along.lengthSq() < 1e-8) return null
    along.normalize()
    const out = new THREE.Vector3(-along.z, 0, along.x)
    if (out.dot(fr.clone().sub(r)) < 0) out.negate()
    const m0 = mR.getWorldScale(OWN_V).x / Math.max(1e-6, f.getWorldScale(OWN_V2).x)
    const c0 = Math.cos(TOSS_TURN), s0 = Math.sin(TOSS_TURN)
    const fx = -out.x * c0 + along.x * s0, fz = -out.z * c0 + along.z * s0
    const stand = r.clone().addScaledVector(out, TOSS_BIN_HALF * m0 + TOSS_OUT * STAFF_SCALE).addScaledVector(along, TOSS_ALONG * STAFF_SCALE)
    // (the hand on the bins' side works, the other holds the tray: their +x (StaffFigure's handR side, (cos yaw, -sin yaw) for yaw =
    // atan2(fx, fz)) toward the bins or not (the bins are -out from them) (first try, the tray always in the left: this sink has the bins on
    // their left as they stand, the working hand crossed over the tray's to them and the figure swapped the two over at every stroke,
    // tests/e2e/_toss1381.mjs; turned the other way round to have them on the right, the tray went into the sink's cabinet))
    const hand: 1 | -1 = -out.x * fz + out.z * fx < 0 ? -1 : 1
    return { stand, yaw: Math.atan2(fx, fz), hand, before: stand.clone().addScaledVector(out, TOSS_WAIT_OUT * STAFF_SCALE) }
  }
  /**
   * (item 1300) a drink of their own this frame, and their hands: the right out to its place in its fridge (up before it, in to the front
   * one), taken hold of and drawn out over its shelf's front edge, to before their chest turned upright to them; held there as they step back
   * off the doors' swing; the left to its top to open it; up to the lips, tipped up there (each mouthful further, past level the last:
   * sipBeat, sipTip) and down again; at their side to the bins; out over its bin's mouth and let go of, falling in. In their own frame (`o`'s,
   * as it's drawn this frame) as strayPose's; the drink put where the hand's asked to be this frame
   */
  const sipPose = (wi: number, w: { phase: string; t: number; sip?: StrayDrink; sipTo?: [number, number, number]; sipN?: number; sipOwner?: boolean
    sipOver?: THREE.Vector3; sipDrop?: { from: THREE.Vector3; to: THREE.Vector3; q: THREE.Quaternion; axis: THREE.Vector3; t: number } }, o: THREE.Object3D) => {
    const to = w.sipTo, sd = w.sip, f = frame.current
    const host = sd ? STRAY.hosts[sd.unit] : to ? STRAY.hosts[to[0]] : undefined
    if (!host || !f || !to) return
    const S = OWN_HELD[wi], Hd = OWN_HANDS[wi], boss = !!w.sipOwner
    o.updateWorldMatrix(true, false)
    host.updateWorldMatrix(true, false)
    const oQ = o.getWorldQuaternion(OWN_Q)
    const id = sd ? sd.id : FRIDGE_STOCK.units[to[0]]?.[to[1]]?.[to[2]] ?? null
    const tall = id ? shelfTall(id) : 0.12, holdY = tall * STRAY_HOLD_AT
    // (its top over the hand on its middle, their own frame's units)
    const reach = (tall - holdY) * host.getWorldScale(OWN_V).x / Math.max(1e-6, o.getWorldScale(OWN_V2).x)
    const chest = boss ? OWN_CHEST_BOSS : OWN_CHEST, side = boss ? STRAY_CARRY_OWNER : STRAY_CARRY
    let left = false
    S.q.copy(STRAY_TURN)
    if (w.phase === 'sipTake') {
      const [n, r, k] = to, x = shelfLayout(n, r).xs[k] ?? 0, y = FRIDGE_UNITS[n].shelves[r]?.y ?? 0
      // (as its shelf stands its drinks, in their own frame)
      OWN_SQ.copy(oQ).invert().multiply(host.getWorldQuaternion(OWN_HQ)).multiply(STRAY_TILT_Q)
      if (!sd) {
        // (up before its place as its door swings open, then in to the front one)
        if (w.t < OWN_FRONT) S.at.lerpVectors(OWN_REST_R, shelfPoint(o, host, x, y, STRAY_FRONT_Z, STRAY_OVER, holdY, OWN_A), kitEase((w.t - 0.15) / (OWN_FRONT - 0.15)))
        else {
          shelfPoint(o, host, x, y, STRAY_FRONT_Z, STRAY_OVER, holdY, OWN_A)
          S.at.lerpVectors(OWN_A, shelfPoint(o, host, x, y, 0.16, 0, holdY, OWN_B), kitEase((w.t - OWN_FRONT) / (OWN_GRAB - OWN_FRONT)))
        }
        S.q.copy(OWN_SQ)
      } else if (w.t < OWN_OUT) {
        // (taken hold of: drawn out over its shelf's front edge)
        shelfPoint(o, host, x, y, 0.16, 0, holdY, OWN_A)
        S.at.lerpVectors(OWN_A, shelfPoint(o, host, x, y, STRAY_FRONT_Z, STRAY_OVER, holdY, OWN_B), kitEase((w.t - OWN_GRAB) / (OWN_OUT - OWN_GRAB)))
        S.q.copy(OWN_SQ)
      } else {
        // (to before their chest, turned upright to them on the way)
        const e = kitEase((w.t - OWN_OUT) / (OWN_TAKEN - OWN_OUT))
        S.at.lerpVectors(shelfPoint(o, host, x, y, STRAY_FRONT_Z, STRAY_OVER, holdY, OWN_A), chest, e)
        S.q.slerpQuaternions(OWN_SQ, STRAY_TURN, e)
      }
    } else if (w.phase === 'sipStep' || w.phase === 'sipOpen') {
      S.at.copy(chest)
      if (w.phase === 'sipOpen') {
        // (the left hand to its top, the cap turned or the tab pulled there, and back to their side)
        const e = Math.min(kitEase(w.t / OWN_LEFT_IN), 1 - kitEase((w.t - OWN_CRACK - 0.05) / (OWN_LEFT_OUT - OWN_CRACK - 0.05)))
        OWN_A.copy(chest).setY(chest.y + reach + OWN_ON_TOP)
        if (w.t > OWN_LEFT_IN && w.t < OWN_CRACK + 0.05) OWN_A.x += Math.sin((w.t - OWN_LEFT_IN) * 28) * 0.008
        S.left.lerpVectors(OWN_REST_L, OWN_A, e)
        left = e > 0.001
      }
    } else if (w.phase === 'sipDrink') {
      const b = sipBeat(w.t, w.sipN ?? 2, OWN_BEAT)
      if (!b || b.beat === 'rest') S.at.copy(chest)
      else {
        // (up to the lips tipped a little, tipped on up there as it's drunk, down again upright: its top on the lips (`near` 1))
        const th = sipTip(b.i, w.sipN ?? 2)
        let tilt = 0, near = 0
        if (b.beat === 'up') { const e = kitEase(b.k); tilt = OWN_TIP0 * e; near = e }
        else if (b.beat === 'hold') { tilt = OWN_TIP0 + (th - OWN_TIP0) * kitEase(b.k / 0.35); near = 1 }
        else { const e = kitEase(b.k); tilt = th * (1 - e); near = 1 - e }
        OWN_A.copy(boss ? OWN_MOUTH_BOSS : OWN_MOUTH).addScaledVector(OWN_AXIS.set(0, Math.cos(tilt), -Math.sin(tilt)), -reach)
        S.at.lerpVectors(chest, OWN_A, near)
        S.q.setFromAxisAngle(OWN_X, -tilt).multiply(STRAY_TURN)
      }
    } else if (w.phase === 'sipBinGo') {
      // (item 1380: the owner's two hands drawn in before his belly to the bins (OWN_BIN_R, OWN_BIN_L), the crew's empty at their side)
      const e = kitEase(w.t / 0.45)
      S.at.lerpVectors(chest, boss ? OWN_BIN_R : side, e)
      if (boss) { S.left.lerpVectors(OWN_REST_L, OWN_BIN_L, e); left = true }
    } else if (w.phase === 'sipBin' && w.sipOver) {
      // (out over its bin's mouth; let go of, the hand a moment there and back to their side; the owner's other hand drawn in all the while he
      // stands there, the sink beside the bins (his walk away draws it out again as what's by his way lets it))
      const carry = boss ? OWN_BIN_R : side
      o.worldToLocal(f.localToWorld(OWN_A.copy(w.sipOver)))
      if (!w.sipDrop) {
        const e = kitEase((w.t - 0.05) / (OWN_OVER - 0.05))
        S.at.lerpVectors(carry, OWN_A, e)
        // (item 1380: the owner's from before his belly, lifted over its rim on the way (straight there, it went 3.2 cm into the rim))
        if (boss) S.at.y += Math.sin(Math.PI * e) * OWN_BIN_ARC
      }
      else S.at.lerpVectors(OWN_A, OWN_REST_R, kitEase((w.t - OWN_DROP - 0.15) / (OWN_BIN_S - OWN_DROP - 0.3)))
      if (boss) { S.left.copy(OWN_BIN_L); left = true }
    }
    const g = sd ? STRAY.drawn.get(sd) : undefined
    if (sd && g && sd.held) {
      if (w.sipDrop) {
        // (falling into the bin from where it was let go, turning over as it goes)
        const D = w.sipDrop, u = clamp01((w.t - D.t) / OWN_FALL), fall = u * u
        f.localToWorld(OWN_P.lerpVectors(D.from, D.to, fall))
        OWN_WQ.setFromAxisAngle(D.axis, OWN_TUMBLE * fall).multiply(D.q)
        g.quaternion.copy(host.getWorldQuaternion(OWN_HQ).invert().multiply(OWN_WQ))
        g.position.copy(host.worldToLocal(OWN_P)).sub(OWN_P2.set(0, holdY, 0).applyQuaternion(g.quaternion))
      } else if (w.phase !== 'sipTake' || w.t >= OWN_GRAB) {
        g.quaternion.copy(host.getWorldQuaternion(OWN_HQ).invert().multiply(OWN_WQ.copy(oQ).multiply(S.q)))
        g.position.copy(host.worldToLocal(o.localToWorld(OWN_P.copy(S.at)))).sub(OWN_P2.set(0, holdY, 0).applyQuaternion(g.quaternion))
      }
    }
    o.localToWorld(Hd.right.copy(S.at))
    o.localToWorld(Hd.left.copy(left ? S.left : OWN_REST_L))
  }
  /**
   * (item 1304, the owner's 「角落會放一些掃地用具，給需要的人使用」) the floor's staff's way between the side counter's aisle and the sweeping
   * things in the stock room's far corner (dining/sweepKit), as far as it doesn't hang on where the kit stands: on the aisle a little along
   * from before the doorway toward the aisles' corner (`aisle`: come to along the aisle, slantwise in from there and out to it, clear of the
   * stock keeper's own way out to his spot on the aisle the doorway's other side), before the doorway (`out`) and in it (`mid`) as his way
   * through is, and in through it toward the far end on the lane's middle (`inside`: its 0.48 between the wall and the crates at their
   * nearest); which way's in (for the noren)
   */
  const storeLane = useMemo(() => {
    const s1 = seats.find((st) => st.counter === 1)
    if (!store || !s1 || counters.length < 2) return null
    const c1 = counters[1], y = s1.aisle.y
    const lay = s1.aisle.clone().sub(c1.at).dot(c1.lay) / c1.lay.lengthSq()
    const aisle = c1.at.clone().addScaledVector(c1.along, store.mid + LANE_ASIDE).addScaledVector(c1.lay, lay).setY(y)
    const out = store.at(store.mid, -0.42).setY(y), mid = store.at(store.mid, 0.1).setY(y), inside = store.at(store.mid + 0.32, LANE_MID).setY(y)
    return { aisle, out, mid, inside, in: inside.clone().sub(out).setY(0).normalize() }
  }, [store, seats, counters])
  /** (item 1299) where a drink off the floor with no room for it in a fridge is put away in the stock room: on the lane's middle a step on
   * toward the stock along its back wall (`stand`; the beer crates and the cartons 0.39 on from the lane's middle there, the bottles standing
   * in the crates up to 0.4 high), facing it (`face`); none without the stock room */
  const stowAt = useMemo(() => {
    const sl = storeLane
    if (!sl) return null
    const dir = sl.mid.clone().sub(sl.out).setY(0).normalize(), stand = sl.inside.clone().addScaledVector(dir, STRAY_STOW_IN)
    return { stand, dir, face: stand.clone().add(dir) }
  }, [storeLane])
  /** (item 1299) the crate (or carton) before them at the stow spot, as it stands now (STOW_FIT: they're moved in the editor): its front wall's
   * top, how far before them, and what's in it under a point just in over it (its floor, or what stands in it; a closed carton's top). Looked
   * at once a stow, at the crates' meshes alone; nothing there, left as it was */
  const stowFit = () => {
    const f = frame.current, at = stowAt
    if (!f || !at) return
    let root: THREE.Object3D | null = null
    scene.traverse((q) => { if (!root && q.userData?.editId === 'crates') root = q })
    if (!root) return
    const meshes: THREE.Object3D[] = []
    ;(root as THREE.Object3D).traverseVisible((q) => { if ((q as THREE.Mesh).isMesh) meshes.push(q) })
    f.updateWorldMatrix(true, false)
    const s = f.getWorldScale(STRAY_V).x, from = new THREE.Vector3(), dw = f.localToWorld(at.stand.clone().add(at.dir)).sub(f.localToWorld(at.stand.clone())).normalize()
    let rim = -1, front = 0
    for (let h = 0.3; h <= 0.8; h += 0.02) {
      STOW_RAY.set(f.localToWorld(from.copy(at.stand).setY(at.stand.y + h)), dw)
      STOW_RAY.far = 0.6 * s
      const hit = STOW_RAY.intersectObjects(meshes, false)[0]
      if (hit) { rim = h + 0.01; front = hit.distance / s }
    }
    if (rim < 0) return
    STOW_RAY.set(f.localToWorld(from.copy(at.stand).addScaledVector(at.dir, front + STRAY_STOW_INTO).setY(at.stand.y + rim + 0.3)), STOW_DOWN)
    STOW_RAY.far = 1.2 * s
    const hit = STOW_RAY.intersectObjects(meshes, false)[0]
    const floor = hit ? rim + 0.3 - hit.distance / s : rim
    STOW_FIT.rim = rim; STOW_FIT.front = front; STOW_FIT.floor = Math.min(floor, rim); STOW_FIT.open = floor < rim - 0.04
  }
  /** (item 1304) the lane's way from the aisle to where they stand to something at its far end (where it stands now: it may be moved in edit
   * mode), on along the lane's middle to a step short of it; that spot, and a point straight before them there. None without the stock room,
   * the thing not drawn yet, or moved out of the lane */
  const laneTo = (to: { ready: boolean; stand: THREE.Vector3; ahead: THREE.Vector3 }) => {
    const f = frame.current, sl = storeLane
    if (!f || !sl || !store || !to.ready) return null
    const c1 = counters[1]
    const spot = f.worldToLocal(new THREE.Vector3().copy(to.stand)).setY(sl.out.y)
    const d = spot.clone().sub(c1.at), along = d.dot(c1.along) / c1.along.lengthSq(), behind = farOf(c1) - d.dot(c1.lay) / c1.lay.lengthSq()
    if (along < store.door[1] + 0.3 || along > store.room[1] || behind < 0.25 || behind > 0.8) return null
    const j = store.at(Math.max(store.mid + 0.32, along - 0.3), LANE_MID).setY(sl.out.y)
    const ahead = f.worldToLocal(new THREE.Vector3().copy(to.ahead)).setY(sl.out.y)
    return { lane: [sl.aisle.clone(), sl.out.clone(), sl.mid.clone(), sl.inside.clone(), j, spot], spot, ahead }
  }
  /** to the sweeping things; (item 1407) to the cloths' hooks on the end wall over them */
  const kitWay = () => laneTo(SWEEP_KIT), clothWay = () => laneTo(CLOTH_HOOKS)
  /** (item 1304) round the corner where the counters' aisles meet, between a counter's aisle and the side counter's (the stock room's) */
  const turnTo1 = (c: number) => (c === 1 ? [] : [aisleCorner(counters[c === 0 ? 1 : c])])
  /** (item 1304) from a server's place out through their gate and along the aisle to the lane's start, round the corner for it */
  const homeToLane = (wi: number) => {
    const h = homeOf(wi)
    return [...(h.way.length < 2 ? [h.at.clone()] : h.way.map((v) => v.clone())), ...turnTo1(h.counter), storeLane!.aisle.clone()]
  }
  /** (item 1304) whether a trip to the sweeping things may set off: no other of the floor's staff on the lane (one at a time: it's one body
   * wide). The stock keeper needn't be at his place: once it's theirs he takes no new chore on, done with the one he's at he's back at his
   * place and steps aside, and they stand before the doorway till he has (kitWait). (Set off only once he was at his place with nothing on,
   * in a busy shop he hardly ever was: broken glass lay 99 s and more with no one going for the broom) */
  const kitLaneFree = (wi: number) => !waiters.current.some((x, i) => i !== wi && x.inLane)
  /** (item 1304) a set on the stand free to set off for (its index); -1 none, or not now */
  const kitFree = (wi: number) => (kitLaneFree(wi) ? SWEEP_KIT.by.findIndex((b, k) => b === null && !SWEEP_KIT.out[k]) : -1)
  /** (item 1304) the stock keeper stood out of the lane's way (or not about) */
  const kitClear = () => performance.now() - STORE_PASS.at > 400 || STORE_PASS.clear
  /** (item 1407, the owner's 「這裡放掛勾，掛幾條抹布，都從這拿，有需要洗滌再從流理台洗完再拿回來晾乾」) whether a floor server has a cloth of their own */
  const ragLeft = (wi: number) => clothOf(CLOTHS.list, wi, 'table') >= 0
  /** (item 1407) one theirs without their going for it: at their place with the doors open already (the time skipped over), the hooks moved out of the lane
   * in edit mode, or the lane someone else's too long */
  const giveCloth = (wi: number) => {
    const n = ragLeft(wi) ? -1 : clothAny(CLOTHS.list, 'table', minutesNow())
    if (n >= 0) CLOTHS.list[n].by = wi
  }
  /** (item 1407) whether the hooks are at hand from where they stand to the sweeping things (either may be moved in edit mode) */
  const hooksByKit = () => CLOTH_HOOKS.ready && CLOTH_HOOKS.stand.distanceTo(SWEEP_KIT.stand) < 0.3
  /** the sink (the washer and the basket with it) not another server's just now, or about to be */
  const sinkFree = (wi: number) => !waiters.current.some((x, i) => i !== wi && AT_SINK.has(x.phase))
  /** what a server's doing: across the kitchen to the chef for what he's plated, out to its seat with it, back; out to clear plates done with, to the sink with
   * them; at the sink washing them into the dryer; taking the dried ones out of it back to the racks */
  type WaiterPhase = 'idle' | 'fetch' | 'pickup' | 'go' | 'set' | 'back' | 'clearGo' | 'clearTake' | 'clearBack' | 'drop'
    | 'washGo' | 'wash' | 'unloadGo' | 'unloadTake' | 'unloadCarry' | 'unloadPut' | 'handGo' | 'handwash' | 'basketGo' | 'basketTake'
    | 'toBox' | 'boxTake' | 'toTill' | 'hand' | 'toStand' | 'standPut'
    // (item 722: the floor's server off to wait by the takeaway stand, nothing to do)
    | 'toWait'
    // (item 1117: the day's getting ready, the shop not open yet: to a seat, and its stretch of the bar wiped down; item 1237: the bar wiped
    // all along first, then a new paper laid at each place, `prepLay`; item 1406: wiped going sideways along it, `prepPass`, a place with its
    // paper still down by itself, `prepWipe`)
    | 'prepGo' | 'prepWipe' | 'prepPass' | 'prepLay'
    // (item 1407: their cloth for the bar: to the sink with it once it's worn, washed there and wrung out; to the aisle before the stock room's
    // doorway, waiting there for its lane, in along it to the hooks on the end wall, the one they've brought hung up and a dry one taken)
    | 'clothSinkGo' | 'clothWash' | 'clothGo' | 'clothWait' | 'clothIn' | 'clothHook'
    // (item 1210: the shop shut and empty, before they go home: to a seat, its paper taken up (item 1237: only that: the bar's wiped in the
    // getting ready))
    | 'closeGo' | 'closeTake'
    // (item 1349: the papers up, along the bar again with their tray for the places' pairs and the baskets' tissues; at the sink the tray tipped
    // (the tissues tossed into the rubbish bin, the pairs into the soaking pot), the pairs washed there by hand and carried to the cabinet
    // (unloadCarry))
    | 'chGo' | 'chTake' | 'chSinkGo' | 'chTip' | 'chWash'
    // (item 1392: in the getting ready, the papers all down: to the cabinets under the racks for the places' rests, pairs and soy dishes, put on
    // the tray there; along the bar with them, each place's set: the rest, the pair on it, the dish)
    | 'setGo' | 'setLoad' | 'setTo' | 'setPut'
    | 'skTrayGo' | 'skTake' | 'skSinkGo' | 'skWash' | 'skHolderGo' | 'skPut'
    | 'tillGo' | 'tillAt'
    // (item 1298: come up to it, a look at it before the broom's down: the owner cross a while, the staff a moment)
    | 'sweepGo' | 'sweepLook' | 'sweep' | 'wipeFloor'
    // (item 1238: the bar ready before the doors open: the floor swept along behind the stools, a place's stretch at a time)
    | 'tidyGo' | 'tidy'
    // (item 1304: the broom and the pan fetched from the stock room's far corner and taken back there: to the aisle before its doorway, waiting
    // there for the stock keeper to stand aside, in along its lane, a set taken up off the stand; swept, stood with it till the lane's free,
    // the pan emptied over the can, the set put back)
    // (item 1407: a floor cloth off its hook over them first, hung up again after)
    | 'kitGo' | 'kitWait' | 'kitIn' | 'kitCloth' | 'kitTake' | 'kitHold' | 'kitDump' | 'kitPut' | 'kitHang'
    // (items 1299, 1303: a drink lying on the floor before the fridges: to it, stooped to take it up, carried to its fridge, put back in its
    // place)
    | 'strayGo' | 'strayUp' | 'strayCarry' | 'strayPut' | 'strayStowGo' | 'strayStowWait' | 'strayStowIn' | 'strayStow'
    // (item 1346: another lying near the first (STRAY_REACH): on to it with the first in the right hand, stooped to take it up in the left;
    // the first put back, the other passed over to the right before the chest)
    | 'strayGo2' | 'strayUp2' | 'strayPass'
    // (item 1300: a drink of their own, the shop shut: to a fridge, taken out (its door open while they're at it), a step back from it,
    // opened, drunk standing there in a few mouthfuls, the empty to the bins by the sink and thrown in)
    | 'sipGo' | 'sipIn' | 'sipTake' | 'sipStep' | 'sipOpen' | 'sipDrink' | 'sipBinGo' | 'sipBin'
    | 'toSakePass' | 'sakePour' | 'sakeUp' | 'sakeGo' | 'sakeSet'
    | 'toBowlPass' | 'bowlUp' | 'toRiceFill' | 'bowlRice' | 'toSoupFill' | 'bowlSoup' | 'bowlGo' | 'bowlSet'
    | 'toBowlWith' | 'bowlWith'
    // (item 1381, the owner's 「記得丟垃圾或做資源回收時，要有該動作」: back from clearing with what's left on the plates or their empties,
    // to the bins by the sink first (guestbar/binToss): to the step out before them, waiting there for whoever's at them; in to them; the
    // rubbish lid lifted by hand, the plates scraped into it, the lid let down, the empties pushed in through the recycling's hole; then on
    // to the sink with the plates)
    | 'tossGo' | 'tossWait' | 'tossIn' | 'toss'
  const waiters = useRef<{ phase: WaiterPhase
    t: number; seat: number; keys: string[]; run: number | null
    /** (item 1133) how long they've stood short of where their way ends, someone else there (their pace's seconds) */
    queued?: number
    /** the way they're drawn facing, turned toward `yaw` a frame at a time (set at once, they spun round at each corner of their way, by as
     * much as 150° in a frame) */
    look?: number
    /** (serving) the plating place's slot they've come for */
    slot?: number
    /** (item 1133) taking their plate up off the plating place: how long into it (their pace's seconds), and where it lay */
    pick?: number; pickFrom?: THREE.Vector3
    /** (clearing) the dirty plates they've come for, on their tray once taken; (from the dryer) how many dried plates are on their tray */
    carry?: number[]; stack?: number
    /** (a takeaway) the order whose box they've gone for, and carry out to its customer waiting in the genkan */
    box?: number
    /** (glass broken on the floor, bar.ts's SPILLS) the one they've gone to sweep up; and the broom in their hand, there and back */
    spill?: number; broom?: boolean
    /** (item 1304) the set of the sweeping things they've taken out of the stock room or are on their way for (SWEEP_KIT's), what for, and
     * whether glass is swept up in its pan (emptied into the can before it's put back); whether they hold the stock room's lane (from setting
     * off for it till they're back out past the aisle before its doorway: one at a time), and how far along the way they're on that is */
    kit?: number; kitNext?: 'sweep' | 'tidy'; kitGlass?: boolean; inLane?: boolean; laneOut?: number
    /** (items 1299, 1303) a drink lying on the floor they've gone to take up and put back (FRIDGE_STOCK.out's), where it goes back (its
     * fridge, shelf and place); how many they've taken up on this round (a mutter over the first, and every third after); once it's in,
     * when (the page's clock: as it's pushed in, the place's drinks slide back a place, SLIDE_S) and whether it pushed the others back */
    stray?: StrayDrink; strayTo?: [number, number, number]; strayN?: number; strayPutAt?: number; strayPush?: boolean
    /** (item 1346, the owner's 「老闆跟員工都有一定的偵測範圍，根據這範圍來行事」) another lying within reach of the first (STRAY_REACH), theirs
     * too from the start: taken up in the left hand on the same round, passed to the right once the first's in */
    stray2?: StrayDrink
    /** (item 1346) the fridge whose door's been held open since the first went in (the other passed over and on to its own place in it): its
     * door not waited for to swing open again */
    strayOpen?: number
    /** (item 1300) a drink of their own: the place it's taken from (fridge, shelf, place), in hand once taken (FRIDGE_STOCK.out's, `sip`); how
     * many mouthfuls they'll have; whether it's the owner's (called off if that changes: the staff come in); its line said; the bin its empty
     * goes in, where it's held over its mouth (the bar's frame), let go of and falling (from, to, as it was turned, the axis it tips over
     * about, when), landed */
    sip?: StrayDrink; sipTo?: [number, number, number]; sipN?: number; sipOwner?: boolean; sipSaid?: boolean; sipBin?: BinKind; sipOver?: THREE.Vector3
    sipDrop?: { from: THREE.Vector3; to: THREE.Vector3; q: THREE.Quaternion; axis: THREE.Vector3; t: number }; sipLanded?: boolean
    /** their tray put down for an errand (TRAY_ERRANDS), till they're back at their place (item 249) */
    trayDown?: boolean
    /** (item 1210) whether the place being wiped in the getting ready had its paper down (taken up first); (item 1237) whether they're on
     * their way to a place to lay its new paper (else to wipe it) */
    prepTake?: boolean; prepLay?: boolean
    /** (item 1406) going along the bar wiping it (prepPass): which way along it, how fast they're going, how long since they began, how long
     * since they were done (-1 not yet), and the place they go on to from the one they're at (-1 none: they stop at it); (item 1407) stopped,
     * whether there's more to wipe elsewhere (the cloth kept in hand) */
    pass?: { dir: 1 | -1; v: number; t: number; done: number; next: number; more?: boolean }
    /** (item 1406) clearing: where their tray's put down on the bar beside the place, which way along it from its middle; the place it was by
     * before that, while it's still up over the bar from there; how far up over the bar's top it's lifted (0..1) */
    put?: { seat: number; side: 1 | -1; at: THREE.Vector3 }; putWas?: number; putUp?: number
    /** (item 1406) where the tray is from them then (the bar's units: to their +x, before them); none, held before them as it is */
    trayOff?: [number, number]
    /** (item 1420) and how far it's turned from the way they face as it's put down there: square to the counter (radians) */
    trayTurn?: number
    /** (item 1421) clearing a place, its soy dish: the place whose dish they move off its paper and back (-1: none to move, its parts of the
     * clearing gone by; -2, nor its paper changed, the crumpling's part gone by too; unset till they're at that part); and the place whose dish
     * is off it now, before them on the bar or in their hand */
    dishGo?: number; dishOff?: number
    /** (item 1420) a plate they're taking out: which way round it lies on their tray this trip (0 or a half turn), picked as it's taken up so
     * it's turned no more than a quarter turn onto the tray */
    plateFlip?: number
    /** (item 1406) on a way sideways along the bar, facing it; on one begun stood at the bar */
    side?: boolean; offBar?: boolean
    /** (item 1216) on a round along the bar taking the papers up as the shop shuts ('close') or laying new ones in the getting ready ('prep'),
     * from setting off from their place to being back at it: how many papers are on their left hand (taken up, or new ones still to lay), and
     * how long they've been on it (the cloth and the papers shown once their hands are out for them) */
    round?: 'close' | 'prep'; papers?: number; roundT?: number
    /** (item 1349) as the shop shuts, on their round for the pairs and the baskets: what there is at the place they're at (its pair on its
     * rest; the basket to empty, -1 none), how far that's got (CH_GOT's bits); how many pairs and tissues are on their tray, how many
     * tissues in their hand; and the washed pairs they're taking to the cabinet are from it */
    chX?: { pair: boolean; basket: number; rest?: boolean; dish?: boolean }; chGot?: number; chPairs?: number; chBalls?: number; chHand?: number
    chUnload?: boolean
    /** (item 1392) the places whose chopstick rest, soy dish and (on the getting ready's round with the settings) pair are on their tray, in the
     * order they went on it (the last on top): taken up off the places as the shop shuts (on to the sink with the pairs, and the cabinets), or
     * put on it at the cabinets to be set again once the papers are down, the first place to go to on last; that round's places in the order
     * they're gone to, and at one what's set there (barSet's steps) */
    trayRests?: number[]; trayDishes?: number[]; trayPairs?: number[]; setOrder?: number[]; setSteps?: SetStep[]
    /** (item 1392) where in the cabinet's front the settings are taken out of (the bar's frame), as the tray's loaded there, or put away in it */
    setFrom?: THREE.Vector3
    /** (item 1407) their cloth for the bar: drawn out of their waist into the right hand or tucked in there (barCloth's Rag), how far it's folded flat under
     * the palm, open in the water, wrung up; at the hooks, the one they hang up and the one they take (-1 none); whether it's just washed, on its way to
     * them; done for the day, how long they've waited to put it away (the sink or the lane someone else's) */
    rag?: Rag & { flat: number; soak: number; roll: number }; hang?: number; take?: number; washed?: boolean; ragWait?: number
    /** (item 675) how far their tray's lifted (the bar's units) over the sink's top as they come up to it with what they've cleared, and as
     * they go from it after; whether the way back they're on is from tipping that into the sink */
    lift?: number; fromSink?: boolean
    /** (item 1381) on their way to the bins by the sink with what they've cleared, and at them (guestbar/binToss) */
    toss?: TossJob
    /** (item 1381) how far their tray was lifted (the bar's units) as they turned from the bins for the sink: lifted on from there to the sink's
     * top along the way (BIN_LIFT_OUT) */
    liftFrom?: number
    /** (item 1386) the owner back at his own figure's place from the floor: how long he's been turning there to the way it faces (seconds) */
    homeTurn?: number
    /** (item 600) the washed bowls, renge and chopsticks on their tray, out of the washer back to the cabinets; and the place they're laying
     * a clean pair at once it's wiped (-1: none to lay), from when */
    ware?: Wares; lay?: number; layT?: number
    path: THREE.Vector3[]; len: number; pos: THREE.Vector3; yaw: number
    /** (item 722) where they stand waiting by the takeaway stand, with nothing to do (the floor's server: their place till there's
     * something, every way out from it begun back at their place inside their gate); how long they've stood at that place with nothing */
    waitAt?: THREE.Vector3; still?: number
    /** their walk home once the shop's shut, and in as it opens (commuteWalk); whether they're in yet */
    out?: Trip; in?: Trip; arrived?: boolean
    /** (item 1393) whose place it is (their id; '' nobody's): another come to it begins afresh */
    who?: string
    /** (item 1098) the bowls being filled are for the customer whose food's ready at the plating place (`slot`, claimed): over to it with
     * them after, and out with both on one tray */
    thenFood?: boolean
    /** (item 845) the second cook just handed back to his own figure at the board: this one shown a frame or two more, till that one's up
     * (Roasting's CrewWalk shows it in its own frame step, maybe the next: between them, neither was drawn) */
    handBack?: number }[]>([])
  const waiterObjs = useRef<(THREE.Group | null)[]>([])
  /** the takeaway boxes in servers' hands, one for each server */
  const waiterBoxes = useRef<(THREE.Group | null)[]>([])
  /** the takeaway stand (bar.ts's TAKEOUT_STAND): its top's mark, the bags drawn on it, the one in the cashier's hands as it's handed over */
  const standTop = useRef<THREE.Object3D | null>(null)
  const standBags = useRef<(THREE.Group | null)[]>([])
  const handBag = useRef<THREE.Group | null>(null)
  /** (item 1409) which place on it each bag has, and the one on its way to its customer: whose, from where and by whom, how far into it
   * (game/guests/bagGive; the till's frame) */
  const bagSlots = useRef(new Map<number, number>())
  const bagGo = useRef<{ id: number; me: Giver; from: BagFrom; clock: BagClock; said: boolean } | null>(null)
  /** (item 1409) someone on their last steps up to the till to pay, this frame: no bag turned for meanwhile (its customer comes up to the same place); (item
   * 1403) whose payment it'll be of those at the counter: they don't go to the phone meanwhile */
  const stepping = useRef<CounterSeat | null>(null)
  /** (item 1409) whose turn at the till the last was, one paying or one fetching their bag: turn about, those waiting for both */
  const tillTurn = useRef<'pay' | 'bag'>('pay')
  /**
   * takeaway customers and delivery riders (game/takeout, the owner's): in at the front door to the edge of the genkan, by the till, where
   * they wait in their shoes (no seat, no shoes off) for a server to bring their box out to them; and out again with it, fading through the door
   */
  type Visitor = { id: number; rider: boolean; order: (typeof TAKEOUT.orders)[number]; phase: 'in' | 'wait' | 'toTill' | 'atTill' | 'out'; t: number; fade: number; fadeT: number; pos: THREE.Vector3; yaw: number
    /** where they wait: two side by side in the genkan, not in one another; where they look meanwhile; and where they come up to the till for their
     * bag from the cashier (item 1409: before it where those paying stand, at the counter's open end) */
    wait: THREE.Vector3; side?: THREE.Vector3; till?: THREE.Vector3
    /** (item 1409) where their hand goes for it there (the world): up over the counter to it, then back with it to their side (`home`, the till's frame) */
    takeAt?: THREE.Vector3; home?: readonly Pt[]
    /** (item 1134) theirs the corner by the till's end (0), or next (1: out before the door till it's free); stepping to their place just
     * now; stood out before the door */
    slot: 0 | 1; moving?: boolean; outside?: boolean; via?: boolean
    /** (item 1403) let in out of turn, straight up to the till for theirs, packed while they waited out there (the corner kept by whoever's in it); and the
     * way they go by the corner to it and back (cutBy) */
    cut?: boolean; cutVia?: THREE.Vector3 | null
    /** (item 1134) their right hand out for the bag (0..1), their bow of thanks with it (0..1), and how long that takes (none if they go
     * without it); their own turn from the till as they wait, and when they'll stand another way */
    reach: number; bow: number; thankS: number; lean: number; leanAt: number
    /** (item 1134) their word as they come in said (1), and the cashier's answer (2) */
    hi: number
    /** (item 1462) how long they've let others through the sliding door first, stopped before it */
    doorWait?: number
    /** (item 1403) what they owe, paid at the till before they're given their bag */
    pay?: VisitorPay }
  /** (item 1403) a takeaway's payment as it's fetched, as one sat in's: whose, for how many dishes, by card or cash, onto a carrier or not, settled as they step up
   * (till/paying's stepUp: on paper or not, how long it lasts and at what pace), how far on it is (`u`, its own time; below 0 not begun) and what's been said over it */
  type VisitorPay = { id: number; items: number; card: boolean; carrier: boolean; paper: boolean; span: number; pace: number; u: number; said?: number; done: boolean }
  const visitors = useRef(new Map<number, Visitor>())
  /** (item 1403) their money in, once */
  const settle = (q: { id: number; items: number; card: boolean }) => {
    if (TILL_CASH.paid.has(q.id)) return
    const { bill } = billFor(q)
    payIn(q.id, bill, q.card, tenderOf(bill, q.id))
  }
  /** (item 1403) what one fetching a takeaway has to pay for it, not paid yet; nothing for a rider */
  const owes = (v: Visitor): VisitorPay | null => {
    const t = v.rider || TILL_CASH.paid.has(v.id) ? null : GUEST_BILLS.of(v.id)
    return t && paysAtTill(t) ? { id: v.id, items: t.parts, card: paysByCard(v.id), carrier: hasCarrier(v.id), paper: false, span: 1, pace: 1, u: -1, done: false } : null
  }
  /** (item 1403) a box packed that's to be taken out of the kitchen now: its customer's waiting for it; or, rung in or ordered through an app, with someone at the
   * counter to keep it for them on the stand till they come */
  const boxDue = (o: TakeoutOrder) => o.ready && !o.taken && !boxClaimed.current.has(o.id) && (visitors.current.get(o.id)?.phase === 'wait' || ((o.by === 'call' || o.by === 'app') && bagsIn()))
  const [visitorList, setVisitorList] = useState<{ id: number; rider: boolean; has: boolean }[]>([])
  const visitorObjs = useRef(new Map<number, THREE.Group>())
  /** (item 1134) a bag just handed over (the cashier's, or a server's at the step): whose, and how long since; the cashier's copy kept in their
   * hand till their own's drawn there */
  const handOff = useRef<{ id: number; t: number } | null>(null)
  /** (item 1133) those waiting their turn at the till, in the order they came to the line */
  const tillLine = useRef<number[]>([])
  /** (item 1495) in how long the till will be free, as those at it went on the frame before (the one paying's time left there; seconds); and the
   * genkan's step: who's on it and how long till they're off it, who's first in line for it and how long their turn will be, from where they stand:
   * for the first in line for the till, up in the room, to go down for their shoes in time */
  const tillFreeIn = useRef(0), stepFree = useRef({ by: -1, in: 0, front: -1, frontIn: 0 })
  /** (item 1134) a takeaway at the till, or just leaving it (the visitors' last frame) */
  const tillTaken = useRef(false)
  /** (item 1134) where a takeaway's bag will hang in their hand and how it'll be turned, in the bar's frame (a bag there in the frame's units):
   * from their figure's `held` group (FolkFigure's, in their right hand), its foot BAG_GRIP below the fist; none while they're not drawn */
  const heldPose = (v: { id: number }, p: THREE.Vector3, q: THREE.Quaternion) => {
    const held = visitorObjs.current.get(v.id)?.getObjectByName('held'), fb = frame.current
    if (!held || !fb) return false
    held.updateWorldMatrix(true, false)
    held.getWorldPosition(p)
    p.y -= BAG_GRIP * fb.getWorldScale(HP_S).y
    fb.worldToLocal(p)
    heldBagTurn(held, q).premultiply(fb.getWorldQuaternion(HP_Q).invert())
    return true
  }
  /** (item 1134) whether their own bag's drawn in their hand yet */
  const bagShown = (v: { id: number }) => { const held = visitorObjs.current.get(v.id)?.getObjectByName('held'); return !!held?.visible && !!held.getObjectByName('held-bag') }
  /** those waiting on the genkan's bench for a stool (bar.ts's BENCH): in from the door to their place on it, sat there, and when called (`up`)
   * handed over to the way in to their stool from where they sat (`benchFrom`); given up, out of the door again */
  type Sitter = { id: number; phase: 'in' | 'sit' | 'out'; t: number; fade: number; fadeT: number; pos: THREE.Vector3; yaw: number; spot: number; handed?: boolean
    /** their place on the bench and the way it faces, as last found from its marks: kept while the marks aren't there for a frame */
    at?: THREE.Vector3; face?: THREE.Vector3
    /** sent away (the shop shutting) before they'd sat: where they were on their way in, the way out from there */
    outFrom?: THREE.Vector3; outVia?: boolean
    /** at the genkan's step (item 203): how far through stepping out of (or into) their shoes, 0..1, -1 not at it; and their pair left on the
     * stone, where and which way */
    bow?: number; shoes?: { at: THREE.Vector3; yaw: number }
    /** (item 1463) bent forward from their feet the way they face, there (radians: their figure's stoop) */
    stoop?: number
    /** how far along their way in, and their way out, the genkan's step is (found once each, not every frame); and how long they stop at it
     * going out, fixed as they set off (item 411: worked out each frame from whether their shoes were still on the stone, it went to nothing
     * halfway into the stop as they stepped into them, and they were put where the walk would have been without it: 0.75 to 1.7 on in a frame) */
    stepIn?: number; stepOut?: number; outHold?: number
    /** where their pair's to stand on the stone (their place's in the row), found as they come in: they stop on it both ways, out of their
     * shoes there coming in and back into them going (item 412: they stopped at the step's edge and the pair came and went in the row 0.16 to
     * 0.41 from them, a stride off, never stood in); going out, the place they stop at (null: no pair down there, not stopping) */
    shoeAt?: THREE.Vector3; outShoe?: THREE.Vector3 | null }
  const sitters = useRef(new Map<number, Sitter>())
  /** where the bench's sitters leave their shoes on the genkan's stone (item 203): found from the first one's way up the step, kept */
  const shoeRow = useRef<{ at: THREE.Vector3; toes: THREE.Vector3; across: THREE.Vector3 } | null>(null)
  /** the k-th place's pair's place in the row (shoeRow), the row found the first time from `walk`, a way in from the door: SHOES_BACK back
   * toward the door from where it steps up out of the genkan, toes that way, its pairs off to the side away from the shoe cupboard (kept
   * only once the cupboard's there to keep away from); null with no step on the way to find it from */
  const shoeSpotOf = (k: number, walk: THREE.Vector3[]) => {
    let r = shoeRow.current
    if (!r) {
      const at0 = stepAt(walk)
      if (!(at0 > 0)) return null
      const back = alongPath(walk, Math.max(0, at0 - SHOES_BACK)), toes = back.dir.clone().negate().setY(0).normalize()
      const across = new THREE.Vector3(-toes.z, 0, toes.x), fr = frame.current
      const cab = fr && SHOE_CELLS.ready ? fr.worldToLocal(SHOE_CELLS.at.clone()) : null
      if (cab && across.dot(cab.setY(0).sub(back.p.clone().setY(0))) > 0) across.negate()
      r = { at: back.p.clone().setY(0), toes, across }
      if (cab) shoeRow.current = r
    }
    // (a neat row of them, not each pair where the last was (three at one spot, one in another): two side by side along the step's edge, two
    // more behind them toward the door, the fifth and sixth squeezed between; all on the stone and away from the shoe cupboard (its front a
    // step from where they cross: tests/e2e/_shoerow203.mjs))
    // (item 1356: two side by side and three deep toward the door, not two by two with the fifth and sixth squeezed between: those paying
    // now stand nearer the step (bar's PAY_BACK), and the sixth's place squeezed in was 0.13 from where they stand (stood out of their shoes
    // there, they were in the one paying); the nearest now the fourth's, 0.23 (0.26 from where they stood before), and on their way to the
    // bench in a rush at x2 none came nearer the one paying than 0.21 (0.20 before, tests/e2e/_bench1356.mjs). A pair is 16 cm across at its
    // toes and 17 long (public/models/shoes.glb's widest): squeezed between, the fifth and sixth went 8 cm into the pairs about them, and side
    // by side 0.14 apart (tried) 2 cm; 0.17 across and 0.18 deep, a centimetre clear)
    // (item 1431: all of them further back from the step, and laid out about those paying again for it: game/world/doorGround's SHOE_ROW)
    const [across, toes] = SHOE_ROW[k % SHOE_ROW.length]
    return r.at.clone().addScaledVector(r.across, across).addScaledVector(r.toes, toes)
  }
  /** those called off the bench whose shoes have been put in their place's cubby (item 203), for their seated self to take out going */
  const benchShoesIn = useRef(new Set<number>())
  const [sitterList, setSitterList] = useState<{ id: number; sat: boolean }[]>([])
  const sitterObjs = useRef(new Map<number, THREE.Group>())
  const benchFrom = useRef(new Map<number, THREE.Vector3>())
  /** the orders whose boxes a server's on the way with */
  const boxClaimed = useRef(new Set<number>())
  /** (item 1329) the broken glass called out already, by its key: the moment it's down, the floor's nearest to it calls out (or the owner, the
   * floor his) */
  const spillCalled = useRef(new Set<number>())
  /** the kitchen's plater on their way to the racks for plates, and back with them to the plating place ('idle': at their place in the kitchen,
   * drawn there by Roasting) */
  // (and the kitchen's rice (game/rice): to the open sack of rice to scoop a pot's worth ('toSack', 'scoopRaw'), to the sink to wash it, to the
  // electric cooker to set it on ('toSink', 'wash', 'toKama', 'load'); cooked, it keeps the rice warm and the rice balls' rice is taken from it)
  const platerRun = useRef<{ phase: 'idle' | 'toRack' | 'take' | 'toPass' | 'put' | 'home' | 'settle' | 'toSack' | 'scoopRaw' | 'toSink' | 'wash' | 'toKama' | 'load'
    | 'toRackLow' | 'takeLow' | 'toLow' | 'putLow'
    | 'toSkTray' | 'takeSk' | 'toSkSink' | 'washSk' | 'toHolder' | 'putSk'
    | 'toTillBack' | 'atTill'
    | 'toCrate' | 'takeCoal' | 'toBucket' | 'scoopWater' | 'toHearth' | 'feedCoal' | 'sprinkle' | 'toSoup' | 'stir' | 'rake'
    | 'turnCrate' | 'turnBack' | 'toCoalSack' | 'liftSack' | 'toFill' | 'fillCrate' | 'toSake' | 'pourSake' | 'toShape' | 'shape'
    | 'toRiceBowl' | 'riceBowl' | 'toSoupBowl' | 'soupBowl' | 'toBowlPass' | 'bowlPut' | 'toGrate' | 'grate'
    | 'toStation' | 'cookStation' | 'toDishPass' | 'dishPut' | 'toPrep' | 'prepCut'
    t: number; path: THREE.Vector3[]; len: number
    pos: THREE.Vector3; yaw: number; n: number
    /** what they've gone for for the fire: the charcoal or the water (what's in their hands to the hearth, whatever the grill asks meanwhile) */
    fire?: 'coal' | 'water' | 'tidy'
    /** at the soup's pot to make it (the pot empty), not just to stir it */
    making?: boolean
    /** where the plating place's plates are taken from this time: the low rack by the table, or the dish racks (game/plates' plateSource) */
    src?: 'low' | 'rack'
    /** the way they're to face; `yaw` (the way they face, and what's in their hands with them) turned to it a frame at a time (item 242) */
    yawTo?: number
    /** (Optimization's 11-30 profile: the soup pot's places worked out afresh every frame of a stir, the cooker's, the pot's and the place beside
     * them each a few world matrices and new vectors) the pot's places as they were when the stir began, for its frames */
    stirAt?: FillAt
    /** (item 1133, its third batch) how long they've waited short of where their way ends for a server stood there (their pace's seconds) */
    queued?: number }>({ phase: 'idle', t: 0, path: [], len: 0, pos: new THREE.Vector3(), yaw: 0, n: 0 })
  /** (item 1393) who plates: another come to it (a third cook hired with the second at it) once what's under way is done and put down, not in the
   * middle of it, the run going on as theirs from where the other stood */
  const platerKept = useRef(platerNow)
  if (!platerNow || platerNow.id === platerKept.current?.id || platerRun.current.phase === 'idle') platerKept.current = platerNow
  const plater = platerKept.current
  /**
   * A customer's tokkuri of sake (item 177, the owner's, 2026-11-15: "that sake stand: the way it goes looks odd, and not professional"): taken
   * off SAKE.want by the plater (the third cook; with no plater, a server), poured by hand at the sake station on the serving counter
   * (SakeStation: the open bottle kept there in reach), set down there with its cup; a server comes for it, lifts it onto their tray, carries
   * it out and sets it down at the customer's place, and only then is it theirs (SAKE.ready, SAKE_SEATS). One at a time: the station has the
   * one bottle and the one place to pour at.
   */
  const sakeJob = useRef<{ guest: number; seat: number
    /** who pours it: the plater, or a server (their index) */
    pourer: 'plater' | number
    /** how far into the pour (s of the shop's clock): -1 not begun, POUR_TOTAL poured */
    t: number
    /** the open bottle's level as the pour began; whether its sake's been taken from it */
    was?: number; poured?: boolean
    /** the server taking it out (index); lifting it onto their tray (0..1); setting it down at the customer's place (0..1) */
    server?: number; up?: number; down?: number } | null>(null)
  /** the tokkuri and the cup as they're poured, wait at the pass and are carried out (the bar's frame) */
  const sakeJugObj = useRef<THREE.Group>(null)
  const sakeCupObj = useRef<THREE.Group>(null)
  /** a customer's seat, by who they are (-1: not sat at the bar); and whether they're still sat at that one (or away at the toilet from it) */
  const guestSeat = (id: number) => shownRef.current.find((x) => x.id === id)?.seat ?? -1
  /** (item 630) whether a customer's still in the shop (any of them: at their place, in the toilet, on their way): one not, their order let go */
  const guestHere = (id: number | undefined) => id !== undefined && shownRef.current.some((x) => x.id === id)
  const guestSits = (id: number, seat: number) => shownRef.current.some((x) => x.id === id && x.seat === seat && (x.phase === 'sit' || x.phase.startsWith('wc')))
  /** (item 1133, the owner's 「角色間行為避免僵硬」) the customer sat at `seat` turning to the server come up beside them with their food (at `at`,
   * the bar's frame) as it's said and set down, and a little nod of thanks (FolkFigure's GAZE): they sat on looking ahead, the plate set down
   * at their elbow by someone they never saw */
  const lookUpAt = (seat: number, at: THREE.Vector3) => {
    const fb = frame.current, who = shownRef.current.find((x) => x.seat === seat && x.phase === 'sit')
    if (!fb || !who) return
    const p = fb.localToWorld(at.clone().setY(0.6)), now = performance.now()
    GAZE.set(who.id, { x: p.x, z: p.z, until: now + LOOK_UP_MS, from: now, nod: true })
  }
  /** a point of the sake station's (the serving counter's own frame) in the bar's; where the one pouring stands, and the way they face there */
  const stationIn = (v: THREE.Vector3, out = new THREE.Vector3()) => {
    const g = STATION_OBJ.group, f = frame.current
    if (!g || !f) return out.copy(v)
    g.updateWorldMatrix(true, false)
    return f.worldToLocal(g.localToWorld(out.copy(v)))
  }
  const stationSpot = () => stationIn(STATION.front).setY(0)
  const stationYaw = () => {
    const a = stationIn(STATION.front), b = stationIn(new THREE.Vector3(STATION.front.x, 0, 0))
    return Math.atan2(b.x - a.x, b.z - a.z)
  }
  /**
   * A customer's bowl of rice and of miso soup (items 205, 206, the owner's: 「我看客人都沒叫白飯跟味噌湯」「打飯的動畫？我要看到好的動畫品
   * 質」): filled at the counter, the rice scooped out of the cooker and the soup ladled out of its pot (SideBowls' poses, beat by beat), by
   * the plater (the third cook, or the second, or the owner with none); left at the serving counter's left end for a server, who lifts them
   * onto their tray and sets them at the customer's place. With no server (the owner serving), the one serving fills them and takes them
   * straight out. One customer's at a time.
   */
  type BowlJob = { guest: number; seat: number; rice: boolean; soup: boolean
    /** who fills them: the plater, or a server (index) who takes them straight out */
    by: 'plater' | number
    /** where it's got to: the rice being scooped, the soup ladled; to the counter with them (then they're the counter's: passQ) */
    stage: 'rice' | 'soup' | 'toPass'
    /** the row at the counter they're to be set down in (the plater's) */
    row?: number
    /** seconds into the filling's beats; how full each bowl is; the places the filling's posed from */
    t: number; riceFill: number; soupFill: number; W: FillAt | null
    /** the server carrying them out; lifting them onto the tray (0..1); setting them down at the place (0..1) */
    server?: number; up?: number; down?: number }
  const bowlJob = useRef<BowlJob | null>(null)
  /** (item 1029) how many customers' bowls the third cook's filled this go (bowlRunGoes: on from the counter to the next, up to BOWL_RUN) */
  const bowlRun = useRef(0)
  // (in development, the bowl being filled and who's at it, to look at from the console)
  if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __bowlJob: bowlJob, __waiters: waiters, __platerRun: platerRun })
  /** (item 207) customers' bowls filled and set at the counter (each in its `row` there), or out on a server's tray (`server`; `up`, how far
   * they're lifted onto it, `down`, how far set down at the place; `row` -1: filled by the server and taken straight out): the oldest first */
  type PassBowls = { guest: number; seat: number; rice: boolean; soup: boolean; row: number; server?: number; up: number; down: number
    /** a dish from the stove, the fryer or the board (items 461, 469), carried out as the bowls are */
    dish?: string
    /** taken out with their food, on the same tray beside its plate (item 207) */
    with?: boolean
    /** how long they've waited at the counter for a server (as the plating place's slots count it: readyFor) */
    wait: number }
  const passQ = useRef<PassBowls[]>([])
  /** the dish the plater's making at a station (items 461, 469): whose, which, where, how long it takes, the counter's row it's to go in */
  const kitchenJob = useRef<{ guest: number; seat: number; id: string; station: Station; of: number; row: number; more: { guest: number; seat: number }[]
    /** (item 1006) come back to it, left to cook by itself (KITCHEN.left), how far along it was then */
    back?: boolean; t0?: number } | null>(null)
  /** the dishes on the move (at the counter, on a tray, being set down), laid out every frame, drawn as the places' are (KitchenDishes) */
  const movingDishes = useRef<{ key: string; id: string; at: THREE.Vector3; yaw: number }[]>([])
  if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __passQ: passQ })
  /** each server's tray as they carry bowls out: where it is, which way they face */
  const bowlTrays = useRef(new Map<number, { at: THREE.Vector3; yaw: number }>())
  /** the bowls on the move, drawn as the seats' are (SeatBowls): those at the counter and on the trays, laid out afresh every frame */
  const movingBowls = useRef<{ rice: WareAt[]; soup: WareAt[]; renge: WareAt[] }>({ rice: [], soup: [], renge: [] })
  /** (item 600) each server's tray as it is this frame (the bar's frame; which way they face), for what's cleared onto it and carried back */
  const trayNow = useRef(new Map<number, { at: THREE.Vector3; yaw: number }>())
  // (in development, for item 600's probes)
  if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __trayNow: trayNow })
  const side = useSideProps()
  if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __bowlJob: bowlJob, __side: side })
  /** the cooker's mouth and the way one stands at it (SideBowls' FillAt); where they stand */
  const riceStand = () => { marks.current.delete('cooker-front'); return inBar('cooker-front', new THREE.Vector3()).setY(0) }
  /** the cooker: its mouth, how wide, the counter's top under it, where one stands at it and faces */
  const cookerAt = () => {
    marks.current.delete('cooker-top')
    marks.current.delete('cooker-foot')
    const stand = riceStand(), top = inBar('cooker-top', stand), foot = inBar('cooker-foot', top.clone().setY(top.y - 0.2))
    const face = top.clone().sub(stand).setY(0).normalize()
    // (how wide the cooker is, from its own model beside the marker (its steam not counted), in the bar's units)
    let r = 0.17
    const model = markOf('cooker-top')?.parent?.children.find((c) => c.name === 'DenkiNabe'), f = frame.current
    if (model && f) {
      const sz = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3())
      r = Math.min(sz.x, sz.z) / 2 / f.getWorldScale(new THREE.Vector3()).x
    }
    return { top, face, right: new THREE.Vector3(-face.z, 0, face.x), r, low: foot.y, stand }
  }
  /** the soup pot: its rim's middle, how wide it is inside, its floor, its soup's face; how wide it is over all (its lid too) (the pot's own
   * model: the steam over it isn't the pot (its box with the steam had the rim up in the air, and the ladle there)) */
  const potAt = () => {
    // (the one in the miso pot's own group on the counter (another of the name stands elsewhere))
    marks.current.delete('miso-pot')
    const o = markOf('miso-pot')?.getObjectByName('MisoPot') ?? null, f = frame.current
    if (!o || !f) return null
    f.updateWorldMatrix(true, false)
    const all = new THREE.Box3()
    o.traverse((m) => { if ((m as THREE.Mesh).isMesh && m.name !== 'MisoSoup') all.expandByObject(m) })
    // (its rim and its width from its inside alone (item 253: from everything in it, the lid pushed half over and the pot's own ladle
    // standing up out of it, the rim was put in the air over the lid, and the ladle rested there)), measured along the pot's own two axes
    // from its vertices in the bar's frame: it's oval and stands turned, and a box of it square to the world was wider than it is (the
    // ladle went through its wall)
    o.updateWorldMatrix(true, true)
    const toBar = new THREE.Matrix4().copy(f.matrixWorld).invert()
    const o0 = o.localToWorld(new THREE.Vector3()).applyMatrix4(toBar)
    const ux = o.localToWorld(new THREE.Vector3(1, 0, 0)).applyMatrix4(toBar).sub(o0).setY(0).normalize()
    const uz = o.localToWorld(new THREE.Vector3(0, 0, 1)).applyMatrix4(toBar).sub(o0).setY(0).normalize()
    const span = (mesh: THREE.Object3D | undefined) => {
      const g = (mesh as THREE.Mesh | undefined)?.geometry?.attributes.position
      if (!mesh || !g) return null
      const m4 = new THREE.Matrix4().multiplyMatrices(toBar, mesh.matrixWorld), v = new THREE.Vector3(), dv = new THREE.Vector3()
      const s = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity, y0: Infinity, y1: -Infinity }
      for (let i = 0; i < g.count; i++) {
        v.fromBufferAttribute(g, i).applyMatrix4(m4)
        const d = dv.copy(v).sub(o0), px = d.dot(ux), pz = d.dot(uz)
        s.x0 = Math.min(s.x0, px); s.x1 = Math.max(s.x1, px); s.z0 = Math.min(s.z0, pz); s.z1 = Math.max(s.z1, pz); s.y0 = Math.min(s.y0, v.y); s.y1 = Math.max(s.y1, v.y)
      }
      return s
    }
    const ins = span(o.getObjectByName('MisoPotInside')), body = span(o.getObjectByName('MisoPotBody'))
    const alo = f.worldToLocal(all.min.clone()), ahi = f.worldToLocal(all.max.clone())
    if (!ins) return null
    const ax = (ins.x1 - ins.x0) / 2, az = (ins.z1 - ins.z0) / 2
    const top = o0.clone().addScaledVector(ux, (ins.x0 + ins.x1) / 2).addScaledVector(uz, (ins.z0 + ins.z1) / 2).setY(ins.y1)
    const lo = { y: ins.y0 }, hi = { x: ax * 2, z: az * 2 }
    /** how far its inside wall is from its middle the way `dir` points (an oval's) */
    const rimR = (dir: THREE.Vector3) => { const c = dir.dot(ux), s = dir.dot(uz); return (ax * az) / Math.max(1e-6, Math.hypot(az * c, ax * s)) }
    // (the soup's face where it's drawn (its node's origin is the pot's floor: the soup's at its height in the model))
    const soupFace = o.getObjectByName('MisoSoup')
    const soupBox = soupFace ? new THREE.Box3().setFromObject(soupFace) : null
    // (its lid's pushed half off toward its own -z (blender/misopot.py): the open half its +z, in the bar's frame)
    o.updateWorldMatrix(true, false)
    const open = f.worldToLocal(o.localToWorld(new THREE.Vector3(0, 0, 1))).sub(f.worldToLocal(o.localToWorld(new THREE.Vector3()))).setY(0).normalize()
    return { top, r: Math.min(hi.x, hi.z) / 2, floor: lo.y, open, rimR, rimTop: body ? body.y1 : undefined,
      outer: Math.min(Math.abs(ahi.x - alo.x), Math.abs(ahi.z - alo.z)) / 2 * 0.92,
      surface: soupBox && !soupBox.isEmpty() ? f.worldToLocal(soupBox.max.clone()).y : top.y - 0.03 }
  }
  // (in development, `__potAt()`: the soup pot as measured, in the bar's frame (item 253))
  if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __potAt: () => potAt() })
  /** a bowl's place on the counter beside something round (`at`, `r` across), on the side away from its neighbour (`other`) */
  const counterTops = useRef<{ at: number; boxes: THREE.Box3[] }>({ at: -1e9, boxes: [] })
  const onPrepTop = (p: THREE.Vector3) => {
    const f = frame.current
    if (!f) return true
    if (performance.now() - counterTops.current.at > 1000) {
      counterTops.current.at = performance.now()
      let root: THREE.Object3D = f
      while (root.parent) root = root.parent
      const boxes: THREE.Box3[] = []
      root.traverse((o) => {
        if (o.userData?.editId !== 'warmer' && o.userData?.editId !== 'prepcounter') return
        const b = new THREE.Box3().setFromObject(o)
        boxes.push(new THREE.Box3(f.worldToLocal(b.min.clone()), f.worldToLocal(b.max.clone())))
      })
      counterTops.current.boxes = boxes
    }
    const bs = counterTops.current.boxes
    if (!bs.length) return true
    // (a bowl's width in from every edge of the counter's top)
    return bs.some((b) => {
      const x0 = Math.min(b.min.x, b.max.x) + 0.06, x1 = Math.max(b.min.x, b.max.x) - 0.06
      const z0 = Math.min(b.min.z, b.max.z) + 0.06, z1 = Math.max(b.min.z, b.max.z) - 0.06
      return p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1
    })
  }
  /** a bowl's place on the counter beside something round (`at`, `r` across): the side away from its neighbour (`other`, `or` across)
   * first, else the side toward it if there's room between them; always on the counter's top */
  const besideOf = (at: THREE.Vector3, r: number, right: THREE.Vector3, face: THREE.Vector3, low: number, other: THREE.Vector3 | null, or = 0) => {
    const sd = other && other.clone().sub(at).dot(right) > 0 ? -1 : 1
    const spots = [sd, -sd].flatMap((s) => [0, -0.06, 0.05].map((df) => at.clone().addScaledVector(right, s * (r + 0.075)).addScaledVector(face, df).setY(low)))
    const clear = (p: THREE.Vector3) => onPrepTop(p) && (!other || p.clone().setY(0).distanceTo(other.clone().setY(0)) > or + 0.065)
    return spots.find(clear) ?? spots[0]
  }
  /** the paddle as it stands in the holder on the cooker's side (item 618: Decor's DenkiNabe's `cooker-paddle`, part of the cooker): its
   * grip and how it's turned, in the bar's frame */
  const paddleAt = (): FillAt['paddle'] => {
    marks.current.delete('cooker-paddle')
    const o = markOf('cooker-paddle'), f = frame.current
    if (!o || !f) return undefined
    f.updateWorldMatrix(true, false)
    o.updateWorldMatrix(true, false)
    const grip = f.worldToLocal(o.getWorldPosition(new THREE.Vector3()))
    const q = f.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(o.getWorldQuaternion(new THREE.Quaternion()))
    return { grip, q }
  }
  /** the cooker's places for filling a bowl of rice (SideBowls' FillAt) */
  const riceFillAt = (): FillAt => {
    const c = cookerAt(), p = potAt()
    return { ...c, put: besideOf(c.top, c.r, c.right, c.face, c.low, p?.top ?? null, p?.outer ?? 0), paddle: paddleAt() }
  }
  /** the soup pot's, and where one stands at it: in front of it as one stands at the cooker */
  const soupFillAt = (): FillAt => {
    const c = cookerAt(), p = potAt()
    if (!p) return { ...c, put: besideOf(c.top, c.r, c.right, c.face, c.low, null) }
    // (across from the pot before the counter's front, as far out as at the cooker (item 387: moved back from the pot as far as the cooker's
    // place is from the cooker, it stood in the counter: the pot's further in))
    const stand = frontOf(p.top, c.stand, c.top)
    // (the counter's top the one it stands in: the cooker's (one counter, the two joined))
    return { top: p.top, face: c.face, right: c.right, r: p.r, surface: p.surface, floor: p.floor, rimR: p.rimR, rimTop: p.rimTop, stand, low: c.low, open: p.open,
      put: besideOf(p.top, p.outer, c.right, c.face, c.low, c.top, c.r) }
  }
  /** a customer's bowls' place at the counter in its row (the bar's frame) */
  const passAt = (row: number, kind: 'rice' | 'soup') => stationIn((kind === 'rice' ? BOWL_PASS.rice : BOWL_PASS.soup).clone().setZ(PASS_Z[row] ?? BOWL_PASS.rice.z))
  /** a row at the counter with no bowls in it (none there, or being lifted off it), or -1 */
  const freeRow = () => {
    for (let r = 0; r < PASS_MAX; r++) if (!passQ.current.some((b) => b.row === r && (b.server === undefined || b.up < 1))) return r
    return -1
  }
  /** how many rows at the serving counter are free now */
  const freeRowsNow = () => { let n = 0; for (let r = 0; r < PASS_MAX; r++) if (!passQ.current.some((b) => b.row === r && (b.server === undefined || b.up < 1))) n++; return n }
  const passSpot = () => stationIn(BOWL_PASS.front).setY(0)
  /** the job's next customer: the first whose bowls can be filled now (the rice cooked and some in the pot; the soup hot), sat at the bar;
   * (item 1098) or only the one sat at `at` (their food's ready at the plating place: their bowls filled on the way to it) */
  const nextBowls = (at?: number) => {
    // (and a clean bowl to fill in the cabinets, the soup's renge with it (item 600): none, it waits for the washed ones)
    const fill = canFill(WARE.cab)
    const riceOk = RICE.kama.state === 'done' && RICE.rice > 0 && fill.rice, soupOk = soupReady(SOUP.pot, SOUP.left) && fill.soup
    // (what can be had of it now taken out first, the rest left asked for: the soup while the rice is still cooking, or the other way; one
    // not at the bar just now (in the toilet) passed over for the next, not keeping everyone after them waiting)
    const k = BOWLS.want.findIndex((x) => ((x.rice && riceOk) || (x.soup && soupOk)) && guestSeat(x.guest) >= 0 && (at === undefined || guestSeat(x.guest) === at))
    if (k < 0) return null
    const w = BOWLS.want[k], seat = guestSeat(w.guest)
    const rice = w.rice && riceOk, soup = w.soup && soupOk
    if ((w.rice && !rice) || (w.soup && !soup)) BOWLS.want[k] = { ...w, rice: w.rice && !rice, soup: w.soup && !soup }
    else BOWLS.want.splice(k, 1)
    return { guest: w.guest, rice, soup, seat }
  }
  /** whether there's a customer's bowls to be filled now (nextBowls would give one): the rice cooked and some in the pot, or the soup hot, for
   * one sat at the bar (item 207: asked for while neither was ready, the plater took it for his job, found none to fill, and stood idle; the
   * plates, the soup's making and the rice's cooking under it never came to: the plating place bare, the fish done waited all evening) */
  const bowlsNow = () => {
    const fill = canFill(WARE.cab)
    const riceOk = RICE.kama.state === 'done' && RICE.rice > 0 && fill.rice, soupOk = soupReady(SOUP.pot, SOUP.left) && fill.soup
    return BOWLS.want.some((x) => ((x.rice && riceOk) || (x.soup && soupOk)) && guestSeat(x.guest) >= 0)
  }
  /** (item 1098) how long (the game's minutes) the customer who's waited longest for bowls that can be filled now has waited since asking
   * for them (-1 none) */
  const fillableWait = () => {
    const fill = canFill(WARE.cab), now = minutesNow()
    const riceOk = RICE.kama.state === 'done' && RICE.rice > 0 && fill.rice, soupOk = soupReady(SOUP.pot, SOUP.left) && fill.soup
    return BOWLS.want.reduce((m, x) => (((x.rice && riceOk) || (x.soup && soupOk)) && guestSeat(x.guest) >= 0 ? Math.max(m, now - (x.min ?? now)) : m), -1)
  }
  /** (item 1098, the owner's 「我覺得打飯 + 味僧湯，可以交給服務員就好，動線規劃好即可。」) whether a customer's rice and soup are the servers'
   * to fill now (kitchenCrew's bowlsByServers): one of them in at their place and not gone home, the owner serving it all, or no crew; with
   * none in yet, the third cook's as before */
  const bowlsToServers = () => bowlsByServers({ crew: !!given, ownerServes, serversIn: waiters.current.reduce((n, x, i) => n + (i !== H && !!x.arrived && !x.out && !offToday(i) ? 1 : 0), 0) })
  /** (item 600) a customer's bowls begun: the clean ones out of the cabinets (nextBowls has only given what there's a clean bowl for) */
  const takeBowlsFor = (b: { rice: boolean; soup: boolean }) => {
    if (b.rice) WARE.cab = takeForFill(WARE.cab, 'rice')
    if (b.soup) WARE.cab = takeForFill(WARE.cab, 'soup')
    WARE.ver++
  }
  /** the bowls set down at their place: theirs (Roasting has them eat), drawn there and eaten down */
  const setBowls = (j: { guest: number; seat: number; rice: boolean; soup: boolean; dish?: string }) => {
    const now = performance.now()
    // (a dish from the stove or the fryer (items 461, 469): set at their place, theirs to eat)
    if (j.dish) {
      KITCHEN.seats.set(j.seat, [...(KITCHEN.seats.get(j.seat) ?? []), j.dish])
      const k = `${j.dish}:${j.guest}`
      KITCHEN.got.set(k, (KITCHEN.got.get(k) ?? 0) + 1)
      KITCHEN.ver++
    }
    if (j.rice) { RICE_SEATS.add(j.seat); BOWLS.setAt.set(`rice:${j.seat}`, now); BOWLS.got.add(`rice:${j.guest}`) }
    if (j.soup) { SOUP_SEATS.add(j.seat); SOUP.served++; BOWLS.setAt.set(`soup:${j.seat}`, now); BOWLS.got.add(`soup:${j.guest}`) }
    BOWLS.ver++
  }
  /**
   * (item 600) the bowls, the renge and the chopsticks off the customers' places, laid out every frame (drawn as the seats' bowls are, instanced,
   * and the chopsticks with the places' own: Roasting's BarChopsticks): left at the place once its customer's gone, lifted onto the clearing
   * server's tray with the plate (the rice bowls nested on its left, the soup bowls on its right with their renge in the top one, the used
   * pairs across its front), down into the sink (the bowls stacked in its basin either side of the plates, the chopsticks and the renge stood
   * in the soaking pot in its back corner), and, washed, on a tray back to the cabinets under the racks; a clean pair laid on a place's rest
   * from the tray once it's wiped.
   */
  const warePool = useRef<(WareAt & { qq: THREE.Quaternion })[]>([])
  const leftSpots = useRef(new Map<number, { rice: THREE.Vector3; soup: THREE.Vector3; yaw: number }>())
  const sinkWare = useRef<{ t: number; rice: THREE.Vector3; soup: THREE.Vector3; pot: THREE.Vector3; dish: THREE.Vector3; rest: THREE.Vector3; yaw: number } | null>(null)
  const chopPieces = useRef(new Map<number, THREE.Object3D>())
  const WT = useMemo(() => ({ p: new THREE.Vector3(), p2: new THREE.Vector3(), q: new THREE.Quaternion(), q2: new THREE.Quaternion(), qr: new THREE.Quaternion(),
    m: new THREE.Matrix4(), s: new THREE.Vector3(1, 1, 1), sd: new THREE.Vector3(), fw: new THREE.Vector3(), ps: new THREE.Vector3(), pw: new THREE.Vector3(),
    ss: new THREE.Vector3(), ws: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1), loose: 0 }), [])
  /** the basin's places, the bar's frame (looked at again every two seconds: the sink may be moved in edit mode): the bowls' two stacks
   * either side of the plates' at its middle, toward its front; the soaking pot in its back corner, away from the tap */
  const sinkWareAt = () => {
    const now = performance.now(), f = frame.current, was = sinkWare.current
    if (was && now - was.t < 2000) return was
    const basin = markOf('SinkBasin')
    if (!basin || !f) return was
    f.updateWorldMatrix(true, false)
    basin.updateWorldMatrix(true, false)
    // (in the basin's own frame (blender/sink.py): x along the counter, z out to its front, the tap's foot at the middle of its back; 0.62 by
    // 0.56 round its rim, its floor at -0.08; the plates' stack at its middle, the long ones sweeping some 0.21 round it as they're turned. A
    // bowl's 0.073 round here, the pot's 0.058: the bowls in its two front corners, the pot in a back one, a couple of centimetres off the walls)
    const at = (x: number, z: number) => f.worldToLocal(basin.localToWorld(new THREE.Vector3(x, -0.08, z)))
    const a = at(0, 0), b = at(1, 0)
    // (its walls' inner faces at x 0.31 and z 0.28 either way, its corners rounded 0.05 round (measured: tests/e2e/_basin601.mjs): the pot
    // 0.05 clear of both walls, out of its back corner's round (at -0.24, -0.21 it went 1.5 to 3 cm into it: the Tester's clips, item 600))
    // (item 1392: the rests and the soy dishes off the bar washed by hand with the pairs: the dishes nested in the other back corner, the rests
    // lying side by side along its back, between them and the tap's foot)
    sinkWare.current = { t: now, rice: at(-0.225, 0.195), soup: at(0.225, 0.195), pot: at(-0.2, -0.17), dish: at(0.2, -0.165), rest: at(0.07, -0.21),
      yaw: Math.atan2(-(b.z - a.z), b.x - a.x) }
    return sinkWare.current
  }
  /** a place's pair's piece (BarTableware's chop-pair-<seat>), found once */
  const chopPiece = (seat: number) => {
    let o = chopPieces.current.get(seat)
    if (!o?.parent) {
      let root: THREE.Object3D | null = frame.current
      while (root?.parent) root = root.parent
      o = root?.getObjectByName(`chop-pair-${seat}`) ?? undefined
      if (o) chopPieces.current.set(seat, o)
    }
    return o
  }
  /** (item 1349) a place's pair `k` of the way from its rest (0) to lying flat at `at` (the bar's frame) along a tray (1), as layWare's
   * pairBetween moves it: the middle of its two sticks' grip ends (the world's: a hand on it); null, its place not found */
  const pairGripAt = (seat: number, at: THREE.Vector3, yaw: number, k: number, out: THREE.Vector3, along = CHOP_MID) => {
    const f = frame.current, pc = chopPiece(seat)
    if (!f || !pc) return null
    pc.updateWorldMatrix(true, false)
    // (where it's held on its rest, in the world: in scratch of its own, `out` being one of the others. A stick's root is its grips' end, the
    // stick along its own x from it (barTableware's onSet))
    CH_V.ga.set(along, 0, 0).applyMatrix4(CH_V.gm.multiplyMatrices(pc.matrixWorld, CHOP_ON[0]))
    CH_V.gb.set(along, 0, 0).applyMatrix4(CH_V.gm.multiplyMatrices(pc.matrixWorld, CHOP_ON[1]))
    CH_V.ga.lerp(CH_V.gb, 0.5)
    const e = Math.min(1, Math.max(0, k)), s = e * e * (3 - 2 * e)
    f.localToWorld(out.copy(at).addScaledVector(CH_V.gb.set(Math.cos(yaw), 0, -Math.sin(yaw)), along)).lerp(CH_V.ga, 1 - s)
    out.y += Math.sin(Math.PI * s) * 0.05 * f.getWorldScale(CH_V.gb).y
    return out
  }
  /** (item 1392) a place's rest's or soy dish's piece (BarTableware's chop-set-<seat>, soy-dish-<seat>: its frame stays at its place, its own
   * part's drawn off it as it's moved), found once */
  const setPieces = useRef({ rest: new Map<number, THREE.Object3D>(), dish: new Map<number, THREE.Object3D>() })
  const setPiece = (kind: SetKind, seat: number) => {
    const m = setPieces.current[kind]
    let o = m.get(seat)
    if (!o?.parent) {
      let root: THREE.Object3D | null = frame.current
      while (root?.parent) root = root.parent
      o = root?.getObjectByName(kind === 'rest' ? `chop-set-${seat}` : `soy-dish-${seat}`) ?? undefined
      if (o) m.set(seat, o)
    }
    return o
  }
  /** (item 1392) a place's rest's or dish's own part as it stands at its place (the world's), into `out`, with its frame's world scale and
   * where its own part is in that frame (to draw it elsewhere by: setFrame); false, not found */
  const poseHome = (kind: SetKind, seat: number, out: SetPose) => {
    const pc = setPiece(kind, seat)
    if (!pc) return false
    pc.updateWorldMatrix(true, false)
    pc.matrixWorld.decompose(out.p, out.q, out.s)
    out.own.copy(pc.children[0]?.position ?? SET_V.zero)
    out.p.add(SET_V.v.copy(out.own).multiply(out.s).applyQuaternion(out.q))
    return true
  }
  /** (item 1392) its own part at the bar's frame's point `spot`, turned `yaw` in it (as a tray's things are), its scale as `like`'s */
  const poseBar = (spot: THREE.Vector3, yaw: number, like: SetPose, out: SetPose) => {
    const f = frame.current
    out.s.copy(like.s)
    out.own.copy(like.own)
    if (!f) return out
    f.localToWorld(out.p.copy(spot))
    out.q.setFromAxisAngle(UP_Y, yaw).premultiply(f.getWorldQuaternion(SET_V.q))
    return out
  }
  /** (item 1392) `k` of the way from `a` to `b` (eased), a little arc up between */
  const poseLerp = (a: SetPose, b: SetPose, k: number, out: SetPose) => {
    const s = setEase(k)
    out.p.lerpVectors(a.p, b.p, s)
    out.p.y += Math.sin(Math.PI * s) * SET_ARC * a.s.y
    out.q.slerpQuaternions(a.q, b.q, s)
    out.s.copy(a.s)
    out.own.copy(a.own)
    return out
  }
  /** (item 1392) a rest or a dish off its place drawn as `pose` has its own part (BarTableware draws it: SETTING_OFF's restAt, dishAt) */
  const drawSetting = (kind: SetKind, seat: number, pose: SetPose) => {
    const pool = SET_M[kind], m = pool[seat] ?? (pool[seat] = new THREE.Matrix4())
    m.compose(SET_V.w.copy(pose.own).multiply(pose.s).applyQuaternion(pose.q).negate().add(pose.p), pose.q, pose.s)
    ;(kind === 'rest' ? SETTING_OFF.restAt : SETTING_OFF.dishAt).set(seat, m)
  }
  /** (item 1392) a place's rest or dish `k` of the way from its place (0) to lying at `spot` on a tray, turned `yaw` (1), drawn there */
  const liftSetting = (kind: SetKind, seat: number, spot: THREE.Vector3, yaw: number, k: number) => {
    if (!poseHome(kind, seat, SET_V.home)) return
    drawSetting(kind, seat, poseLerp(SET_V.home, poseBar(spot, yaw, SET_V.home, SET_V.a), k, SET_V.c))
  }
  /** (item 1392) the right hand at a place's rest or dish as it's taken up off its place onto a tray (`u` s into its beat: out to it till
   * `grab`, on it after as it's lifted over to `spot`, turned `yaw`, by `len`), from where it is (`hand`, the world's) */
  const liftHand = (kind: SetKind, seat: number, u: number, grab: number, len: number, spot: THREE.Vector3, yaw: number, hand: THREE.Vector3) => {
    if (!poseHome(kind, seat, SET_V.h0)) return
    const up = SET_GRIP[kind] * SET_V.h0.s.y
    if (u < grab) { hand.lerp(SET_V.v.copy(SET_V.h0.p).addScaledVector(UP_Y, up), setEase(u / grab)); return }
    hand.copy(poseLerp(SET_V.h0, poseBar(spot, yaw, SET_V.h0, SET_V.h1), (u - grab) / (len - grab), SET_V.h2).p).addScaledVector(UP_Y, up)
  }
  /** (item 1421) a place's soy dish set down on the bar before the server as its paper's changed (DISH_ASIDE), into `out`: turned as at its
   * place (`home`, poseHome's), its foot as far over the bar's top as it stood over the paper */
  const poseAside = (seat: number, home: SetPose, out: SetPose) => {
    const f = frame.current, st = seats[seat]
    out.p.copy(home.p)
    out.q.copy(home.q)
    out.s.copy(home.s)
    out.own.copy(home.own)
    if (!f || !st) return out
    const y = f.worldToLocal(SET_V.f.copy(home.p)).y - DISH_ASIDE.down
    f.localToWorld(out.p.copy(st.mid).addScaledVector(st.along, DISH_ASIDE.along).addScaledVector(st.lay, DISH_ASIDE.lay).setY(y))
    return out
  }
  /** (item 1421, the place's soy dish stood on its paper as that was crumpled up and the new one laid, both through it) clearing a place with the
   * shop open, its soy dish: whether there's one to move off the paper (decided as they come to that part: the paper being changed, the dish on
   * its place), that part and its setting back gone by at once with none (barWipe's clearSkip; with no paper changed, the crumpling's too:
   * -2); off the place's own drawing (DISHES_ASIDE) from its being lifted till it's down on the new paper again (barWipe's dishAway), layWare's
   * (5b) drawing it meanwhile */
  const dishStep = (w: { phase: string; seat: number; t: number; dishGo?: number; dishOff?: number }) => {
    const clearing = w.phase === 'clearTake' && w.seat >= 0
    if (!clearing || w.t < clearStart('dish')) w.dishGo = undefined
    else {
      w.dishGo ??= !SHIKI.used.has(w.seat) ? -2 : !SETTING_OFF.dish.has(w.seat) && !DISHES_ASIDE.has(w.seat) && !!setPiece('dish', w.seat) ? w.seat : -1
      w.t = clearSkip(w.t, w.dishGo === w.seat, w.dishGo !== -2)
    }
    const off = clearing && w.dishGo === w.seat && dishAway(w.t) > 0 ? w.seat : undefined
    if (off === w.dishOff) return
    if (w.dishOff !== undefined) DISHES_ASIDE.delete(w.dishOff)
    if (off !== undefined) DISHES_ASIDE.add(off)
    w.dishOff = off
  }
  function layWare(mv: { rice: WareAt[]; soup: WareAt[]; renge: WareAt[] }) {
    const f = frame.current
    if (!f) return
    let used = 0
    const loose = CHOPS_LOOSE.m, hadLoose = CHOPS_LOOSE.n
    WT.loose = 0
    // (item 1392: the rests and dishes off their places laid out afresh, as the loose pairs are: none said, put away)
    SETTING_OFF.restAt.clear()
    SETTING_OFF.dishAt.clear()
    f.getWorldScale(WT.ws)
    const entry = (list: WareAt[], key: string, at: THREE.Vector3, yaw: number, fill?: number, q?: THREE.Quaternion) => {
      const pool = warePool.current
      const e = pool[used] ?? (pool[used] = { key: '', at: new THREE.Vector3(), yaw: 0, qq: new THREE.Quaternion() })
      used++
      e.key = key
      e.at.copy(at)
      e.yaw = yaw
      e.fill = fill
      e.q = q ? e.qq.copy(q) : undefined
      list.push(e)
    }
    const sideOf = (yaw: number, out: THREE.Vector3) => out.set(Math.cos(yaw), 0, -Math.sin(yaw))
    const fwdOf = (yaw: number, out: THREE.Vector3) => out.set(Math.sin(yaw), 0, Math.cos(yaw))
    /** a point on a tray (`s` across it to the server's right, `fw` out along it, `up` over its floor) */
    const onTray = (tn: { at: THREE.Vector3; yaw: number }, s: number, fw: number, up: number, out: THREE.Vector3) =>
      out.copy(tn.at).addScaledVector(sideOf(tn.yaw, WT.sd), s).addScaledVector(fwdOf(tn.yaw, WT.fw), fw).setY(tn.at.y + 0.006 + up)
    /** a renge tipped into its soup bowl at `bowl` (its handle out over the rim along `yaw`'s -x): its turn left in WT.q, its foot's place */
    const rengeIn = (bowl: THREE.Vector3, yaw: number, out: THREE.Vector3) => {
      WT.q.setFromAxisAngle(WT.up, yaw).multiply(WT.qr.setFromAxisAngle(WT.z, -0.32))
      return out.copy(bowl).addScaledVector(sideOf(yaw, WT.sd), -0.012).setY(bowl.y + 0.016)
    }
    /** a stick in the world, from its place and turn in the bar's frame */
    const stick = (at: THREE.Vector3, q: THREE.Quaternion) => {
      if (WT.loose >= loose.length) return
      loose[WT.loose++].compose(at, q, WT.s).premultiply(f.matrixWorld)
    }
    /** a pair lying flat along `yaw` (its sticks either side of `at`, the line their grips' ends start from; `h` out from it each: item
     * 1392, on the round's tray side by side, CH_PAIR.h) */
    const pairFlat = (at: THREE.Vector3, yaw: number, h = 0.0075) => {
      WT.q2.setFromAxisAngle(WT.up, yaw)
      fwdOf(yaw, WT.fw)
      for (const sd of [-1, 1]) stick(WT.p2.copy(at).addScaledVector(WT.fw, sd * h), WT.q2)
    }
    /** a place's pair from its rest (`k` 0) to lying flat on a tray at `at` (`k` 1), or back: each stick's place and turn blended (the world) */
    const pairBetween = (seat: number, at: THREE.Vector3, yaw: number, k: number, h = 0.0075) => {
      const pc = chopPiece(seat)
      if (!pc) { if (k > 0.5) pairFlat(at, yaw, h); return }
      pc.updateWorldMatrix(true, false)
      const e = Math.min(1, Math.max(0, k))
      const s = e * e * (3 - 2 * e)
      fwdOf(yaw, WT.fw)
      for (let i = 0; i < 2; i++) {
        if (WT.loose >= loose.length) return
        // (on its rest, in the world)
        WT.m.multiplyMatrices(pc.matrixWorld, CHOP_ON[i]).decompose(WT.ps, WT.q, WT.ss)
        // (on the tray, in the world)
        WT.pw.copy(at).addScaledVector(WT.fw, (i ? 1 : -1) * h)
        f.localToWorld(WT.pw)
        WT.q2.setFromAxisAngle(WT.up, yaw).premultiply(f.getWorldQuaternion(WT.qr))
        WT.pw.lerp(WT.ps, 1 - s)
        WT.pw.y += Math.sin(Math.PI * s) * 0.05 * WT.ws.y
        WT.q2.slerp(WT.q, 1 - s)
        loose[WT.loose++].compose(WT.pw, WT.q2, WT.ws)
      }
    }
    const ez = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k) }
    // (1) left at their places; (2) on the clearing trays, going into the sink, or flying to it by themselves (nobody on the floor)
    const nest = new Map<number, { rice: number; soup: number; pairs: number }>()
    for (const r of runs.current) {
      const ware = r.ware
      if (!ware || wareCount(ware) === 0) continue
      if (r.phase === 'dirty' || (r.phase === 'clear' && r.t < 0)) {
        let sp = leftSpots.current.get(r.key)
        if (!sp) {
          const a = counters[seats[r.seat]?.counter ?? 0]?.along
          sp = { rice: riceSpotOf(r.seat), soup: soupSpotOf(r.seat), yaw: a ? Math.atan2(-a.z, a.x) : 0 }
          leftSpots.current.set(r.key, sp)
        }
        if (ware.rice) entry(mv.rice, `left:rice:${r.key}`, sp.rice, 0, WARE_LEFT)
        if (ware.soup) {
          entry(mv.soup, `left:soup:${r.key}`, sp.soup, 0, WARE_LEFT)
          if (ware.renge) entry(mv.renge, `left:renge:${r.key}`, rengeIn(sp.soup, sp.yaw, WT.p), 0, undefined, WT.q)
        }
        continue
      }
      if (r.phase === 'taken') {
        const wi = waiters.current.findIndex((x) => x.carry?.includes(r.key))
        const tn = trayNow.current.get(wi), w = waiters.current[wi]
        if (!tn || !w) continue
        const n = nest.get(wi) ?? { rice: 0, soup: 0, pairs: 0 }
        nest.set(wi, n)
        const lifting = w.phase === 'clearTake' && w.seat === r.seat ? ez(clearAt(w.t, 'lift')) : 1
        const dropping = w.phase === 'drop' ? ez(w.t / 0.45) : 0
        const sw = dropping > 0 ? sinkWareAt() : null
        const sp = lifting < 1 ? leftSpots.current.get(r.key) : undefined
        // (item 1420: nested on the oblong tray's near part, the rice on the left, the soup on the right (game/service/obon); on the round one they
        // were 11 cm either side of its middle, wholly off it)
        const place = (kind: 'rice' | 'soup', nth: number, out: THREE.Vector3) => {
          const bw = bowlWithPlate(kind)
          onTray(tn, bw.s, bw.fw, nth * BOWL_NEST, out)
          if (lifting < 1) {
            WT.p2.copy(out)
            out.copy(kind === 'rice' ? sp?.rice ?? riceSpotOf(r.seat) : sp?.soup ?? soupSpotOf(r.seat)).lerp(WT.p2, lifting)
            out.y += Math.sin(Math.PI * lifting) * 0.05
          }
          if (sw && dropping > 0) {
            WT.p2.copy(kind === 'rice' ? sw.rice : sw.soup)
            WT.p2.y += (kind === 'rice' ? WARE.sink.rice : WARE.sink.soup) * BOWL_NEST
            out.lerp(WT.p2, dropping)
            out.y += Math.sin(Math.PI * dropping) * 0.04
          }
          return out
        }
        for (let k = 0; k < ware.rice; k++) entry(mv.rice, `tray:rice:${r.key}:${k}`, place('rice', n.rice++, WT.p), tn.yaw, k === ware.rice - 1 ? WARE_LEFT : 0)
        for (let k = 0; k < ware.soup; k++) entry(mv.soup, `tray:soup:${r.key}:${k}`, place('soup', n.soup++, WT.p), tn.yaw, k === ware.soup - 1 ? WARE_LEFT : 0)
        if (ware.renge && ware.soup) {
          const b = place('soup', n.soup - 1, WT.ps)
          entry(mv.renge, `tray:renge:${r.key}`, rengeIn(b, tn.yaw, WT.p), 0, undefined, WT.q)
        }
        if (ware.chops) {
          // (item 1420: lying out along the tray by its short ends, clear of the plates and the bowls (obon's pairSpot); the line their grips'
          // ends start from at its far part, the sticks back toward them from it: turned PAIR_TURN from the tray)
          const ps = pairSpot(n.pairs++)
          const at = onTray(tn, ps.s, ps.fw + CHOP_MID, PAIR_UP + ps.layer * CH_PAIR.layer, WT.p)
          if (sw && dropping > 0) {
            // (into the soaking pot as they go in)
            at.lerp(WT.ps.copy(sw.pot).setY(sw.pot.y + 0.04), dropping)
            pairFlat(at, tn.yaw + PAIR_TURN)
          } else if (lifting < 1) pairBetween(r.seat, at, tn.yaw + PAIR_TURN, lifting)
          else pairFlat(at, tn.yaw + PAIR_TURN)
        }
        continue
      }
      if (r.phase === 'clear') {
        // (flying to the sink by itself beside its plate: nobody on the floor)
        const o = runObjs.current.get(r.key)
        if (!o) continue
        if (ware.rice) entry(mv.rice, `fly:rice:${r.key}`, WT.p.copy(o.position).add(WT.sd.set(-0.1, 0.01, 0)), 0, WARE_LEFT)
        if (ware.soup) entry(mv.soup, `fly:soup:${r.key}`, WT.p.copy(o.position).add(WT.sd.set(0.1, 0.01, 0)), 0, WARE_LEFT)
      }
    }
    for (const k of leftSpots.current.keys()) if (!runs.current.some((r) => r.key === k && (r.phase === 'dirty' || r.phase === 'taken' || (r.phase === 'clear' && r.t < 0)))) leftSpots.current.delete(k)
    // (3) waiting in the sink: the bowls stacked in its basin, the chopsticks and the renge stood in the soaking pot
    const sw = sinkWareAt()
    if (sw) {
      side.soakPot.position.copy(sw.pot)
      side.soakPot.visible = true
      const sink = WARE.sink
      for (const kind of ['rice', 'soup'] as const) {
        const n = Math.min(SINK_BOWLS_SHOWN, sink[kind]), base = kind === 'rice' ? sw.rice : sw.soup
        for (let k = 0; k < n; k++) entry(kind === 'rice' ? mv.rice : mv.soup, `sink:${kind}:${k}`, WT.p.copy(base).setY(base.y + 0.002 + k * BOWL_NEST), sw.yaw + k * 0.7, k === n - 1 ? WARE_RINSE : 0)
      }
      // (stood round in the pot, leaning out a little, each pair a turn on from the last)
      const pairs = Math.min(POT_PAIRS_SHOWN, sink.chops), renges = Math.min(POT_RENGE_SHOWN, sink.renge)
      for (let k = 0; k < pairs; k++) {
        const a = k * 2.39996
        for (const sd of [-1, 1]) {
          WT.q.setFromAxisAngle(WT.up, a + sd * 0.05).multiply(WT.qr.setFromAxisAngle(WT.z, Math.PI / 2 - 0.1 - 0.03 * sd))
          stick(WT.p.copy(sw.pot).add(WT.sd.set(Math.cos(a) * 0.014 + sd * 0.004, 0.006, -Math.sin(a) * 0.014)), WT.q)
        }
      }
      for (let k = 0; k < renges; k++) {
        const a = k * 2.39996 + 1.1
        WT.q.setFromAxisAngle(WT.up, a).multiply(WT.qr.setFromAxisAngle(WT.z, -Math.PI / 2 + 0.22))
        entry(mv.renge, `sink:renge:${k}`, WT.p.copy(sw.pot).add(WT.sd.set(Math.cos(a) * 0.012, 0.008, -Math.sin(a) * 0.012)), 0, undefined, WT.q)
      }
    }
    // (4) washed, on a tray back to the cabinets under the racks: the bowls nested as they were cleared, the chopsticks and the renge across its
    // front; into the cabinet's front as they're put away
    waiters.current.forEach((w, wi) => {
      const ware = w.ware
      // (item 1392: the round's pairs, rests and dishes are (8)'s)
      if (!ware || w.chUnload || (w.phase !== 'unloadCarry' && w.phase !== 'unloadPut')) return
      const tn = trayNow.current.get(wi)
      if (!tn) return
      const k = w.phase === 'unloadPut' ? ez(w.t / 0.45) : 0
      const ri = rackNow(PLATE_RACK.n + 1)
      const into = k > 0 ? cabFront(ri) : null
      const put = (out: THREE.Vector3) => { if (into) { out.lerp(into, k); out.y += Math.sin(Math.PI * k) * 0.03 + overRim(k) } return out }
      // (item 1420: the bowls nested on its near part, the pairs along its sides, the renge across its far part one behind another (each its bowl to
      // their right, its handle up to their left: its foot 1.6 cm right of its middle); obon's. On the round one the bowls were off it either side
      // and the renge's handles out past its far rim)
      const rb = bowlWithPlate('rice'), sb = bowlWithPlate('soup')
      for (let i = 0; i < Math.min(SINK_BOWLS_SHOWN, ware.rice); i++) entry(mv.rice, `home:rice:${wi}:${i}`, put(onTray(tn, rb.s, rb.fw, i * BOWL_NEST, WT.p)), tn.yaw, 0)
      for (let i = 0; i < Math.min(SINK_BOWLS_SHOWN, ware.soup); i++) entry(mv.soup, `home:soup:${wi}:${i}`, put(onTray(tn, sb.s, sb.fw, i * BOWL_NEST, WT.p)), tn.yaw, 0)
      for (let i = 0; i < Math.min(3, ware.chops); i++) {
        const ps = pairSpot(i)
        pairFlat(put(onTray(tn, ps.s, ps.fw + CHOP_MID, PAIR_UP + ps.layer * CH_PAIR.layer, WT.p)), tn.yaw + PAIR_TURN)
      }
      for (let i = 0; i < Math.min(3, ware.renge); i++) {
        const rs = homeRengeSpot(i)
        WT.q.setFromAxisAngle(WT.up, tn.yaw)
        entry(mv.renge, `home:renge:${wi}:${i}`, put(onTray(tn, rs.s + RENGE_MID, rs.fw, 0, WT.p)), 0, undefined, WT.q)
      }
    })
    // (5) a clean pair laid on a cleared place's rest from the tray once it's wiped down
    waiters.current.forEach((w, wi) => {
      if (w.phase !== 'clearTake' || w.lay === undefined || w.lay < 0) return
      const tn = trayNow.current.get(wi)
      if (!tn) return
      // (item 1406: from by the tray's rim, once the hand's there for it: it lay past the tray's far rim, on nothing)
      const k = pairOut(w.t - (w.layT ?? 0))
      if (k > 0) pairBetween(w.lay, layFrom(w, tn, WT.p), tn.yaw + PAIR_TURN, 1 - ez(k))
    })
    // (5b) (item 1421) a place's soy dish off its paper as that's changed: from its place to the bar before the server in the hand, a little arc
    // up between, down there till the new paper's laid, and back onto it (barWipe's dishAway); one whose server's gone off it, back at its place
    if (DISHES_ASIDE.size) {
      for (const s of DISHES_ASIDE) {
        let held = false
        for (const x of waiters.current) if (x.dishOff === s && x.phase === 'clearTake') { held = true; break }
        if (!held) DISHES_ASIDE.delete(s)
      }
      waiters.current.forEach((w) => {
        if (w.dishOff === undefined || w.phase !== 'clearTake' || !poseHome('dish', w.dishOff, SET_V.home)) return
        drawSetting('dish', w.dishOff, poseLerp(SET_V.home, poseAside(w.dishOff, SET_V.home, SET_V.a), dishAway(w.t), SET_V.c))
      })
    }
    // (6) (item 1349, the owner's 「下班時，筷子得洗、得收，垃圾桶也得清」) the round for the pairs as the shop shuts: those taken up on the tray
    // (four across its left part, in layers), the one being lifted off its rest onto it; tipped off it into the soaking pot at the sink and
    // stood there as they're washed by hand. And the baskets' tissues (BarTableware's BasketBalls draws them, BASKETS.out): up out of a
    // basket in the hand, on the tray, tossed off it into the rubbish bin as it's tipped
    BASKETS.outN = 0
    let ballK = -1
    waiters.current.forEach((w, wi) => {
      if (!CH_PHASES.has(w.phase)) return
      const tn = trayNow.current.get(wi), n = w.chPairs ?? 0, got = w.chGot ?? 0
      const sw = w.phase === 'chTip' || w.phase === 'chWash' ? sinkWareAt() : null
      // (item 1392: what's washed up out of the sink onto the tray again, in the right hand, a kind at a time (barSet's setLoaded, setHands):
      // it was on the tray at once as they set off with it, the tray not in their hands yet)
      const tip = w.phase === 'chTip' ? ez(w.t / CH_POUR_S) : 1, wash = washUpT(w)
      const upK = wash >= 0 ? setLoaded(wash, loadIndex(w, 'pair')) : 0
      if (sw && (upK < 1 || !tn)) {
        // (stood round in the pot after any there already, as (3) stands those, as many as it shows; on their way in or out of it, each turned
        // from lying on the tray to standing)
        const m = !tn ? 1 : upK > 0 ? 1 - setEase(sinkOver(upK)) : tip
        const over = Math.sin(Math.PI * m) * (upK > 0 ? SET_ARC : 0.03) + (tn && upK > 0 ? overRim(m) + (tn.at.y - sw.pot.y) * sinkRise(upK) : 0)
        for (let i = 0; i < Math.min(CH_TRAY_SHOWN, n); i++) {
          const k = WARE.sink.chops + i
          if (upK <= 0 && m >= 1 && k >= POT_PAIRS_SHOWN) break
          for (let sd = -1; sd <= 1; sd += 2) {
            potStick(tn, sw.pot, i, Math.min(k, POT_PAIRS_SHOWN - 1), sd, m, WT.p, WT.q)
            WT.p.y += over
            stick(WT.p, WT.q)
          }
        }
      } else if (tn) {
        for (let i = 0; i < Math.min(CH_TRAY_SHOWN, n); i++) pairFlat(chPairSpot(tn, i, WT.p), tn.yaw, CH_PAIR.h)
        if (w.phase === 'chTake' && w.chX?.pair && got & CH_GOT.grab && !(got & CH_GOT.pair))
          pairBetween(w.seat, chPairSpot(tn, n, WT.p), tn.yaw, ez((w.t - PAIR_GRAB) / (PAIR_S - PAIR_GRAB)), CH_PAIR.h)
      }
      // (item 1392, the owner's 「碟子跟筷架都沒收，直接蓋下去?」: its rests and soy dishes taken up after the pairs, on the tray (the rests side by
      // side on its right part, the dishes nested on its left), the one being taken up on its way onto it; set off it into the basin as it's
      // tipped, and there as they're washed with the pairs; up out of it onto the tray again)
      if (tn) {
        for (const kind of SET_KINDS) {
          const list = kind === 'rest' ? w.trayRests : w.trayDishes
          const k = wash >= 0 ? setLoaded(wash, loadIndex(w, kind)) : 0
          if (list) for (let i = 0; i < list.length; i++) {
            if (!poseHome(kind, list[i], SET_V.home)) continue
            const yaw = kind === 'rest' ? tn.yaw : tn.yaw + i * DISH_TURN
            poseBar(kind === 'rest' ? chRestSpot(tn, i, WT.p2) : chDishSpot(tn, i, WT.p2), yaw, SET_V.home, SET_V.a)
            if (sw && k < 1) {
              const sy = kind === 'rest' ? sw.yaw : sw.yaw + i * DISH_TURN
              poseBar(kind === 'rest' ? sinkRestSpot(sw, i, WT.p2) : sinkDishSpot(sw, i, WT.p2), sy, SET_V.home, SET_V.b)
              if (k > 0) {
                const a = sinkOver(k)
                poseLerp(SET_V.b, SET_V.a, a, SET_V.c).p.y += overRim(1 - setEase(a)) * SET_V.b.s.y + (SET_V.a.p.y - SET_V.b.p.y) * sinkRise(k)
                drawSetting(kind, list[i], SET_V.c)
              } else drawSetting(kind, list[i], tip < 1 ? poseLerp(SET_V.a, SET_V.b, tip, SET_V.c) : SET_V.b)
            } else drawSetting(kind, list[i], SET_V.a)
          }
        }
        const x = w.chX
        if (w.phase === 'chTake' && x && !sw) {
          const p = chopsPlace(x.pair, x.basket >= 0, !!x.rest, !!x.dish), nr = w.trayRests?.length ?? 0, nd = w.trayDishes?.length ?? 0
          if (x.rest && got & CH_GOT.restUp && !(got & CH_GOT.rest))
            liftSetting('rest', w.seat, chRestSpot(tn, nr, WT.p2), tn.yaw, (w.t - p.rest - REST_GRAB) / (REST_S - REST_GRAB))
          if (x.dish && got & CH_GOT.dishUp && !(got & CH_GOT.dish))
            liftSetting('dish', w.seat, chDishSpot(tn, nd, WT.p2), tn.yaw + nd * DISH_TURN, (w.t - p.dish - DISH_GRAB) / (DISH_S - DISH_GRAB))
        }
      }
      const balls = w.chBalls ?? 0, hand = w.chHand ?? 0
      if (!balls && !hand) return
      if (ballK < 0) {
        const any = BASKETS.at.values().next().value
        if (any) { any.decompose(CH_V.c, CH_V.q, CH_V.s); ballK = CH_V.s.y } else ballK = WT.ws.y
      }
      const put = (world: THREE.Vector3, j: number, sc = 1) => {
        if (BASKETS.outN >= BASKETS.out.length) return
        CH_V.e.set(0.9 * j + 0.7 * wi, 1.7 * j + 0.4, 0.5 * j)
        BASKETS.out[BASKETS.outN++].compose(world, CH_V.q.setFromEuler(CH_V.e), CH_V.s.setScalar(ballK * sc))
      }
      // (a tissue's half height in the bar's units)
      const half = (TISSUE_R * 0.88 * ballK) / (WT.ws.y || 1)
      if (hand > 0 && w.phase === 'chTake' && wi < CLEAR_HANDS.length) {
        // (in the hand, under it: up out of the basket with it)
        const at = w.chX && w.chX.basket >= 0 ? BASKETS.at.get(w.chX.basket) : undefined
        const p = chopsPlace(!!w.chX?.pair, true, !!w.chX?.rest, !!w.chX?.dish), k = ez((w.t - p.basket - BALLS_UP) / 0.15)
        for (let j = 0; j < Math.min(CH_BALLS_SHOWN, hand); j++) {
          WT.pw.copy(CLEAR_HANDS[wi].right).addScaledVector(UP_Y, -0.022 * WT.ws.y)
          WT.pw.x += ((j % 2) - 0.5) * 0.018 * WT.ws.x
          WT.pw.z += (j > 1 ? 0.012 : 0) * WT.ws.z
          if (at && k < 1) WT.pw.lerp(WT.p2.set(0, BASKET_TOP * 0.35, 0).applyMatrix4(at), 1 - k)
          put(WT.pw, j)
        }
      }
      if (balls > 0 && tn) {
        const u = w.phase === 'chTip' ? w.t / CH_TOSS_S : 0
        if (u >= 1) return
        if (u > 0 && !binTop.current?.parent) binTop.current = scene.getObjectByName('SinkBinTop') ?? null
        const mouth = u > 0 && binTop.current ? f.worldToLocal(binTop.current.getWorldPosition(WT.ps)) : null
        for (let j = 0; j < Math.min(CH_BALLS_SHOWN, balls); j++) {
          const at = chBallSpot(tn, j, WT.p)
          at.y += half
          let sc = 1
          if (mouth) {
            // (off the tray in a little arc to over the bin's mouth, and down in through it, gone: as a cleared place's paper ball)
            WT.p2.copy(mouth)
            WT.p2.x += ((j % 2) - 0.5) * 0.02
            if (u < 0.78) {
              const v = u / 0.78, sm = v * v * (3 - 2 * v)
              at.lerp(WT.p2, sm)
              at.y += 0.03 * sm + Math.sin(Math.PI * v) * 0.1
            } else {
              const v = (u - 0.78) / 0.22
              at.copy(WT.p2)
              at.y += 0.03 - 0.12 * v
              sc = 1 - 0.45 * v
            }
          }
          put(f.localToWorld(at), j, sc)
        }
      }
    })
    // (8) (item 1392, the owner's 「碟子跟筷架都沒收，直接蓋下去?」) the getting ready's round with the settings, the papers all down: taken
    // out of the cabinets under the racks onto the tray a kind at a time (the dishes a stack, the rests a handful, the pairs a bundle: barSet's
    // setLoaded), the first place to go to's on top; on it along the bar; at each place set off it, the rest, the pair on it, the dish
    // (barSet's beats). And as the shop shuts, washed, on it to the cabinets, and into them off it, the loading back to front (setAwayAt)
    waiters.current.forEach((w, wi) => {
      const away = !!w.chUnload && (w.phase === 'unloadCarry' || w.phase === 'unloadPut')
      if (!SET_PHASES.has(w.phase) && !away) return
      const tn = trayNow.current.get(wi)
      if (!tn) return
      const lt = loadT(w), from = lt !== null ? w.setFrom ?? null : null
      const at = w.phase === 'setPut' && w.setSteps ? setAt(w.t, w.setSteps) : null
      // (how far the one being set is on its way from the tray to its place: 0 on the tray still)
      const mk = at ? setEase((at.k - SET_UP) / (SET_DOWN - SET_UP)) : 0
      for (const kind of SET_KINDS) {
        const list = kind === 'rest' ? w.trayRests : w.trayDishes
        if (!list?.length) continue
        const k = from && lt !== null ? setLoaded(lt, loadIndex(w, kind)) : 1
        if (k <= 0) continue
        // (its batch out of the cabinet's front as one: each from where it'll lie on the tray, moved out to the front)
        if (from && k < 1) { if (kind === 'rest') chRestSpot(tn, 0, SET_V.o); else chDishSpot(tn, 0, SET_V.o) }
        for (let i = 0; i < list.length; i++) {
          if (!poseHome(kind, list[i], SET_V.home)) continue
          const yaw = kind === 'rest' ? tn.yaw : tn.yaw + i * DISH_TURN
          const spot = kind === 'rest' ? chRestSpot(tn, i, WT.p2) : chDishSpot(tn, i, WT.p2)
          poseBar(spot, yaw, SET_V.home, SET_V.a)
          if (from && k < 1) {
            poseBar(SET_V.f.copy(from).add(spot).sub(SET_V.o), yaw, SET_V.home, SET_V.b)
            poseLerp(SET_V.b, SET_V.a, k, SET_V.c).p.y += overRim(1 - setEase(k)) * SET_V.b.s.y
            drawSetting(kind, list[i], SET_V.c)
            continue
          }
          const m = at?.step === kind && i === list.length - 1 && list[i] === w.seat ? mk : 0
          drawSetting(kind, list[i], m > 0 ? poseLerp(SET_V.a, SET_V.home, m, SET_V.c) : SET_V.a)
        }
      }
      // (the washed ones only counted, not each a place's)
      const pairs = away ? undefined : w.trayPairs, np = away ? Math.min(CH_TRAY_SHOWN, w.ware?.chops ?? 0) : pairs?.length ?? 0
      if (np > 0) {
        const k = from && lt !== null ? setLoaded(lt, loadIndex(w, 'pair')) : 1
        if (k > 0) {
          if (from && k < 1) chPairSpot(tn, 0, SET_V.o)
          const e = setEase(k)
          for (let i = 0; i < np; i++) {
            const spot = chPairSpot(tn, i, WT.p), seat = pairs ? pairs[i] : i
            if (from && k < 1) {
              WT.ps.copy(from).add(spot).sub(SET_V.o).lerp(spot, e)
              WT.ps.y += Math.sin(Math.PI * e) * SET_ARC + overRim(1 - e)
              pairFlat(WT.ps, tn.yaw, CH_PAIR.h)
              continue
            }
            const m = at?.step === 'pair' && i === np - 1 && seat === w.seat ? mk : 0
            if (m > 0) pairBetween(seat, spot, tn.yaw, 1 - m, CH_PAIR.h)
            else pairFlat(spot, tn.yaw, CH_PAIR.h)
          }
        }
      }
    })
    if (WT.loose !== hadLoose || WT.loose > 0) { CHOPS_LOOSE.n = WT.loose; CHOPS_LOOSE.ver++ }
  }
  /** the ladle's rest (in the pot), looked at again a second at a time (moved in edit mode) (the paddle's is the cooker's own, item 618) */
  const restsAt = useRef<{ at: number; ladle: { grip: THREE.Vector3; q: THREE.Quaternion } | null }>({ at: -1e9, ladle: null })
  /** what stands on the bar's top that a tokkuri mustn't be set into (item 177: at one place of each pair it stood in the soy pot and the
   * wasabi the two share): the shared condiments, the little baskets, the soy dishes and the chopsticks, each its box on the top (the bar's
   * frame, x and z), looked at again a second at a time (they're moved in edit mode) */
  const barThings = useRef<{ at: number; boxes: THREE.Box2[] }>({ at: -1e9, boxes: [] })
  const thingsOnBar = () => {
    const now = performance.now(), f = frame.current
    if (now - barThings.current.at < 1000 || !f) return barThings.current.boxes
    barThings.current.at = now
    let root: THREE.Object3D = f
    while (root.parent) root = root.parent
    const boxes: THREE.Box2[] = []
    root.traverse((o) => {
      const id = o.userData?.editId
      if (typeof id !== 'string' || !/^(condiments|tablebasket|soydish|chopsticks|chopstickpair)/.test(id)) return
      const bb = new THREE.Box3().setFromObject(o)
      if (bb.isEmpty()) return
      const lo = f.worldToLocal(bb.min.clone()), hi = f.worldToLocal(bb.max.clone())
      boxes.push(new THREE.Box2(new THREE.Vector2(Math.min(lo.x, hi.x), Math.min(lo.z, hi.z)), new THREE.Vector2(Math.max(lo.x, hi.x), Math.max(lo.z, hi.z))))
    })
    barThings.current.boxes = boxes
    return boxes
  }
  /**
   * Where a seat's tokkuri and its cup are set (item 177; as the server sets them down, and as they're drawn there after): the first of a few
   * places that's clear of everything at that place and its neighbours': the shared soy pot and wasabi, the little basket, the soy dish, the
   * chopsticks (as they stand, moved or not), their plate, and where their soup bowl and their drink (bottle and cup) go whether they're there
   * yet or not; and the next places' tokkuri. Past the soup on the side away from their soy dish (as it was, item 89: at every other place it
   * stood in the soy pot, and beside the soup bowl and the drink it touched both), the other side past the soy dish, before the plate on
   * either side, or behind it. Worked out once for each tokkuri (kept in sakeSpots till it's cleared), so it's drawn where it was set
   */
  const sakeSpots = useRef(new Map<number, { at: THREE.Vector3; cup: THREE.Vector3 }>())
  const sakeSpotOf = (n: number) => {
    const kept = sakeSpots.current.get(n)
    if (kept) return kept
    const st = seats[n], c = counters[st.counter]
    const x = st.mid.clone().sub(c.at).dot(c.along)
    const side = -sauceSide(c, BAR_GATES[st.counter], x)
    const boxes = thingsOnBar()
    // (round things kept clear of: each place's plate, soup bowl and drink, this one's and its neighbours'; the tokkuri already set)
    const rounds: { p: THREE.Vector3; r: number }[] = []
    for (const m of [n - 1, n, n + 1]) {
      const sm = seats[m]
      if (!sm || sm.counter !== st.counter) continue
      const cm = counters[sm.counter], xm = sm.mid.clone().sub(cm.at).dot(cm.along)
      rounds.push({ p: sm.plate.clone(), r: 0.16 })
      rounds.push({ p: sm.mid.clone().addScaledVector(cm.along, -sauceSide(cm, BAR_GATES[sm.counter], xm) * 1.15).addScaledVector(cm.lay, PLACE.sauce[1]), r: 0.07 })
      rounds.push({ p: new THREE.Vector3(...drinkSpot(m, false)), r: 0.045 })
      rounds.push({ p: new THREE.Vector3(...drinkSpot(m, true)), r: 0.032 })
      const other = m === n ? null : sakeSpots.current.get(m)
      if (other) { rounds.push({ p: other.at, r: 0.04 }); rounds.push({ p: other.at.clone().add(other.cup), r: 0.03 }) }
    }
    const clear = (p: THREE.Vector3, r: number) => !boxes.some((bx) => p.x > bx.min.x - r && p.x < bx.max.x + r && p.z > bx.min.y - r && p.z < bx.max.y + r)
      && !rounds.some((o) => Math.hypot(p.x - o.p.x, p.z - o.p.z) < o.r + r)
    // (each try: the tokkuri along and across from the place's middle, its cup from it, along and across)
    const tries: [number, number, number, number][] = [
      [side * 1.55, PLACE.sauce[1] - 0.02, -Math.sign(side) * 0.07, 0.06], [-side * 1.55, PLACE.sauce[1] - 0.02, Math.sign(side) * 0.07, 0.06],
      [-0.25, -0.02, 0.07, -0.06], [0.25, -0.02, -0.07, -0.06], [-0.06, 0.26, 0.085, 0]]
    let pick: { at: THREE.Vector3; cup: THREE.Vector3 } | null = null
    for (const [a, l, ca, cl] of tries) {
      const at = st.mid.clone().addScaledVector(c.along, a).addScaledVector(c.lay, l).setY(top + 0.002)
      const cup = c.along.clone().multiplyScalar(ca).addScaledVector(c.lay, cl)
      pick ??= { at, cup }
      if (clear(at, 0.04) && clear(at.clone().add(cup), 0.03)) { pick = { at, cup }; break }
    }
    sakeSpots.current.set(n, pick!)
    return pick!
  }
  const platerObj = useRef<THREE.Group | null>(null)
  const platerStack = useRef<THREE.Group>(null)
  /** the bowl of rice in the plater's hands (washing it, carrying it to the pot, and the cooked rice to the tub) */
  const platerBowl = useRef<THREE.Group>(null)
  /** the rice ball in the third cook's hands as they shape it (item 129) */
  const platerBall = useRef<THREE.Group>(null)
  /** the bundle of iron skewers the plater carries to the sink and back to the holder */
  const platerSkewers = useRef<THREE.Group>(null)
  /** the same in a server's hands (one at a time washes them) */
  const serverSkewers = useRef<THREE.Group>(null)
  // (item 1186: the places' used papers crumpled into balls (guestbar/paperBall), one instanced draw, one a place; and the rubbish bin's top,
  // where they're tossed in at the sink)
  const balls = useRef<THREE.InstancedMesh | null>(null)
  const binTop = useRef<THREE.Object3D | null>(null)
  const ballAt = useMemo(() => ({ m: new THREE.Matrix4(), p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(), mid: new THREE.Vector3(),
    top: new THREE.Vector3(), mouth: new THREE.Vector3(), spin: new THREE.Quaternion(), shown: new Array<boolean>(BALL_TURN.length).fill(false),
    was: new Array<boolean>(BALL_TURN.length).fill(false), crumple: newCrumple() }), [])
  /** the fire kept by the plater (bar.ts's FIRE_TEND): a handful of charcoal from the crate, a dipper of water from the bucket (and the
   * dipper stirring the miso soup) */
  const platerCoal = useRef<THREE.Group>(null)
  const platerDipper = useRef<THREE.Group>(null)
  /** when the plater last stirred the soup (seconds, performance clock) */
  const soupAt = useRef(0)
  /** and when they last grated daikon (item 392; not straight away as the shop opens) */
  const grateAt = useRef(performance.now() / 1000)
  /** the plates stacked at the plating place, and those standing in the dryer (drawn as many as there are) */
  const plateStack = useRef<THREE.Group>(null)
  const dryerPlates = useRef<THREE.Group>(null)
  /** the used sticks in the bin by the sink (as many as are in it, up to a handful drawn) */
  /** the plates standing in the draining basket by the sink (washed by hand while the washer was busy) */
  const drainPlates = useRef<THREE.Group>(null)
  /** how long each of the plating place's slots has been ready to go */
  const readyFor = useRef<number[]>(Array.from({ length: READY_SLOTS }, () => 0))
  /** (item 1033, the Tester window's 888) how long each slot's food has been out: from the first of it set down, as long as any of it's there.
   * Which is taken first, and whether the second cook takes it before he fills bowls, go by it: readyFor counts from the last of it, and a
   * second skewer set on the plate later put it back to none, its first 12 to 18 minutes out (the second cook saw 0.7 to 9) */
  const firstFor = useRef<number[]>(Array.from({ length: READY_SLOTS }, () => 0))
  const kitchen = useMemo(() => kitchenOf(counters), [counters])
  /** the money just paid, rising over the one who paid it (the owner's: +NT$ in green) */
  const [payFloats, setPayFloats] = useState<{ key: number; id: number; text: string }[]>([])
  useEffect(() => {
    ownerHome.current = null
    ownerVia.current.clear()
    handsBack()
    // (no server: the owner, from his place)
    waiters.current = ownerServes
      ? [{ phase: 'idle', t: 0, seat: -1, keys: [], run: null, path: [], len: 0, pos: ownerAt(), yaw: OWNER_YAW }]
      : [...servers.slice(0, homes.length).map((s, i) => ({ phase: 'idle' as WaiterPhase, t: 0, seat: -1, keys: [], run: null, path: [], len: 0,
        pos: homes[i].at.clone(), yaw: homes[i].yaw, who: s?.id ?? '' })),
        // (item 845: the second cook, in and home again by his own figure at the board, Roasting's)
        ...(H >= 0 ? [{ phase: 'idle' as WaiterPhase, t: 0, seat: -1, keys: [], run: null, path: [], len: 0, pos: homes[0].at.clone(), yaw: homes[0].yaw, arrived: true }] : [])]
    SERVICE.servers = ownerServes ? 1 : Math.min(homes.length, servers.length, Math.max(1, floorN))
    helperHomes.current.clear()
    HELPER_OUT.id = null
    return () => {
      SERVICE.servers = 0
      SAKE.station = false
      ownerBack()
      SEATS_TAKEN.clear()
      STOOLS_HELD.clear()
      CHOPS_UP.clear()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [servers.length, homes, ownerServes])
  // (item 1393, the owner's 「原本一樓的兩位員工會突然消失在從門口走進」: another server at one of the floor's places: that one begun afresh, them not in
  // yet, the other going on as they were; the list made afresh for it sent them both back to their places. As they're put in the scene (a layout
  // effect), before the next frame: a frame on, the new one was at that place as the last one had left it, seen there and free to take a job on)
  const floorIds = servers.map((s) => s?.id ?? '').join()
  useLayoutEffect(() => {
    if (ownerServes) return
    waiters.current.forEach((w, i) => {
      const id = servers[i]?.id ?? ''
      if (i === H || i >= homes.length || w.who === id) return
      waiters.current[i] = { phase: 'idle', t: 0, seat: -1, keys: [], run: null, path: [], len: 0, pos: homes[i].at.clone(), yaw: homes[i].yaw, who: id }
    })
    SERVICE.servers = Math.min(homes.length, servers.length, Math.max(1, floorN))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [floorIds, floorN])
  // (item 845) the second cook onto the servers' list after them or off it, their own entries left as they are (only as the shop opens or
  // shuts, now he's kept while it's open: off it, the day's put away with everything else)
  useEffect(() => {
    if (ownerServes) return
    const ws = waiters.current, n = Math.min(homes.length, servers.length)
    if (H >= 0 && ws.length === n) ws.push({ phase: 'idle', t: 0, seat: -1, keys: [], run: null, path: [], len: 0, pos: homes[0].at.clone(), yaw: homes[0].yaw, arrived: true })
    else if (H < 0 && ws.length > n) ws.length = n
    helperHomes.current.clear()
    if (H < 0) HELPER_OUT.id = null
    return () => { HELPER_OUT.id = null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [H])
  /** a point in the bar's frame, in the shop's (where Roasting has the food) */
  const toShop = (v: THREE.Vector3) => v.clone().multiplyScalar(scale).add(offset ?? new THREE.Vector3())
  // where the plates are kept (the dish racks, game/plates) and washed (the sink): found in the room and taken into the bar's own frame each
  // time, as they can be moved by hand in edit mode (a bar on its own, with no room round it, has them at its two ends)
  const frame = useRef<THREE.Group>(null)
  /** a seat's plate's middle, in the world (where the customer there puts their chopsticks: FolkFigure's `plate`) */
  const plateWorldAt = useRef(new THREE.Vector3())
  const plateWorld = useCallback((seat: number) => {
    const f = frame.current, st = seats[seat]
    return f && st ? f.localToWorld(plateWorldAt.current.copy(st.plate).setY(top + 0.015)) : null
  }, [seats, top])
  /** where a seat's drink stands on the bar, in the bar's frame (its sake cup a little nearer the customer than the bottle) */
  const drinkSpot = useCallback((seat: number, cup: boolean) => {
    const st = seats[seat], c = counters[st.counter]
    return st.mid.clone().addScaledVector(c.along, PLACE.drink[0] + (cup ? CUP_SIDE : 0)).addScaledVector(c.lay, PLACE.drink[1] - (cup ? CUP_AHEAD : 0)).setY(top).toArray() as [number, number, number]
  }, [seats, counters, top])
  /** the same in the world (for the customer's hand to go to) */
  const drinkWorldAt = useRef(new THREE.Vector3())
  const drinkWorld = useCallback((seat: number, cup: boolean) => {
    const f = frame.current
    return f && seats[seat] ? f.localToWorld(drinkWorldAt.current.fromArray(drinkSpot(seat, cup))) : null
  }, [seats, drinkSpot])
  /** where a seat's bowl of miso soup stands, in the world (its foot), for their hands to go to (item 345) */
  const soupWorldAt = useRef(new THREE.Vector3())
  const soupSpot = useRef<(n: number) => THREE.Vector3>(() => new THREE.Vector3())
  const soupWorld = useCallback((seat: number) => {
    const f = frame.current
    return f && seats[seat] ? f.localToWorld(soupWorldAt.current.copy(soupSpot.current(seat))) : null
  }, [seats])
  const scene = useThree((st) => st.scene)
  const camera = useThree((st) => st.camera)
  /** (item 633) whether the sake station's stream ran last frame: its pour heard as it starts */
  const stationRan = useRef(false)
  const marks = useRef(new Map<string, THREE.Object3D | null>())
  /** when each mark was last looked for and not found: looked for again a second later (the owner, 2026-11-15: the dirty stack and the
   * draining basket's plates hung in the air over the cook table's end: their marks first looked for before the sink's model was in, the
   * miss was kept for good and they stood at the fallback all day) */
  const missed = useRef(new Map<string, number>())
  /** whether a mark is still in the scene (a piece rebuilt leaves its old one in a subtree no longer drawn: its place was a stale one) */
  /** a mark of the sink's: looked for only in the sink's own pieces (the sink and what stands on it, `sink`, `sink-*`), never by its name over
   * the whole room; and only if it's within a few metres of the sink (the owner, 2026-11-15: the dirty stack and a row of plates stood by the
   * cook table's lantern, over the fire bed, in their game; never found so here, but never to be possible: they wait for the sink instead) */
  const sinkMark = (name: string): THREE.Object3D | null => {
    let home: THREE.Object3D | null = null, hit: THREE.Object3D | null = null
    scene.traverse((q) => {
      const id = q.userData?.editId
      // (the sink's own place: the group it's set out in (Decor's look-sink); its piece's root is at the room's origin)
      if (id === 'sink') home = q.getObjectByName('look-sink') ?? q
      if (!hit && (id === 'sink' || (typeof id === 'string' && id.startsWith('sink-')))) hit = q.getObjectByName(name) ?? null
    })
    if (!hit || !home) return null
    const h = (home as THREE.Object3D).getWorldPosition(new THREE.Vector3())
    return (hit as THREE.Object3D).getWorldPosition(new THREE.Vector3()).distanceTo(h) < 3 ? hit : null
  }
  const inScene = (o: THREE.Object3D) => { let q: THREE.Object3D = o; while (q.parent) q = q.parent; return q === scene }
  /** when each mark found was last made sure of (twice a second at most: it's asked for many times a frame) */
  const sure = useRef(new Map<string, number>())
  const markOf = (name: string) => {
    let o = marks.current.get(name)
    const now = performance.now()
    let stale = false
    if (o && now - (sure.current.get(name) ?? 0) > 500) { sure.current.set(name, now); stale = !inScene(o) }
    if (o === undefined || stale || (o === null && now - (missed.current.get(name) ?? 0) > 1000)) {
      o = name.startsWith('Sink') ? sinkMark(name) : scene.getObjectByName(name) ?? null
      marks.current.set(name, o)
      if (o === null) missed.current.set(name, now)
    }
    return o
  }
  const inBar = (name: string, or: THREE.Vector3) => {
    const o = markOf(name), f = frame.current
    if (!o || !f) return or.clone()
    f.updateWorldMatrix(true, false)
    return f.worldToLocal(o.getWorldPosition(new THREE.Vector3()))
  }
  const endOf = (sd: number) => counters[0].at.clone().addScaledVector(ALONG, sd * (counters[0].length / 2 - 0.25)).addScaledVector(LAY, 0.11).setY(top)
  /** the step stool before the basin (item 221; Sink's StepStoolModel): its top's middle on the kitchen's floor (the bar's frame), its own
   * across and depth there, its half sizes and its height, looked at again a second at a time (it's moved in edit mode); none drawn, null */
  const stool = useRef<{ at: number; mid: THREE.Vector3; ax: THREE.Vector3; az: THREE.Vector3; hx: number; hz: number; h: number } | null>(null)
  const stoolAt = useRef(-1e9)
  const stoolNow = () => {
    const now = performance.now()
    if (now - stoolAt.current < 1000) return stool.current
    stoolAt.current = now
    const o = markOf('StepStoolTop'), f = frame.current
    if (!o || !f || !o.parent) return (stool.current = null)
    f.updateWorldMatrix(true, false)
    o.updateWorldMatrix(true, false)
    const m = f.matrixWorld.clone().invert().multiply(o.matrixWorld)
    const topAt = new THREE.Vector3().setFromMatrixPosition(m), foot = f.worldToLocal(o.parent.getWorldPosition(new THREE.Vector3()))
    const ex = new THREE.Vector3().setFromMatrixColumn(m, 0), ez = new THREE.Vector3().setFromMatrixColumn(m, 2)
    return (stool.current = { at: now, mid: topAt.clone().setY(0), ax: ex.clone().setY(0).normalize(), az: ez.clone().setY(0).normalize(),
      hx: ex.length() * STOOL_HALF[0], hz: ez.length() * STOOL_HALF[1], h: Math.max(0, topAt.y - foot.y) })
  }
  /** the wooden steps on the floors of the owner's notch and the third cook's bay (roasting/notchStep's NotchStep, each its `-top` mark): as
   * the stool's, looked at again a second at a time. Item 1092: those walking about stood on the kitchen's floor in them, the third cook back
   * in his bay to tip the coals in 9 cm into his step, his feet in its slats (and up again as the kitchen's own drew him there, on it) */
  const steps = useRef<{ at: number; list: { mid: THREE.Vector3; ax: THREE.Vector3; az: THREE.Vector3; hx: number; hz: number; h: number }[] }>({ at: -1e9, list: [] })
  const stepsNow = () => {
    const now = performance.now()
    if (now - steps.current.at < 1000) return steps.current.list
    steps.current.at = now
    const f = frame.current, list: typeof steps.current.list = []
    if (f) for (const name of ['notchstep-top', 'soustep-top']) {
      const o = markOf(name), half = o?.userData.half as [number, number] | undefined
      if (!o || !o.parent || !half) continue
      f.updateWorldMatrix(true, false)
      o.updateWorldMatrix(true, false)
      const m = f.matrixWorld.clone().invert().multiply(o.matrixWorld)
      const topAt = new THREE.Vector3().setFromMatrixPosition(m), foot = f.worldToLocal(o.parent.getWorldPosition(new THREE.Vector3()))
      const ex = new THREE.Vector3().setFromMatrixColumn(m, 0), ez = new THREE.Vector3().setFromMatrixColumn(m, 2)
      list.push({ mid: topAt.clone().setY(0), ax: ex.clone().setY(0).normalize(), az: ez.clone().setY(0).normalize(), hx: ex.length() * half[0],
        hz: ez.length() * half[1], h: Math.max(0, topAt.y - foot.y) })
    }
    return (steps.current.list = list)
  }
  /** how high one standing there (the bar's frame, on the kitchen's floor) stands: up on the stool's top over it, or a notch's step's, a
   * step's ramp at its edges (stepping up onto it and down off it, not a jump) */
  const rampY = (st: { mid: THREE.Vector3; ax: THREE.Vector3; az: THREE.Vector3; hx: number; hz: number; h: number }, p: THREE.Vector3) => {
    const dx = p.x - st.mid.x, dz = p.z - st.mid.z
    const e = Math.max(Math.abs(dx * st.ax.x + dz * st.ax.z) - (st.hx - STOOL_STEP), Math.abs(dx * st.az.x + dz * st.az.z) - (st.hz - STOOL_STEP)) / STOOL_STEP
    if (e >= 1) return 0
    const k = Math.min(1, Math.max(0, e))
    return st.h * (1 - k * k * (3 - 2 * k))
  }
  const stoolY = (p: THREE.Vector3) => {
    const st = stoolNow(), list = stepsNow()
    let y = st ? rampY(st, p) : 0
    for (let i = 0; i < list.length; i++) y = Math.max(y, rampY(list[i], p))
    return y
  }
  /** how high a figure stands for the stool, eased (the day's audit, item 221: at x2, a frame a tenth of a second, a server crossed its edge's
   * ramp in a frame and went 0.32 up in it, 46 times a day): toward what stoolY has there, no faster than a step's climb (STOOL_CLIMB), kept
   * on the figure */
  // (kept in a map of its own, not on the figure's userData: React hands a waiter's group a new userData each time the bar redraws, and the
  // second day's audit still saw seven of them go 0.32 up in a frame)
  const stoolLifts = useRef(new WeakMap<THREE.Object3D, number>())
  /** each customer's facing as shown and the one it's turning to (item 242: on their userData, lost each time the bar redrew) */
  const facings = useRef(new WeakMap<THREE.Object3D, { shown: number; want: number }>())
  const stoolLift = (o: THREE.Object3D, p: THREE.Vector3, dt: number) => {
    const want = stoolY(p)
    const was = stoolLifts.current.get(o)
    const now = was === undefined ? want : was + THREE.MathUtils.clamp(want - was, -STOOL_CLIMB * dt, STOOL_CLIMB * dt)
    stoolLifts.current.set(o, now)
    return now
  }
  /** a place before the sink brought onto the stool's top, clear of its edges (where those washing stand: up on it, item 221) */
  const ontoStool = (p: THREE.Vector3) => {
    const st = stoolNow()
    if (!st) return p
    const d = p.clone().sub(st.mid).setY(0)
    const x = THREE.MathUtils.clamp(d.dot(st.ax), -(st.hx - STOOL_STEP * 1.5), st.hx - STOOL_STEP * 1.5)
    const z = THREE.MathUtils.clamp(d.dot(st.az), -(st.hz - STOOL_STEP * 1.5), st.hz - STOOL_STEP * 1.5)
    return st.mid.clone().addScaledVector(st.ax, x).addScaledVector(st.az, z).setY(p.y)
  }
  /** where a plate's lifted off rack `i`, and where a server stands for it */
  const rackTop = (i: number) => inBar(`rack-top-${i}`, endOf(-1))
  const rackFront = (i: number) => inBar(`rack-front-${i}`, endOf(-1)).setY(0)
  /** (item 1392) in the cabinets' front under a rack, where what's kept in them is taken out and put away (the bar's frame) */
  const cabFront = (ri: number) => rackFront(ri).setY(0.32).lerp(rackTop(ri).setY(0.32), 0.25)
  /** the low rack by the cook table: where the plates are lifted off it, and where the plater stands at it (looked for afresh: it's moved by hand) */
  const lowTop = () => { marks.current.delete('lowrack-top'); return inBar('lowrack-top', endOf(-1)) }
  const lowFront = () => { marks.current.delete('lowrack-front'); return inBar('lowrack-front', endOf(-1)).setY(0) }
  /** the rack a plate comes off now, and goes back onto: the count is shown across the two, the second's emptying first */
  const rackNow = (n = PLATE_RACK.n) => (n > PER_RACK ? 1 : 0)
  /** the k-th plate up the dirty stack in the sink's basin (they're stacked there a little smaller: the customers' plates are drawn big, the
   * basin's a real sink's size) */
  const dirtyAt = (k: number) => {
    const c = onCounter.current
    if (k < c) return counterAt(k)
    return inBar('SinkBasinFloor', endOf(1)).add(new THREE.Vector3(0, 0.004 + sinkStackUp(c, k), 0))
  }
  /**
   * (item 685, the Tester window's: with the servers' stack in the basin grown to ten, the plate washed where it was taken off its top was
   * inside it, clean and bobbing still under its top; a press on it found the stack's first and took a dirty one) how low a plate of the
   * player's (`kind`) lies at (lx, lz) in the basin, the bar's frame: on the basin's floor, or, over the servers' stack there (its plates within
   * two radii of it), on that stack's top, as one more on it
   */
  const basinBase = (floor: THREE.Vector3, lx: number, lz: number, kind: PlateKind) => {
    const n = Math.min(dirty.current, SINK_SHOWN), c = onCounter.current
    if (n <= c || Math.hypot(floor.x - lx, floor.z - lz) >= SINK_PLATE_R.v * 1.9) return floor.y + 0.012
    const K = SINK.kinds
    return Math.max(floor.y + 0.012, floor.y + 0.004 + sinkStackUp(c, n - 1) + (K[n - 1] === 'long' || kind === 'long' ? STACK_GAP : NEST_GAP) * IN_SINK)
  }
  /** (item 675) the sink's top's height (the bar's frame), looked at again once a second (it's moved in edit mode); NaN with no sink in */
  const sinkTopMemo = useRef({ y: NaN, t: -1e9 })
  const sinkTopBar = () => {
    const c = sinkTopMemo.current, now = performance.now()
    if (now - c.t > 1000) {
      c.t = now
      // (its own slab's box, not with what stands on it: with the tap's in it, it came out at the tap's height and their hands went up to it)
      const top = markOf('SinkTop') as THREE.Mesh | null, f = frame.current
      if (top && f) {
        f.updateWorldMatrix(true, false)
        top.updateWorldMatrix(true, false)
        if (top.isMesh) { if (!top.geometry.boundingBox) top.geometry.computeBoundingBox(); LIFT_BOX.copy(top.geometry.boundingBox!).applyMatrix4(top.matrixWorld) }
        else LIFT_BOX.setFromObject(top)
        c.y = f.worldToLocal(LIFT_P.copy(LIFT_BOX.max)).y
      } else c.y = NaN
    }
    return c.y
  }
  /** (item 1381) the bins' lids' top by the sink (the bar's frame), from the recycling lid's own box (it doesn't open; the rubbish lid's of a
   * height with it shut), looked at again once a second as the sink's top is; NaN with no bins in */
  const binTopMemo = useRef({ y: NaN, t: -1e9 })
  const binTopBar = () => {
    const c = binTopMemo.current, now = performance.now()
    if (now - c.t > 1000) {
      c.t = now
      const lid = markOf('SinkBinRecLid'), f = frame.current
      if (lid && f) {
        f.updateWorldMatrix(true, false)
        lid.updateWorldMatrix(true, true)
        LIFT_BOX.setFromObject(lid)
        c.y = f.worldToLocal(LIFT_P.copy(LIFT_BOX.max)).y
      } else c.y = NaN
    }
    return c.y
  }
  /** how far up the k-th of the sink's dirty plates stands over the first of its stack (`from`, the counter's 0, the basin's the first in
   * it): a round one on a round one nested into it (NEST_GAP), a long one on or under any other on its rim (STACK_GAP) (item 358) */
  const sinkStackUp = (from: number, k: number) => {
    let y = 0
    const K = SINK.kinds
    for (let i = from + 1; i <= Math.min(k, from + SINK_SHOWN - 1); i++) y += K[i] === 'long' || K[i - 1] === 'long' ? STACK_GAP : NEST_GAP
    return y * IN_SINK
  }
  /** the k-th plate up the stack waiting on the counter (item 82, the owner's circle): in front of the draining basket toward the counter's
   * front, a little toward its far end from the basin, on the counter's top (found from the sink's own marks, again now and then: it's moved
   * by hand in edit mode) */
  const counterAt = (k: number) => {
    const now = performance.now()
    if (!counterSpot.current || now - counterSpot.current.t > 2000) {
      const b = markOf('SinkBasket'), fr = markOf('SinkFront'), top = markOf('SinkTop'), f = frame.current
      if (!b || !fr || !top || !f) return inBar('SinkBasinFloor', endOf(1))
      const bw = b.getWorldPosition(new THREE.Vector3()), front = fr.getWorldPosition(new THREE.Vector3()).sub(bw).setY(0).normalize()
      const side = new THREE.Vector3(front.z, 0, -front.x)
      let y = new THREE.Box3().setFromObject(top).max.y
      f.updateWorldMatrix(true, false)
      let at = bw.addScaledVector(front, 0.52).addScaledVector(side, 0.25).setY(y)
      // (worked out in the counter top's own frame (the owner's, 2026-11-15: the stack hung half off the counter's corner, over the palm
      // brush's dish, the sink moved since those offsets were measured): in the clear space in front of the draining basket, between its
      // front edge and the counter's, a plate's width and a centimetre in from every edge)
      const tm = top as THREE.Mesh
      if (tm.isMesh) {
        if (!tm.geometry.boundingBox) tm.geometry.computeBoundingBox()
        const tb = tm.geometry.boundingBox!, ts = tm.getWorldScale(new THREE.Vector3()).x, fs = f.getWorldScale(new THREE.Vector3()).x
        // (a plate's own reach measured off one of the drawn ones (its rim reaches past PLATE_R), and a centimetre)
        const one = sinkPlates.current.find((q) => q)
        const reach = one ? (() => { const sz = new THREE.Box3().setFromObject(one).getSize(new THREE.Vector3()); return Math.max(sz.x, sz.z) / 2 })() : PLATE_R * IN_SINK * fs * 1.2
        const r = (reach + 0.01) / ts
        const bb = new THREE.Box3()
        const wb = new THREE.Box3().setFromObject(b)
        for (const cx of [wb.min.x, wb.max.x]) for (const cy of [wb.min.y, wb.max.y]) for (const cz of [wb.min.z, wb.max.z]) bb.expandByPoint(tm.worldToLocal(new THREE.Vector3(cx, cy, cz)))
        // (the basket against the back (-z) or the front: the clear strip on the other side of it; along it, its far end's half)
        const back = (bb.min.z + bb.max.z) / 2 < (tb.min.z + tb.max.z) / 2
        const z = back ? (bb.max.z + tb.max.z) / 2 : (bb.min.z + tb.min.z) / 2
        // (along it, the basket's own middle (the owner, 2026-11-15, circled: right in front of it, not off at the counter's end))
        const x = (bb.min.x + bb.max.x) / 2
        const l = new THREE.Vector3(THREE.MathUtils.clamp(x, tb.min.x + r, tb.max.x - r), 0, THREE.MathUtils.clamp(z, tb.min.z + r, tb.max.z - r))
        at = tm.localToWorld(l).setY(y)
        // (on the counter's top where the stack stands, found by a ray down onto it alone (item 358, the owner's 「漂浮?」: its box's top
        // was the splashback's along its back edge, the stack 10.5 cm over the counter, in the air))
        SURFACE_RAY.set(TOP_FROM.set(at.x, y + 0.5, at.z), DOWN_Y)
        const hit = SURFACE_RAY.intersectObject(tm, false, SURFACE_HITS)
        if (hit.length) at.y = y = hit[0].point.y
        SURFACE_HITS.length = 0
      }
      counterSpot.current = { at: f.worldToLocal(at), t: now }
    }
    return counterSpot.current.at.clone().add(new THREE.Vector3(0, 0.002 + sinkStackUp(0, k), 0))
  }
  /** a place in the bar's frame as the first counter's (along it, across it): the kitchen's floor and all that stands on it lie square there */
  const flat = (v: THREE.Vector3): [number, number] => { const c0 = counters[0], d = FLAT_D.copy(v).sub(c0.at); return [d.dot(c0.along), d.dot(c0.lay)] }
  /** what stands on the kitchen's floor, as rectangles in that frame, each grown by room to pass: the cook's table, the rice tub, the freezer,
   * the racks and the sink, from where their shapes really reach (worked out once a day: nothing's moved while the shop's open) */
  const blocksMade = useRef<Rect[] | null>(null)
  /** (items 1031, 1034) what stands on the kitchen's floor as it really is (each block less its room), with that room: made with the blocks */
  const solidsMade = useRef<{ solids: Rect[]; rooms: number[] }>({ solids: [], rooms: [] })
  /** which piece each of them is (the cook's table 'cooktable'), for the paths' map (item 168) */
  const blockIds = useRef<string[]>([])
  const kitchenBlocks = (): Rect[] => {
    const f = frame.current
    if (blocksMade.current) return blocksMade.current
    if (!f) return []
    f.updateWorldMatrix(true, false)
    const toBar = new THREE.Matrix4().copy(f.matrixWorld).invert()
    const out: Rect[] = []
    const ids: string[] = []
    const rooms: number[] = []
    const grown = (fl: [number, number][], id = '', room = PASS_ROOM) => ids.push(id) && rooms.push(room) && out.push({ x0: Math.min(...fl.map((q) => q[0])) - room, z0: Math.min(...fl.map((q) => q[1])) - room,
      x1: Math.max(...fl.map((q) => q[0])) + room, z1: Math.max(...fl.map((q) => q[1])) + room })
    const v = new THREE.Vector3(), m4 = new THREE.Matrix4()
    /** a thing's footprint on the kitchen's floor, from its meshes' points (every third) */
    const footOf = (o: THREE.Object3D): [number, number][] | null => {
      let a0 = Infinity, a1 = -Infinity, l0 = Infinity, l1 = -Infinity
      o.updateWorldMatrix(true, true)
      o.traverse((q) => {
        const pos = (q as THREE.Mesh).isMesh ? (q as THREE.Mesh).geometry.attributes.position : null
        if (!pos) return
        m4.multiplyMatrices(toBar, q.matrixWorld)
        for (let i = 0; i < pos.count; i += 3) {
          const [a, l] = flat(v.fromBufferAttribute(pos, i).applyMatrix4(m4))
          a0 = Math.min(a0, a); a1 = Math.max(a1, a); l0 = Math.min(l0, l); l1 = Math.max(l1, l)
        }
      })
      return a0 < a1 ? [[a0, l0], [a1, l1]] : null
    }
    scene.traverse((o) => {
      // (and the keep-clear patches put down in edit mode (item 168))
      const id = o.userData?.editId
      if (!KITCHEN_BLOCKS.has(id) && !(typeof id === 'string' && id.startsWith('pathzone-'))) return
      const fl = footOf(o)
      // (item 1031: as high as a body's middle, more room round it)
      if (fl) grown(fl, o.userData.editId as string, BELLY_ROOM[o.userData.editId as string] ?? PASS_ROOM)
    })
    for (const name of HEAD_HIGH) {
      const o = scene.getObjectByName(name), fl = o ? footOf(o) : null
      if (fl) grown(fl, name, HEAD_ROOM)
    }
    for (const name of NAMED_BLOCKS) {
      const o = scene.getObjectByName(name), fl = o ? footOf(o) : null
      if (fl) grown(fl, name)
    }
    const t0 = markOf('cook-table-c0'), t1 = markOf('cook-table-c1')
    const table = t0 && t1 ? [t0, t1].map((t) => flat(f.worldToLocal(t.getWorldPosition(new THREE.Vector3())))) : null
    if (table) grown(table, 'cooktable')
    // (items 1031, 1034: and each as it really stands, with the room it's kept, for the narrow ways between them (midNarrows); with the pieces
    // a way in goes by that aren't on the map (NARROW_SOLIDS: the till counter's end by the first gate))
    const solids = out.map((r, i) => ({ x0: r.x0 + rooms[i], z0: r.z0 + rooms[i], x1: r.x1 - rooms[i], z1: r.z1 - rooms[i] })), solidRooms = [...rooms]
    for (const id of NARROW_SOLIDS) {
      let o: THREE.Object3D | null = null
      scene.traverse((q) => { if (!o && q.userData?.editId === id && q.parent?.userData?.editId !== id) o = q })
      const fl = o ? footOf(o) : null
      if (fl) { solids.push({ x0: fl[0][0], z0: fl[0][1], x1: fl[1][0], z1: fl[1][1] }); solidRooms.push(PASS_ROOM) }
    }
    solidsMade.current = { solids, rooms: solidRooms }
    // (item 1458: and for the owner, wider than the crew, whose place is in the table's notch)
    const bin = scene.getObjectByName('FoodWaste'), binFoot = bin ? footOf(bin) : null
    const more: Rect[] = binFoot ? [{ x0: binFoot[0][0], z0: binFoot[0][1], x1: binFoot[1][0], z1: binFoot[1][1] }] : []
    // (item 1380: and the step stool by the sink, under the crew's reach and so not in their way, but in his to the bins with his empty: its
    // apron 2.2 cm into his round bottom. Kept off it as far as his belly's wider than he is with his hands drawn in, OWNER_BELLY)
    let stool: THREE.Object3D | null = null
    scene.traverse((q) => { if (!stool && q.userData?.editId === 'stepstool' && q.parent?.userData?.editId !== 'stepstool') stool = q })
    const stoolFoot = stool ? footOf(stool) : null
    if (stoolFoot) more.push({ x0: stoolFoot[0][0] - OWNER_BELLY, z0: stoolFoot[0][1] - OWNER_BELLY, x1: stoolFoot[1][0] + OWNER_BELLY, z1: stoolFoot[1][1] + OWNER_BELLY })
    // (and the plate racks, as high as his head: between them and the root sacks, by the gate at the fridges, his head (0.62 across, wider than
    // he is with his hands drawn in) went 2 cm into the one by it, going for a drink and coming back with the empty; kept off them as far as his
    // head's wider, OWNER_HEAD)
    // (and the root sacks across the way from them, as far as his belly's wider: kept off the racks only, he went 2.5 cm into them)
    for (const [id, by] of [['platerack', OWNER_HEAD], ['platerack2', OWNER_HEAD], ['produce', OWNER_BELLY]] as const) {
      let o: THREE.Object3D | null = null
      scene.traverse((q) => { if (!o && q.userData?.editId === id && q.parent?.userData?.editId !== id) o = q })
      const fl = o ? footOf(o) : null
      if (fl) more.push({ x0: fl[0][0] - by, z0: fl[0][1] - by, x1: fl[1][0] + by, z1: fl[1][1] + by })
    }
    if (table) ownerSolids(solids, ids.indexOf('cooktable'), table[0], table[1], more)
    blocksMade.current = out
    blockIds.current = ids
    return out
  }
  /** where the waypoints set by hand are counted from (item 189): the kitchen's middle (not the keep-clear patches' first place, which goes
   * with the serving counter: a waypoint stays where it was put) */
  const viaHome = useMemo(() => {
    const k = kitchenOf(counters), c0 = counters[0]
    return c0.at.clone().addScaledVector(c0.along, (k.along[0] + k.along[1]) / 2).addScaledVector(c0.lay, (k.lay[0] + k.lay[1]) / 2).setY(0)
  }, [counters])
  /** the staff's places a way's ends are known by (item 189): each server's own place, the owner's, the sink, the racks, the plating place's
   * two sides; looked at afresh at most twice a second */
  const placesMemo = useRef({ at: -1e9, list: [] as { key: string; at: THREE.Vector3 }[] })
  const placesNow = () => {
    const now = performance.now()
    if (now - placesMemo.current.at > 500) {
      const pl = platingOf()
      placesMemo.current = { at: now, list: [...homes.map((h, i) => ({ key: `server-${i}`, at: h.at.clone().setY(0) })), { key: 'owner', at: ownerAt() },
        { key: 'sink', at: sinkFront() }, { key: 'rack-0', at: rackFront(0) }, { key: 'rack-1', at: rackFront(1) },
        { key: 'plate-out', at: pl.out.clone().setY(0) }, { key: 'plate-in', at: pl.in.clone().setY(0) }] }
    }
    return placesMemo.current.list
  }
  /** the waypoints set by hand for the way between the places `from` and `to` stand at (each within a step of one), nearest `from` first; none
   * for a way between any other two points */
  const viaStops = (from: THREE.Vector3, to: THREE.Vector3): THREE.Vector3[] => {
    const vias = getEdit().vias
    if (!Object.keys(vias).length) return []
    const places = placesNow()
    const near = (p: THREE.Vector3) => {
      let best: string | null = null, d = 0.35
      for (const q of places) { const e = Math.hypot(q.at.x - p.x, q.at.z - p.z); if (e < d) { d = e; best = q.key } }
      return best
    }
    const a = near(from), b = near(to)
    const ids = a && b && a !== b ? vias[`${a}>${b}`] ?? vias[`${b}>${a}`] : undefined
    if (!ids?.length) return []
    const dx = to.x - from.x, dz = to.z - from.z
    const along = (p: THREE.Vector3) => (p.x - from.x) * dx + (p.z - from.z) * dz
    return ids.map((id) => { const o = offsetOf(id); return viaHome.clone().add(new THREE.Vector3(o[0], 0, o[2])) }).sort((p, q) => along(p) - along(q))
  }
  /** a server's way across the kitchen's floor, round the cook's table and all that stands on it (game/kitchenPath); one between two of the
   * staff's places given waypoints by hand in edit mode goes through them in turn (item 189), each leg still round what's in the way */
  const kitchenRoute = (from: THREE.Vector3, to: THREE.Vector3): THREE.Vector3[] => {
    const c0 = counters[0], k = kitchenOf(counters)
    const back = ([a, l]: [number, number]) => c0.at.clone().addScaledVector(c0.along, a).addScaledVector(c0.lay, l).setY(0)
    const area = { x0: k.along[0], z0: k.lay[0], x1: k.along[1], z1: k.lay[1] }, blocks = kitchenBlocks()
    // (its two ends, where one's set inside a piece itself, moved out to stand up against it (game/kitchenPath's outOfPieces, item 333): no
    // way walks into or out of the middle of the warmer, the low rack or the cook table)
    const end = (v: THREE.Vector3) => { const q = flat(v), o = outOfPieces(q, blocks, PASS_ROOM); return o === q ? v : back(o) }
    const start = end(from)
    const stops = [start, ...viaStops(from, to), end(to)]
    let out: THREE.Vector3[] = []
    for (let i = 1; i < stops.length; i++) {
      // (no way round what's there even squeezed past it: the one through the least of it, not the straight line through it all (item 670,
      // the owner's 「注意一下動線，別讓腳色穿越」: a sack put down across a way, the servers' ways went straight through the warmer and the
      // serving counter))
      const a = flat(stops[i - 1]), b = flat(stops[i])
      let way = kitchenPath(a, b, area, blocks)
      if (!way) { way = kitchenPathThrough(a, b, area, blocks); if (import.meta.env.DEV) KITCHEN_THROUGH.n++ }
      // (items 1031, 1034: down the middle of a stretch narrower than a body and the room either side of it, not where the grid's squares put it)
      const sol = solidsMade.current
      way = midNarrowsAt(way, sol.solids, sol.rooms, NARROW_WAY)?.pts ?? way
      const leg = way.map(back)
      out = i === 1 ? leg : [...out, ...leg.slice(1)]
    }
    // (and from just where they stand: one at their place in a piece's reach (the third cook in his bay at the cook table) moved out to the
    // clear floor at the way's start, they set off from there, 0.7 away, a jump each time (item 411))
    if (start !== from && out.length && out[0].distanceTo(from.clone().setY(0)) > 0.02) out.unshift(from.clone().setY(0))
    return out
  }
  /** (items 1031, 1034) a way in the bar's frame drawn over to the middle of the narrow stretches it goes along between what stands on the
   * kitchen's floor and the till counter's end by the first gate (kitchenPath's midNarrowsAt): its points moved only across, their heights
   * as the way had them there; its own corners where they were unless moved, not round the first counter's frame and back (item 802: 0.4%
   * of the way from the counter's middle off) */
  const narrowWay = (path: THREE.Vector3[]): THREE.Vector3[] => {
    if (path.length < 2) return path
    kitchenBlocks()
    const sol = solidsMade.current
    if (!sol.solids.length) return path
    const fl = path.map((v) => flat(v)), m = midNarrowsAt(fl, sol.solids, sol.rooms, NARROW_WAY)
    if (!m) return path
    const c0 = counters[0], L: number[] = [0]
    for (let i = 1; i < fl.length; i++) L.push(L[i - 1] + Math.hypot(fl[i][0] - fl[i - 1][0], fl[i][1] - fl[i - 1][1]))
    return m.s.map((s, k) => {
      let i = 1
      while (i < L.length - 1 && L[i] < s - 1e-9) i++
      const t = L[i] - L[i - 1] > 1e-9 ? (s - L[i - 1]) / (L[i] - L[i - 1]) : 1
      const at = t >= 1 - 1e-9 ? path[i].clone() : t <= 1e-9 ? path[i - 1].clone() : path[i - 1].clone().lerp(path[i], t)
      const [da, dl] = m.by[k]
      return da || dl ? at.addScaledVector(c0.along, da).addScaledVector(c0.lay, dl) : at
    })
  }
  /** the paths' map (item 168, PathMap) filled: what's in the way, looked at afresh (it may have been moved in edit mode); the staff's usual
   * ways (from each one's place, and the owner's, to the sink, the racks and the plating place), worked out again only when that's changed;
   * the ways being walked; the customers' from the door to each seat */
  const pathsMap = useRef({ at: 0, sig: '', staff: [] as PathRoute[] })
  /** (item 659) the owner's mover, found once */
  const bossMover = useRef<THREE.Object3D | null>(null)
  /** (item 659 d's next) how long each server's been held back behind the owner (their pace's seconds) */
  const heldFor = useRef<number[]>([])
  /** how much of their step a server at `p` going `dir` (the bar's frame) holds back for the owner just ahead on their line (0 .. 1) */
  /** (item 1133) whether where server `wi`'s way ends is someone else's just now: another server stood there (within a body's width of it), or
   * on their own way to the same place and nearer it (they're there first); straight-line nearness, those near enough to matter */
  // (item 1133, its third batch: `wi` PLATER_KEY, the plater's own way; and the plater stood there, or on their way to it and nearer, has it
  // as a server would (the third cook setting a dish down at the serving counter, and a server come for a plate where they stood: 0.03 apart))
  const placeTaken = (wi: number, w: { pos: THREE.Vector3; path: THREE.Vector3[] }) => {
    const end = w.path[w.path.length - 1]
    if (!end) return false
    const mine = Math.hypot(w.pos.x - end.x, w.pos.z - end.z)
    const has = (at: THREE.Vector3, path: THREE.Vector3[], going: boolean) => {
      const theirs = Math.hypot(at.x - end.x, at.z - end.z)
      if (theirs < STAFF_R * 0.8) return true
      const oEnd = path[path.length - 1]
      return going && !!oEnd && theirs < mine && theirs < 1.2 && Math.hypot(oEnd.x - end.x, oEnd.z - end.z) < STAFF_R * 0.8
    }
    if (STAFF_FOLLOW.on && wi !== PLATER_KEY && platerObj.current?.visible) {
      const g = staffGoing.current.get(PLATER_KEY)
      if (has(platerRun.current.pos, platerRun.current.path, !!g && g.vx * g.vx + g.vz * g.vz > FOLLOW_SAME * FOLLOW_SAME)) return true
    }
    return waiters.current.some((o, j) => j !== wi && !!waiterObjs.current[j]?.visible && has(o.pos, o.path, true))
  }
  /** (item 1133, its third batch) how each of the staff walking went the frame before (the bar's frame, a second): the servers by their
   * index, the plater as PLATER_KEY; whether they're to be seen; whom each is keeping back behind just now (-1 none: the one behind keeps
   * back, never the two for each other) */
  // (`waitedAt`: when they last stood waiting short of a place someone else had (placeTaken's), performance.now()'s: in line for it)
  // (item 1133, its seventh batch: `hx`, `hz`: where their way has them, less their step aside for the staff coming at them (headOnStep's),
  // and `hvx`, `hvz` how that went; seen from there, each steps aside the whole of what's needed, not less what the other's stepped already)
  /** (item 1133) a piece carried on a tray at `now` (the shop's) this frame: the piece itself moved on there with its plate, from where the
   * kitchen (Roasting, mounted before this) drew it this frame (the place given it the frame before), and its place given for the next */
  const carryTo = (key: string, now: THREE.Vector3) => {
    const used = SERVICE.carried.get(key), node = CARRIED_NODES.get(key)
    if (CARRY_SYNC.on && used && node) node.position.add(CARRY_D.subVectors(now, used))
    SERVICE.carried.set(key, now)
  }
  const staffGoing = useRef(new Map<number, { x: number; z: number; vx: number; vz: number; shown: boolean; behind: number; waitedAt: number; hx: number; hz: number; hvx: number; hvz: number }>())
  /** (item 1133, its third batch) how much of their step one of the staff (`me`: a server's index, or PLATER_KEY) at `p` going `dir` (the bar's
   * frame) holds back for another walking just ahead on their line the same way, or stood in line there for a place (0 .. 1): a body's
   * length behind them at the most (two sent to the one place both waited a body's length short of it, in each other: 0.01 apart) */
  const followHold = (p: THREE.Vector3, dir: THREE.Vector3, me: number) => {
    let most = 0, whom = -1
    const nowMs = performance.now()
    if (!STAFF_FOLLOW.on) return 0
    for (const [k, o] of staffGoing.current) {
      if (k === me || !o.shown || o.behind === me) continue
      const rx = o.x - p.x, rz = o.z - p.z, along = rx * dir.x + rz * dir.z
      // (two whose ways meet side by side, neither ahead: the one with the higher key gives way (the plater's coming home and a server's on
      // their way to the soup met at a point and went on in each other, 0.01 apart))
      if (along <= (k < me ? -FOLLOW_TIE : 0) || along > FOLLOW_AHEAD || Math.abs(rx * dir.z - rz * dir.x) > FOLLOW_SIDE) continue
      if (o.vx * dir.x + o.vz * dir.z < FOLLOW_SAME && nowMs - o.waitedAt > IN_LINE_MS) continue
      const h = Math.max(0, Math.min(1, 1 - (along - FOLLOW_STOP) / (FOLLOW_AHEAD - FOLLOW_STOP)))
      if (h > most) { most = h; whom = k }
    }
    const mine = staffGoing.current.get(me)
    if (mine) mine.behind = whom
    return most
  }
  /** (item 1459) the bar's gates' lines in its own frame (gateTurn's GateLine: across to the kitchen's side, along it, the doorway's half width
   * and a hand more), in GATE_TURNS' order */
  const gateLines = useMemo<GateLine[]>(() => (!given ? [] : counters.slice(0, BAR_GATES.length).map((c, i) => {
    const g = BAR_GATES[i], { mid } = gateOf(c, g), ln = Math.hypot(c.lay.x, c.lay.z) || 1, an = Math.hypot(c.along.x, c.along.z) || 1
    return { x: mid.x, z: mid.z, lx: c.lay.x / ln, lz: c.lay.z / ln, ax: c.along.x / an, az: c.along.z / an, half: g.w / 2 + GATE_HALF_MORE }
  })), [counters, given])
  /** (item 1459) server `wi` (the second cook out helping, the owner serving) on their way `path`, `d` along it (from its end, `back`: their way
   * back): 1 to stand a step outside one of the bar's gates while someone's coming through it the other way, or just ahead through it the same
   * way (game/staff/gateTurn); else 0 */
  const gateHold = (wi: number, path: THREE.Vector3[], d: number, step: number, back = false) => {
    if (!gateLines.length) return 0
    const ease = gateEase.current
    if (!gatesGo(GATE_TURNS, crewAt(wi)?.id ?? WAITER_KEYS[wi] ?? 'waiter', path, null, gateLines, d, scale, performance.now() / 1000, step, back)) { ease.set(wi, GATE_TURN.ease); return 1 }
    // (let on after waiting: up to their pace again over a fifth of a second)
    const e = ease.get(wi) ?? 0
    if (e <= 0) return 0
    const left = Math.max(0, e - step)
    ease.set(wi, left)
    return left / GATE_TURN.ease
  }
  /** (item 1459) how much of a fifth of a second's getting going again each server has left after waiting at a gate */
  const gateEase = useRef(new Map<number, number>())
  /** (item 1133, its fifth batch) the cooks stood at their work in the kitchen this frame (the bar's frame; the first `standingN`), where
   * each of the kitchen's people was the frame before, and each server's step aside past them as it is now */
  const standingCooks = useRef<{ x: number; z: number; o?: THREE.Object3D }[]>([])
  /** (item 1133, its ninth batch) whom each server last squeezed past behind (their figure), and when (performance.now()'s); how far the
   * plater's leaned in out of the way of one squeezing past behind them, eased */
  const squeezed = useRef(new Map<number, { o: THREE.Object3D; at: number }>())
  const platerTuck = useRef(0)
  /** (item 1133, its tenth batch) where each server's bowls being taken up off the counter were drawn (the bar's frame: the rice's, else the
   * soup's), and on which of the frames (headTick's): their right hand to it */
  const bowlHand = useRef(new Map<number, THREE.Vector3>())
  const bowlHandTick = useRef(new Map<number, number>())
  /** (item 1133, its twelfth batch) where the tokkuri being taken up or set down was drawn (the bar's frame), on which frame (headTick's), for
   * which server: their right hand to it */
  const sakeHand = useRef({ at: new THREE.Vector3(), tick: -9, server: -1 })
  /** (item 1133, its ninth batch) server `wi` squeezing past behind the cook `o` at their work, no room to step aside: the cook leans in out of
   * their way (SQUEEZE_BY), and once a pass the server says so (crewBehind) */
  const squeezePast = (wi: number, o: THREE.Object3D | undefined) => {
    if (!o || !STAFF_SQUEEZE.on) return
    const now = performance.now()
    SQUEEZE_BY.set(o, now + SQUEEZE_HOLD_MS)
    const was = squeezed.current.get(wi)
    if (was && was.o === o && now - was.at < SQUEEZE_AGAIN_MS) { was.at = now; return }
    squeezed.current.set(wi, { o, at: now })
    const id = crewAt(wi)?.id
    if (id) crewBehind(lang, id, staffIdOf(o))
  }
  const standingN = useRef(0)
  const cookWas = useRef(new WeakMap<THREE.Object3D, { x: number; z: number }>())
  const pastOff = useRef(new Map<number, { x: number; z: number }>())
  /** whether one can be at (x, z) (the bar's frame) in the kitchen clear of what stands on its floor (kitchenBlocks: each grown by the room
   * one walking by it needs), and whether it's in the kitchen at all */
  const inKitchenArea = (v: THREE.Vector3) => {
    // (item 1342: as flat() has it, but no pair made: it's asked for those about the kitchen, every frame)
    const c0 = counters[0], d = KITCHEN_D.copy(v).sub(c0.at), a = d.dot(c0.along), l = d.dot(c0.lay)
    return a >= kitchen.along[0] && a <= kitchen.along[1] && l >= kitchen.lay[0] && l <= kitchen.lay[1]
  }
  /** how far one can step that way (sx, sz) from `p` (the bar's frame) before they'd touch what stands against the first counter's wall, or,
   * the other way, the first counter's stools (a body's half width (CROWD_R's) and 2 cm from either); no end to it if neither is that way
   * (item 1133: the crowd's, lifted out to be shared with the staff's passing each other; what's against the wall measured by the crowd) */
  const aisleRoom = (p: { x: number; z: number }, sx: number, sz: number) => {
    const wallC = counters[0], keep = wallKeep.current, R = CROWD_R
    if (!wallC || !keep.boxes.length) return Infinity
    const toWall = -(sx * wallC.lay.x + sz * wallC.lay.z)
    if (Math.abs(toWall) <= 1e-3) return Infinity
    const dx = p.x - wallC.at.x, dz = p.z - wallC.at.z
    const al = dx * wallC.along.x + dz * wallC.along.z, ly = dx * wallC.lay.x + dz * wallC.lay.z
    let room = Infinity
    if (toWall > 0) { for (const b of keep.boxes) if (al >= b.a0 - R / 2 && al <= b.a1 + R / 2 && ly > b.front - WALL_PAST) room = Math.min(room, Math.max(0, ly - (b.front + R / 2 + 0.02)) / toWall) }
    else if (stoolLine && ly < stoolLine.back && al >= stoolLine.a0 && al <= stoolLine.a1) room = Math.max(0, stoolLine.back - R / 2 - 0.02 - ly) / -toWall
    return room
  }
  /** (item 1462) the crowd's: that, and the sliding door's leaves; and where one's to step to kept out of them */
  const crowdRoom = (f: Going, sx: number, sz: number) => Math.min(aisleRoom(f, sx, sz), given ? roomAtDoor(counters, f, sx, sz) : Infinity)
  const crowdOff = (f: Folk) => {
    if (f.ax === 0 && f.az === 0) return
    if (counters[0]) offWall(counters[0], wallKeep.current.boxes, CROWD_R / 2, f)
    if (given) offDoor(counters, f)
  }
  /** (item 1462) whether one stopped before the sliding door, going `out` or coming in, lets someone through it first, going the other way (slideDoor's doorTaken) */
  const doorWaits = (out: boolean, waited: number) => {
    const was = crowd.current.was
    for (const o of shown) if (o.phase === (out ? 'enter' : 'leave') && firstThrough(counters, was.get(o.id), out, waited)) return true
    for (const v of visitors.current.values()) if (v.phase === (out ? 'in' : 'out') && firstThrough(counters, was.get(visitorKey(v.id)), out, waited)) return true
    // (and the staff on their way in or out through it, who stop for no one either, as the stock keeper: those coming the other way, as the crowd had them the frame
    // before. Going out, one stopped just in from it waited (item 1462) for any of the staff about it, those going out behind them too, stood in their way out, and
    // was walked through, 0.04 apart, at closing)
    const c = crowd.current
    for (let i = 0; i < c.n; i++) if (c.list[i].trip && staffThrough(counters, c.list[i], out)) return true
    return staffThrough(counters, was.get(STOCKER_KEY), out)
  }
  /** (item 1133, its seventh batch) each walker's step aside for the staff coming at them or stood on their way, as it is now (a server's
   * index, or PLATER_KEY); this frame's count (headTick: the staff's going noted); when each last stepped aside so (headStepped: the other
   * steps aside too, half of it theirs); which way each steps for whom as they first met (the bar's frame), kept till they're by */
  const headOff = useRef(new Map<number, { x: number; z: number }>())
  const headTick = useRef(0)
  const headStepped = useRef(new Map<number, number>())
  const headSide = useRef(new Map<number, { x: number; z: number; at: number }>())
  /** (item 1491) when each last stood waiting at one of the bar's gates for those coming through it (gateHold) as it stepped aside: the frame's count */
  const headWaits = useRef(new Map<number, number>())
  /** (item 1133, its seventh batch) all those a walker steps aside for this frame, built as the staff's going is noted: the staff going (where
   * their ways have them, less their steps; `steps`: a server or the plater, who step aside too), the cooks walking in the kitchen and the
   * stock keeper (who don't); keyed as the staff's going is, a cook by their figure's id past COOK_KEY, the stock keeper by STOCKER_KEY; and
   * where the stock keeper was the frame before */
  // (item 1393: `trip`, one of them on their way in or out, who steps aside by their own rule)
  // (item 1406: `bar`, a server stood square at a place or going sideways along the bar, with more of them out behind than one walking by)
  const headOthers = useRef<{ key: number; x: number; z: number; vx: number; vz: number; steps: boolean; trip: boolean; bar: boolean }[]>([])
  const headOthersN = useRef(0)
  /** (item 1406) whether a server (their index) is stood at the bar at a place, or going sideways along it */
  const atBar = (k: number) => { const w = waiters.current[k]; return !!w && AT_SQUARE.has(w.phase) }
  /** (item 1406) those waiting to go by behind a server at the first counter (keyed as the crowd has them: a customer's id, one off to the bench, a
   * server): how far along it they are, which way they're going, how long they've waited (s of the shop's), on which frame (headTick's) */
  const barLine = useRef(new Map<number, { al: number; sg: number; t: number; f: number }>())
  /** (item 1406) how much of their walk one at `p` (the bar's frame), going the way they face (`yaw`), holds back for a server at the bar ahead of them,
   * with no room to go by behind them there (barWipe's holdBehind; aisle's aisleShort): 0 none, 1 stood */
  const holdAtBar = (key: number, p: THREE.Vector3, yaw: number, step: number) => {
    const c = counters[0], boxes = wallKeep.current.boxes, line = barLine.current, ht = headTick.current, had = line.get(key)
    // (not asked about the frame before, gone on to something else meanwhile: not waiting since then)
    const was = had && had.f >= ht - 1 ? had : undefined
    let ahead = Infinity, at = 0, al = 0, sg = 1
    if (stoolLine && boxes.length) {
      const dx = p.x - c.at.x, dz = p.z - c.at.z, f = Math.sin(yaw) * c.along.x + Math.cos(yaw) * c.along.z
      al = dx * c.along.x + dz * c.along.z; sg = f < 0 ? -1 : 1
      if (Math.abs(f) > 0.5 && Math.abs(dx * c.lay.x + dz * c.lay.z + aisleOf(c)) < BAR_LANE) {
        const ws = waiters.current
        for (let i = 0; i < ws.length; i++) {
          const x = ws[i], n = AT_SQUARE.has(x.phase) || INTO_SQUARE.has(x.phase) ? x.seat : x.put ? x.put.seat : -1
          // (at the bar, or a step from it on their way in to it or out)
          if (key === -1 - i || n < 0 || seats[n]?.counter !== 0 || (!AT_SQUARE.has(x.phase) && offSquare(x.pos, n) > BAR_STEP)) continue
          const a = (x.pos.x - c.at.x) * c.along.x + (x.pos.z - c.at.z) * c.along.z, to = (a - al) * sg
          if (to > 0 && to < ahead && aisleShort(boxes, -SQUARE_BACK - BAR_BACK, stoolLine.a0, stoolLine.a1, CROWD_R / 2, 0, a) > BAR_SHORT) { ahead = to; at = a }
        }
      }
    }
    if (ahead === Infinity) { if (had) line.delete(key); return 0 }
    let n = 0
    for (const [k, x] of line) {
      if (x.f < ht - 1) line.delete(k)
      else if (k !== key && x.sg === sg && (x.al - al) * sg > 0 && (at - x.al) * sg > 0) n++
    }
    const h = holdBehind(ahead, n, was?.t ?? 0)
    if (h <= 0 && !was) return 0
    const e = was ?? { al: 0, sg: 1, t: 0, f: 0 }
    e.al = al; e.sg = sg; e.f = ht
    if (h > 0.5) e.t += step
    if (!was) line.set(key, e)
    return h
  }
  const stockerWas = useRef({ x: 0, z: 0, seen: false })
  /** (item 1133, its seventh batch) the step aside of `me` (a server's index, or PLATER_KEY) at `p` (where their way has them) going `dir`,
   * `d` along a way `len` long, for the others of the staff (headOthers: where their ways have them): one walking at them on their line, or
   * stood on it ahead, from as they come up till they're HEAD_BACK by; to the side they'll pass on as they first met (away from them; dead
   * on, their own right, or for one who won't step aside, whichever side there's room), as far as a body's width between the two needs
   * (HEAD_R; barWipe's BAR_APART by one at the bar), half of it if the other steps aside too; as far as there's room (in the kitchen, roomAt; in the first counter's aisle,
   * aisleRoom; else HEAD_MOST); less near either end of their way; eased at PAST_V. `waiting`: stood waiting at one of the bar's gates
   * (gateHold) for those coming through it: the whole of it, however near either end of their way, and not half (item 1491); and with one of
   * the two waiting so, to the other side from the one the other's taken already, if it has */
  const headOnStep = (p: THREE.Vector3, dir: THREE.Vector3, d: number, len: number, me: number, step: number, waiting = false) => {
    let off = headOff.current.get(me)
    if (!off) { off = { x: 0, z: 0 }; headOff.current.set(me, off) }
    if (d >= len) { off.x = 0; off.z = 0; return PAST_NONE }
    const ht = headTick.current
    headStepped.current.set(me, ht)
    if (waiting) headWaits.current.set(me, ht)
    let wx = 0, wz = 0, want = 0
    // (item 1491: stood waiting at one of the bar's gates, the whole of their step aside however near where they set off (by the first gate
    // the server's place is 1.71 in from its line, a step behind where they wait, 1.5) and not halved for one coming who'd step aside too
    // (who may be near the end of their own way, stepping little): the second cook in from a round of the floor went through a server
    // waiting there to go out, 8 cm between their middles; waiting to go out himself, he stood 32 cm from the server stood at his place)
    const fade = waiting ? 1 : Math.min(1, Math.max(0, (len - d - 0.05) / PAST_END), Math.max(0, d / PAST_END))
    if (STAFF_PASS.on && fade > 0) {
      const nx = dir.z, nz = -dir.x, inK = inKitchenArea(p)
      const hos = headOthers.current
      for (let i = 0; i < headOthersN.current; i++) {
        const o = hos[i], k = o.key
        if (k === me) continue
        const rx = o.x - p.x, rz = o.z - p.z, along = rx * dir.x + rz * dir.z, across = rx * nx + rz * nz, apart = o.bar ? BAR_APART : HEAD_R
        if (Math.abs(across) >= apart || along <= -HEAD_BACK) continue
        // (walking at them, or stood (a server at a seat, the plater at their station): not one going the same way (the one behind keeps
        // back: followHold), nor across and off)
        const stood = o.bar || o.vx * o.vx + o.vz * o.vz < HEAD_STOOD_V * HEAD_STOOD_V
        if (!stood && o.vx * dir.x + o.vz * dir.z > -FOLLOW_SAME) continue
        if (along > (stood ? HEAD_STOOD_AHEAD : HEAD_AHEAD)) continue
        // (half of it each when they step aside too: walking at them, and stepping aside so this frame or the last)
        const both = !waiting && o.steps && !stood && (headStepped.current.get(k) ?? -9) >= ht - 1
        const need = (apart - Math.abs(across)) * (both ? 0.5 : 1) * fade
        const key = (me + 2) * 1e9 + k + 2
        let side = headSide.current.get(key)
        if (!side || side.at < ht - 2) {
          // (away from them; dead on, their own right (-n: they face +dir), or by one who won't step aside, whichever side has the room)
          let sg = across > 0.02 ? -1 : across < -0.02 ? 1 : -1
          if (!both && Math.abs(across) <= 0.02 && inK && !roomAt(p.x + nx * sg * need, p.z + nz * sg * need)) sg = -sg
          // (item 1491: one of the two stood waiting at a gate, and the other's taken its side for this one already: the other way round from
          // that. They took them at different moments: the one waiting saw the other coming while still a little to one side and stepped away
          // from that, the other, dead on by the time it was near enough to the one stood there, to its own right, the same way, and walked
          // into the one waiting there, 1.5 cm between their middles (tests/e2e/_gatewait1491.mjs outside git))
          const theirs = GATE_SWITCH.wait && (waiting || (headWaits.current.get(k) ?? -9) >= ht - 1) ? headSide.current.get((k + 2) * 1e9 + me + 2) : undefined
          if (theirs && theirs.at >= ht - 1) sg = nx * theirs.x + nz * theirs.z > 0 ? -1 : 1
          side = { x: nx * sg, z: nz * sg, at: ht }
          headSide.current.set(key, side)
        }
        side.at = ht
        // (item 1393: past one of them on their way in or out, who steps aside too: on the side they're on as the two are now)
        if (o.trip && Math.abs(across) > TRIP_ACROSS) { const sg = across > 0 ? -1 : 1; side.x = nx * sg; side.z = nz * sg }
        let k2 = need
        if (inK) { while (k2 > 0.02 && !roomAt(p.x + side.x * k2, p.z + side.z * k2)) k2 *= 0.5; if (k2 <= 0.02) k2 = 0 }
        else k2 = Math.min(k2, aisleRoom(p, side.x, side.z), HEAD_MOST)
        if (k2 <= want) continue
        want = k2; wx = side.x * k2; wz = side.z * k2
      }
    }
    const most = PAST_V * step, tx = wx - off.x, tz = wz - off.z, t = Math.hypot(tx, tz), f = t > most ? most / t : 1
    off.x += tx * f; off.z += tz * f
    return off
  }
  const roomAt = (x: number, z: number) => {
    const [a, l] = flat(PAST_W.set(x, 0, z))
    if (a < kitchen.along[0] || a > kitchen.along[1] || l < kitchen.lay[0] || l > kitchen.lay[1]) return false
    for (const r of kitchenBlocks()) if (a > r.x0 && a < r.x1 && l > r.z0 && l < r.z1) return false
    return true
  }
  /** (item 1133, its fifth batch) server `wi`'s step aside at `p` going `dir`, `d` along a way `len` long: away from the cooks stood at their
   * work by their way, as far as there's room for it, eased; nothing (and let go of) once they're there */
  const pastStep = (p: THREE.Vector3, dir: THREE.Vector3, d: number, len: number, wi: number, step: number) => {
    let off = pastOff.current.get(wi)
    if (!off) { off = { x: 0, z: 0 }; pastOff.current.set(wi, off) }
    if (d >= len) { off.x = 0; off.z = 0; return PAST_NONE }
    let wx = 0, wz = 0, want = 0
    const fade = Math.min(1, Math.max(0, (len - d - 0.05) / PAST_END))
    if (STAFF_PAST.on && fade > 0 && roomAt(p.x, p.z)) {
      const nx = dir.z, nz = -dir.x, sc = standingCooks.current
      for (let i = 0; i < standingN.current; i++) {
        const rx = sc[i].x - p.x, rz = sc[i].z - p.z
        const along = rx * dir.x + rz * dir.z, across = rx * nx + rz * nz
        if (along < -PAST_BACK || along > PAST_R || Math.abs(across) >= PAST_R) continue
        const need = (PAST_R - Math.abs(across)) * fade
        // (away from them; dead on their way, to whichever side has the room)
        let sg = across > 0.02 ? -1 : across < -0.02 ? 1 : 0
        if (sg === 0) sg = roomAt(p.x + nx * need, p.z + nz * need) ? 1 : -1
        let k = need
        while (k > 0.02 && !roomAt(p.x + nx * sg * k, p.z + nz * sg * k)) k *= 0.5
        // (item 1133, its ninth batch: short of the room to go by them, coming up to them: squeezing past behind them)
        if (need - (k > 0.02 ? k : 0) > SQUEEZE_SHORT && along > -0.05 && along < SQUEEZE_AHEAD) squeezePast(wi, sc[i].o)
        if (k <= 0.02 || k <= want) continue
        want = k; wx = nx * sg * k; wz = nz * sg * k
      }
    }
    const most = PAST_V * step, tx = wx - off.x, tz = wz - off.z, t = Math.hypot(tx, tz), f = t > most ? most / t : 1
    off.x += tx * f; off.z += tz * f
    return off
  }
  const serverHold = (p: THREE.Vector3, dir: THREE.Vector3, wi: number, adv: number) => {
    const b = bossMover.current ?? (bossMover.current = scene.getObjectByName('BossFollow') ?? null)
    if (!SERVER_HOLD.on || !b?.parent || !b.visible || !frame.current) return 0
    frame.current.worldToLocal(b.getWorldPosition(SERVER_HOLD_AT))
    const rx = SERVER_HOLD_AT.x - p.x, rz = SERVER_HOLD_AT.z - p.z
    const along = rx * dir.x + rz * dir.z, side = Math.abs(rx * dir.z - rz * dir.x)
    if (along <= 0 || along > SERVER_HOLD_AHEAD || side > SERVER_HOLD_SIDE) { heldFor.current[wi] = 0; return 0 }
    const was = heldFor.current[wi] ?? 0
    if (was > SERVER_HOLD_MOST) return 0
    heldFor.current[wi] = was + adv
    return Math.max(0, Math.min(1, 1 - (along - SERVER_HOLD_STOP) / (SERVER_HOLD_AHEAD - SERVER_HOLD_STOP)))
  }
  /** (item 629) where the map's ways go through something at a body's middle height (bar's FLOOR_CHECK, the shop's floor map, made with
   * the editor's map of the ways shown): along each way every 3 cm, but its first and last 12 (where one stands at a thing to use it) and
   * a customer's last step (onto their stool); each stretch of it in something, and the piece it's in (at its middle, or where it runs in
   * or out: the editor's id for it, '' for a wall or a step) */
  const crossingsOf = (routes: PathRoute[]): PathCross[] => {
    const check = FLOOR_CHECK.inSomething, whose = FLOOR_CHECK.pieceAt
    if (!check) return []
    const out: PathCross[] = []
    for (const r of routes) {
      const pts = r.kind === 'guest' ? r.pts.slice(0, -1) : r.pts
      if (pts.length < 2) continue
      const end = pathLength(pts) - 0.12
      let d0 = -1, d1 = -1
      // (a stretch three looks long or more: a way's corner cut across a thing's edge isn't through it)
      const close = () => {
        if (d1 - d0 > 0.05) {
          const a = alongPath(pts, d0).p.setY(0), b = alongPath(pts, d1).p.setY(0), mid = alongPath(pts, (d0 + d1) / 2).p.setY(0)
          out.push({ who: r.who, key: r.key ?? r.to, a, b, piece: whose?.(mid) || whose?.(a) || whose?.(b) || '' })
        }
        d0 = d1 = -1
      }
      for (let d = 0.12; d <= end + 1e-6; d += 0.03) {
        if (check(alongPath(pts, d).p.setY(0))) { if (d0 < 0) d0 = d; d1 = d }
        else if (d0 >= 0) close()
      }
      if (d0 >= 0) close()
    }
    return out
  }
  /** when the serving counter's marks were last read */
  const serveRead = useRef(0)
  const mapPaths = (now: number) => {
    if (now - pathsMap.current.at < 500) return
    pathsMap.current.at = now
    blocksMade.current = null
    const blocks = kitchenBlocks()
    const c0 = counters[0]
    const back = (a: number, l: number) => c0.at.clone().addScaledVector(c0.along, a).addScaledVector(c0.lay, l).setY(0)
    PATH_MAP.blocks = blocks.map((r, i) => ({ id: blockIds.current[i] ?? '', pts: [back(r.x0, r.z0), back(r.x1, r.z0), back(r.x1, r.z1), back(r.x0, r.z1)] }))
    // (and the waypoints set by hand, where each stands: a way given one, or one moved, is worked out again (item 189))
    const vias = getEdit().vias
    const sig = blocks.map((r) => [r.x0, r.z0, r.x1, r.z1].map((v) => v.toFixed(2)).join()).join('|') + '#'
      + Object.entries(vias).map(([key, ids]) => `${key}:${ids.map((id) => offsetOf(id).map((v) => v.toFixed(2)).join()).join(';')}`).join('|')
    if (sig !== pathsMap.current.sig) {
      pathsMap.current.sig = sig
      placesMemo.current.at = -1e9
      // (and where each server stands looked at again with it: a piece moved onto one's place (item 670))
      clearHomes.current.clear()
      const pl = platingOf()
      // (each named: whose, from where to where (item 189))
      // (from where each server really stands: their place stepped clear of what's on the floor (clearHome), as they walk from it; the place
      // as set (under the warmer, item 333) drew a way through it that nobody walked)
      const from = [...homes.map((h, i) => ({ who: `server-${i}`, at: (clearHome(i) ?? h).at })), { who: 'owner', at: ownerAt() }]
      const to = [{ key: 'sink', at: sinkFront() }, { key: 'rack-0', at: rackFront(0) }, { key: 'rack-1', at: rackFront(1) }, { key: 'plate-out', at: pl.out }, { key: 'plate-in', at: pl.in }]
      pathsMap.current.staff = from.flatMap((a) => to.map((b): PathRoute => ({ kind: 'staff', who: a.who, from: a.who, to: b.key, key: `${a.who}>${b.key}`, pts: kitchenRoute(a.at, b.at) })))
    }
    const live: PathRoute[] = []
    const walking = (who: string, pts: THREE.Vector3[]) => { if (pts.length > 1) live.push({ kind: 'live', who, from: '', to: '', pts }) }
    waiters.current.forEach((w, i) => { if (w.phase !== 'idle') walking(ownerServes ? 'owner' : `server-${i}`, w.path) })
    if (platerRun.current.phase !== 'idle') walking('plater', platerRun.current.path)
    if (bossWash.current) walking('owner', bossWash.current.path)
    const guestWays = seats.map((st, n): PathRoute => ({ kind: 'guest', who: 'guest', from: 'door', to: `seat-${n}`, pts: pathTo(counters, st) }))
    PATH_MAP.routes = [...pathsMap.current.staff, ...live, ...guestWays]
    // (item 629, the owner's 「動線看一下，編輯器應表明避免穿越傢俱」: each way's stretches that go through something at a body's middle height,
    // and what they go through, for the map to draw red and name)
    // (kept as they were while the floor's check is made again (just after a piece is moved): not gone for a moment and back, their tags with
    // them (the Tester window's))
    const tc = performance.now()
    if (FLOOR_CHECK.inSomething) PATH_MAP.cross = crossingsOf(PATH_MAP.routes)
    if (import.meta.env.DEV) Object.assign(window, { __crossMs: performance.now() - tc })
    // (the places named on the floor: the staff's own and where they go, the door, each seat at its way's end)
    PATH_MAP.places = [...placesNow(), ...(guestWays.length ? [{ key: 'door', at: guestWays[0].pts[0] }] : []), ...guestWays.map((g) => ({ key: g.to, at: g.pts[g.pts.length - 1] }))]
    PATH_MAP.home = viaHome
    PATH_MAP.v++
  }
  /**
   * The serving counter's place (item 167, the owner's red box): in the corridor between the cook table and the freezer, its middle midway
   * across between the two (as they really reach, not the room left round them) and along at the freezer's middle, square to the cook table;
   * measured once both are found (not a number set blind), then kept (moved by hand in edit mode, it's the edit's)
   */
  const [servePlace, setServePlace] = useState<{ at: THREE.Vector3; yaw: number } | null>(null)
  /** the keep-clear patches (item 168), and where a new one's first put down: the serving counter's side, toward the cook table, else the
   * kitchen's middle */
  const zoneHome = useMemo(() => {
    if (servePlace) return servePlace.at.clone().add(new THREE.Vector3(Math.sin(servePlace.yaw), 0, Math.cos(servePlace.yaw)).multiplyScalar(0.45))
    const k = kitchenOf(counters), c0 = counters[0]
    return c0.at.clone().addScaledVector(c0.along, (k.along[0] + k.along[1]) / 2).addScaledVector(c0.lay, (k.lay[0] + k.lay[1]) / 2).setY(0)
  }, [servePlace, counters])
  /** when it was last measured, and how many times running it's come out the same */
  const placeTry = useRef({ at: 0, same: 0 })
  const placeServe = () => {
    // (measured once a second till it's come out the same twice (the freezer's own place is put on it a moment after the page comes
    // up: measured at once, the counter stood by the sink, a quarter under the floor), and all the while in edit mode, where they may move)
    const now = performance.now()
    if (now - placeTry.current.at < 1000 || (placeTry.current.same >= 2 && !getEdit().on)) return
    placeTry.current.at = now
    blocksMade.current = null
    const blocks = kitchenBlocks(), ids = blockIds.current
    const t = blocks[ids.indexOf('cooktable')], fz = blocks[ids.indexOf('freezer')]
    // (not both found yet: looked at again in a second, not kept so for the day)
    if (!t || !fz) { blocksMade.current = null; return }
    // (the floor it stands on: the dais the freezer stands on, as high as the freezer's foot)
    let fo: THREE.Object3D | null = null
    scene.traverse((o) => { if (!fo && o.userData?.editId === 'freezer') fo = o })
    const f = frame.current
    if (!fo || !f) return
    const foot = f.worldToLocal(new THREE.Box3().setFromObject(fo).min).y
    const c0 = counters[0]
    // (which side of the cook table the freezer's on, across it: the corridor's between the table's edge and the freezer's front)
    // (the freezer's own room taken off its block, item 1031: the counter put where it was, between the two as they really reach)
    const fzRoom = BELLY_ROOM.freezer ?? PASS_ROOM
    const tableEdge = fz.z0 > t.z1 ? t.z1 - PASS_ROOM : t.z0 + PASS_ROOM, freezerFront = fz.z0 > t.z1 ? fz.z0 + fzRoom : fz.z1 - fzRoom
    const a = (fz.x0 + fz.x1) / 2, l = (tableEdge + freezerFront) / 2
    const at = c0.at.clone().addScaledVector(c0.along, a).addScaledVector(c0.lay, l).setY(foot)
    // (its long side along the table, its front (+z) toward the cook table: the side the servers come by)
    const toTable = c0.lay.clone().multiplyScalar(fz.z0 > t.z1 ? -1 : 1)
    const yaw = Math.atan2(toTable.x, toTable.z)
    if (servePlace && servePlace.at.distanceTo(at) < 0.005 && Math.abs(servePlace.yaw - yaw) < 1e-3) { placeTry.current.same++; return }
    placeTry.current.same = 0
    setServePlace({ at, yaw })
  }
  // (the crew's way home goes round the same things: Roasting asks for it as they leave)
  useEffect(() => {
    KITCHEN_ROUTE.route = (from, to) => kitchenRoute(from, to)
    // (items 1031, 1034: the stock keeper's way in through the first gate down the middle by the till counter's end)
    KITCHEN_ROUTE.narrow = (path) => narrowWay(path)
    // (and where to stand clear of it all: the third cook's place was under the warming counter put where he stood)
    KITCHEN_ROUTE.clear = (at) => {
      const blocks = kitchenBlocks()
      if (!blocks.length) return at.clone()
      const [a, l] = standClear(flat(at), blocks), c0 = counters[0]
      return c0.at.clone().addScaledVector(c0.along, a).addScaledVector(c0.lay, l).setY(at.y)
    }
    // (and how far a place is into it, asked in the kitchen's own frame (item 802: the owner walked by the keys). Not by `clear` giving the
    // place back: turned back into the bar's frame it missed the place itself by 0.4% of its way from the first counter's middle (up to
    // 0.02), the counters' axes not quite a unit long (0.81, 0.59), and no place was ever clear)
    KITCHEN_ROUTE.inside = (at) => {
      const [a, l] = flat(at)
      let deep = 0
      for (const r of kitchenBlocks()) if (a > r.x0 && a < r.x1 && l > r.z0 && l < r.z1) deep = Math.max(deep, Math.min(a - r.x0, r.x1 - a, l - r.z0, r.z1 - l))
      return deep
    }
    return () => { KITCHEN_ROUTE.route = null; KITCHEN_ROUTE.clear = null; KITCHEN_ROUTE.inside = null; KITCHEN_ROUTE.narrow = null }
  })

  // the plates: those out at the seats (or on their way), and the two stacks
  const [, setTick] = useState(0)
  const redraw = () => setTick((n) => n + 1)
  /** the places with soy in their dish just now, a bit a seat (seatSoys) */
  const soyMask = useRef(0)
  const runs = useRef<PlateRun[]>([])
  if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __plateRuns: runs })
  /** the plating place's carrier dishes (one a slot) */
  const carriers = useRef<(THREE.Group | null)[]>([])
  const runSeq = useRef(0)
  const runObjs = useRef(new Map<number, THREE.Group>())
  /** the dirty plates in the sink, and the washing (time since the last plate came out; null while the tap's off) */
  const dirty = useRef(0)
  /** how many of those are waiting on the counter in front of the draining basket, not in the basin (the day's first, item 82): the bottom of
   * the dirty stack, so the basin's are washed first */
  const onCounter = useRef(0)
  const counterSpot = useRef<{ at: THREE.Vector3; t: number } | null>(null)
  /** each sink plate's group, the bottom one first (its smear faded as it soaks) */
  const sinkPlates = useRef<(THREE.Group | null)[]>([])
  /** when the sink's plates were last put where the sink is (item 113) */
  const sinkPlaced = useRef(0)
  const wash = useRef<number | null>(null)
  /** customers sat down waiting for a plate: the racks were bare (they're being washed) */
  const waiting = useRef<{ seat: number; guest: number }[]>([])
  /** (no servers) a plate sent over from the racks to the seat, if there's one on them */
  const serve = (seat: number, guest: number) => {
    const ri = rackNow()
    if (PLATE_RACK.n <= 0) {
      waiting.current.push({ seat, guest })
      return
    }
    PLATE_RACK.n -= 1
    runs.current.push({ key: ++runSeq.current, seat, guest, phase: 'serve', t: 0, from: rackTop(ri), kind: kindFor(guest) })
    redraw()
  }
  /** this customer's plate is cleared away (after a moment); one still waiting for a plate needn't get one */
  const clear = (guest: number) => {
    waiting.current = waiting.current.filter((w) => w.guest !== guest)
    const r = runs.current.find((x) => x.guest === guest && (x.phase === 'set' || x.phase === 'serve'))
    if (r) leftDirty(r)
    // (done eating: a few tissues from their place's box (game/tissues); none left, they mind it (the shop's rating) and say so)
    const at = shownRef.current.find((x) => x.id === guest)?.seat ?? r?.seat
    if (at !== undefined && at >= 0) {
      const t = takeSheets(tissuesAt(at), sheetsFor(guest))
      setTissues(at, t.box)
      if (t.short) { gripe(guest, 'tissue'); onSay?.('guest', LINES[lang].noTissue(guest), guest) }
      // (one of them crumpled up and left by their plate, on its right (the owner's), for the server who clears it)
      if (r && tissuesAt(at) < BOX_SHEETS && !t.short) {
        const st = seats[r.seat], c = counters[st.counter]
        r.tissue = st.mid.clone().addScaledVector(c.along, -0.13).addScaledVector(c.lay, -0.06).setY(top).sub(plateAt(r.seat)).toArray() as [number, number, number]
      }
      // (item 1349: the rest of them crumpled together and dropped into the basket they share with the next place as they get up, from over
      // their place, once their mouth's wiped: BarTableware's BasketBalls throws it, in once it's landed)
      const b = !t.short && ballsFor(sheetsFor(guest)) > 0 ? basketOf(seatsPer, at) : -1, st = seats[at], f = frame.current
      if (b >= 0 && st && f) BASKETS.toss.push({ basket: b, t0: performance.now() + Math.max(0, WIPE_MOUTH_MS - 500), from: f.localToWorld(st.mid.clone().lerp(st.stool, 0.6).setY(top + 0.3)) })
    }
  }
  /** a plate done with: left at the seat for a server to clear (the owner's: nobody's plates fly), or, with none, away to the sink by itself */
  const leftDirty = (r: PlateRun) => {
    r.sticks = SEAT_STICKS.get(r.seat) ?? 0
    SEAT_STICKS.delete(r.seat)
    r.bones = SEAT_BONES.get(r.seat) ?? 0
    SEAT_BONES.delete(r.seat)
    // (dirty by what was eaten off it: a skewer's stick or a fish's bones for each, at least the one dish)
    r.dirt = plateDirt(Math.max(1, r.sticks + r.bones))
    // (where their drink stood, from the plate: the glass is left there till the plate's taken, then rides on it)
    if (shownRef.current.find((x) => x.id === r.guest)?.drink) {
      const st = seats[r.seat], c = counters[st.counter]
      r.glass = st.mid.clone().addScaledVector(c.along, PLACE.drink[0]).addScaledVector(c.lay, PLACE.drink[1]).setY(top).sub(plateAt(r.seat)).toArray() as [number, number, number]
      const who = shownRef.current.find((x) => x.id === r.guest)!
      r.drink = who.drink as DrinkId
      r.level = 1 - (who.drunk ?? 0)
    } else { r.glass = undefined; r.drink = undefined }
    // (item 1178: the empties of the drinks they'd had before, cleared with it into the bins, each by what it is)
    const ate = shownRef.current.find((x) => x.id === r.guest)
    r.empties = ate?.empties?.length ? [...ate.empties] : undefined
    // (item 1157: eaten clean, the place's paper spotted with soy and grease; changed for a new one as the plate's cleared)
    // (and the place's used paper taken up with it, into the rubbish (item 1178))
    if (waiters.current.length) { r.phase = 'dirty'; r.t = 0; SHIKI.used.add(r.seat); r.paper = true } else { r.phase = 'clear'; r.t = -CLEAR_DELAY }
  }
  /** (item 600) a plate's customer still sat at it (finishing their rice or soup, a tissue to their mouth): it's left till they're up and gone,
   * cleared then with their bowls and chopsticks in one trip (taken while they sat, the chopsticks after them were a second trip, and the
   * place stood with a used pair on it meanwhile) */
  const stillAt = (r: PlateRun) => r.guest >= 0 && shownRef.current.some((x) => x.id === r.guest && x.seat === r.seat && x.phase !== 'leave' && !x.leaving)
  /** (item 600) a place whose pair went with what was cleared laid again with a clean one from the cabinets; none clean, left bare (and kept
   * from being laid again here by someone clearing it: its pair's on their tray) */
  const relay = (seat: number) => {
    const l = layPlace(WARE.cab)
    if (l.laid) { WARE.cab = l.cab; CHOPS_OFF.delete(seat) } else CHOPS_OFF.add(seat)
    WARE.ver++
  }
  /** (item 600) the places left bare for want of a clean pair laid now there are some again (the washed ones just put away): any not being
   * cleared just now */
  const relayBare = () => {
    for (const n of [...CHOPS_OFF]) {
      if (waiters.current.some((x) => x.phase === 'clearTake' && x.seat === n)) continue
      // (item 1349: not a place whose paper's off (the shop shut, its pair washed and put away): item 1392, it's set out with its rest once
      // its new paper's down; nor one whose rest's off it, or whose pair's on the tray of the one setting the places out (setOrderFor))
      if (SHIKI.away.has(n) || SETTING_OFF.rest.has(n) || onSetTray(n)) continue
      if (WARE.cab.chops <= 0) break
      relay(n)
    }
  }
  /** (item 600) a place cleared and wiped down is laid again before the server goes on: a clean pair (out of the cabinets: the box on their
   * tray) set on its rest (CLEAR_BEAT's lay); none clean, it's left bare till there is one. True once that's done, or there was none to lay */
  const laidAgain = (w: { seat: number; t: number; lay?: number; layT?: number }) => {
    if (w.lay === undefined) {
      w.lay = -1
      if (w.seat >= 0 && CHOPS_OFF.has(w.seat)) {
        const l = layPlace(WARE.cab)
        if (l.laid) { WARE.cab = l.cab; WARE.ver++; w.lay = w.seat; w.layT = w.t }
      }
    }
    if (w.lay >= 0) {
      if (w.t - (w.layT ?? 0) < CLEAR_BEAT.lay) return false
      CHOPS_OFF.delete(w.lay)
    }
    w.lay = undefined
    return true
  }
  /** (item 600) customers' bowls off the queue that weren't set down at their place (their customer gone meanwhile): put by, into the sink
   * with the rest to be washed (the food in them binned), as their plates are; `keep` those that stay in the queue, `set` those set down */
  const dropBowls = (keep: (b: PassBowls) => boolean, set?: (b: PassBowls) => boolean) => {
    let n = 0
    for (const b of passQ.current) if (!keep(b) && !set?.(b)) { WARE.sink = addWares(WARE.sink, { rice: b.rice ? 1 : 0, soup: b.soup ? 1 : 0, renge: b.soup ? 1 : 0 }); n++ }
    if (n) WARE.ver++
    passQ.current = passQ.current.filter(keep)
  }
  /** (every second) the plates out at seats looked over for any left where nobody sits */
  const sweep = useRef(0)
  // (stepped back off the sink's front (item 590): stood at its mark, what they held before them (their tray, their hands as they came up to
  // it) went through the curtain under the counter into the cabinet, 0.13 to 0.29 m; still on the step stool, the basin a lean away)
  const sinkFront = () => {
    const at = inBar('SinkFront', endOf(1)).setY(0), mid = inBar('SinkTop', at).setY(0)
    const out = at.clone().sub(mid)
    if (out.lengthSq() > 1e-6) at.addScaledVector(out.normalize(), SINK_BACK)
    return ontoStool(at)
  }
  /**
   * The owner going to wash the stack of dirty plates left on the sink's counter (game/sinkPile, item 103, the owner's, 2026-11-14): nobody
   * washes it but the player, till the third day; then, a few seconds into the day, if it's still there, he says so (over his head and in
   * the log) and walks from the fire to the sink, scrubs it plate by plate into the draining basket, and walks back. Out serving himself (no
   * server hired), it's simply his to wash as a server's chore from then; out on another errand, he goes once he's back.
   */
  const bossWash = useRef<{ phase: 'go' | 'wash' | 'back'; path: THREE.Vector3[]; len: number; t: number; pos: THREE.Vector3; yaw: number
    /** sent by the player (item 166): every dirty plate washed, a plate's worth of the liquid each, not only the counter's stack; and where he
     * came from, to go back to */
    manual?: boolean; home?: THREE.Vector3
    /** washing (item 174): the sponge being taken up (`grab`), a plate being washed (`plate`), the sponge put back (`stow`); the plate in hand:
     * how dirty, its pattern, how it lay turned on the stack and where it was taken from; the left hand where the last plate left it (the bar's
     * frame); the way he faces the basin; the beats' sounds made */
    sub?: 'grab' | 'plate' | 'stow'; dirt?: number; design?: number; spin?: number; inHand?: boolean; from?: THREE.Vector3; fromL?: THREE.Vector3
    base?: number; sounds?: number
    /** (item 1386) back at his place: how long he's been turning there to the way his own figure faces (s) */
    homeTurn?: number
    /** whether the plate in hand's washed with the liquid (item 217: without, scrubbed longer and no suds) */
    soapy?: boolean
    /** the plate in hand's kind (item 228) */
    kind?: PlateKind } | null>(null)
  const bossObj = useRef<THREE.Group | null>(null)
  /** where the owner is just now, in the bar's frame: his own figure's place (at the fire while the shop's shut, along the aisle while it's
   * open), so he walks off from where he's seen and comes back there */
  const bossNow = () => {
    const b = scene.getObjectByName('BossFollow'), f = frame.current
    return b && f ? f.worldToLocal(b.getWorldPosition(new THREE.Vector3())).setY(0) : ownerAt()
  }
  /** (item 1386) his way from `from` out in the room (the bar's frame) in through the nearer of the bar's gates to his place, as he walks
   * home himself (BOSS_BED.home, the grill's frame); null with no map yet */
  const intoKitchen = (from: THREE.Vector3): THREE.Vector3[] | null => {
    const g = BOSS_BED.frame, f = frame.current
    if (!g || !f || !BOSS_BED.home) return null
    g.updateWorldMatrix(true, false)
    f.updateWorldMatrix(true, false)
    const toGrill = (v: THREE.Vector3) => g.worldToLocal(f.localToWorld(v.clone()))
    const way = BOSS_BED.home(toGrill(from), toGrill(ownerAt()))
    return way && way.length > 1 ? way.map((q) => f.worldToLocal(g.localToWorld(q.clone())).setY(0)) : null
  }
  /** (item 1386) his way to the sink from where he stands: out in the room (he'd been walked there, or stood there after his prayers of a
   * morning), in through a gate first (kitchenRoute is the kitchen's floor's alone: from out in the room its way went through the cook
   * table, and the hearth's guard put him out on one side of it then the other, 1.5 m in a frame) */
  const washWay = (from: THREE.Vector3) => {
    const lead = inKitchenAt(from) ? null : intoKitchen(from)
    return lead ? [...lead.slice(0, -1), ...kitchenRoute(lead[lead.length - 1], washSpot())] : kitchenRoute(from, washSpot())
  }
  /** (item 1386) the way his own figure faces just now (its front its +z), in the bar's frame; null without it */
  const bossYaw = () => {
    const b = bossMover.current ?? (bossMover.current = scene.getObjectByName('BossFollow') ?? null), f = frame.current
    if (!b?.parent || !f) return null
    b.updateWorldMatrix(true, false)
    f.worldToLocal(b.localToWorld(BOSS_FACE.set(0, 0, 1)))
    f.worldToLocal(b.getWorldPosition(BOSS_FACE0))
    return Math.atan2(BOSS_FACE.x - BOSS_FACE0.x, BOSS_FACE.z - BOSS_FACE0.z)
  }
  // ---- the owner washing up by hand, beat by beat (item 174, the owner's, 2026-11-15: 「別再讓我看到這麼低水平的動畫」: a plate a second went
  // out of the stack and into the basket by itself while his hands circled inside the counter, the sponge left on its dish): he takes the
  // sponge up, takes the top plate off the stack, scrubs it over the water as he turns it, rinses it under the tap (or swishes it in the
  // water with the tap shut), stands it in the basket's next slot, and so on; the sponge put back after the last. The plate leaves the stack
  // as it's taken up, and joins the basket as it's let go (game/handWash's washBeat; scene/washMotion's pose)
  const WASH_POSE = useMemo(newWashPose, [])
  /** his hands in the world, for his figure (OwnerWalker reads them off his group) */
  const WASH_HANDS = useMemo(() => ({ left: new THREE.Vector3(), right: new THREE.Vector3() }), [])
  const washPts = useRef<WashPoints | null>(null)
  /** the plate in his hand, its scaled inside (the plate drawn), the suds on it, the drops off it */
  const washHeld = useRef<THREE.Group>(null)
  const washPlateIn = useRef<THREE.Group>(null)
  const washFoam = useRef<THREE.Group>(null)
  const washDrips = useRef<THREE.Group>(null)
  /**
   * The plate the player's washing by hand (item 224, the owner's, 2026-11-16: 「自己洗盤子的時候老闆不用來，可以拖曳盤子泡水or給水龍頭直接沖，用菜瓜布+洗碗精清潔
   * 更快」; item 234: 「流理台洗碗玩法還是很不順」: each plate was taken up, carried to a spot under the tap the size of a plate, held, carried to
   * the basket and let go, four moves a plate). Now a press on the dirty stack or the basin takes the top one up and it goes where the water
   * is by itself: under the running tap (the tap turned on if there's no water at all), or into the water standing in the basin; held down,
   * the pointer's to and fro scrubs it, faster with the sponge and the liquid (game/handWash's handClean); clean, it goes into the draining
   * basket by itself, and while the press is held the next one's taken up; let go, one not yet clean goes back on the stack. How dirty it is,
   * its pattern, where it is (`at`), how hard it's being scrubbed, whether it's had the liquid on it; the pointer's last place and time; when it
   * was last said of, whether it's been splashed into the water; whether the press is still held; washing it, or on its way into the basket
   * (`t` along, from `from`); how many washed this press
   */
  // (item 458, the owner's 「玩的模式不對，應該是拖曳過去，然後用菜瓜布刷，有用洗碗精會加成」: the plate's taken up and carried (`drag`) to the
  // water and let go there (`soak`), or into the washer's basket; in the water the sponge (or the hand) is rubbed over it (`rub`, the press
  // held on it); clean, it goes into the basket by itself (`toBasket`). `tipTill`: said of a while after it's let go into the water)
  // (item 606, the owner's 「這邊都用拖曳的」: the sponge dragged over it is what rubs it (`rub`, the frame's: the sponge held over the basin);
  // clean, it waits in the water to be dragged into the basket; `fromWater`: the one carried was taken up out of the water (let go where it
  // can't go, it goes back in); `shone`: its coming clean marked)
  const hand = useRef<{ dirt: number; design: number; kind: PlateKind; at: HandAt; scrub: number; soaped: boolean; px: number; py: number; pt: number; said: number
    wet: boolean; heard: number; rub: boolean; phase: 'drag' | 'soak' | 'toBasket'; t: number; from: THREE.Vector3; tipTill: number; fromWater?: boolean; shone?: boolean
    /** (item 680, the owner's 「當我拿第二盤的時候，會飛回去水槽內的第一盤?」) where it lies in the basin, as it was let go there (the bar's frame) */
    lay?: THREE.Vector3 } | null>(null)
  /** (item 681) how hard the pointer's going to and fro with the sponge held, whatever plate it's over (the plate in the water's own came only
   * with one there: rubbed over one already lying in the basin, nothing counted) */
  const rubNow = useRef({ px: -1, py: -1, pt: 0, scrub: 0 })
  /** (item 680) a place in the basin (the bar's frame) for a plate let go over it: where it was, kept a plate's half inside the water's edges */
  const layIn = (p: THREE.Vector3) => {
    const f = frame.current, pool = markOf('SinkWater'), plate = handObj.current
    const out = p.clone()
    if (!f || !pool || !plate) return out
    f.updateWorldMatrix(true, false)
    const corners = (b: THREE.Box3) => [b.min.x, b.max.x].flatMap((x) => [b.min.z, b.max.z].map((z) => f.worldToLocal(new THREE.Vector3(x, b.min.y, z))))
    const w = corners(new THREE.Box3().setFromObject(pool)), q = corners(new THREE.Box3().setFromObject(plate))
    const r = Math.max(Math.max(...q.map((v) => v.x)) - Math.min(...q.map((v) => v.x)), Math.max(...q.map((v) => v.z)) - Math.min(...q.map((v) => v.z))) * 0.5
    SINK_PLATE_R.v = r
    const x0 = Math.min(...w.map((v) => v.x)) + r, x1 = Math.max(...w.map((v) => v.x)) - r, z0 = Math.min(...w.map((v) => v.z)) + r, z1 = Math.max(...w.map((v) => v.z)) - r
    out.x = x0 < x1 ? Math.min(x1, Math.max(x0, out.x)) : (x0 + x1) / 2
    out.z = z0 < z1 ? Math.min(z1, Math.max(z0, out.z)) : (z0 + z1) / 2
    return out
  }
  const handGl = useThree((st) => st.gl)
  /** the pointer's ray (the plate carried over the counter, the sponge over the water, where the plate's let go) */
  const handRay = useRef(new THREE.Raycaster())
  const rayAt = (x: number, y: number) => {
    const r = handGl.domElement.getBoundingClientRect()
    HAND_NDC.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1)
    handRay.current.setFromCamera(HAND_NDC, camera)
    return handRay.current
  }
  /** where the pointer's ray meets the level `y` (the world's), or null */
  const pointerAtY = (x: number, y: number, at: number) => rayAt(x, y).ray.intersectPlane(HAND_PLANE.set(UP_Y, -at), HAND_HIT)
  /** where a plate let go of at the pointer lands: the draining basket, the washer (its door or its basket), the sink, or none of them */
  const dropOn = (x: number, y: number): 'basket' | 'washer' | 'basin' | null => {
    // (the baskets by their boxes, before the sink: they're wire, and the ray went between the wires to the sink's cabinet behind; the
    // washer's door by its box; in the sink, its washer's own (its cavity) is the washer's)
    const ray = rayAt(x, y)
    const boxHit = (o: THREE.Object3D | null) => !!o && ray.ray.intersectsBox(HAND_BOX.setFromObject(o).expandByScalar(0.02))
    if (boxHit(WASH_GUIDE.basket)) return 'basket'
    if (boxHit(WASH_GUIDE.rack) || boxHit(WASH_GUIDE.door)) return 'washer'
    const hit = WASH_GUIDE.basin ? ray.intersectObject(WASH_GUIDE.basin, true)[0] : undefined
    return hit ? (/^SinkDryer/.test(hit.object.name) ? 'washer' : 'basin') : null
  }
  /** where the pointer is, kept as it moves (the sponge in hand follows it over the water) */
  const pointerNow = useRef({ x: -1, y: -1 })
  /** (item 606) what the sponge in hand is over as it's carried (the frame rubs the plate in the water with it over the basin), and where it
   * was let go of (it goes back onto its dish from there) */
  const spongeOver = useRef<'basket' | 'washer' | 'basin' | null>(null)
  /** (item 642) what a carried plate's over: over the basin it's carried just over the water, else over the draining basket's rim */
  const plateOver = useRef<'basket' | 'washer' | 'basin' | null>(null)
  const spongeFrom = useRef(new THREE.Vector3())
  /** (item 606) whether the sponge in hand (the pointer) is over the plate in the water: within its rim, at its level (over the basin wasn't
   * enough: the sponge's own dish is in the basin's box, and the plate came clean on the way over to it) */
  const spongeOnPlate = (o: THREE.Object3D, reach = 1.05) => {
    if (pointerNow.current.x < 0) return false
    RUB_BOX.setFromObject(o).getCenter(RUB_C)
    const r = Math.max(RUB_BOX.max.x - RUB_BOX.min.x, RUB_BOX.max.z - RUB_BOX.min.z) * 0.5
    const p = pointerAtY(pointerNow.current.x, pointerNow.current.y, RUB_C.y)
    return !!p && Math.hypot(p.x - RUB_C.x, p.z - RUB_C.z) < r * reach
  }
  useEffect(() => {
    const move = (ev: PointerEvent) => { pointerNow.current.x = ev.clientX; pointerNow.current.y = ev.clientY }
    window.addEventListener('pointermove', move)
    return () => window.removeEventListener('pointermove', move)
  }, [])
  const handObj = useRef<THREE.Group>(null)
  const handIn = useRef<THREE.Group>(null)
  const handFoam = useRef<THREE.Group>(null)
  /** (item 638, the owner's 「且可以接續拖曳下一個碗盤，即便還沒洗」) the plates soaking in the basin under the top one (the one rubbed and taken
   * up, `hand`), each drawn by one of the pile's (soakObjs, their plates soakIns), from the bottom up */
  const under = useRef<NonNullable<typeof hand.current>[]>([])
  const soakObjs = useRef<(THREE.Group | null)[]>([])
  const soakIns = useRef<(THREE.Group | null)[]>([])
  /** what's listened for while the washing's going on (the press held), to be let go of if the bar's gone meanwhile */
  const handListen = useRef<(() => void) | null>(null)
  useEffect(() => () => handListen.current?.(), [])
  const handCtl = useThree((st) => st.controls) as unknown as { enabled: boolean } | null
  /** the sponge for his hand: a copy of the sink's (its meshes, shared), made once; where it lies on its dish, measured as he takes it up */
  const washSponge = useRef<{ g: THREE.Group; q: THREE.Quaternion; home: THREE.Vector3 } | null>(null)
  /** where he stands to wash: before the sink, along its front toward the basket (from before the basin's middle the stack lay a metre off
   * at his right, the basket behind it: out of his reach) */
  const washSpot = () => {
    const s0 = sinkFront(), mid = inBar('SinkWaterTop', endOf(1)).setY(0), side = basketAt(0).setY(0)
    const fwd = mid.clone().sub(s0)
    if (fwd.lengthSq() < 1e-8) return s0
    fwd.normalize()
    const off = side.sub(mid)
    off.addScaledVector(fwd, -off.dot(fwd))
    const d = off.length()
    // (kept up on the stool's top (item 221))
    return ontoStool(d > 1e-3 ? s0.addScaledVector(off.divideScalar(d), Math.min(WASH_SHIFT, d * 0.5)) : s0)
  }
  /** the sponge's copy (made the first time) and where it lies now on its dish (taken up off it by the player: a little over it) */
  const spongeHome = () => {
    let piece: THREE.Object3D | null = null
    scene.traverse((q) => { if (!piece && q.userData?.editId === 'sink-sponge') piece = q })
    const f = frame.current
    if (!piece || !f) return null
    const pc = piece as THREE.Object3D
    pc.updateWorldMatrix(true, true)
    const meshes: THREE.Mesh[] = []
    // (only what's drawn of it: its unseen box to point at (item 215) came along too, a white box in hand (item 458))
    pc.traverse((m) => { const q = m as THREE.Mesh; if (q.isMesh && q.visible && !q.userData.proxy && !q.userData.editHandle) meshes.push(q) })
    const box = new THREE.Box3()
    for (const m of meshes) box.expandByObject(m)
    if (box.isEmpty()) return null
    const c = box.getCenter(new THREE.Vector3())
    if (!washSponge.current) {
      const q = (pc.getObjectByName('SinkSpongeSet') ?? pc).getWorldQuaternion(new THREE.Quaternion())
      const inv = new THREE.Matrix4().compose(c, q, new THREE.Vector3(1, 1, 1)).invert()
      const g = new THREE.Group()
      g.name = 'wash-sponge'
      for (const m of meshes) {
        // (its own material, not the pointer's glowing copy of it: taken up as it's clicked, it was lit then (item 458))
        const k = new THREE.Mesh(m.geometry, restingMaterial(m))
        k.matrixAutoUpdate = false
        k.matrix.multiplyMatrices(inv, m.matrixWorld)
        k.raycast = () => {}
        g.add(k)
      }
      g.visible = false
      scene.add(g)
      washSponge.current = { g, q, home: new THREE.Vector3() }
    }
    washSponge.current.home.copy(f.worldToLocal(c))
    return washSponge.current
  }
  useEffect(() => () => { const w = washSponge.current; if (w) { w.g.removeFromParent(); washSponge.current = null } }, [])
  // (dev: the washing as it's posed, for the probes (tests/e2e/_washanim.mjs, _washdbg.mjs))
  useEffect(() => {
    if (!import.meta.env.DEV) return
    Object.assign(window, { __wash: { pose: WASH_POSE, hands: WASH_HANDS, state: () => bossWash.current, sponge: () => washSponge.current, frame: () => frame.current, hand: () => hand.current } })
  }, [WASH_POSE, WASH_HANDS])
  /** everything of the washing put by: the plate, the drops, his copy of the sponge (the sink's shown on its dish again), the stream */
  const washDone = () => {
    HAND_WASH.spongeHeld = false
    HAND_WASH.stream = null
    if (washHeld.current) washHeld.current.visible = false
    washDrips.current?.children.forEach((c) => { c.visible = false })
    if (washSponge.current) washSponge.current.g.visible = false
  }
  const sinkNow = () => ({ dirty: dirty.current, drain: DRAIN, plug: SINK.plug, water: SINK.water, soap: SINK.soap, sponge: true, tap: SINK.tap })
  /** a plate's pattern put on a drawn plate (its first mesh with one): the plate in hand takes the stack's top plate's, the basket's slot the
   * one let go of in it, so neither changes as it moves from one to the other */
  const setPattern = (g: THREE.Object3D | null | undefined, design: number) => {
    // (every plate drawn there: a PlateKinds has a round one and a long one (item 228))
    g?.traverse((q) => {
      const m = q as THREE.Mesh
      // (the round plate's own shape too (item 251's ROUND_GEO): it was left out, and a round plate kept its old pattern in hand)
      if (!m.isMesh || (m.geometry !== PLATE_GEO && m.geometry !== ROUND_GEO && m.geometry !== LONG_GEO)) return
      const mat = m.material as THREE.MeshToonMaterial
      if (!mat.map) return
      const t = m.geometry === LONG_GEO ? oribeLong(design) : roundGlaze(design)
      if (mat.map !== t) mat.map = t
    })
  }
  /** the next plate, or why he stops: all washed, the basket full, the water or the liquid gone (said, when the player sent him); the counter's
   * stack only, when he went of himself */
  const nextPlate = (b: NonNullable<typeof bossWash.current>) => {
    b.t = 0; b.sounds = 0; b.inHand = false
    const why = b.manual ? handStops(sinkNow()) : PILE.n > 0 && dirty.current > 0 && DRAIN.n < DRAIN_CAP ? null : 'done'
    if (why) { b.sub = 'stow'; if (b.manual) STAFF_SAY.say('owner', HAND_WASH_LINES[why]); return }
    const n = Math.min(dirty.current, SINK_SHOWN)
    b.sub = 'plate'
    // (washing up for the player with no liquid in the water or on the sponge: scrubbed longer, no suds (item 217))
    b.soapy = !b.manual || SINK.soap > 0
    b.dirt = SINK.dirt.at(-1) ?? 1
    b.design = n - 1
    b.spin = (n - 1) * 0.9
  }
  /** how near a sound is (as the restroom's): loud close by, gone 8.5 away */
  const nearCam = (at: THREE.Vector3) => Math.max(0, Math.min(1, 1 - (at.distanceTo(camera.position) - 1.5) / 7))
  /** how hard the pointer's going to and fro while the press is held: the scrubbing (item 234) */
  const scrubHand = (x: number, y: number) => {
    const now = performance.now(), r = rubNow.current, rdt = Math.max(8, now - r.pt)
    r.scrub = r.px < 0 ? 0 : Math.min(1, r.scrub * 0.6 + (Math.hypot(x - r.px, y - r.py) / rdt) * 0.5)
    r.px = x; r.py = y; r.pt = now
    const h = hand.current
    if (!h) return
    const dt = Math.max(8, now - h.pt)
    h.scrub = Math.min(1, h.scrub * 0.6 + (Math.hypot(x - h.px, y - h.py) / dt) * 0.5)
    h.px = x; h.py = y; h.pt = now
  }
  /** the press let go of (the plate carried, or the rubbing): the view's to be turned again, the pointer and the tap's stream as they were */
  const endWash = () => {
    handListen.current?.()
    HAND_WASH.held = false
    if (handCtl) handCtl.enabled = true
    document.body.style.cursor = ''
    document.body.classList.remove('is-carrying')
    if (!bossWash.current && hand.current?.phase !== 'soak') HAND_WASH.stream = null
  }
  /** listened for while the press is held: the pointer's moves, and its letting go */
  const holdPress = (onUp: (x: number, y: number) => void, onMove?: (x: number, y: number) => void) => {
    if (handCtl) handCtl.enabled = false
    const move = (ev: PointerEvent) => { scrubHand(ev.clientX, ev.clientY); onMove?.(ev.clientX, ev.clientY) }
    const up = (ev: PointerEvent) => onUp(ev.clientX, ev.clientY)
    const stop = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); handListen.current = null }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    handListen.current = stop
  }
  /**
   * The top dirty plate taken up off the stack (a press on the stack or the basin), carried after the pointer over the counter till it's let
   * go (item 458): into the water, or into the washer's basket, or back on the stack. One at a time: while one's in the water, a press on the
   * basin or on it rubs it (rubStart). Whether the press was taken: a plate up, or none, said why (the basin full).
   */
  const startWash = (x: number, y: number, from: 'stack' | 'basin' = 'stack') => {
    if (getEdit().on) return false
    if (hand.current) {
      // (item 606, the owner's 「這邊都用拖曳的」: the plate in the water taken up out of it by a press on the basin (or on it), carried as one
      // off the stack is)
      if (hand.current.phase === 'soak' && from === 'basin') return liftOut(x, y)
      // (item 638, the owner's 「且可以接續拖曳下一個碗盤，即便還沒洗」: a press on the stack with one in the water puts that one under in the
      // basin's pile, soaking on, and takes the next up; it said one at a time. The basin full, said so)
      if (hand.current.phase !== 'soak' || dirty.current <= 0) return false
      // (the basin full: said so in red, and the press kept here (item 642: let through to the basin behind the stack, it took the one
      // soaking up out of the water, and that one's words went over these))
      if (!bury()) {
        hand.current.tipTill = 0
        sayTip({ title: '盤子', hint: `水槽裡已經泡了 ${UNDER_MAX + 1} 個：先刷好一個拖到瀝水籃`, warn: true })
        return true
      }
    }
    if (dirty.current <= 0) return false
    const n = dirty.current
    const dirt = SINK.dirt[n - 1] ?? DIRT_BASE
    SINK.dirt.length = Math.min(SINK.dirt.length, n - 1)
    const kind = SINK.kinds[n - 1] ?? 'round'
    SINK.kinds.length = Math.min(SINK.kinds.length, n - 1)
    dirty.current = n - 1
    PILE.n = pileLeft(PILE.n, dirty.current)
    const design = Math.min(n, SINK_SHOWN) - 1
    hand.current = { dirt, design, kind, at: null, scrub: 0, soaped: false, px: x, py: y, pt: performance.now(), said: 0, wet: false, heard: 0, rub: false,
      phase: 'drag', t: 0, from: new THREE.Vector3(), tipTill: 0 }
    HAND_WASH.held = true
    HAND_WASH.soaking = false
    setPattern(handIn.current, design)
    showKind(handIn.current, kind)
    // (off the top of the stack: it goes from there after the pointer)
    if (handObj.current) { handObj.current.position.copy(dirtyAt(Math.max(0, Math.min(n, SINK_SHOWN) - 1))); handObj.current.visible = true }
    document.body.style.cursor = 'grabbing'
    document.body.classList.add('is-carrying')
    guideOff()
    plateOver.current = dropOn(x, y)
    holdPress((ux, uy) => dropWash(ux, uy), (mx, my) => { plateOver.current = dropOn(mx, my) })
    if (handObj.current) plateClink(handObj.current.getWorldPosition(SOUND_AT))
    redraw()
    return true
  }
  /** (item 606, the owner's 「這邊都用拖曳的」) the plate in the water taken up out of it (a press on it, or on the basin: it rubbed it, item 458),
   * carried after the pointer: into the draining basket if it's clean, into the washer, back into the water; let go anywhere else, back in */
  const liftOut = (x: number, y: number) => {
    const h = hand.current
    if (getEdit().on || !h || h.phase !== 'soak' || HAND_WASH.held) return false
    h.phase = 'drag'; h.fromWater = true; h.rub = false; h.px = x; h.py = y; h.pt = performance.now(); h.scrub = 0
    HAND_WASH.held = true
    HAND_WASH.soaking = false
    document.body.style.cursor = 'grabbing'
    document.body.classList.add('is-carrying')
    guideOff()
    plateOver.current = dropOn(x, y)
    holdPress((ux, uy) => dropWash(ux, uy), (mx, my) => { plateOver.current = dropOn(mx, my) })
    if (handObj.current) washSplash(handObj.current.getWorldPosition(SOUND_AT))
    redraw()
    return true
  }
  /** (item 606) the sponge taken up off its dish by a press on it (it was clicked up and clicked down), carried after the pointer as long as
   * it's held; moved to and fro over the plate in the water it rubs it (the frame's: held over the basin, a plate soaking); let go, it goes
   * back onto its dish */
  const grabSponge = (x: number, y: number) => {
    if (getEdit().on || HAND_WASH.held || bossWash.current) return false
    spongeHome()
    SINK.sponge = true
    HAND_WASH.held = true
    HAND_WASH.spongeBack = 0
    spongeOver.current = dropOn(x, y)
    const h = hand.current
    if (h) { h.px = x; h.py = y; h.pt = performance.now(); h.scrub = 0 }
    rubNow.current.px = x; rubNow.current.py = y; rubNow.current.pt = performance.now(); rubNow.current.scrub = 0
    document.body.style.cursor = 'grabbing'
    document.body.classList.add('is-carrying')
    holdPress(() => {
      SINK.sponge = false
      spongeOver.current = null
      const g = hand.current
      if (g) { g.rub = false; g.tipTill = performance.now() + 1500 }
      // (back onto its dish from where it was let go of, a little arc (the frame draws it))
      const w = washSponge.current
      if (w?.g.visible) { spongeFrom.current.copy(w.g.position); HAND_WASH.spongeBack = performance.now() + SPONGE_BACK_S * 1000 }
      endWash()
    }, (mx, my) => { spongeOver.current = dropOn(mx, my) })
    return true
  }
  HAND_WASH.take = (x, y) => startWash(x, y, 'basin')
  HAND_WASH.grabSponge = (x, y) => grabSponge(x, y)
  const liftRef = useRef(liftOut)
  liftRef.current = liftOut
  /** (item 1331, the owner's 「可用拖曳的方式，盡可能靈活些」) a press on one of the basin's pile under the top one takes up that one, not the
   * top one: the two change places in the pile (as the sponge's rubbing has them, item 681), and it's carried as the top one is */
  const liftUnder = (k: number, x: number, y: number) => {
    const h = hand.current, s = under.current[k], o = soakObjs.current[k]
    if (getEdit().on || HAND_WASH.held || !h || h.phase !== 'soak' || !s || !o?.visible) return false
    under.current[k] = h
    setPattern(soakIns.current[k], h.design)
    showKind(soakIns.current[k], h.kind)
    if (handObj.current) { RUB_SWAP.copy(handObj.current.position); handObj.current.position.copy(o.position); o.position.copy(RUB_SWAP) }
    h.rub = false
    s.phase = 'soak'; s.rub = false
    hand.current = s
    setPattern(handIn.current, s.design)
    showKind(handIn.current, s.kind)
    HAND_WASH.soaking = true
    return liftOut(x, y)
  }
  const liftUnderRef = useRef(liftUnder)
  liftUnderRef.current = liftUnder
  /** the press on the dirty stack (or one of its plates): the plate taken up */
  const takeUp = (e: ThreeEvent<PointerEvent>) => {
    if (e.nativeEvent.button !== 0) return
    if (startWash(e.nativeEvent.clientX, e.nativeEvent.clientY)) e.stopPropagation()
  }
  /** the plate put back on the stack, as clean as it's got (it soaks there with the rest); the basin's pile's top up as the one soaking */
  const backOnStack = (h: NonNullable<typeof hand.current>, why: string | null) => {
    hand.current = null
    HAND_WASH.soaking = false
    SINK.dirt.push(h.dirt)
    SINK.kinds.push(h.kind)
    dirty.current += 1
    if (handObj.current) handObj.current.visible = false
    if (handObj.current) plateClink(handObj.current.getWorldPosition(SOUND_AT))
    if (why) sayTip({ title: '盤子', hint: why }); else setTip(null)
    promote()
  }
  /** (item 638) the plate soaking at the top put under in the basin's pile, soaking on, to make way for the next: drawn as one of the pile's
   * from where it lay; whether there was room (UNDER_MAX under the top) */
  const bury = () => {
    const h = hand.current
    if (!h || h.phase !== 'soak') return true
    if (under.current.length >= UNDER_MAX) return false
    const k = under.current.length
    h.rub = false
    under.current.push(h)
    const o = soakObjs.current[k]
    setPattern(soakIns.current[k], h.design)
    showKind(soakIns.current[k], h.kind)
    if (o && handObj.current) { o.position.copy(handObj.current.position); o.visible = true }
    if (handObj.current) handObj.current.visible = false
    hand.current = null
    HAND_WASH.soaking = false
    return true
  }
  /** (item 638) the pile's top plate up as the one soaking at the top (rubbed, taken up out) once the one there's gone: from where it lay */
  const promote = () => {
    if (hand.current || !under.current.length) return
    const k = under.current.length - 1, s = under.current.pop()!
    const o = soakObjs.current[k]
    s.phase = 'soak'; s.rub = false; s.tipTill = performance.now() + 1500
    hand.current = s
    setPattern(handIn.current, s.design)
    showKind(handIn.current, s.kind)
    if (handObj.current && o) { handObj.current.position.copy(o.position); handObj.current.visible = true }
    if (o) o.visible = false
    HAND_WASH.soaking = true
  }
  /**
   * (item 681, the owner's 「菜瓜布依然沒法刷」) the plate the sponge in hand is over is the one rubbed, whichever it is: one lying under the top
   * one comes up to be rubbed where it lies (the two change places in the pile, not on the counter); the top of the dirty ones lying in the
   * basin as they were brought (not dragged in: only one dragged in was rubbed, and those lying there took no notice) is taken into the
   * water where it lies, the one there put under it. The basin full, said so
   */
  const pickRubbed = () => {
    if (!hand.current && under.current.length) promote()
    const h = hand.current
    if (h && h.phase !== 'soak') return
    // (the one on top is the one rubbed, clean or not (a dirty one under a clean one is got at once that's taken out to the basket); kept till
    // the sponge is well off it: rubbed to and fro over two lying on each other, it went from one to the other and back)
    if (h && handObj.current && spongeOnPlate(handObj.current, 1.5)) return
    const r = rubNow.current, now = performance.now()
    for (let k = under.current.length - 1; k >= 0; k--) {
      const o = soakObjs.current[k]
      if (!h || !o?.visible || under.current[k].dirt <= CLEAN_AT || !spongeOnPlate(o)) continue
      const s = under.current[k]
      under.current[k] = h
      setPattern(soakIns.current[k], h.design)
      showKind(soakIns.current[k], h.kind)
      if (handObj.current) { RUB_SWAP.copy(handObj.current.position); handObj.current.position.copy(o.position); o.position.copy(RUB_SWAP) }
      h.rub = false
      s.phase = 'soak'; s.rub = false; s.scrub = r.scrub; s.px = r.px; s.py = r.py; s.pt = r.pt; s.tipTill = now + 1500
      hand.current = s
      setPattern(handIn.current, s.design)
      showKind(handIn.current, s.kind)
      HAND_WASH.soaking = true
      return
    }
    const n = dirty.current, top = Math.min(n, SINK_SHOWN) - 1
    if (n <= 0 || top < onCounter.current) return
    const po = sinkPlates.current[top]
    if (!po?.visible || !spongeOnPlate(po)) return
    if (h && !bury()) {
      if (now - (h.said ?? 0) > 1500) { h.said = now; sayTip({ title: '盤子', hint: `水槽裡已經泡了 ${UNDER_MAX + 1} 個：先刷好一個拖到瀝水籃`, warn: true }) }
      return
    }
    const dirt = SINK.dirt[n - 1] ?? DIRT_BASE
    SINK.dirt.length = Math.min(SINK.dirt.length, n - 1)
    const kind = SINK.kinds[n - 1] ?? 'round'
    SINK.kinds.length = Math.min(SINK.kinds.length, n - 1)
    dirty.current = n - 1
    PILE.n = pileLeft(PILE.n, dirty.current)
    hand.current = { dirt, design: top, kind, at: null, scrub: r.scrub, soaped: false, px: r.px, py: r.py, pt: r.pt, said: 0, wet: false, heard: 0, rub: false,
      phase: 'soak', t: 0, from: new THREE.Vector3(), tipTill: now + 1500, lay: po.position.clone() }
    HAND_WASH.soaking = true
    setPattern(handIn.current, top)
    showKind(handIn.current, kind)
    if (handObj.current) { handObj.current.position.copy(po.position); handObj.current.visible = true }
    redraw()
  }
  /** a plate let go of where it can't go: back into the water if it was taken up out of it (item 606), else back on the stack */
  const backWhence = (h: NonNullable<typeof hand.current>, why: string | null) => {
    if (!h.fromWater) { backOnStack(h, why); return }
    h.phase = 'soak'
    h.tipTill = performance.now() + 2500
    HAND_WASH.soaking = true
    if (handObj.current) washSplash(handObj.current.getWorldPosition(SOUND_AT))
    // (why, said a while before the frame says how it's coming on again)
    if (why) { sayTip({ title: '盤子', hint: why }); h.said = performance.now() + 1300 }
  }
  /**
   * The plate carried let go of (item 458), where it's let go: into the water (item 638: the tap the player's own to turn on; it was turned on);
   * into the washer, its door down and room in it (item 460, the owner's 「然後我也不能手動拖曳碗盤至洗碗機」); into the draining basket if
   * it's clean; else back on the stack
   */
  const dropWash = (x: number, y: number) => {
    const h = hand.current
    endWash()
    if (!h || h.phase !== 'drag') { redraw(); return }
    const on = dropOn(x, y)
    if (on === 'washer') {
      const open = DRYER.manual || DRYER.open >= 1, ph = dryerPhase(DRYER)
      if (open && (ph === 'idle' || ph === 'loaded') && DRYER.n < DRYER_CAP) {
        hand.current = null
        DRYER.n += 1
        if (handObj.current) { plateClink(handObj.current.getWorldPosition(SOUND_AT)); handObj.current.visible = false }
        setTip({ title: '洗碗機', hint: `放進去了（裡面 ${DRYER.n} 個）｜${DRYER.n >= DRYER_CAP ? '滿了，' : ''}點門關上就開始洗` })
        promote()
      } else backWhence(h, !open ? '洗碗機的門關著：先點一下門打開' : ph === 'washing' ? '洗碗機正在洗，等它洗完' : ph === 'clean' ? '洗碗機裡是洗好的，要先拿出來' : `洗碗機滿了（${DRYER_CAP} 個）`)
    } else if (on === 'basin') {
      h.phase = 'soak'
      // (where it was let go, not over to where the last one lay (item 680))
      if (handObj.current) h.lay = layIn(handObj.current.position)
      h.tipTill = performance.now() + 2500
      HAND_WASH.soaking = true
      // (the tap left as it is (item 638, the owner's 「我拖曳碗盤，水龍頭不該自己開」): the splash of it going in)
      if (handObj.current) washSplash(handObj.current.getWorldPosition(SOUND_AT))
    } else if (on === 'basket' && h.dirt <= CLEAN_AT && DRAIN.n < DRAIN_CAP) {
      h.phase = 'toBasket'; h.t = 0; h.from.copy(handObj.current?.position ?? h.from)
    } else backWhence(h, on === 'basket' ? (h.dirt > CLEAN_AT ? '還沒洗乾淨：放回水裡，拿菜瓜布刷乾淨' : '瀝水籃滿了，先把乾的收回碗盤架') : null)
    redraw()
  }
  /** the washing's beats: the sponge taken up, then a plate after another (off the stack as it's taken up, into the basket as it's let go),
   * the sponge put back, and home */
  const washTick = (b: NonNullable<typeof bossWash.current>) => {
    const f = frame.current
    if (b.sub === 'grab') { if (b.t >= SPONGE_S) nextPlate(b); return }
    if (b.sub === 'stow') {
      if (b.t < SPONGE_S) return
      washDone()
      b.phase = 'back'; b.t = 0
      // (item 1386: back out to him in the room the way he came in (washWay), not across the kitchen's map to there)
      const home = b.home ?? ownerAt(), lead = inKitchenAt(home) ? null : intoKitchen(home)
      b.path = lead ? [...kitchenRoute(b.pos, lead[lead.length - 1]).slice(0, -1), ...[...lead].reverse()] : kitchenRoute(b.pos, home)
      b.len = pathLength(b.path)
      return
    }
    const dirt = b.dirt ?? 1
    if (!b.inHand && b.t >= beatLength('take', dirt)) {
      // (taken up: off the stack (where it lay kept, for the way it comes over))
      if (dirty.current <= 0) { b.sub = 'stow'; b.t = 0; return }
      b.inHand = true
      b.from = dirtyAt(Math.max(0, Math.min(dirty.current, SINK_SHOWN) - 1))
      b.kind = SINK.kinds[dirty.current - 1] ?? 'round'
      SINK.kinds.length = Math.min(SINK.kinds.length, dirty.current - 1)
      showKind(washPlateIn.current, b.kind)
      dirty.current -= 1
      PILE.n = pileLeft(PILE.n, dirty.current)
      setPattern(washPlateIn.current, b.design ?? 0)
      redraw()
    }
    const { beat } = washBeat(b.t, dirt, b.soapy ?? true)
    const at = washPts.current?.work
    if (f && at && beat === 'scrub' && !((b.sounds ?? 0) & 1)) { b.sounds = (b.sounds ?? 0) | 1; f.localToWorld(SOUND_AT.copy(at)); washSplash(SOUND_AT); scrubSound(nearCam(SOUND_AT)) }
    if (f && at && beat === 'rinse' && !((b.sounds ?? 0) & 2)) { b.sounds = (b.sounds ?? 0) | 2; washSplash(f.localToWorld(SOUND_AT.copy(at))) }
    if (b.t >= washPlateS(dirt, b.soapy ?? true)) {
      // (let go of, standing in the basket's next slot: the basket's plate there drawn with its pattern)
      const r = handOne(1, DRAIN)
      DRAIN.n = r.drain.n
      DRAIN.left = r.drain.left
      if (b.manual) SINK.soap = scrubbed(SINK.soap)
      else soapPlate()
      meterWater('dish')
      setPattern(drainPlates.current?.children[DRAIN.n - 1], b.design ?? 0)
      DRAIN_KINDS[DRAIN.n - 1] = b.kind ?? 'round'
      if (f) plateClink(f.localToWorld(SOUND_AT.copy(WASH_POSE.plate)))
      b.fromL = (b.fromL ?? new THREE.Vector3()).copy(WASH_POSE.left)
      nextPlate(b)
    }
  }
  /** the points the washing moves between, in the bar's frame, now (the water's top as it stands, the tap running or not, the basket's next slot) */
  const washPoints = (b: NonNullable<typeof bossWash.current>) => {
    const p = washPts.current ?? (washPts.current = { stack: new THREE.Vector3(), stackSpin: 0, work: new THREE.Vector3(), waterY: 0, spout: null,
      slot: new THREE.Vector3(), along: new THREE.Vector3(), toward: new THREE.Vector3(), left: new THREE.Vector3(), spongeHome: new THREE.Vector3(),
      fromL: new THREE.Vector3(), restL: new THREE.Vector3(), restR: new THREE.Vector3(), r: (PLATE_DIMS.round.w / 2) * IN_SINK })
    const top = inBar('SinkWaterTop', endOf(1)), floor = inBar('SinkBasinFloor', endOf(1))
    p.waterY = floor.y + (top.y - floor.y) * Math.min(1, Math.max(0, SINK.water))
    p.toward.copy(b.pos).sub(top).setY(0).normalize()
    const fwd = WASH_FWD.copy(p.toward).negate()
    p.left.crossVectors(UP_Y, fwd)
    // (item 1115: no lower than WORK_BELOW under its water line, the basin's water low or none: a plate's washed up in it, not down at its floor)
    p.work.copy(top).addScaledVector(p.toward, WORK_IN).setY(Math.max(p.waterY, floor.y + 0.03, top.y - WORK_BELOW) + WORK_UP)
    p.spout = SINK.tap || SINK.washing ? SPOUT_AT.copy(inBar('SinkSpoutTip', endOf(1))) : null
    p.slot.copy(basketAt(DRAIN.n))
    p.along.copy(inBar('SinkRackSlot1', endOf(1)).sub(inBar('SinkRackSlot0', endOf(1)))).normalize()
    if (b.inHand && b.from) p.stack.copy(b.from)
    else p.stack.copy(dirtyAt(Math.max(0, Math.min(dirty.current, SINK_SHOWN) - 1)))
    p.stackSpin = b.spin ?? 0
    if (washSponge.current) p.spongeHome.copy(washSponge.current.home)
    // (his hands at rest: in front of him at his waist, either side)
    p.restL.copy(b.pos).addScaledVector(p.left, 0.15).addScaledVector(fwd, 0.16).setY(b.pos.y + 0.5)
    p.restR.copy(b.pos).addScaledVector(p.left, -0.15).addScaledVector(fwd, 0.16).setY(b.pos.y + 0.5)
    p.fromL.copy(b.fromL ?? p.restL)
    return p
  }
  /** the washing posed this frame: his hands, the plate (its smear, its suds), the drops off it, the sponge, the tap's stream on the plate, his
   * body turned a little toward what his hands are at */
  const washShow = (b: NonNullable<typeof bossWash.current>, step: number) => {
    const f = frame.current
    const p = washPoints(b), P = WASH_POSE, dirt = b.dirt ?? 1
    const beat = b.sub === 'plate' ? washBeat(b.t, dirt, b.soapy ?? true) : null
    if (!beat) spongePose(Math.min(1, b.t / SPONGE_S), b.sub === 'stow', p, P)
    else washPose(beat.beat, beat.k, p, P)
    if (f) { f.localToWorld(WASH_HANDS.left.copy(P.left)); f.localToWorld(WASH_HANDS.right.copy(P.right)) }
    const h = washHeld.current
    if (h) {
      h.visible = !!beat && P.held
      if (h.visible) {
        h.position.copy(P.plate)
        h.quaternion.copy(P.plateQ)
        washPlateIn.current?.scale.set(IN_SINK, IN_SINK * (0.3 + 0.7 * P.deep), IN_SINK)
        for (const sm of smearsOf(washPlateIn.current)) { const d = dirt * P.smear; (sm.material as THREE.MeshBasicMaterial).opacity = smearOpacity(d); sm.visible = d > CLEAN_AT }
        washFoam.current?.children.forEach((c, i) => { const k = FOAM_AT[i][2] * P.foam * (b.soapy === false ? 0 : 1); c.scale.set(k, k * 0.6, k); c.visible = k > 0.03 })
      }
    }
    // (the drops running off its lowest edge down into the water, three, one after another)
    const dr = washDrips.current
    if (dr) {
      const on = !!beat && P.held && P.wet > 0.3
      if (on) {
        WASH_FWD.copy(UP_Y).applyQuaternion(P.plateQ)
        DRIP_LOW.copy(UP_Y).addScaledVector(WASH_FWD, -WASH_FWD.y).normalize()
        DRIP_LOW.multiplyScalar(-p.r * 0.97).add(P.plate)
      }
      const fall = DRIP_LOW.y - p.waterY
      dr.children.forEach((c, i) => {
        c.visible = on && fall > 0.006
        if (!c.visible) return
        const k = (performance.now() / 1000 * 2.6 + i / 3) % 1
        c.position.set(DRIP_LOW.x, DRIP_LOW.y - fall * k * k, DRIP_LOW.z)
      })
    }
    // (the sponge: his copy where his hand has it, the one on the dish hidden meanwhile)
    const sp = washSponge.current
    HAND_WASH.spongeHeld = !!sp
    if (sp && f) {
      sp.g.visible = true
      f.localToWorld(sp.g.position.copy(P.sponge))
      sp.g.quaternion.copy(P.spongeQ).multiply(sp.q)
    }
    HAND_WASH.stream = P.stream && f ? f.localToWorld(STREAM_W.copy(P.stream)) : null
    // (his body turned a little toward what his hands are at: the stack as he takes a plate, the basket as he stands it in, the sponge's dish)
    const aim = !beat ? p.spongeHome : beat.beat === 'take' ? p.stack : beat.beat === 'rack' ? p.slot : p.work
    const base = b.base ?? b.yaw
    const want = Math.atan2(aim.x - b.pos.x, aim.z - b.pos.z)
    const turn = Math.max(-0.5, Math.min(0.5, Math.atan2(Math.sin(want - base), Math.cos(want - base)))) * 0.6
    b.yaw += Math.atan2(Math.sin(base + turn - b.yaw), Math.cos(base + turn - b.yaw)) * Math.min(1, step * 6)
  }
  const bossWashTick = (step: number) => {
    // (the player's washing up handed to him (item 166, Sink's scrubOnce): he goes once he's free; at the counter's stack already, he washes
    // the lot. Item 1386: free as for the floor's other jobs, back at his place and not on a way of his own (to his futon, the shrine, to
    // change, walked by the keys: bossAway): the figure of him that went stood in for his own still walking on its way, hidden, and handed
    // back to it the view flew the 3.5 m it had gone meanwhile)
    if (HAND_WASH.ask === 'wash' && !SHOP.leaving && !(open && ownerServes)) {
      if (bossWash.current) { bossWash.current.manual = true; HAND_WASH.ask = null }
      else if (ownerFree('wash') && !bossAway()) {
        HAND_WASH.ask = null
        const from = bossNow(), path = washWay(from)
        bossWash.current = { phase: 'go', path, len: pathLength(path), t: 0, pos: from.clone(), yaw: OWNER_YAW, manual: true, home: from }
        ownerAway('wash', true)
        STAFF_SAY.say('owner', HAND_WASH_LINES.start)
      }
    }
    HAND_WASH.boss = (!!bossWash.current?.manual && bossWash.current.phase !== 'back')
      || (open && ownerServes && waiters.current.some((x) => x.phase === 'handGo' || x.phase === 'handwash'))
    if (open && !SHOP.leaving && !bossWash.current && PILE.saidDay !== SHOP.day && bossCleans(SHOP.day, PILE.n)
      && performance.now() - SHOP.openedAt > 9000 && (ownerServes || (ownerFree('wash') && !bossAway()))) {
      PILE.saidDay = SHOP.day
      STAFF_SAY.say('owner', PILE_LINE)
      if (ownerServes) PILE.n = 0
      else {
        // (from where he's drawn and back there, as when the player asks him (item 1057: from his place, he jumped there from where he stood))
        const from = bossNow(), path = washWay(from)
        bossWash.current = { phase: 'go', path, len: pathLength(path), t: 0, pos: from.clone(), yaw: OWNER_YAW, home: from }
        ownerAway('wash', true)
      }
    }
    const b = bossWash.current, o = bossObj.current
    if (o) o.visible = !!b
    if (!b) { if (HAND_WASH.spongeHeld) washDone(); return }
    b.t += step
    if (b.phase === 'go' || b.phase === 'back') {
      const d = Math.min(b.len, b.t * SERVER_SPEED)
      const { p, dir } = alongPath(b.path, d)
      b.pos.copy(p)
      // (item 1386: turned to his way as the crew turn to theirs (turnSmooth, item 183): a fifth of what was left of the turn a frame, setting
      // off home from the sink he swung round 35 degrees in a frame, through his own eyes the view with him)
      // (not once he's back at his place: there he turns to his own figure's way, below)
      if ((dir.x || dir.z) && !(b.phase === 'back' && d >= b.len)) b.yaw = turnSmooth(b.yaw, Math.atan2(dir.x, dir.z), step)
      if (d >= b.len) {
        if (b.phase === 'go') {
          // (at the sink, facing the basin: the sponge taken up first (item 174))
          b.phase = 'wash'; b.t = 0; b.sub = 'grab'; b.inHand = false; b.fromL = undefined
          const at = inBar('SinkWaterTop', endOf(1)).sub(b.pos)
          // (item 1386: turned to it from the way he came as he takes up the sponge (washShow eases him to `base`), not at once)
          b.base = Math.atan2(at.x, at.z)
          spongeHome()
        } else {
          // (item 1386: there again, turned to the way his own figure faces before he's let go to it, as from the drink trip (the waiters'
          // homeTurn): shown at once turned another way, through his own eyes the view swung 95 degrees in 0.2 s); HOME_TURN_MOST at most
          const settle = bossYaw()
          if (settle !== null && (b.homeTurn ?? 0) < HOME_TURN_MOST && Math.abs(Math.atan2(Math.sin(settle - b.yaw), Math.cos(settle - b.yaw))) > 0.06) {
            b.yaw = turnSmooth(b.yaw, settle, step)
            b.homeTurn = (b.homeTurn ?? 0) + step
          } else { bossWash.current = null; ownerAway('wash', false); if (o) o.visible = false; washDone(); return }
        }
      }
    } else {
      washTick(b)
      if (bossWash.current === b && b.phase === 'wash') washShow(b, step)
    }
    if (o) {
      o.position.copy(b.pos)
      // (up on the kitchen's dais, as the servers are over it (he stood its height down in it, his feet under its boards), and on the sink's
      // step stool over that (item 221))
      const d = b.pos.clone().sub(counters[0].at), a = d.dot(counters[0].along), l = d.dot(counters[0].lay)
      const dais = KITCHEN_DROP < 0 && a > kitchen.along[0] && a < kitchen.along[1] && l > kitchen.lay[0] && l < kitchen.lay[1] ? -KITCHEN_DROP / scale : 0
      o.position.y += dais + stoolLift(o, b.pos, Math.min(step, 0.1))
      o.rotation.y = b.yaw
      o.userData.scrub = undefined
      o.userData.washHands = b.phase === 'wash' ? WASH_HANDS : undefined
      // (item 1386: off to the sink and back with his hands free, the floor's tray (ownerWalker) not in them: it went along, an empty black
      // disc before him (as item 249's), through his own eyes a dark round over the floor before him)
      o.userData.trayDown = true
    }
  }
  /** where one stands on the kitchen's floor to reach something on (or by) the cook table: the nearest spot clear of it */
  const reachClear = (v: THREE.Vector3) => {
    const blocks = kitchenBlocks()
    if (!blocks.length) return v.clone().setY(0)
    const [a, l] = standClear(flat(v), blocks)
    const c0 = counters[0]
    return c0.at.clone().addScaledVector(c0.along, a).addScaledVector(c0.lay, l).setY(0)
  }
  /** where one stands at the skewer buckets on the cook table's front (the used ones', the clean ones'), measured afresh */
  const skewerSpot = (name: 'skewer-tray' | 'skewer-holder', or: THREE.Vector3) => { marks.current.delete(name); return reachClear(inBar(name, or)) }
  /** the skewers being washed: by a server (a floor one with nothing else to do), or by the plater when there's no server */
  const SK_PHASES = new Set<string>(['skTrayGo', 'skTake', 'skSinkGo', 'skWash', 'skHolderGo', 'skPut'])
  /** where the k-th plate stands in the dish dryer (along its rack, from its first slot to its last), and the way its plates face */
  const dryerAt = (k: number) => inBar('SinkDryerRack0', endOf(1)).lerp(inBar('SinkDryerRack1', endOf(1)), DRYER_CAP > 1 ? k / (DRYER_CAP - 1) : 0)
  /** where the k-th plate stands in the draining basket: along its slots (blender/sink.py's SinkRackSlot0, 1, 6 cm apart as it's made), from
   * the first notch on (blender/sink.py's notched rails: SinkRackSlot0 and 1 are two notches apart), each in its own notch, a gap between them
   * (the owner's, 2026-11-12) */
  const basketAt = (k: number) => { const a = inBar('SinkRackSlot0', endOf(1)), b = inBar('SinkRackSlot1', endOf(1)); return a.clone().add(b.sub(a).multiplyScalar(k / 2)) }
  /** each server's stack of dried plates, drawn on their tray while they carry it to the racks */
  const stackObjs = useRef<(THREE.Group | null)[]>([])
  /** (item 1216) a paper in a floor server's hand (its four quarters to fold it by: one of each for each server) and the stack of them on their
   * left hand; for each server, how many frames more the one in hand is drawn where it's been laid (till the bar's papers have it), and
   * whether one's in hand, or a stack on it, this frame */
  const paperQuarters = useRef<(THREE.InstancedMesh | null)[]>([])
  const paperStacks = useRef<THREE.InstancedMesh | null>(null)
  const heldLinger = useRef<number[]>([])
  /** (item 1237) whether the shop was open, or its night's leaving on, last frame (as both are over, the bar's left bare) */
  const shikiOn = useRef(false)
  const paperShown = useRef({ held: [] as boolean[], stack: [] as boolean[], heldWas: false, stackWas: false })
  const shownRef = useRef<Shown[]>([])
  /** whether a guest's plate is the small one (item 169): what they ordered all small things, as Roasting says; unknown, the big one */
  const guestsNow = useRef(guests)
  guestsNow.current = guests
  const kindFor = (id: number | undefined): PlateKind => guestsNow.current.find((x) => x.id === id)?.plate ?? 'round'
  // (the shop open: its furnishings can't be moved about by hand; shut, they can: edit mode, key G)
  useEffect(() => { setLocked(open) }, [open])
  // (item 1210: opened before the getting ready reached every place (no floor server in yet, or opened early): a paper down on each place
  // still bare, as the doors open, no one sat at a bare one. Item 1237: but for one a server's at or on their way to: they finish it, a
  // place they've just wiped laid by them there and then)
  useEffect(() => {
    if (!open || SHOP.leaving) return
    for (const s of [...SHIKI.away]) {
      if (!waiters.current.some((x) => x.seat === s && (x.phase === 'prepGo' || x.phase === 'prepWipe' || x.phase === 'prepPass' || x.phase === 'prepLay'))) SHIKI.away.delete(s)
    }
    // (item 1392: and each of those set at once, its rest, its pair on it and its soy dish, but for those on a server's tray still (they set
    // them as they go); item 1349: and a clean pair on any other place opened bare)
    setBare()
    relayBare()
  }, [open])
  // (the day's rice and soup made fresh: the cooker and the soup's pot empty as the shop opens, the third cook to cook them (the owner's,
  // 2026-11-11))
  /** (item 837) whether the day's first pot of rice and of soup have been put on yet: the third cook's first jobs of the day */
  const dayPrep = useRef({ rice: false, soup: false })
  useEffect(() => {
    if (!open) return
    dayPrep.current = { rice: false, soup: false }
    RICE.rice = 0
    RICE.kama = emptyKama()
    SOUP.pot = emptyPot()
    SOUP.left = 0
    SOUP_SEATS.clear()
    SOUP.served++
    SAKE_SEATS.clear()
    SAKE.served++
    SAKE.want = []
    SAKE.ready.clear()
    sakeJob.current = null
    // (item 1006: and nothing left cooking at a station from the night before)
    KITCHEN.left = []
  }, [open])
  /** each shown guest's name tag, faded with them as they go out of the door */
  const labels = useRef(new Map<number, HTMLElement>())
  const labelEl = useCallback((id: number, el: HTMLElement | null) => { if (el) labels.current.set(id, el); else labels.current.delete(id) }, [])
  if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __shown?: typeof shownRef }).__shown = shownRef
  if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __gateTurn: { turns: GATE_TURNS, lines: GATE_LINES, sw: GATE_SWITCH }, __waiters: waiters, __visitors: visitors, __bagGo: bagGo, __visitorObjs: visitorObjs, __waiterBoxes: waiterBoxes, __takeoutWay: takeoutWay, __tillSide: () => (takeoutWay ? tillSide(takeoutWay.wait) : null), __inGenkan: (v: THREE.Vector3) => inGenkan(counters, v), __dirty: dirty, __barFrame: frame, __platingAt: plating.at, __platingOut: plating.out, __platerRun: platerRun, __sakeJob: sakeJob, __sakeSpot: (n: number) => sakeSpotOf(n), __sakeAround: (n: number) => { const st = seats[n], c = counters[st.counter], x = st.mid.clone().sub(c.at).dot(c.along); return { plate: st.plate.clone(), soup: st.mid.clone().addScaledVector(c.along, -sauceSide(c, BAR_GATES[st.counter], x) * 1.15).addScaledVector(c.lay, PLACE.sauce[1]), drink: new THREE.Vector3(...drinkSpot(n, false)), cup: new THREE.Vector3(...drinkSpot(n, true)) } }, __runs: runs, __sitters: sitters, __tillCall: tillCall, __kitchenBlocks: () => kitchenBlocks(), __kitchenRoute: (a: THREE.Vector3, b: THREE.Vector3) => kitchenRoute(a, b), __kitchenRoom: () => kitchenOf(counters), __pickupSpot: () => pickupSpot, __homeOf: (wi: number) => homeOf(wi), __flat: (v: THREE.Vector3) => flat(v), __shown: shownRef, __guestGroups: groups, __guestClock: clock, __grateNow: () => { grateAt.current = -1e9 }, __waiterObjs: waiterObjs, __storeLane: storeLane })

  if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __runObjs: runObjs })
  shownRef.current = shown
  // (how many are still in the room: the shop shuts only once they're all out of the door)
  useEffect(() => { SHOP.inRoom = shown.length + visitorList.length + sitterList.length; return () => { SHOP.inRoom = 0 } }, [shown, visitorList, sitterList])
  if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __shown: shownRef })
  // (dev: everyone stepping aside for each other; each one's step aside as it stands, where their way has them, the pairs passing (tests/e2e/_jump203.mjs))
  if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __crowd: crowd, __crowdStep: crowdStep, __aside: { get current() { return crowd.current.off } },
    __lastAt: { get current() { return crowd.current.was } }, __passing: { get current() { return new Map(crowd.current.pairs.map((p) => [`${p.lo}|${p.hi}`, p])) } } })
  // closing the shop empties the room at once: nobody at the stools, no plates out or being carried, the stacks as at the start
  // (and looked at as the shop opens: measured while it was shut, the room may still have been coming in (the miso pot by the rice tub wasn't
  // there yet, and the whole day the servers' places and ways went through it))
  useEffect(() => {
    if (!open) return
    blocksMade.current = null
    clearHomes.current.clear()
  }, [open])
  useEffect(() => {
    if (open) return
    setShown([])
    // (the benches emptied as the shop's shut: no one left sat there into the next day (item 328))
    BENCH.ids = []
    BENCH.since.clear()
    BENCH.up.clear()
    BENCH.gone.clear()
    sitters.current.clear()
    setSitterList([])
    runs.current = []
    runObjs.current.clear()
    waiting.current = []
    // (the kitchen's floor looked at again tomorrow: things may be moved about in the meantime; the servers' places with it)
    blocksMade.current = null
    clearHomes.current.clear()
    // (the racks full for the next day but for the day's first washing up (game/plates START_DIRTY, START_DRAIN: the owner's, item 82), the
    // low rack by the table full besides; the dirty ones waiting on the counter by the sink)
    // (the stack on the counter only what's left of it: a new game's, kept from day to day till it's washed (game/sinkPile, item 103))
    PLATE_RACK.n = rackAtStart() + START_DIRTY - PILE.n
    LOW_RACK.n = LOW_FULL
    LOW_RACK.coming = 0
    dirty.current = PILE.n
    onCounter.current = PILE.n
    SINK.dirt.length = 0
    SINK.kinds.length = 0
    // (the basin's pile of the player's own washing let go with the rest (item 638))
    under.current.length = 0
    for (const o of soakObjs.current) if (o) o.visible = false
    wash.current = null
    SINK.washing = false
    // (the plating place bare, the dryer empty and shut, the bin by the sink emptied, the plater at their place)
    PLATING.stock = 0
    PLATING.coming = 0
    PLATING.slots.fill(null)
    PLATES_OUT.clear()
    SEAT_STICKS.clear()
    SEAT_BONES.clear()
    Object.assign(DRYER, { n: 0, left: null, open: 0 })
    // (the basket with the day's first washed plates in it, dry already: taken back to the racks as any dry ones are)
    Object.assign(DRAIN, { n: START_DRAIN, left: START_DRAIN ? 0 : null })
    SINK_BIN.sticks = 0
    // (what's in them at the night's end put out after closing (game/bins))
    SINK_BIN.b = { rubbish: 0, recycle: 0, cans: 0, pet: 0, glass: 0 }
    SINK_BIN.out = null
    // (item 1157: every place's paper new for the next day)
    SHIKI.used.clear()
    SHIKI.swap.clear()
    // (the bowls, the renge and the chopsticks washed and put away overnight (item 600). Item 1349, the owner's 「下班時，筷子得洗、得收」:
    // every place's pair with them, the bar bare of them overnight as of its papers, each laid again with its new paper in the getting ready)
    Object.assign(WARE, { cab: cabinetOvernight(seats.length, seats.length), sink: noWares(), washer: noWares(), out: noWares(), ver: WARE.ver + 1 })
    SEAT_LEFT.clear()
    CHOPS_USED.clear()
    CHOPS_OFF.clear()
    for (let s = 0; s < seats.length; s++) CHOPS_OFF.add(s)
    // (item 1392, the owner's 「碟子跟筷架都沒收，直接蓋下去?」: and every place's rest and soy dish with them, washed and in the cabinets
    // overnight, set out again once the next day's papers are down)
    SETTING_OFF.rest.clear()
    SETTING_OFF.dish.clear()
    for (let s = 0; s < seats.length; s++) { SETTING_OFF.rest.add(s); SETTING_OFF.dish.add(s) }
    SETTING_OFF.restAt.clear()
    SETTING_OFF.dishAt.clear()
    SETTING_OFF.ver++
    // (item 1421: and none moved aside as its paper's changed)
    DISHES_ASIDE.clear()
    // (and the baskets on the bar emptied, any that weren't as the shop shut)
    BASKETS.n.clear()
    BASKETS.toss.length = 0
    BASKETS.ver++
    CHOPS_LOOSE.n = 0
    CHOPS_LOOSE.ver++
    platerRun.current = { phase: 'idle', t: 0, path: [], len: 0, pos: new THREE.Vector3(), yaw: 0, n: 0 }
    PLATER_OUT.id = null
    HELPER_OUT.id = null
    helperHomes.current.clear()
    ownerHome.current = null
    ownerVia.current.clear()
    handsBack()
    ownerBack()
    waiters.current = waiters.current.map((w, i) => (i === H ? { phase: 'idle', t: 0, seat: -1, keys: [], run: null, path: [], len: 0, pos: w.pos, yaw: w.yaw, arrived: true }
      : { phase: 'idle', t: 0, seat: -1, keys: [], run: null, path: [], len: 0,
        pos: (ownerServes ? ownerAt() : homes[i]?.at)?.clone() ?? w.pos, yaw: ownerServes ? OWNER_YAW : homes[i]?.yaw ?? w.yaw, who: w.who }))
    SERVICE.waiting.clear()
    SERVICE.carried.clear()
    SEATS_TAKEN.clear()
    STOOLS_HELD.clear()
    PLATES_SET.clear()
    for (const f of FRIDGE_STATE) { f.passing = 0; f.stocker = false }
    SAY_SEATED.lines.clear()
    // (no bowls asked for or out, the cooker's lid down (items 205, 206))
    bowlJob.current = null
    passQ.current = []
    bowlTrays.current.clear()
    BOWLS.want = []; BOWLS.asked.clear(); BOWLS.got.clear(); BOWLS.setAt.clear(); BOWLS.ver++
    RICE_SEATS.clear()
    RICE.lid = 0
    // (the toilets swept before the day, nobody in them; the paper as it was left)
    // (both scrubbed before the day, a dose of the cleaner each that was used at all (item 203; one clean already, as on a new page, isn't
    // scrubbed again): none left, brushed with water)
    for (const w of [TOILETS.m, TOILETS.f]) { w.passing = 0; w.inside = 0; w.room = openRoom(w.room, w.room.clean < 0.999 ? scrubDose() : true) }
    WC_GRUMBLE.clear()
    redraw()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
  useEffect(() => {
    // (the plates are seen to here, not in the state update below, which must stay free of side effects)
    for (const g of guests) {
      const s = shownRef.current.find((x) => x.id === g.id)
      if (s && g.state !== 'waiting' && g.state !== 'eating' && s.phase !== 'leave') clear(g.id)
    }
    // (one done, or gone off in a huff: away at the toilet, they go once they're back at their stool; done and satisfied, a tissue to the
    // mouth first, then up (the frame's 'sit'); in a huff, straight up. Marked on their own entry, as the frame loop marks it: a copy put in
    // the list in their place was made from them as the list was next drawn, and the frame loop walked them on a few frames more before it
    // had the copy, which put them back by those frames along their way, a jump back on the way out of the toilet (item 45))
    let marked = false
    for (const g of guests) {
      const s = shownRef.current.find((x) => x.id === g.id)
      if (!s || g.state === 'waiting' || g.state === 'eating' || s.phase === 'leave' || s.leaving || s.wipeAt) continue
      if (s.phase.startsWith('wc')) s.leaving = true
      // (done: first down to their drawer for a tissue, then it to their mouth (item 269))
      else if (s.phase === 'sit' && g.state === 'done') { s.wipeAt = performance.now(); DRAWER_KICK.set(s.seat, s.wipeAt) }
      else { s.phase = 'leave'; s.t = 0 }
      marked = true
    }
    if (marked) redraw()
    // (the same list back when nobody comes: then the bar isn't drawn again for it)
    setShown((cur) => {
      let next = cur
      for (const g of guests) {
        const s = next.find((x) => x.id === g.id)
        const seated = g.state === 'waiting' || g.state === 'eating'
        if (!s && seated) {
          const taken = new Set(next.map((x) => x.seat))
          // (the shop may have given them a stool already: it only does once the last one there has gone)
          const seat = g.seat !== undefined ? g.seat : Array.from({ length: seats.length }, (_, i) => i).find((i) => !taken.has(i))
          // (off the bench (BENCH): their way in starts where they sat, welcomed already)
          // (called this moment, the bench's walk not yet round to it: from where they sit there now)
          const from = benchFrom.current.get(g.id) ?? (BENCH.up.has(g.id) ? sitters.current.get(g.id)?.pos.clone() : undefined)
          if (from) benchFrom.current.delete(g.id)
          const shod = benchShoesIn.current.delete(g.id)
          if (seat !== undefined) next = [...next, from ? { id: g.id, seat, phase: 'enter', t: 0, from, welcomed: true, ...(shod ? { shoesIn: true } : {}) } : { id: g.id, seat, phase: 'enter', t: 0, ...gearFor(g.id) }]
        }
      }
      return next
    })
  }, [guests])

  // (item 1350, the owner's 「客人拖曳功能移除」: customers aren't picked up and carried to another stool any more (the owner had them so
  // on 2026-11-09: held down on one sat waiting, dragged to a free stool, Roasting asked through bar's SEAT_MOVE); they keep to the stool
  // the shop gave them. Their groups and the stools still for the probes)
  if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __guestGroups: groups, __barSeats: seats })
  /** (item 1409) what's said over a payment at the till as it goes on, each side in turn, and the money up over whoever paid: `q` whose, and how much of it's said; `u` its
   * own time; `g` their figure. `bag` (item 1403): what they owe for a takeaway, paid as it's fetched */
  const payWords = (q: { id: number; said?: number }, u: number, byCard: boolean, carrier: boolean, paper: boolean, g?: THREE.Object3D, bag = false) => {
    const k = payK(u, carrier), PT = invoiceTimes(byCard, paper), L = LINES[lang]
    // (once the register's on their bill: the frame they step up it's still the last one's)
    // (whoever's ringing them up: the cashier, or whoever's come round to the till for them)
    // (item 1409: theirs who's at it, of the two at the counter)
    const tillVoice = () => {
      const tcs = tillCall.current.staff, seated = COUNTER_WHO[PAYING.seat] || 'role:cashier'
      return takesPay(byCard) || tcs < 0 ? seated : tcs === TILL_BY_PLATER ? plater?.id ?? 'role:cashier' : ownerServes ? 'owner' : servers[tcs]?.id ?? 'role:cashier'
    }
    const tillSays = (n: number, text: string, ms: number) => STAFF_TALK.push(crewWord(performance.now() + q.id + n, tillVoice(), text, ms))
    // (item 1409, the owner's 「然後會問要不要刷載具」: asked as they step up whether they've a carrier for their invoice; they say; then what it
    // comes to (the cashier's thanks at k 0.12 had the bill in them, said before it was rung up))
    const mine = TILL_STATE.payer === q.id
    if ((q.said ?? 0) < 2 && u > CARRIER.ask && mine) { q.said = 2; tillSays(0, L.askCarrier(q.id, q.id), 1900) }
    if ((q.said ?? 0) < 2.2 && u > CARRIER.answer && mine) { q.said = 2.2; onSay?.('guest', carrier ? L.carrierYes(q.id, q.id + 1) : L.carrierNo(q.id, q.id + 1), q.id) }
    if ((q.said ?? 0) < 2.4 && u > totalAt(carrier) && mine) { q.said = 2.4; tillSays(0.1, L.billIs(`NT$${yen(TILL_STATE.bill)}`, carrier), 2600) }
    // (item 1356: by the change tray, what's been given said as the note's taken off it (given exactly, just so), and what the change comes
    // to as it's laid on it for them, in the same voice as the thanks)
    if (!byCard && (q.said ?? 0) < 2.5 && k > PT.payIn && mine) { q.said = 2.5; tillSays(0.2, L.cashTaken(`NT$${yen(TILL_STATE.tender)}`, TILL_STATE.change <= 0), 2600) }
    if ((q.said ?? 0) < 3 && k > PT.float && mine) {
      q.said = 3
      setPayFloats((all) => [...all, { key: performance.now() + q.id, id: q.id, text: `+NT$${yen(TILL_STATE.bill)}` }])
    }
    // (item 1409: and their invoice with it; a card's as it's torn off for them)
    if ((q.said ?? 0) < 3.5 && mine && (byCard ? PAYING.paper && k > TORN_K.tablet : k > PT.handOver)) {
      q.said = 3.5
      if (!byCard && TILL_STATE.change > 0) tillSays(0.4, L.changeBack(`NT$${yen(TILL_STATE.change)}`, PAYING.paper), 3000)
      else if (PAYING.paper) tillSays(0.4, L.invoiceHere(byCard), 2400)
    }
    // (item 1403: one fetching a takeaway, their bag's still to come, the thanks with it)
    if (bag) return
    if ((q.said ?? 0) < 4 && k > PT.thanks) {
      q.said = 4
      onSay?.('guest', L.payThanks(q.id, q.id + 1), q.id)
    }
    // (item 1409: the cashier's thanks to them as they go, after theirs: said before the bill was rung up, it was over before they'd paid)
    if ((q.said ?? 0) < 5 && k > PT.thanks + 0.06) {
      q.said = 5
      const by = tillVoice()
      tillSays(0.5, L.cashierThanks(Math.floor(getClock().minute / 60)), 3400)
      // (and thanks from one or two more of those in (item 324))
      // (item 1133: and those saying it look round at them as they say it, free and stood (StaffFigure), as at the welcome: they said it
      // to the wall, their board or the fire)
      const thankers = crewThanks(lang, by)
      if (g && thankers.length && STAFF_THANKS_LOOK.on) {
        g.getWorldPosition(WELCOME_AT)
        const nowMs = performance.now()
        for (const c of thankers) STAFF_GAZE.set(c.id, { x: WELCOME_AT.x, z: WELCOME_AT.z, from: nowMs + c.after, until: nowMs + c.after + WELCOME_LOOK_MS })
      }
    }
  }
  useFrame(({ camera: cam }, dt) => {
    clock.current += tick(dt)
    // (the room's murmur: by how many are sat at the bar; louder with the camera among them)
    if (people) {
      const sat = shown.filter((x) => x.phase === 'sit').length
      const mid = groups.current.values().next().value as THREE.Object3D | undefined
      const d = mid ? cam.position.distanceTo(mid.getWorldPosition(MURMUR_AT)) : 8
      crowdAmbience(murmur(sat), THREE.MathUtils.clamp(1.4 - d / 12, 0.2, 1), tick(dt))
    }
    // (item 1181: a cockroach or a rat run near a customer sat at the bar: seen, minded ('pest': their visit's rating) and said, once each;
    // and the chef says so as the first of each kind's seen about the shop, so the shop's cleaned up)
    pestLook.current += tick(dt)
    if (pestLook.current > 0.5) {
      pestLook.current = 0
      const out = PESTS.out
      for (const kind of ['roach', 'rat'] as const) {
        const any = out.some((q) => q.kind === kind)
        if (any && !pestSaid.current[kind]) { pestSaid.current[kind] = true; onSay?.('chef', LINES[lang].pestWarn(kind === 'rat')) }
        if (!any && (kind === 'roach' ? PESTS.counts.roaches : PESTS.counts.rats) === 0) pestSaid.current[kind] = false
      }
      if (out.length) for (const s of shown) {
        if (s.phase !== 'sit' || pestSeen.current.has(s.id)) continue
        const st = seats[s.seat]
        if (!st) continue
        const near = out.find((q) => Math.hypot(q.x - st.stool.x, q.z - st.stool.z) < SEEN_WITHIN)
        if (!near) continue
        pestSeen.current.add(s.id)
        gripe(s.id, 'pest')
        onSay?.('guest', LINES[lang].pestSeen(s.id, near.kind === 'rat'), s.id)
      }
    }
    let done: number[] = []
    stepFrame(STEP_TURN)
    let paying: { s: Pick<Shown, 'id' | 'items' | 'drink'>; u: number } | null = null
    let queue = 0
    stepping.current = null
    LINE_NOW.clear()
    ROOM_NOW.clear()
    STEP_WAIT.clear()
    // (item 1495: of those done and sat on for the till's line up in the room, the first done: the next up off their seat, in turn. Up as the frame's walk
    // came to them, the bar's order, one done well after another got up first and that one sat on through two or three turns, 36 s)
    let sitFirst = Infinity
    for (const x of shown) if (x.phase === 'sit' && x.wipeAt && x.wipeAt < sitFirst && performance.now() - x.wipeAt > WIPE_MOUTH_MS && paysAtTill(GUEST_BILLS.of(x.id))) sitFirst = x.wipeAt
    // (item 1495: in how long the till and the genkan's step will be free, as those at them go on this frame; tillFreeIn and stepFree the frame before's)
    let tillNext = 0
    STEP_NOW.by = STEP_NOW.front = -1; STEP_NOW.in = STEP_NOW.frontIn = 0
    // (item 1495: and whether the till's turn now, or next after whoever's paying at it, is a takeaway's whose length can't be told: one waiting with their
    // bag on the stand, its turn about with the line's (the stand's, below); one up at it or on their way to it, paying first or stood there for theirs.
    // Nobody turned for it yet: once their bag's being handed over, that's about as long as the first in line's way down to the step and their shoes)
    let tillLong = !bagGo.current && tillTurn.current === 'pay' && bagsIn()
    if (tillLong) { tillLong = false; for (const x of TAKEOUT_STAND.bags) if (visitors.current.get(x)?.phase === 'wait') { tillLong = true; break } }
    if (!tillLong && !bagGo.current) for (const x of visitors.current.values()) if (x.phase === 'toTill' || x.phase === 'atTill' || (!!x.cut && (x.phase === 'in' || x.phase === 'wait'))) { tillLong = true; break }
    for (const s of shown) {
      // (item 1406: waiting a step short of a server at the bar they've no room to go by behind (by the cats' stand), their time held with them)
      const wo = s.phase === 'sit' ? undefined : groups.current.get(s.id)
      const went = tick(dt) * (wo ? 1 - holdAtBar(s.id, wo.position, wo.rotation.y, tick(dt)) : 1)
      s.t += went
      // (item 1431: held in line the frame before: where they were then)
      // (item 1495: and stood there, waiting: not on their way (game/guests/tillQueue))
      s.stood = !!s.held
      if (s.held) { s.held = false; if (s.phase === 'enter') s.stepHold = holdOn(s.stepHold, went); else s.hold = holdOn(s.hold, went) }
      // (they come and go whether or not they're drawn: on a phone they aren't, but their plates still follow them)
      const g = groups.current.get(s.id)
      const st = seats[s.seat]
      if (!st) continue
      // (one called off the bench walks in from it, not from the door)
      // (a step straight out from it onto the first counter's aisle first, then along it: cut across from their place to the corner, one from
      // the first bench went through the second and those sat on it (item 193, tests/e2e/_clash193.mjs))
      if (s.from && !s.fromWay) {
        const c0 = counters[0], back = s.from.clone().sub(c0.at).dot(c0.lay) + aisleOf(c0)
        const p = [s.from.clone(), ...(back < -0.02 ? [s.from.clone().addScaledVector(c0.lay, -back)] : []), ...paths[s.seat].path.slice(1 + doorLead.pts.length)]
        s.fromWay = { path: p, len: pathLength(p) }
      }
      const { path, len } = s.phase === 'enter' && s.fromWay ? s.fromWay : paths[s.seat]
      if (s.phase === 'enter') {
        // in through the noren, along the aisle behind the stools (round the corner, for the other counter), and
        // in to their own stool
        // (stopping at the genkan's step a moment, to step out of their shoes and up into slippers)
        const v = SPEED * walkSpeedOf(kindOf(s.id).kind)
        let raw0 = Math.max(0, (s.t - (s.stepHold ?? 0)) * v)
        // (stood out on the step at the sliding door while it's slid open (item 410), then in; one off the bench is in already)
        // (item 623: one still out at the door ahead of them (an umbrella being closed and stood in the stand: three times the door's usual
        // moment), the next one in not there yet: kept unseen, their walk not begun, till that one's in (the Tester window's: on a rain day the
        // next one in was put down in the first, 31 times in three minutes))
        if (!s.from && doorLead.len && s.t < 0.5 && shown.some((o) => o !== s && o.phase === 'enter' && !o.from && (o.t > s.t || (o.t === s.t && o.id < s.id))
          // (item 700: one with an umbrella till it's in the stand just inside: their moment at the door, the walk in, their moment there)
          // (item 1146: and their sliding the door open themselves)
          && o.t - (o.stepHold ?? 0) < (o.gear === 'umbrella' ? UMB_IN_S + (o.doorPull ? DOOR_PULL_S : 0) + doorLead.len / (SPEED * walkSpeedOf(kindOf(o.id).kind)) : (o.doorPull ? DOOR_PULL_S : DOOR_STEP_IN_S) + doorLead.waitD / (SPEED * walkSpeedOf(kindOf(o.id).kind))) + 0.4)) {
          s.t = 0; s.stepHold = 0
        }
        // (item 1393: one of the staff in the doorway on their way in or out: not in sight yet either, till they're by)
        if (!s.from && doorLead.len && !s.lastD && staffAtDoor()) { s.t = 0; s.stepHold = 0 }
        // (item 1462: at its very start till then: a frame's walk along it, a fifth of them was seen out there, going to and fro as the frames were longer and shorter)
        if (s.t === 0) raw0 = 0
        // (item 623: with an umbrella, the moment at the door is its closing and shaking out (UMB_DOOR_S); item 700, the stand in the genkan by
        // the shoe cupboard: then in, and a stop just in from the door beside it to stand it in it (UMB_PUT_S), as a genkan's is used)
        const umbIn = s.gear === 'umbrella' && !s.from && !!doorLead.len
        // (item 832: the stop at the door once they've walked up to it from the street: the door's opened as they came (it ran while they
        // walked the last of the way), a beat there and in; with an umbrella, its closing there)
        // (item 1146, the owner's item 410 「客人進來的時候會先開拉門再脫鞋」: up at it, they slide it open themselves, if it's shut and no one
        // else's hand is on it (decided as they come up to it); with an umbrella, once it's closed; it had opened on its own as they came near)
        const pullIn = !s.from && !!doorLead.len
        if (pullIn && s.doorPull === undefined && raw0 >= doorLead.waitD) s.doorPull = DOOR_OPEN.k < 0.15 && (!DOOR_PULL.by || DOOR_PULL.by === g)
        const atDoorS = s.doorPull ? (umbIn ? UMB_DOOR_S : 0) + DOOR_PULL_S : umbIn ? UMB_DOOR_S : DOOR_STEP_IN_S
        const rawDoor = s.from || !doorLead.len ? raw0 : withPause(raw0, doorLead.waitD, atDoorS * v)
        // (item 1393: one of the staff in the doorway just then: let by first, that time out of their walk, stood where they've stopped at the
        // door (the last of their moment there: an umbrella closed by then, the door drawn); they went in on that one's heels, through them)
        const doorEnd = doorLead.waitD + atDoorS * v
        // (item 1462: and whoever's on their way out through it)
        const doorLast = raw0 >= doorEnd - DOOR_STEP_IN_S * v
        if (pullIn && doorLast && raw0 < doorEnd && (staffAtDoor() || doorWaits(false, s.doorWait ?? 0))) { s.held = true; s.doorWait = (s.doorWait ?? 0) + tick(dt) }
        // (their left hand out to the pull, the door drawn along with it, let go; on their way up to it they don't want it opened for them)
        if (pullIn && g) {
          const pt = (raw0 - doorLead.waitD) / v - (umbIn ? UMB_DOOR_S : 0), ga = gearAtOf(s)
          if (s.doorPull && pt >= 0 && pt < DOOR_PULL_S) {
            const b = doorPullBeat(pt)
            // (the pull's street face where it's drawn to: the same `drawn` the door's slid to)
            ga.door ??= { at: new THREE.Vector3(), k: 0, left: true }
            // (item 1219: as far out from its face as the hand going out is in from it (PULL_IN): at a hand's breadth it was in the leaf)
            ga.door.at.copy(DOOR_PULL.shut).addScaledVector(DOOR_PULL.run, b.drawn).addScaledVector(DOOR_PULL.face, PULL_IN)
            ga.door.k = b.hand; ga.door.left = true
            DOOR_PULL.by = g; DOOR_PULL.drawn = b.drawn
            DOOR_PULLERS.add(g)
          } else {
            if (ga.door) ga.door.k = 0
            if (DOOR_PULL.by === g) DOOR_PULL.by = null
            if (s.doorPull === undefined || (s.doorPull && pt < 0)) DOOR_PULLERS.add(g); else DOOR_PULLERS.delete(g)
          }
        }
        const raw = umbIn ? withPause(rawDoor, doorLead.len, UMB_PUT_S * v) : rawDoor
        // (and with a raincoat, the stop at the step its taking off first (COAT_OFF_S), then the shoes)
        const coatS = s.gear === 'coat' ? COAT_OFF_S : 0
        // (behind their stool they stop, pull it out, step up onto it (the owner's), then sit and slide in with it)
        const stand = len - STOOL_STAND
        // (the genkan's step one at a time (item 414): someone else on it changing their shoes, they wait a body's length back, that time
        // out of their walk)
        // (item 1462: the second in line and on out at the sliding door, not in its way; their moment at it begun, at the end of that)
        const stepD = stepAt(path), stepDoor = pullIn && (raw0 < doorLead.waitD || doorLast) ? stepD - doorLead.waitD : 0
        if (!s.from && waitsForStep(STEP_TURN, s.id, raw, stepD, stepD + (shoesS(s, true) + coatS) * v, QUEUE_GAP, stepDoor)) s.held = true
        // (item 1495: how long till they're off the step, on it or first in line for it; their time at it as waitsForStep's just above)
        if (!s.from) stepLeft(s.id, (stepD + (shoesS(s, true) + coatS) * v - raw) / v)
        // (item 1143: one called off the bench has no shoes to change on their way: not held where they stood up for it)
        // (item 1496: how long theirs takes, walked over to their cubby and back, once they're at it)
        let d = Math.min(stand, s.from ? raw : withPause(raw, stepD, (shoesS(s, true) + coatS) * v))
        // (item 1406: their place still being cleared: they wait on the aisle a step short of it, that time out of their walk (the server stands
        // square behind it now, where they'd pull the stool out); where they were the frame before, all they've come since taken back)
        if (d > stand - SEAT_WAIT && d < stand && (s.seatHold ?? 0) < SEAT_WAIT_MOST && beingCleared(s.seat)) {
          const was = Math.min(d, Math.max(stand - SEAT_WAIT, s.lastD ?? d))
          s.stepHold = (s.stepHold ?? 0) + (d - was) / v
          s.seatHold = (s.seatHold ?? 0) + tick(dt)
          d = was
        }
        const { p, dir } = alongPath(path, d)
        onWay(g, path, d, false, s.from || !doorLead.len ? stand : doorLead.waitD, s.from ? stand : stepStop(STEP_TURN, s.id, raw, stepD, QUEUE_GAP, stepDoor), stand)
        if (d >= stand) {
          s.pullT = (s.pullT ?? 0) + dt
          const k1 = Math.min(1, s.pullT / STOOL_PULL_S), k2 = Math.min(1, Math.max(0, s.pullT - STOOL_PULL_S) / STOOL_STEP_S)
          // (out from under the counter, where it's put away)
          SEAT_PULL.set(s.seat, -STOOL_TUCK + (STOOL_OUT + STOOL_TUCK) * k1 * k1 * (3 - 2 * k1))
          if (k1 >= 1 && !s.pulledSound) { s.pulledSound = true; if (g) stoolSound(g.getWorldPosition(new THREE.Vector3())) }
          // (stepping from where they stood onto the stool where it's been pulled to)
          p.copy(alongPath(path, stand + (STOOL_STAND - STOOL_OUT) * k2).p)
        }
        s.still = s.lastD !== undefined && Math.abs(d - s.lastD) < 1e-6 && (d < stand || (s.pullT ?? 0) < STOOL_PULL_S)
        s.lastD = d
        // (in through the door faded in, as the takeaways are (they were there at once, whole, in the doorway); one off the bench is in already)
        if (!s.from) s.fade = d >= 0.6 && s.t >= FADE_S ? undefined : Math.min(1, d / 0.6 + s.t / FADE_S)
        g?.position.copy(p)
        // (turned to their way quickly but not at once: at each corner of it they snapped round in a frame)
        if (g) g.rotation.y = s.t < dt * 1.5 ? Math.atan2(dir.x, dir.z) : turnToward(g.rotation.y, d < stand ? Math.atan2(dir.x, dir.z) : st.yaw, dt * 1.5)
        // (welcomed in as they come through the noren: the owner's call passed along by those in (crewTalk, item 324: only the owner and
        // the first server had said it))
        // (item 832: as they come in at the door, not as they're first seen out in the street)
        if (!s.welcomed && s.t > 0.5 && (!!s.from || d >= doorLead.waitD)) {
          s.welcomed = true
          // (item 1133: and those calling it look round at them as they say it, free (StaffFigure); they called it to the wall)
          const callers = crewWelcome(lang)
          if (g && callers.length) {
            g.getWorldPosition(WELCOME_AT)
            const nowMs = performance.now()
            for (const c of callers) STAFF_GAZE.set(c.id, { x: WELCOME_AT.x, z: WELCOME_AT.z, from: nowMs + c.after, until: nowMs + c.after + WELCOME_LOOK_MS })
          }
        }
        // (item 623, part three: at the door with an umbrella: closed, turned over, shaken; item 700: carried in furled, tip down, and just
        // inside turned to the stand and stood in it, turned back; the beat's own clock the time they've been shown out at the door, held as
        // they walk in, on by the time they've stood by the stand; its place in the stand taken as the hand goes out to it)
        if (umbIn && g) {
          // (item 832: their walk up from the street, the umbrella still up over them, before the beat at the door)
          const bt = Math.max(0, s.t - (s.stepHold ?? 0) - doorLead.waitD / v), ga = gearAtOf(s), put = (rawDoor - doorLead.len) / v
          if (put <= UMB_PUT_S) {
            const pose = umbInBeat(bt <= UMB_DOOR_S ? bt : UMB_DOOR_S + Math.max(0, put), ga.pose)
            ga.umb = s.umbC ?? 0
            if (pose.reach > 0 && (s.umbSlot ?? -1) < 0) {
              const used = Array.from({ length: UMB_SLOTS }, (_, i) => shown.some((o) => o !== s && o.umbSlot === i))
              const f = freeSlot(used)
              s.umbSlot = f >= 0 ? f : UMB_SLOTS - 1
            }
            ga.standAt = UMB_STAND.ready && (s.umbSlot ?? -1) >= 0 ? standGrip(s.umbSlot!, ga.standAt ?? new THREE.Vector3()) : null
            if (pose.inStand && !s.umbIn) { s.umbIn = true; if (ga.standAt) umbrellaSound(ga.standAt, 'in') }
            // (its sounds once each: closed, shaken)
            const at = g.getWorldPosition(GEAR_P)
            if ((s.umbSaid ?? 0) < 1 && bt >= UMB_CLOSE_AT) { s.umbSaid = 1; umbrellaSound(at, 'close') }
            if ((s.umbSaid ?? 0) < 2 && bt >= UMB_CLOSE_AT + 0.85) { s.umbSaid = 2; umbrellaSound(at, 'shake') }
            // (turned to the stand as they go to it, a step toward it as the hand goes out (its mouth a little past their arm))
            if (ga.standAt && g.parent && pose.turn > 0) {
              const st = g.parent.worldToLocal(GEAR_Q.copy(ga.standAt))
              const ty = Math.atan2(st.x - g.position.x, st.z - g.position.z)
              const by = Math.atan2(Math.sin(ty - g.rotation.y), Math.cos(ty - g.rotation.y))
              g.rotation.y += by * pose.turn
              const far = Math.hypot(st.x - g.position.x, st.z - g.position.z)
              if (far > 1e-4) g.position.addScaledVector(GEAR_Q.set(st.x - g.position.x, 0, st.z - g.position.z).divideScalar(far), Math.max(0, far - 0.42) * 0.6 * pose.reach)
            }
          } else ga.umb = -1
        }
        // (with a raincoat: at the step it's taken off first: the hands to its collar, shrugged off, folded, into the left hand; then the shoes)
        const into = (raw - stepAt(path)) / v
        if (coatS > 0) {
          const ga = gearAtOf(s)
          ga.coat = s.coatC ?? 0
          if (into >= 0 && into <= COAT_OFF_S && !s.from) {
            const pose = COAT_POSE.get(s.id) ?? newCoatPose()
            COAT_POSE.set(s.id, pose)
            coatOffBeat(into, pose)
            ga.coatPose = pose
            if (!pose.worn && !s.coatOff) { s.coatOff = true; if (g) coatSound(g.getWorldPosition(GEAR_P)) }
            ga.bundle = pose.bundle
          } else {
            ga.coatPose = null
            if (into > COAT_OFF_S) s.coatOff = true
            ga.bundle = s.coatOff ? 2 : 0
            COAT_POSE.delete(s.id)
          }
          ga.worn = !s.coatOff
        }
        // (at the step: their shoes off and into a cubby of the cupboard, turned to it, a little bow)
        // (item 1143: not one called off the bench: their shoes were put away for them as they were called (item 203), and their way in
        // starts where they sat, past the genkan, no step on it (stepAt 0): they were drawn off to the cupboard and back as they set off,
        // 3 across in a few frames (dayaudit RUSH=1, 137 leaps, enter t under 0.5 and 2.2 to 2.7); theirs put in now if they weren't, and
        // in their slippers from the bench)
        // (item 1496: walked over and back at their pace, and turned at the end of it to their way on into the room)
        if (!s.from) shoeStep(s, g, into - coatS, true, v, Math.atan2(dir.x, dir.z))
        else if (!s.shoesIn) { s.shoesIn = true; SHOE_CELLS.shoes.set(s.seat % SHOE_CUBBIES, shoeKey(s.id)) }
        s.slippers = !!s.from || d > stepAt(path)
        if (d >= stand && (s.pullT ?? 0) >= STOOL_PULL_S + STOOL_STEP_S) {
          s.phase = 'sit'
          s.slideT = 0
          // (item 1138: their figure told at once they've sat (its `walking`): their briefcase and folded coat put down by the stool now, not
          // in their hand a second or two after)
          redraw()
          // (what they're having said now they're sat (item 203: it was called out from the doorway))
          const said = SAY_SEATED.lines.get(s.id)
          if (said !== undefined) { SAY_SEATED.lines.delete(s.id); SAY_SEATED.say(s.id, said) }
          // a plate is set in front of them (or, with a server, brought with the first thing they ordered)
          if (!SERVICE.servers) serve(s.seat, s.id)
        }
      } else if (s.phase === 'sit') {
        // (sliding in to the bar with their stool, then sat where it's always stood)
        if (s.slideT !== undefined && s.slideT < STOOL_SLIDE_S) {
          s.slideT += dt
          const k = Math.min(1, s.slideT / STOOL_SLIDE_S)
          SEAT_PULL.set(s.seat, STOOL_OUT * (1 - k * k * (3 - 2 * k)))
        } else SEAT_PULL.set(s.seat, 0)
        g?.position.copy(st.stool).addScaledVector(backOf(st, SEAT_BACK), SEAT_PULL.get(s.seat) ?? 0)
        if (g) g.rotation.y = st.yaw
        // (item 1495: done, and someone in the till's line up in the room waiting for it there for a while yet (or on their way to where it waits): sat on till
        // they're about to go down for their shoes (roomSoon), not stood behind them in the room's way the while: the second in line a body's length further in
        // stood on the way from the step to the seats, between the bench and the bar, those coming in walked through them and the staff by them. Up in turn,
        // the first done first (sitFirst), one a frame (those got up this frame in ROOM_NOW so far, not to be told how long they'll be). Nothing to pay at it, off)
        if (s.wipeAt && performance.now() - s.wipeAt > WIPE_MOUTH_MS) {
          const paysThere = paysAtTill(GUEST_BILLS.of(s.id))
          if (!paysThere || (s.wipeAt <= sitFirst && roomSoon())) { s.phase = 'leave'; s.t = 0; if (paysThere) ROOM_NOW.set(s.id, Infinity); redraw() }
        }
        // (their drink, sipped now and then as they sit (the owner's, 2026-11-10: it stood untouched, gone the moment they left): one every
        // SIP_GAP seconds or so, SIP_S long, SIPS to a drink; none while they wipe their mouth to go)
        if (s.drink && !s.wipeAt && (s.drunk ?? 0) < 1) {
          const now = clock.current
          // (item 1293: a child promised a drink from the fridge drinks up the one they've got quicker, to go and get it: the next sip soon)
          const gulp = CALM_ASK.treats.has(s.id) ? TREAT_GULP : 1
          if (s.sipNext === undefined) s.sipNext = now + 2.5 + (s.id % 4)
          if (gulp < 1 && s.sipAt === undefined && s.sipNext > now + SIP_GAP * gulp) s.sipNext = now + SIP_GAP * gulp * 0.5
          // (item 1332: a sip not begun while both their hands are busy (a page being turned, their phone or what they read being taken out or
          // put away): a moment later)
          if (s.sipAt !== undefined && now - s.sipAt >= SIP_S) {
            s.sipAt = undefined
            s.drunk = Math.min(1, (s.drunk ?? 0) + 1 / SIPS)
            s.sipNext = now + SIP_GAP * gulp * (0.75 + ((s.id * 7 + Math.round(now)) % 6) / 10)
            redraw()
          } else if (s.sipAt === undefined && now >= s.sipNext && (HANDS_BUSY.get(s.id) ?? 0) < 2) s.sipAt = now
        } else if (s.sipAt !== undefined && clock.current - s.sipAt >= SIP_S) s.sipAt = undefined
        // (their miso soup, a mouthful now and then as they eat (item 345, the owner's: 「然後喝湯是怎喝?」): both hands to the bowl, up to the
        // mouth, drunk, down (FolkFigure's soup); never while a sip of their drink's under way, nor once they're wiping their mouth to go)
        const soupKey = `soup:${s.seat}`
        if (SOUP_SEATS.has(s.seat) && BOWLS.setAt.has(soupKey) && !s.wipeAt && leftOf(soupKey) > 0.15) {
          const now = clock.current
          if (s.soupNext === undefined) s.soupNext = now + 3 + (s.id % 5)
          if (s.soupSipAt !== undefined && now - s.soupSipAt >= SOUP_SIP_S) { s.soupSipAt = undefined; s.soupNext = now + 8 + ((s.id * 5 + Math.round(now)) % 7) }
          // (item 1332: and not while they've their phone or something they're reading in hand (the soup's in both): once it's put away)
          else if (s.soupSipAt === undefined && s.sipAt === undefined && now >= s.soupNext && !HANDS_BUSY.get(s.id)) s.soupSipAt = now
        } else if (s.soupSipAt !== undefined && clock.current - s.soupSipAt >= SOUP_SIP_S) s.soupSipAt = undefined
        // (now and then, while they wait, off to the toilet: their kind's own)
        const guest = guestsRef.current.find((x) => x.id === s.id)
        if (guest) s.items = guest.items
        // (not once the shop's shut for the day (the owner's item 40: a customer helped themselves to a drink, and paid for it, past closing
        // time); what they've got they drink up)
        // (their first soon after they've sat down, waiting or eating; another once that's drunk, up to three, not after last orders (item 210))
        const thirsty = !s.drink ? drinkRate() : (s.drunk ?? 0) >= 1 && (s.drinks ?? 1) < DRINKS_MAX && !s.wipeAt && !LAST_CALL.on ? REFILL_RATE : 0
        // (item 1293: a child told by the owner to take a drink from the fridge on the house (game/calm): off for it as soon as there's none
        // in front of them or theirs is drunk up (not mid-sip), whatever they've had and the hour (it's been promised); the one they'd
        // choose, else another of the children's there is (kidTreat); none left by now, the promise let go)
        const treat = CALM_ASK.treats.has(s.id) && !s.wipeAt && s.sipAt === undefined && (!s.drink || (s.drunk ?? 0) >= 1)
          && (guest?.state === 'waiting' || guest?.state === 'eating')
        if (treat && fridges) {
          CALM_ASK.treats.delete(s.id)
          const pick = kidTreat(s.id)
          if (pick) {
            const fr = fridges[fridgeUnitOf(pick)]
            const turn = st.counter === 1 ? [] : [aisleCorner(counters[1])]
            const path = [st.stool.clone(), st.aisle.clone(), ...turn, fr.aisle.clone(), fr.front.clone()]
            s.wc = { who: 'drink', path, len: pathLength(path), unit: fr.n, pick, treat: true }
            s.phase = 'wcGo'
            s.t = 0
          }
        } else if (fridges && !SHOP.closing && (guest?.state === 'waiting' || guest?.state === 'eating') && thirsty > 0
          && Math.random() < thirsty * flowerBuffs(SHRINE_FLOWERS).drinks * tick(dt)) {
          // (they choose what they want, and go to the fridge it's in)
          const pick = drinkFor(kindOf(s.id).kind, s.id)
          const fr = fridges[fridgeUnitOf(pick)]
          const turn = st.counter === 1 ? [] : [aisleCorner(counters[1])]
          const path = [st.stool.clone(), st.aisle.clone(), ...turn, fr.aisle.clone(), fr.front.clone()]
          s.wc = { who: 'drink', path, len: pathLength(path), unit: fr.n, pick }
          s.phase = 'wcGo'
          s.t = 0
        } else if (wcs && (SICK.has(s.id) || guest?.state === 'waiting' && Math.random() < wcRate() * tick(dt))
          // (one at a time: a toilet someone's on their way to, in, or coming out of is left till they're done)
          && !shown.some((x) => x !== s && x.wc?.who === (HER.has(kindOf(s.id).kind) ? 'f' : 'm') && x.phase.startsWith('wc'))
          // (nor one the stock keeper's gone to change the roll in)
          && STOCKER_WC.who !== (HER.has(kindOf(s.id).kind) ? 'f' : 'm')) {
          const who = HER.has(kindOf(s.id).kind) ? 'f' : 'm'
          const w = wcs[who]
          const turn = st.counter === 1 ? [] : [aisleCorner(counters[1])]
          // (in at the door, past the washstand, round the corner to the toilet)
          const path = [st.stool.clone(), st.aisle.clone(), ...turn, w.aisle.clone(), w.front.clone(), w.inside.clone(), w.turn.clone(), w.stall.clone()]
          s.wc = { who, path, len: pathLength(path) }
          s.phase = 'wcGo'
          s.t = 0
          // (a word as they get up (the owner's): off to the restroom a moment)
          if (!SICK.has(s.id)) onSay?.('guest', LINES[lang].wcGo(s.id, s.id + Math.floor(performance.now() / 7000)), s.id)
        }
      } else if (s.phase === 'wcGo' || s.phase === 'wcBack') {
        // to the door, which slides open as they come up to it, in, and later back out to their stool
        const w = s.wc!
        // (out of a toilet they wait a moment first, for its door to slide open in front of them)
        const wait = s.phase === 'wcBack' && w.who !== 'drink' ? 0.6 : 0
        const d = Math.min(w.len, Math.max(0, s.t - wait) * SPEED * walkSpeedOf(kindOf(s.id).kind))
        // (stood while it does, not treading on the spot (item 50))
        s.still = s.t < wait
        const { p, dir } = alongPath(w.path, s.phase === 'wcGo' ? d : w.len - d)
        onWay(g, w.path, s.phase === 'wcGo' ? d : w.len - d, s.phase === 'wcBack')
        g?.position.copy(p)
        if (g) g.rotation.y = turnToward(g.rotation.y, s.phase === 'wcGo' ? Math.atan2(dir.x, dir.z) : Math.atan2(-dir.x, -dir.z), dt * 1.5)
        // (the light switched at its switch, on the post between the two doors outside, as they pass the door: on going in if it's off, off
        // coming out if they put it on and nobody else is in there (item 203: on as they got to the toilet, off as they dried their hands,
        // inside, in the dark either side of it))
        if (w.who !== 'drink' && wcs) {
          const who = w.who as 'm' | 'f'
          const front = pathLength(w.path.slice(0, w.path.length - (s.phase === 'wcGo' ? 3 : 2)))
          if (s.phase === 'wcGo' && !s.wcPast && d >= front) {
            s.wcPast = true
            if (!getLights().wc[who]) { setLightSwitch(who === 'm' ? 'wcM' : 'wcF', true); lightSwitchSound(true); s.wcLit = true }
          } else if (s.phase === 'wcBack' && s.wcPast && w.len - d <= front) {
            s.wcPast = false
            if (s.wcLit && !shown.some((x) => x !== s && x.wc?.who === who && (x.phase === 'wcIn' || x.phase === 'wcWash' || (x.phase === 'wcGo' && x.wcPast)))) {
              setLightSwitch(who === 'm' ? 'wcM' : 'wcF', false)
              lightSwitchSound(false)
            }
            s.wcLit = false
          }
        }
        // (into the stall round the corner, faded out over the last step: put out of sight there at once, they went in a blink, seen from above
        // through the slats of its ceiling)
        // (to a third of themselves at the stall's door, the rest just inside it (below): at x2 the last step was two or three frames, and
        // they still went in a blink)
        // (not faded out any more: seen all the way in, round the corner to the toilet, and sat on it (the owner's, 2026-11-12))
        if (d >= w.len) {
          if (s.phase === 'wcGo') SICK.delete(s.id)
          s.phase = s.phase === 'wcGo' ? 'wcIn' : s.leaving ? 'leave' : 'sit'
          s.t = 0
          // (item 1138: back at their place: their figure told at once (its `walking`), what they left by the stool not taken up into their
          // hand for a second or two)
          if (s.phase === 'sit') redraw()
        }
      } else if (s.phase === 'wcIn') {
        // (in a toilet (the owner's, 2026-11-12: its light switched on going in, and seen using it): its light on if it's off, the last steps
        // from the stall's way in to the toilet, turned round, sat on it a while; up again, it flushes behind them, they say what they
        // thought (below), and walk out round the corner to the washstand)
        let toiletDone = true
        if (s.wc && s.wc.who !== 'drink' && wcs) {
          const who = s.wc.who as 'm' | 'f'
          const w = wcs[who]
          if (s.t - tick(dt) <= 0 && !getLights().wc[who]) { setLightSwitch(who === 'm' ? 'wcM' : 'wcF', true); lightSwitchSound(true); s.wcLit = true }
          const seat = inBar(`wc-seat-${who}`, w.stall), face = inBar(`wc-seatface-${who}`, w.stall)
          s.fade = undefined
          toiletDone = false
          if (s.wcOut) {
            // (on the way out to the washstand: there, washing their hands)
            const o = s.wcOut
            o.t += tick(dt)
            const d = Math.min(o.len, o.t * SPEED * walkSpeedOf(kindOf(s.id).kind))
            const { p: at, dir } = alongPath(o.path, d)
            g?.position.copy(at)
            if (g) g.rotation.y = turnToward(g.rotation.y, Math.atan2(dir.x, dir.z), dt * 3)
            if (d >= o.len) { s.wcOut = undefined; TOILETS[who].handAt = performance.now(); s.phase = 'wcWash'; s.t = 0 }
          } else if (s.t < WC_TO_SEAT) {
            g?.position.lerpVectors(w.stall, seat, s.t / WC_TO_SEAT)
            if (g) g.rotation.y = turnToward(g.rotation.y, Math.atan2(seat.x - w.stall.x, seat.z - w.stall.z), dt * 3)
          } else if (s.t < WC_TO_SEAT + wcStayOf(s.id)) {
            g?.position.copy(seat)
            if (g) g.rotation.y = turnToward(g.rotation.y, Math.atan2(face.x - seat.x, face.z - seat.z), dt * 4)
            if (!s.wcSit) { s.wcSit = true; s.still = true; redraw() }
          } else {
            // (up off it: what's done as they leave it, below, and the way out)
            s.wcSit = false
            s.still = false
            toiletDone = true
            const out = [seat.clone(), w.stall.clone(), w.turn.clone(), w.basin.clone()]
            s.wcOut = { path: out, len: pathLength(out), t: 0 }
            redraw()
          }
        }
        // (at the fridge: facing it, choosing; then their drink in hand, back to their stool. Stood where their way ends each frame, the
        // stepping aside for others on top of it: left where it was, that piled up while someone stood by them, and they jumped back as
        // they set off)
        if (s.wc?.who === 'drink' && g && fridges) {
          g.rotation.y = fridges[s.wc.unit ?? 0].yaw + Math.PI
          g.position.copy(s.wc.path[s.wc.path.length - 1])
          // (stood there choosing, their feet still: left walking, they trod on the spot the whole while, a hand in the fridge (item 50))
          s.still = true
        }
        if (toiletDone && (s.wc?.who === 'drink' ? s.t > DRINK_STAY : s.wcOut?.t === 0)) {
          // (out of the toilet: it flushes behind them, and they say what they thought of it, if it's worth saying)
          if (s.wc && s.wc.who !== 'drink') {
            const t = TOILETS[s.wc.who]
            const was = looksOf(t.room)
            const u = visitRoom(t.room)
            t.room = u.room
            t.flushAt = performance.now()
            if (u.complaint) WC_GRUMBLE.set(s.id, Math.max(WC_GRUMBLE.get(s.id) ?? 0, penaltyOf(u.complaint)))
            const L = LINES[lang]
            // (no complaint: relieved, as they come out (the owner's); a clean one said so now and then)
            if (u.complaint === 'paper') onSay?.('guest', L.wcPaper(s.id), s.id)
            else if (u.complaint === 'dirty') onSay?.('guest', L.wcDirty(s.id), s.id)
            else if (was === 'fresh' && Math.random() < 0.4) onSay?.('guest', L.wcNice(s.id), s.id)
            else onSay?.('guest', L.wcBack(s.id, s.id + Math.floor(performance.now() / 5000)), s.id)
          }
          // (the empty, brought back, put in the crate of empties by the fridges; the next taken (item 210))
          if (s.wc?.who === 'drink' && (!s.drink || (s.drunk ?? 0) >= 1)) {
            // (item 1178: the empty kept count of, by what it was, for the bins when their place is cleared)
            if (s.drink) (s.empties ??= []).push(s.drink as DrinkId)
            s.drink = s.wc.pick ?? drinkFor(kindOf(s.id).kind, s.id)
            s.drunk = 0
            s.sipAt = undefined
            s.sipNext = undefined
            s.drinks = (s.drinks ?? 0) + 1
            // (taken from among the others on its shelf: its clink, glass or a can, heard at the fridge)
            const u = takeDrink(s.drink)
            if (u >= 0) bottleClink(isCan(s.drink), FRIDGE_AT[u])
            // (out of a fridge left open too long, not cold: they mind (item 615, game/fridgeTemp; game/reputation's 'warm'), and say so)
            // (item 1469: by the drinks' own temperature, following the air slowly (dining/drinkChill): not as warm as the air a restock let in)
            if (u >= 0 && servedWarm(drinksAt(u, DRINK_FRIDGE_TEMP.units[u]?.now ?? 0))) { gripe(s.id, 'warm'); onSay?.('guest', LINES[lang].warmDrink(s.id), s.id) }
            // (item 1293: a child's on the house: not on their bill, its cost the shop's (App's onTreat))
            if (s.wc.treat) CALM_ASK.onTreat?.(s.id, s.drink)
            else onDrink?.(s.id, s.drink)
            redraw()
          }
          if (s.wc && s.wc.who !== 'drink' && wcs) {
            // (out round the corner to the washstand, to wash their hands, the tap running; then out the way they came in, from there)
            const who = s.wc.who
            const w = wcs[who]
            const turn = st.counter === 1 ? [] : [aisleCorner(counters[1])]
            const back = [st.stool.clone(), st.aisle.clone(), ...turn, w.aisle.clone(), w.front.clone(), w.inside.clone(), w.basin.clone()]
            s.wc = { ...s.wc, path: back, len: pathLength(back) }
          } else {
            s.phase = 'wcBack'
            s.t = 0
            s.still = false
          }
        }
      } else if (s.phase === 'wcWash') {
        // (at the washstand, facing it, washing their hands)
        const w = wcs![s.wc!.who as 'm' | 'f']
        g?.position.copy(w.basin)
        if (g) g.rotation.y = w.basinYaw
        s.still = true
        // (walked out to it from the toilet, seen all the way)
        s.fade = undefined
        if (s.t > HAND_S) {
          // (then a step to the hand dryer on the wall beside, turned to it, hands under it while it blows)
          const who = s.wc!.who as 'm' | 'f'
          if (s.t - dt <= HAND_S) {
            const t = TOILETS[who]
            t.dryAt = performance.now()
            // (one in two takes a paper towel too, while there's one (game/washroom))
            if (takesTowel(s.id)) { const took = takeOne(t.towels); t.towels = took.left; if (took.got) t.towelAt = t.dryAt }
          }
          const dry = inBar(`wc-dryer-${who}`, w.basin)
          const k = Math.min(1, (s.t - HAND_S) / 0.3)
          const to = w.basin.clone().lerp(dry.clone().setY(w.basin.y), 0.55)
          g?.position.lerpVectors(w.basin, to, k * k * (3 - 2 * k))
          if (g) g.rotation.y = w.basinYaw + Math.atan2(Math.sin(Math.atan2(dry.x - w.basin.x, dry.z - w.basin.z) - w.basinYaw), Math.cos(Math.atan2(dry.x - w.basin.x, dry.z - w.basin.z) - w.basinYaw)) * k
        }
        if (s.t > HAND_S + HAND_DRY_S) {
          // (out of the toilet: its light put out at the switch outside as they pass it, above)
          s.phase = 'wcBack'; s.t = 0; s.still = false; s.fade = undefined
        }
      } else {
        // a moment to get up, then off the way they came, by the till: they stop there to pay, and again at the genkan's step
        const lp = leavePaths[s.seat]
        const v = SPEED * walkSpeedOf(kindOf(s.id).kind)
        const raw = Math.max(0, (s.t - 0.8 - (s.hold ?? 0)) * v)
        const payAt = lp.len - lp.payD
        // (one with nothing to pay (gone before anything came, and nothing drunk) goes by the till without stopping (item 195: they paid the
        // whole bill, given back to them, into the drawer)); the money taken as the cash key's pressed, once
        const payD = lp.payD && paysAtTill(GUEST_BILLS.of(s.id)) ? lp.payD : 0
        // (the stops on the way out taken in the order they come along it (item 414): since the genkan's step was drawn back toward the bar
        // (item 410) it's the step first, their shoes on, then the till down in the genkan, then the sliding door; the till's stop was taken
        // first, as it had come first, and they paid stood at the step, 1.5 from the till, 6.8 s on it. Where each begins in the walk's own
        // terms (`raw`, the time stood at the stops in it): its place along it, and the stops before it)
        // (item 623: with a raincoat off, the stop at the step its putting on after the shoes (COAT_ON_S): whether, fixed as they set off (the
        // Tester window's: asked each frame, it was gone the moment the coat was on, the stop that much shorter, and they were a stride and a
        // half on in a frame, 1 m)
        s.coatLeave ??= s.gear === 'coat' && !!s.coatOff
        const coatS = s.coatLeave ? COAT_ON_S : 0
        // (item 838, the Tester window's: hurried out at closing (SHOP.hurry), all of them up at once, they queued at the till four of the
        // game's minutes each, the last out 54 minutes past closing time: those set off after it's called pay in half the time, the
        // register's reading and its drawer keeping step (TILL_STATE follows the same k); fixed as they set off, so it never jumps mid-way)
        s.payK ??= SHOP.hurry ? PAY_HURRY : 1
        // (item 1356: cash paid by the change tray (game/money/till's trayPays), the money laid on it and taken up off it from each side:
        // longer (its payTimes' `end`, the payment's own time to it); fixed as they set off, as payK)
        // (item 1409: and by whether their invoice goes onto their phone, scanned first, or is printed for them (game/money/invoice's paySpan);
        // settled as they step up, with whether there's paper for it and how many are at the counter (below), the same from there to its end)
        const byCard = paysByCard(s.id), carrier = hasCarrier(s.id)
        s.paySpan ??= paySpan(byCard, carrier)
        // (item 1495: their time at the step as it'll be, before they're at it too (shoesOutS): the till's line, and those after them for the step, timed by it)
        const shoeAt = lp.len - stepAt(lp.path), shoeHold = (shoesOutS(s, v) + coatS) * v
        const payFirst = payAt <= shoeAt
        const payRaw = payAt + (payFirst ? 0 : shoeHold)
        if (payD && !s.payOn && raw >= payRaw) {
          stepUp(carrier, byCard)
          s.payOn = true
          s.payPaper = PAYING.paper
          s.paySpan = paySpan(byCard, carrier, PAYING.paper)
          s.payK *= payPace(PAYING.crew)
        }
        const payHold = payD ? PAY_S * s.paySpan * s.payK * v : 0, shoeRaw = shoeAt + (payFirst ? payHold : 0)
        // (how far on their payment is, in its own time, below 0 not begun; when things happen in it, in the paying's (`k`))
        const pu = payHold ? ((raw - payRaw) / payHold) * s.paySpan : -1, PT = invoiceTimes(byCard, s.payPaper ?? !carrier)
        // (no cashier sat at the till: they wait at it, a server called round to ring them up (item 203: the register took their money by itself),
        // and pay once one's behind it; at most TILL_WAIT_MAX, then as before)
        // (item 1409: nobody sat who'd take it: a card's the one's on the stool with someone on it, whether or not there's anyone in the chair)
        {
          const tc = tillCall.current
          if (payD && raw >= payRaw && raw < payRaw + payHold && !takesPay(byCard)) {
            // (item 1403: whoever's been called round to the phone theirs, once they're off it)
            if (tc.who < 0 || tc.who === PHONE_CALL) { tc.there = tc.who === PHONE_CALL && tc.there; tc.who = s.id; tc.since = clock.current }
            if (tc.who === s.id && !tc.there && clock.current - tc.since < TILL_WAIT_MAX) s.held = true
          } else if (tc.who === s.id) { tc.who = -1; tc.there = false }
        }
        if (payD && pu >= payU(PT.payIn, carrier) && !TILL_CASH.paid.has(s.id)) payIn(s.id, billFor(s).bill, byCard, tenderOf(billFor(s).bill, s.id))
        // (in the queue for the till (the owner's): someone else at it paying, they wait a body's length back till it's free)
        // (or the cashier handing a takeaway's bag over it, item 203)
        // (item 1133: or others ahead of them waiting their turn, each a body's length back from the one before, in the order they came to it
        // (tillLine): every one of them stood a body's length back from the till, the second and third in the first; never on the step while
        // someone's at their shoes there, but before it)
        // (item 1356: a body's length each along the way itself: back from the till to the step, their shoes on, and on back from it into the
        // room, their shoes not yet on, by what's left. Taken back from the till in the walk's own terms, the stop at the step (its time for
        // their shoes) was counted as so much of the way: the second in line and every one after stood on the step, in each other, the second
        // 0.18 behind the first once those paying stood further along the till (bar's PAY_BACK; 0.26 before), tests/e2e/_queue1356.mjs)
        // (item 1495: one not in it yet and on their way, not stood waiting (for the step), who's past where its first waits up in the room (on their way down to
        // the step as it's taken, at it, or on from it) at its front, before any still up there: behind them, those would walk through them going down)
        // (item 1495: and nobody in it before them: those gone down already, they wait behind them where its first does)
        const inLine = tillLine.current.indexOf(s.id), walking = inLine < 0 && !s.stood
        const front = !payFirst && !!lp.payD && walking && raw > shoeRaw - QUEUE_GAP && !tillLine.current.length
        const ahead = inLine < 0 ? (front ? 0 : tillLine.current.length) : inLine
        const lineBack = QUEUE_GAP * (1 + ahead), stepToTill = payRaw - shoeRaw - shoeHold
        // (item 1134: and while a takeaway's up at the till, or thanking and stepping away from it (tillTaken, the visitors' last frame))
        // (item 1403: and while whoever'd take their money is on the shop's phone, or it's ringing for them: it's answered first, those already on their last
        // steps up before it)
        const payTo = seatFor(byCard ? 'card' : 'cash', stoolIn())
        const tillBusy = (TILL_STATE.k >= 0 && TILL_STATE.payer !== s.id) || !!bagGo.current || tillTaken.current || (!s.goesUp && phoneFirst(payTo))
        // (item 1495: the line waits up in the room before the step, their shoes not on yet, a body's length back from it for each in it, themselves too; the first of it goes
        // down for their shoes once the till will be free by the time they're on, next at the step after whoever's first in line for it, before those waiting at the door;
        // their shoes on and it still taken, they wait at the step, theirs meanwhile (game/guests/tillQueue). The first stood a body's length back from the till along the
        // way, down in the genkan: 0.17 from the step and 0.14 from where one stands at the cubbies nearest it, on everyone's way to them, the one at their cubby and the
        // one paying either side not giving way)
        // (the till's time left as those at it went on the last frame; and the phone first, theirs, picked up once it's rung ANSWER_S: till they're off it.
        // The step's: whoever's on it, and the first in line for it (they'd go down next after them))
        // (item 1495: a takeaway's turn at it, or one next after whoever's paying, nobody turned for their bag yet (tillLong): how long can't be told (paying
        // first, or stood there till theirs is ready): the first waits up in the room till it's being handed over, not down at the step in their shoes all
        // through it, the way up into the room shut meanwhile)
        const ring = PHONE.ring, phoneIn = ring && !s.goesUp && phoneFirst(payTo) ? (PHONE.at ? -PHONE.at.t : Math.max(0, ANSWER_S - ring.t)) + phoneEnd(ring.by) : 0
        const sf = stepFree.current, stepIn = (sf.by >= 0 && sf.by !== s.id ? sf.in : 0) + (sf.front >= 0 && sf.front !== s.id ? sf.frontIn : 0)
        const freeIn = tillLong ? Infinity : Math.max(tillFreeIn.current, phoneIn)
        // (item 1495: where they wait up in the room, a body's length back from the step for each before them still up there, not for those gone down;
        // and up there themselves, their shoes not on yet (waiting for it, on their way to where it waits, or down to the step for their shoes), and how long
        // till they're off down for them as things stand (on their way down: now; the first in it: once the till will be free by the time they're on; those
        // after: not to be told): those done after them sit on till they're about to (ROOM_UP, roomSoon). Counted only while they stood waiting or were on
        // their way to it, the till freed and taken again by a takeaway's turn the frame after (the first in line let go down that frame, and held again), all
        // those sat on got up at once and stood in line behind them)
        const roomAhead = upAhead(tillLine.current, ahead, ROOM_UP)
        const tw = payFirst || !lp.payD ? null : tillWait(raw, shoeRaw, shoeHold, payRaw, ahead, roomAhead, tillBusy, freeIn, stepIn, v, QUEUE_GAP, LINE_GOING.has(s.id), walking)
        if (tw && raw < shoeRaw) ROOM_NOW.set(s.id, tw.going || tw.stop >= shoeRaw ? 0 : ahead > 0 ? Infinity : Math.max(0, freeIn - stepIn - (shoeRaw + shoeHold - raw) / v))
        if (tw?.going && raw < payRaw) LINE_GOING.add(s.id); else LINE_GOING.delete(s.id)
        const stopAt = payFirst || lineBack <= stepToTill ? payRaw - lineBack : shoeRaw - (lineBack - stepToTill)
        // (in the line from where they stop for it: those after them count them in it from here)
        const queued = !!lp.payD && raw < payRaw && (tw ? tw.inLine : (tillBusy || ahead > 0) && raw >= stopAt)
        if (queued && inLine < 0) { if (front) tillLine.current.unshift(s.id); else tillLine.current.push(s.id) }
        // (item 1495: kept in it from the frame they join it, the till free or not: one ahead of them on their way down, it's not yet)
        if (lp.payD && raw < payRaw && (inLine >= 0 || tillBusy || (!!tw && queued))) LINE_NOW.add(s.id)
        // (item 1409: past the line with nobody at the till, on their last steps up to it: no bag turned for meanwhile)
        // (item 1495: from the step, their shoes on, whoever's before them in it: up in the room still, the step theirs)
        if (lp.payD && !tillBusy && (tw ? raw >= shoeRaw + shoeHold : !ahead && raw >= stopAt) && raw < payRaw) { stepping.current = payTo; s.goesUp = true }
        // (item 1495: the step theirs till they're up at the till, the way from it to the till along the genkan's way first: one coming down to it the other way
        // walked into them on it, those waiting at the door let down the moment their shoes were on. Not paying, theirs till their shoes are on, as before)
        const stepRaw = payFirst ? withPause(raw, payAt, payHold) : raw, stepUntil = payFirst || !lp.payD ? shoeAt + shoeHold : Math.max(shoeAt + shoeHold, payRaw)
        // (item 1495: not held while still getting up off their stool (raw 0): held then, they'd have stood that much longer once let go)
        if (queued && (tw ? tw.held : true)) {
          if (!tw || raw > 0) s.held = true
          // (item 1495: at the step in their shoes waiting for the till, it's theirs still: nobody else down at it, nor at the cupboard, meanwhile)
          if (tw && raw >= shoeRaw + shoeHold) { waitsForStep(STEP_TURN, s.id, stepRaw, shoeAt, stepRaw + 0.05, QUEUE_GAP, 0, false, true); STEP_WAIT.add(s.id) }
        }
        // (and for the genkan's step, one at a time (item 414): someone else on it changing their shoes, they wait a body's length back)
        // (item 1495: the first in line for the till, down for their shoes in time for it: next after the first in line for the step, before those at the door;
        // a body's length back from it for each going out before them, not for one coming in waiting the far side of it)
        // (and one in it on their way to where it waits: behind one coming in waiting the far side of it they stood a body's length further in up there)
        else if (waitsForStep(STEP_TURN, s.id, stepRaw, shoeAt, stepUntil, QUEUE_GAP, 0, LINE_GOING.has(s.id), true, !!tw)) s.held = true
        // (item 1495: how long till they're off the step, on it or first in line for it)
        stepLeft(s.id, (stepUntil - stepRaw) / v)
        // (a word getting up, if they ate; at the till, the cashier's thanks and the bill; the money handed over, theirs)
        const said = s.said ?? 0
        if (said < 1 && s.t > 0.3) {
          s.said = 1
          if (payD && guestsRef.current.find((x) => x.id === s.id)?.state !== 'angry') onSay?.('guest', LINES[lang].payGo(s.id, s.id), s.id)
        }
        // (getting up: their stool pushed back with them first, then pushed home by them, stood behind it, before they walk off (item 203: it
        // slid home by itself, 0.3 s after they'd gone, their back to it 0.6 off down the aisle))
        const back = STOOL_LEAVE * Math.min(1, s.t / STOOL_PULL_S)
        // (and last, just in from the sliding door, a moment as they slide it open (item 410))
        const toDoor = payFirst ? withPause(withPause(raw, payAt, payHold), shoeAt, shoeHold) : withPause(withPause(raw, shoeAt, shoeHold), payAt, payHold)
        // (item 700: with their umbrella in the stand by the shoe cupboard, that stop beside it, and longer: it's taken out first (UMB_TAKE_S);
        // whether, fixed as they set off, as the raincoat's; the door held open for them meanwhile, not let shut and slid open again)
        s.umbLeave ??= s.gear === 'umbrella' && !!s.umbIn
        // (item 1219: their stop at it DOOR_PULL_BACK further in than just in from it (DOOR_LANE.in): stood there, they were half out through
        // its shut leaves)
        const inAt = Math.max(0, lp.len - doorLead.len - DOOR_PULL_BACK)
        // (item 1146: going, they slide it open themselves just in from it, as coming in (their right hand, the pull on their right; their
        // umbrella once it's out of the stand), if it's shut and no one else's hand is on it: decided as they come up to it)
        if (doorLead.len && s.doorPullOut === undefined && toDoor >= inAt) s.doorPullOut = DOOR_OPEN.k < 0.15 && (!DOOR_PULL.by || DOOR_PULL.by === g)
        const inHold = doorLead.len ? ((s.doorPullOut ? DOOR_PULL_S : DOOR_SLIDE_S) + (s.umbLeave ? UMB_TAKE_S : 0)) * v : 0
        const d = Math.max(0, Math.min(lp.len, Math.max(back, withPause(toDoor, inAt, inHold))))
        // (item 1462: whoever's on their way in through it, the staff too, let by first, stood there, the last of their moment at it)
        if (toDoor < inAt) s.doorWait = 0
        else if (toDoor >= inAt + inHold - DOOR_SLIDE_S * v && toDoor < inAt + inHold && doorWaits(true, s.doorWait ?? 0)) {
          s.held = true
          s.doorWait = (s.doorWait ?? 0) + tick(dt)
        }
        if (doorLead.len && g) {
          const pt = (toDoor - inAt) / v - (s.umbLeave ? UMB_TAKE_S : 0), ga = gearAtOf(s)
          if (s.doorPullOut && pt >= 0 && pt < DOOR_PULL_S) {
            const b = doorPullBeat(pt)
            // (the pull's genkan face where it's drawn to)
            ga.door ??= { at: new THREE.Vector3(), k: 0, left: false }
            // (item 1219: from inside, the hand stays at the pull where it was shut (a little out past the fixed leaf's edge), the leaf pushed
            // away from it: the moving leaf runs on outside the fixed one, and a hand after its pull went through that leaf the whole way)
            ga.door.at.copy(DOOR_PULL.shut).addScaledVector(DOOR_PULL.run, -PULL_EDGE).addScaledVector(DOOR_PULL.face, -PULL_IN)
            ga.door.k = b.hand; ga.door.left = false
            DOOR_PULL.by = g; DOOR_PULL.drawn = b.drawn
            DOOR_PULLERS.add(g)
          } else {
            if (ga.door) ga.door.k = 0
            if (DOOR_PULL.by === g) DOOR_PULL.by = null
            // (on their way to it, from their stool, they don't want it opened for them)
            if (s.doorPullOut === undefined || (s.doorPullOut && pt < 0)) DOOR_PULLERS.add(g); else DOOR_PULLERS.delete(g)
          }
        }
        if (g) { if (s.umbLeave && toDoor >= inAt && toDoor < inAt + inHold) DOOR_BOUND.add(g); else DOOR_BOUND.delete(g) }
        const { p, dir } = alongPath(lp.path, lp.len - d)
        // (item 1462: in line for the till, or for the step, they'll stop there)
        // (item 1495: up in the room before the step, or at it, as tillWait has it: its stop's in the walk's own terms, the shoes' time in them)
        const lineAt = tw ? withPause(tw.stop, shoeAt, shoeHold) : payFirst || lineBack <= stepToTill ? payAt - lineBack : shoeAt - (lineBack - stepToTill)
        const tillAt = raw < payRaw && (tillBusy || ahead > 0) ? lineAt : payAt
        onWay(g, lp.path, lp.len - d, true, lp.len - stepStop(STEP_TURN, s.id, d, shoeAt, QUEUE_GAP, 0, LINE_GOING.has(s.id), !!tw), payD ? lp.len - tillAt : undefined, doorLead.len ? lp.len - inAt : undefined)
        const home = Math.max(0, s.t - STOOL_HOME_AT)
        // (pushed home in under the counter, done as they turn to go at 0.8)
        if (home < STOOL_SLIDE_S) SEAT_PULL.set(s.seat, s.t < STOOL_HOME_AT ? back : STOOL_LEAVE - (STOOL_LEAVE + STOOL_TUCK) * (home / STOOL_SLIDE_S))
        else SEAT_PULL.delete(s.seat)
        s.still = s.lastD !== undefined && Math.abs(d - s.lastD) < 1e-6 && d < lp.len
        s.lastD = d
        s.slippers = lp.len - d > stepAt(lp.path)
        g?.position.copy(p)
        // (item 1133: turned to the till as they come up to it to pay, eased round to it, not snapped (they all swung square on to it in a
        // frame), and back to the way out as they go)
        const atTill = payD && raw >= payRaw && raw < payRaw + payHold
        if (g) g.rotation.y = s.t < 0.8 ? st.yaw : turnToward(g.rotation.y, atTill ? Math.atan2(counters[0].lay.x, counters[0].lay.z) : Math.atan2(-dir.x, -dir.z), dt * 1.5)
        // (at the step on the way out: their shoes out of their cubby and on)
        // (item 1496: walked, and at the step at the end of it turned round to their way out)
        shoeStep(s, g, (raw - shoeRaw) / v, false, v, Math.atan2(-dir.x, -dir.z))
        // (item 623, part three: then the raincoat: out of the left hand, shaken open, arms into it, the collar set)
        if (s.gear === 'coat') {
          const ga = gearAtOf(s), intoC = (raw - shoeRaw) / v - shoesS(s, false)
          ga.coat = s.coatC ?? 0
          if (coatS > 0 && intoC >= 0 && intoC <= COAT_ON_S) {
            const pose = COAT_POSE.get(s.id) ?? newCoatPose()
            COAT_POSE.set(s.id, pose)
            coatOnBeat(intoC, pose)
            ga.coatPose = pose
            if (pose.worn && s.coatOff) { s.coatOff = false; if (g) coatSound(g.getWorldPosition(GEAR_P)) }
            ga.bundle = pose.bundle
          } else {
            ga.coatPose = null
            if (intoC > COAT_ON_S) s.coatOff = false
            ga.bundle = s.coatOff ? 2 : 0
            COAT_POSE.delete(s.id)
          }
          ga.worn = !s.coatOff
        }
        // (and their umbrella out of the stand (item 700: by the shoe cupboard, at the stop just in from the door): turned to it, taken out,
        // turned back; carried out furled, tip down; out past the door, raining, opened over them, dry held furled; then they go. The beat's
        // clock the time stood by the stand, held as they walk out, on by the time they've been out there; whether it's raining taken as
        // it's taken out, so one going to open it out there isn't let fade as they walk out to it)
        const take = s.umbLeave ? (toDoor - inAt) / v : -1
        if (s.umbLeave && g && take >= 0) {
          const ga = gearAtOf(s)
          s.outWet ??= RAIN_NOW.k > 0.15
          if (d >= lp.len - 0.005) s.outT = s.outT === undefined ? 0 : s.outT + tick(dt)
          const ot = s.outT !== undefined ? UMB_TAKE_S + s.outT : Math.min(take, UMB_TAKE_S)
          const pose = umbOutBeat(ot, s.outWet, ga.pose)
          ga.umb = s.umbC ?? 0
          ga.standAt = UMB_STAND.ready && (s.umbSlot ?? -1) >= 0 ? standGrip(s.umbSlot!, ga.standAt ?? new THREE.Vector3()) : null
          if (!pose.inStand && s.umbIn) { s.umbIn = false; if (ga.standAt) umbrellaSound(ga.standAt, 'out') }
          if (s.outWet && (s.umbSaid ?? 0) < 3 && ot >= UMB_TAKE_S + 0.35) { s.umbSaid = 3; umbrellaSound(g.getWorldPosition(GEAR_P), 'open') }
          if (ga.standAt && g.parent && pose.turn > 0) {
            const st = g.parent.worldToLocal(GEAR_Q.copy(ga.standAt))
            const ty = Math.atan2(st.x - g.position.x, st.z - g.position.z)
            const by = Math.atan2(Math.sin(ty - g.rotation.y), Math.cos(ty - g.rotation.y))
            g.rotation.y += by * pose.turn
            const far = Math.hypot(st.x - g.position.x, st.z - g.position.z)
            if (far > 1e-4) g.position.addScaledVector(GEAR_Q.set(st.x - g.position.x, 0, st.z - g.position.z).divideScalar(far), Math.max(0, far - 0.42) * 0.6 * pose.reach)
          }
        }
        // (at the till, facing it: the register's reading follows what they owe)
        // (waiting to pay: on the way out and not yet past the till)
        if (payD && raw < payRaw + payHold) queue++
        if (payD && raw >= payRaw && raw < payRaw + payHold) {
          paying = { s, u: pu }
          // (item 1495: how long till they're done there; with no cashier at it yet, as long as one may take to come round to it as well)
          const tcw = tillCall.current, calling = tcw.who === s.id && !tcw.there ? Math.max(0, TILL_WAIT_MAX - (clock.current - tcw.since)) : 0
          tillNext = Math.max(tillNext, calling + (payRaw + payHold - raw) / v)
          // (item 1133: their eyes on whoever's ringing them up as they pay (stood there, they'd look about the room, their phone out))
          if (frame.current) { const at = frame.current.localToWorld(cashierHands(PAYING.seat)); GAZE.set(s.id, { x: at.x, z: at.z, until: performance.now() + 400 }) }
          payWords(s, pu, byCard, carrier, s.payPaper ?? !carrier, g)
        }
        // (out of the door they fade away, the last stretch, and no quicker than FADE_S: through it, they stand on there till they're gone
        // (let go at its end, a long stride at ×2 left them a third seen, a blink out of sight))
        // (past the sliding door they fade, down its step (item 410): over the last 0.3, not the last 0.9, which began in front of it)
        const leaveFade = doorLead.len ? 0.3 : 0.9
        // (item 623: not while they're at the stand taking their umbrella: they fade once they've it in hand, open or furled)
        // (item 700: taken out just inside, and raining, not till it's opened out past the door)
        const atStand = !!s.umbLeave && (s.umbIn || (!!s.outWet && (s.outT ?? 0) < umbOutS(true) - UMB_TAKE_S))
        if (atStand) s.fadeT = 0
        else if (lp.len - d < leaveFade) s.fadeT = (s.fadeT ?? 0) + dt
        s.fade = Math.max(0, Math.min(1, Math.max((lp.len - d) / leaveFade, 1 - (s.fadeT ?? 0) / FADE_S)))
        // (and if they've somehow not got out in all the time it can take, they're gone all the same)
        if ((d >= lp.len && s.fade <= 0) || raw > lp.len + (PAY_S * s.paySpan + shoesS(s, false) + COAT_ON_S + DOOR_SLIDE_S + 2 + 8) * v) done.push(s.id)
      }
      // (their stool where it's been moved to by hand: sat on it there, and stepped up to it and away from it there)
      const mk = SEAT_MARKS.get(s.seat), fr = frame.current
      if (g && mk && fr) {
        fr.worldToLocal(mk.getWorldPosition(SEAT_SHIFT)).sub(st.stool)
        if (SEAT_SHIFT.lengthSq() > 1e-8) {
          const w = THREE.MathUtils.clamp((1.2 - Math.hypot(g.position.x - st.stool.x, g.position.z - st.stool.z)) / 0.8, 0, 1)
          g.position.addScaledVector(SEAT_SHIFT, w * w * (3 - 2 * w))
        }
      }
      // (the name tag goes with the body: gone a little before they are, so none is left hanging in the doorway)
      const tag = labels.current.get(s.id)
      // (seen in the toilet now, sat on it (the owner's, 2026-11-12): hidden only if faded right out)
      const hidden = s.phase === 'wcIn' && s.wc?.who !== 'drink' && s.fade !== undefined && s.fade <= 0
      if (g) g.visible = !hidden
      // (drei's Html draws its page bit whether its group's shown or not: inside the stall, their words hung on the toilet's wall with no
      // one under them, the owner's ghost bubble; hidden here with the body)
      if (tag) {
        tag.style.opacity = s.fade !== undefined ? String(Math.max(0, Math.min(1, s.fade * 1.6 - 0.5))) : ''
        const vis = hidden ? 'hidden' : ''
        if (tag.style.visibility !== vis) tag.style.visibility = vis
      }
      // (turned toward the way they're to face a frame at a time: each step above sets it outright (along their way, to their seat, to the
      // till), and they spun round at every corner, up to 180° in a frame. A facing set this frame is the one to turn to; one left alone,
      // the last such is still)
      // (kept by the figure, not on its userData: React puts a new userData on it each time the bar redraws, and with it gone the facing
      // was taken afresh from the one set this frame, up to 2.5 rad in a frame (item 242; the step stool's lift had the same, item 220))
      if (g) {
        const u = facings.current.get(g)
        if (!u) facings.current.set(g, { shown: g.rotation.y, want: g.rotation.y })
        // (item 1496: but one at the shoe cupboard, turned by its own eased turns in their own time (shoeStep): shown as it's set)
        else if (s.faceOwn) { u.shown = u.want = g.rotation.y; s.faceOwn = false }
        else {
          if (g.rotation.y !== u.shown) u.want = g.rotation.y
          u.shown = turnToward(u.shown, u.want, dt)
          g.rotation.y = u.shown
        }
      }
      // (item 1431: in the genkan by the till, paying there, drawn off its edge before the others step aside for them; how high they stand, once they
      // have, below)
      if (g && given && !s.wcSit) offTill(counters, g, s.id)
    }
    // (item 623, part three: what stands in the umbrella stand, from those in: each one's whose umbrella's in it, at its place)
    {
      const now = UMB_STAND.now
      now.fill(-1)
      for (const s of shown) if (s.umbIn && (s.umbSlot ?? -1) >= 0) now[s.umbSlot!] = s.umbC ?? 0
      let changed = false
      for (let i = 0; i < UMB_SLOTS; i++) if (now[i] !== UMB_STAND.colours[i]) { UMB_STAND.colours[i] = now[i]; changed = true }
      if (changed) UMB_STAND.ver++
    }
    // (item 1403, 「取餐付款」: what one fetching a takeaway owes for it paid the same way, up at the till before their bag's given them (the visitors' part, below: a
    // takeaway was paid for by itself the moment it was ordered); a rider's isn't: the platform pays the shop)
    if (!paying) for (const v of visitors.current.values()) {
      const q = v.pay
      if (v.phase !== 'atTill' || !q || q.done) continue
      if (q.u < 0) {
        stepUp(q.carrier, q.card)
        Object.assign(q, { u: 0, paper: PAYING.paper, span: paySpan(q.card, q.carrier, PAYING.paper), pace: (SHOP.hurry ? PAY_HURRY : 1) * payPace(PAYING.crew) })
      } else q.u += tick(dt) / (PAY_S * q.pace)
      if (q.u >= q.span) { q.done = true; settle(q); continue }
      if (q.u >= payU(invoiceTimes(q.card, q.paper).payIn, q.carrier)) settle(q)
      paying = { s: q, u: q.u }
      queue++
      if (frame.current) { const at = frame.current.localToWorld(cashierHands(PAYING.seat)); GAZE.set(v.id, { x: at.x, z: at.z, until: performance.now() + 400 }) }
      payWords(q, q.u, q.card, q.carrier, q.paper, visitorObjs.current.get(v.id), true)
      break
    }
    // (item 1495: the till's and the step's for the next frame)
    tillFreeIn.current = tillNext
    { const sf = stepFree.current; sf.by = STEP_NOW.by; sf.in = STEP_NOW.in; sf.front = STEP_NOW.front; sf.frontIn = STEP_NOW.frontIn }
    // (the register and the money follow what's being paid: each dish rung up in turn, the total, the note laid on the tray, the drawer out and
    // the note put in it, the change worked out and set on the tray, the drawer shut, the change taken)
    if (paying) {
      const { s: x, u } = paying
      const { parts, items, bill } = billFor(x)
      // (the note they hand over (game/till's tenderOf, item 210: it went no higher than ten thousand, a bill over it short))
      const given = tenderOf(bill, x.id)
      // (a card: rung up and paid on the tablet's side, the drawer staying shut and no money changing hands; cash: the cashier presses the cash
      // key, the drawer shoots out, the note goes in, the change comes out, and it's pushed shut)
      // (item 1356: paid by the change tray, its own times: the note taken off the tray and the cash key pressed later, the drawer out till
      // the change is laid on the tray (game/money/till's payTimes))
      const card = paysByCard(x.id), PT = invoiceTimes(card, PAYING.paper)
      payingAt(u)
      const k = TILL_STATE.k, rung = rungLines(k, parts.length)
      let sum = 0
      for (let i = 0; i < rung; i++) sum += parts[i]
      TILL_STATE.tray = !card
      TILL_STATE.text = yen(k < RUNG_K ? sum : card || k < PT.changeShown ? bill : Math.max(0, given - bill))
      TILL_STATE.card = card
      TILL_STATE.drawer = drawerOpens(card) && k >= PT.payIn && k < PT.drawerShut ? 1 : 0
      TILL_STATE.tender = card ? 0 : given
      TILL_STATE.change = card ? 0 : Math.max(0, given - bill)
      TILL_STATE.bill = bill
      TILL_STATE.payer = x.id
      TILL_STATE.parts = parts
      TILL_STATE.items = items
    } else {
      TILL_STATE.drawer = 0
      payingAt(-1)
      TILL_STATE.tender = 0
      TILL_STATE.change = 0
      TILL_STATE.card = false
      TILL_STATE.tray = false
    }
    // (item 1403, the owner's 「收銀員還有任務就是接電話外帶及外送平台的訂單。」: what rings on the shop's phone taken by whoever's at the counter, between one
    // payment or bag and the next (till/phoneState); nobody there, one of the servers or the third cook called round to it, as to someone waiting to pay)
    {
      const tc = tillCall.current, rung = PHONE.ring
      if (!open || (SHOP.closing && !PHONE.at)) phoneStop()
      else {
        const up = stepping.current === (phoneSeat() ?? 'chair') || [...visitors.current.values()].some((v) => v.phase === 'toTill' || v.phase === 'atTill')
        const by = !tc.there ? '' : tc.staff === TILL_BY_PLATER ? plater?.id ?? '' : ownerServes ? 'owner' : servers[tc.staff]?.id ?? ''
        if (phoneStep(tick(dt), !up, by) === 'missed' && rung) onSay?.('chef', LINES[lang].phoneMissed(rung.by === 'app' ? platformOf(rung.id).name : ''))
      }
      const call = !!PHONE.ring && !phoneSeat()
      if (call && tc.who < 0) { tc.who = PHONE_CALL; tc.since = clock.current; tc.there = false }
      else if (!call && tc.who === PHONE_CALL) tc.who = -1
    }
    // (the liquor shop's deliveries come in (item 243): each case due paid for and put in the back; no cash for it, sent back; a word as they
    // come, from the stocker if there's one)
    if (clock.current - deliveryLook.current > 1) {
      deliveryLook.current = clock.current
      const { arrived, still } = arrivals(DRINK_COMING.list, getClock().day * 1440 + getClock().minute)
      if (arrived.length) {
        DRINK_COMING.list = still
        for (const d of arrived) {
          const r = buyCase(DRINK_BACK.back, d.id, SHOP_PURSE.cash())
          if (r.ok) { DRINK_BACK.back = r.back; SHOP_PURSE.spend(caseCost(d.id)) }
        }
        DRINK_BACK.ver++
        const names = [...new Set(arrived.map((d) => d.id))].map((id) => { const x = DRINKS.find((q) => q.id === id); return x ? (lang === 'ja' ? x.ja : lang === 'en' ? x.en : x.zh) : id })
        if (stocker) STAFF_TALK.push(crewWord(performance.now() + 0.3, stocker.id, LINES[lang].deliveryIn(names.join('、'), arrived.length), 3200))
      }
    }
    TILL_STATE.queue = queue
    // (item 1133: the till's line kept to those still in it, in their order)
    if (tillLine.current.length) tillLine.current = tillLine.current.filter((id) => LINE_NOW.has(id))
    for (const id of LINE_GOING) if (!LINE_NOW.has(id)) LINE_GOING.delete(id)
    LINE_NOW.clear()
    // (item 1495: those up in the room for the till, the next frame's ROOM_UP)
    ROOM_UP.clear()
    for (const [id, t] of ROOM_NOW) ROOM_UP.set(id, t)
    ROOM_NOW.clear()
    TILL_STATE.tablet = tabletActive(queue, TILL_STATE.k >= 0 && TILL_STATE.card)
    SEATS_TAKEN.clear()
    STOOLS_HELD.clear()
    // (item 1469: and the stools they keep from the next customer: not the one of someone up and on their way out, to pay and go (held till
    // they'd gone out of the door, the next on the bench was called 48 of the game's minutes after they stood up, their plates cleared at 29))
    for (const x of shown) { SEATS_TAKEN.add(x.seat); if (holdsStool(x)) STOOLS_HELD.add(x.seat) }
    // (and the places not cleared and laid again since their last customer: no one new sat at them meanwhile (item 600))
    SEATS_UNCLEARED.clear()
    // (left uncleared with no one on their way to it: a server sent to clear it (it's in their carry), the next from the bench is called and
    // walks over as they do, the server there first and clearing as they come (waiting till it was cleared, the Tester's rush let 12% fewer
    // through, the places standing empty a server's whole walk and clearing each time))
    const coming = new Set(waiters.current.flatMap((x) => x.carry ?? []))
    for (const r of runs.current) if ((r.phase === 'dirty' && !coming.has(r.key)) || (r.phase === 'clear' && r.t < 0)) SEATS_UNCLEARED.add(r.seat)
    for (const n of SEAT_LEFT.keys()) SEATS_UNCLEARED.add(n)
    // (bare of its pair: but free as soon as a server's at it clearing it, what was left lifted onto their tray: the next customer called from
    // the bench walks over while it's wiped and laid, done before they reach it (the Tester's: waiting till it was laid, a rush let 12% fewer
    // through); bare with no one laying it (none clean), not)
    for (const n of CHOPS_OFF) if (!waiters.current.some((x) => x.phase === 'clearTake' && x.seat === n)) SEATS_UNCLEARED.add(n)
    // (item 1392: nor one whose rest or soy dish isn't on it yet (the doors opened as the settings were still being set out))
    for (const n of SETTING_OFF.rest) SEATS_UNCLEARED.add(n)
    for (const n of SETTING_OFF.dish) SEATS_UNCLEARED.add(n)
    SEATS_SAT.clear()
    for (const x of shown) if (x.phase === 'sit') SEATS_SAT.add(x.seat)
    // (and whose chopsticks are up off their rest, in their hand: those sat eating)
    CHOPS_UP.clear()
    for (const x of shown) if (x.phase === 'sit' && FED.has(x.id)) CHOPS_UP.add(x.seat)
    // (eaten with: to be washed once they've gone (item 600))
    for (const n of CHOPS_UP) CHOPS_USED.add(n)
    // nobody walks through anybody: those walking (in, out, to the toilet or the fridge) keep a body's width apart, stepping aside for each other, and for the servers and
    // the stock keeper, who keep to their way, their trays and cases held level (the owner's item 45). Item 1462: the sums game/guests/stepAside's, everyone in them by
    // their own way, not by where they were drawn the frame before: one step aside as the other comes up, and back once they're by
    {
      const step = tick(dt), late = crowdStep.current, c = crowd.current
      crowdStep.current = step
      crowdFrame(c)
      /** (item 1393) one of the staff on their way in or out, who steps aside too (commuteWalk) */
      const onTrip = (id?: string) => !!id && !!COMMUTERS.get(id)?.trip
      for (const x of shown) {
        const g = groups.current.get(x.id)
        if (!g) continue
        // (item 676: their hands, where they hang at their sides, against something there: drawn in as they walk by it (FolkFigure))
        const [tl, tr] = x.phase === 'sit' ? TUCK_NONE : tuckOf(g)
        g.userData.tuckL = tl; g.userData.tuckR = tr
        // (not in a toilet's stall; nor (item 1462) kept unseen out in the street yet, their walk not begun)
        if ((x.phase === 'wcIn' && x.wc?.who !== 'drink') || (x.phase === 'enter' && x.t === 0)) continue
        // (those sitting don't move aside, but nobody walks through them either: the ones going by step round them)
        // (item 1356: nor does the one paying at the till, their hand out over its counter to the change tray, as a takeaway up at it (item
        // 1134): stepping aside for a customer on their way to the bench stopped out of their shoes behind them, they were 0.13 to 0.15 off
        // their place in a rush, on toward the genkan's step, tests/e2e/_bench1356.mjs)
        // (item 1462: one over at their cubby and back, its door in their hand, is busy there: the first in line for the step stands 0.14 from where they stand at the
        // middle ones, and stepping aside for them sent them off it, 0.35, reaching for its handle from there; two at the cupboard at once step aside for each other)
        // (item 1495: nor one held at the step in their shoes waiting for the till (STEP_WAIT): stepping aside they went against the shoe cupboard, hands in it)
        addFolk(c, x.id, g.position.x, g.position.z, x.phase !== 'sit' && paying?.s.id !== x.id && !STEP_WAIT.has(x.id), step, wayOf(g)).busy = !!x.shoeKeep
        x.shoeKeep = false
      }
      // (item 1393: not a floor place with nobody at it; nor (item 1462) one kept unseen out at the door till it's their moment to come in: those coming in stepped aside
      // for nobody there)
      waiters.current.forEach((w, wi) => {
        const o = waiterObjs.current[wi]
        if (!(wi === H ? HELPER_OUT.id === aide?.id : ownerServes || servers[wi]) || (o && !o.visible)) return
        const p = o?.position ?? w.pos, f = addFolk(c, -1 - wi, p.x, p.z, false, late, o && wayOf(o)), bar = atBar(wi) ? seats[w.seat]?.lay : undefined
        f.trip = onTrip(servers[wi]?.id)
        // (item 1406: one at the bar clearing or wiping it gone by further off, as far as there's room, and behind them)
        if (bar) { f.barX = bar.x; f.barZ = bar.z; f.apart = BAR_APART }
      })
      if (STOCKER_FIG.o?.visible) addFolk(c, STOCKER_KEY, STOCKER_FIG.o.position.x, STOCKER_FIG.o.position.z, false, late, wayOf(STOCKER_FIG.o)).trip = onTrip(stocker?.id)
      // (item 1393: and the kitchen's and the till's people on their way in or out with the shop open, changing over: they keep to their way)
      if (frame.current) for (const [id, t] of COMMUTERS) if (t.trip && id !== stocker?.id && !servers.some((x) => x?.id === id)) {
        const p = frame.current.worldToLocal(CROWD_AT.copy(t.p))
        addFolk(c, crewKey(id), p.x, p.z, false, late).trip = true
      }
      // (item 659: and the owner on his way home from where he was put down: they step round him, he keeps to his way)
      if (BOSS_BED.passing && frame.current) {
        const b = bossMover.current ?? (bossMover.current = scene.getObjectByName('BossFollow') ?? null)
        if (b?.parent && b.visible) { const p = frame.current.worldToLocal(b.getWorldPosition(BOSS_AT)); addFolk(c, BOSS_KEY, p.x, p.z, false, late) }
        else if (b && !b.parent) bossMover.current = null
      }
      // (and those waiting on the bench, on their way to it, sat there or on their way out: they keep to their way, the rest step round them
      // (item 193: going by in the aisle, customers walked through one stood before their place on it))
      // (on their way in or out they step aside as everyone walking does (item 414: one on their way in to the bench and one on their way out
      // of it walked through each other at the genkan's step, neither giving way); sat, they keep to their place)
      sitters.current.forEach((v) => { const o = sitterObjs.current.get(v.id); if (o && !v.handed) addFolk(c, SITTER_KEY - v.id, v.pos.x, v.pos.z, v.phase !== 'sit', late, wayOf(o)) })
      // (item 1134: and the takeaways and riders in the genkan: walking, they step aside as anyone does; stood waiting, up at the till or
      // bowing their thanks, they keep to their place and the rest go round them (those paying walked through them))
      visitors.current.forEach((v) => {
        const o = visitorObjs.current.get(v.id), key = visitorKey(v.id)
        if (!o || v.fade < 0.05) return
        if (!((v.phase === 'wait' && !v.moving) || v.phase === 'atTill' || (v.phase === 'out' && v.t < v.thankS) || (v.phase === 'in' && !!v.outside))) { addFolk(c, key, v.pos.x, v.pos.z, true, late, wayOf(o)); return }
        // (where they're drawn, off the genkan's edge by the till (item 1431), less what's left of their step aside)
        const off = c.off.get(key)
        addFolk(c, key, o.position.x - (off?.x ?? 0), o.position.z - (off?.z ?? 0), false, Infinity)
      })
      // (what stands against the first counter's wall, measured every few seconds)
      const wallC = counters[0], keep = wallKeep.current, nowS = performance.now() / 1000
      if (given && wallC && frame.current && (nowS - keep.at > 3 || nowS < keep.at)) { keep.at = nowS; measureWall(scene, frame.current, wallC, keep) }
      // (and those walking the first counter's aisle past what stands out from its wall keep in toward the counter, eased in and out as a
      // step aside is (item 387: by the cats' stand, kept to the aisle's line, customers went into the cat at its front: aisleSqueeze))
      if (wallC && stoolLine && keep.boxes.length) {
        const line = -aisleOf(wallC), zones = aisleSqueeze(keep.boxes, line, stoolLine.back, CROWD_R / 2)
        if (zones.length) for (let i = 0; i < c.n; i++) {
          const w = c.list[i], dx = w.x - wallC.at.x, dz = w.z - wallC.at.z, ly = dx * wallC.lay.x + dz * wallC.lay.z
          if (!w.give || ly > line + 0.12 || ly < line - 0.3) continue
          const want = squeezeBy(zones, dx * wallC.along.x + dz * wallC.along.z, ly)
          w.ax += wallC.lay.x * want; w.az += wallC.lay.z * want
        }
      }
      stepAside(c, step, crowdRoom, crowdOff, paying?.s.id ?? null)
      // (the customers drawn there; those for the bench and the takeaways as they're moved, below)
      for (const x of shown) {
        const off = c.off.get(x.id), g = off && groups.current.get(x.id)
        if (!g) continue
        g.position.x += off.x; g.position.z += off.z
        // (a step aside is a step: stood in a queue or at the genkan's step, eased aside they slid across the floor, their feet still (item 50))
        if (off.moved > 0.002 && x.phase !== 'sit') x.still = false
      }
    }
    // (down a step, standing in the genkan, and up and down the sliding door's steps (item 410): item 1431, where they're drawn now they've stepped
    // aside, as high as the whole of their bottom clears what's under it (guestbar/doorStand), their soft shadow on that. As high as the floor
    // under their middle, they went up to 0.24 into the steps)
    if (given) for (const s of shown) {
      const g = groups.current.get(s.id)
      if (!g) continue
      // (sat on a toilet: lowered so the seat they're lifted onto is its seat's height (FolkFigure's SEAT, a stool's))
      if (s.wcSit) seatGuest(g, s.id, WC_SIT_LIFT, tick(dt))
      else standGuest(counters, g, s.id, tick(dt))
    }
    // the fridge's door opens for whoever's at it (as they come up to it, while they take their drink, as they leave it)
    if (fridges) for (const fr of fridges) {
      FRIDGE_CUSTOMERS[fr.n] = shown.filter((x) => x.wc?.who === 'drink' && (x.wc.unit ?? 0) === fr.n && (x.phase === 'wcIn'
        || ((x.phase === 'wcGo' || x.phase === 'wcBack') && (groups.current.get(x.id)?.position.distanceTo(fr.front) ?? 9) < 0.7))).length
      // (items 1299, 1303: and for one of the floor's staff come up to it with a drink off the floor, till it's in and their hand's out)
      // (item 1346: held open on from the first's put, the other passed over and carried on to its own place in it)
      FRIDGE_STATE[fr.n].passing = FRIDGE_CUSTOMERS[fr.n] + waiters.current.filter((x) => (x.strayTo?.[0] === fr.n && ((x.phase === 'strayCarry'
        && (x.strayOpen === fr.n || x.len - rampedAlong(x.t, x.len) < 0.5)) || x.phase === 'strayPass' || (x.phase === 'strayPut' && (x.strayPutAt === undefined
        || performance.now() - x.strayPutAt < ((x.strayPush ? SLIDE_S : 0) + 0.3) * 1000))))
        // (item 1300: and for one come up to it for a drink of their own, till they've stepped back off its doors' swing with it)
        // (item 1380: the owner's way ends before it, out past its doors' swing; they swing open as he comes up to it, and stay so as he steps in
        // between them (sipIn))
        || (x.sipTo?.[0] === fr.n && ((x.phase === 'sipGo' && x.len - rampedAlong(x.t, x.len) < (x.sipOwner ? OWN_DOOR_LEAD : 0.5)) || x.phase === 'sipIn'
          || x.phase === 'sipTake' || x.phase === 'sipStep'))).length
      // (the stocker fills it from behind now, its back's hatch open for him (items 431, 535): its front stays shut)
      // (a door left open by hand shuts as soon as anyone else has to go by it: the door swings out over the way, so nobody
      // walks through it)
      if (FRIDGE_STATE[fr.n].open && !FRIDGE_STATE[fr.n].passing) {
        const near = (v: THREE.Vector3 | undefined) => !!v && v.distanceTo(fr.front) < 1.5
        const byCustomer = shown.some((x) => x.phase !== 'sit' && near(groups.current.get(x.id)?.position))
        const byServer = waiterObjs.current.some((o) => near(o?.position))
        if (byCustomer || byServer) FRIDGE_STATE[fr.n].open = false
      }
    }
    // the toilets' doors open for whoever's going through them just now
    if (wcs) for (const who of ['m', 'f'] as const) {
      // (and shut behind them while they're in: locked, its window showing 使用中)
      TOILETS[who].passing = shown.filter((x) => x.wc?.who === who && (x.phase === 'wcGo' || x.phase === 'wcBack')
        && (groups.current.get(x.id)?.position.distanceTo(wcs[who].front) ?? 9) < 1.3).length + (STOCKER_WC.who === who && STOCKER_WC.near ? 1 : 0)
      TOILETS[who].inside = shown.filter((x) => x.wc?.who === who && (x.phase === 'wcIn' || x.phase === 'wcWash')).length + (STOCKER_WC.who === who && STOCKER_WC.inside ? 1 : 0)
    }
    // (the ids held as they are now: the update may run later, once `done` below is a new empty list, and then it took nobody out; those out of
    // the door stayed listed, holding their stool's number, asking every frame to be taken out and drawing the bar again each time)
    if (done.length) {
      const gone = done
      setShown((cur) => { const next = cur.filter((x) => !gone.includes(x.id)); return next.length === cur.length ? cur : next })
    }
    done = []

    // anyone who sat down while the racks were bare gets a plate as soon as one's back on them
    if (waiting.current.length && PLATE_RACK.n > 0) {
      const w = waiting.current.shift()!
      serve(w.seat, w.guest)
    }

    // (a customer gone: what they left at their place besides their plate (item 600: their bowls, the renge, their chopsticks), cleared with
    // it; their plate taken already, or none, on its own for a server to clear (a 'bare' run: no plate drawn))
    if (SEAT_LEFT.size) {
      for (const [seat, left] of SEAT_LEFT) {
        const atSeat = runs.current.filter((x) => x.seat === seat && (x.phase === 'dirty' || (x.phase === 'clear' && x.t < 0)))
        const r = atSeat[0]
        // (the place's one pair counted once, whichever of what's still at it holds it: one who sat at it uncleared ate with the pair already
        // on its rest (the Tester's, item 600: 61 pairs, two customers' leftovers each a pair))
        if (r) {
          const pair = atSeat.reduce((n, x) => n + (x.ware?.chops ?? 0), 0)
          const add = leftAdded({ ...noWares(), chops: pair }, left)
          r.ware = addWares(r.ware ?? noWares(), { ...add, chops: add.chops - pair })
        }
        else if (seats[seat]) {
          const by = waiters.current.length > 0
          runs.current.push({ key: ++runSeq.current, seat, guest: -1, phase: by ? 'dirty' : 'clear', t: by ? 0 : -CLEAR_DELAY, from: plateAt(seat), bare: true, ware: left, dirt: 0, sticks: 0, bones: 0 })
        }
      }
      SEAT_LEFT.clear()
      WARE.ver++
      redraw()
    }
    // the plates on the move: lifted off the stack in an arc to the seat, and cleared away to the dirty stack
    const step = tick(dt)
    sweep.current += step
    if (sweep.current > 1) {
      sweep.current = 0
      for (const r of runs.current) {
        if (r.phase !== 'set') continue
        if (!shownRef.current.some((x) => x.seat === r.seat && x.phase !== 'leave')) leftDirty(r)
      }
      // (a plate on a tray no server's holding any more (their round cut short: the staff changed, the shop shut) isn't left hanging in the
      // air where it was (the owner saw plates floating): one being carried to a customer goes back on the plating place's stack (or the racks, with
      // that full); one cleared off the bar goes on into the sink as a dirty plate)
      const holding = new Set<number>()
      for (const x of waiters.current) {
        if (x.run !== null && x.run !== undefined) holding.add(x.run)
        for (const k of x.carry ?? []) holding.add(k)
      }
      for (const r of [...runs.current]) {
        if (r.phase === 'carry' && !holding.has(r.key)) {
          runs.current = runs.current.filter((x) => x !== r)
          if (PLATING.stock < STACK_CAP) PLATING.stock += 1
          else PLATE_RACK.n = putBack(PLATE_RACK.n, 1)
          redraw()
        } else if (r.phase === 'taken' && !holding.has(r.key)) {
          SINK_BIN.sticks += r.sticks ?? 0
          // (item 1381: counted in, the lids not lifting on their own with no hand at them)
          binThrow([r], false)
          r.phase = 'clear'
          r.to = undefined
          r.t = 0
        }
      }
    }
    let finished = 0, homed = 0
    for (const r of runs.current) {
      r.t += step
      const o = runObjs.current.get(r.key)
      if (r.phase === 'set' || r.phase === 'dirty' || r.phase === 'taken' || (r.phase === 'clear' || r.phase === 'home') && r.t < 0 || r.phase === 'carry' || r.phase === 'ready') {
        if (r.phase === 'set' || r.phase === 'dirty') o?.position.copy(seats[r.seat].plate).setY(top)
        if (r.phase === 'ready' && o) { o.position.copy(platingPlace(readyAlong(r.slot ?? 0))); o.scale.setScalar(ON_TABLE); o.rotation.y = PASS_YAW }
        // (set down, turned to lie along its customer's counter (item 228: seatTurn); on the tray, the server's turning it as they set it down)
        if (o && (r.phase === 'set' || r.phase === 'dirty')) o.rotation.y = PASS_YAW + seatTurn(r.seat)
        continue
      }
      if (r.phase === 'clear' && !r.to) {
        // setting off: from where it is, to the next free place on the dirty stack
        if (o) r.from = o.position.clone()
        const flying = runs.current.filter((x) => x !== r && x.phase === 'clear' && x.to && x.t !== Infinity).length
        r.to = dirtyAt(dirty.current + flying)
      }
      const to = r.phase === 'clear' || r.phase === 'home' ? r.to! : PLATE_TO.copy(seats[r.seat].plate).setY(top)
      // (the longer its way, the longer its flight and the higher its arc)
      const far = r.from.distanceTo(to)
      const k = Math.min(1, r.t / Math.max(r.phase === 'serve' ? SERVE_S : r.phase === 'home' ? HOME_S : CLEAR_S, far * FLY_PER))
      const e = k * k * (3 - 2 * k)
      if (o) {
        o.position.lerpVectors(r.from, to, e)
        o.position.y += Math.sin(Math.PI * k) * (0.22 + far * 0.12)
        // (one handed over the bar from the racks (no one on the floor): lying along its customer's counter all the way (item 228))
        if (r.phase === 'serve') o.rotation.y = PASS_YAW + seatTurn(r.seat)
        o.rotation.z = Math.sin(Math.PI * k) * 0.12
        // (down to its size in the sink as it goes into it, and back up as it comes out)
        if (r.phase === 'clear') o.scale.setScalar(1 - (1 - IN_SINK) * e)
        else if (r.phase === 'home') o.scale.setScalar(IN_SINK + (1 - IN_SINK) * e)
      }
      if (k >= 1) {
        if (r.phase === 'serve') r.phase = 'set'
        else if (r.phase === 'home') {
          // (washed, back on the racks)
          r.t = Infinity
          PLATE_RACK.n = putBack(PLATE_RACK.n, 1)
          homed++
        } else {
          r.t = Infinity
          finished++
        }
      }
    }
    // the plating place: a plate laid in one of its slots (Roasting lays it, for a seat's first food) is drawn there from then on; one whose slot's gone
    // without being taken up (its customer left before it went, the food binned, the plate put back on the stack) goes with it
    for (let k = 0; k < READY_SLOTS; k++) {
      const sl = PLATING.slots[k]
      const r = runs.current.find((x) => x.phase === 'ready' && x.slot === k)
      if (sl?.plate && !r) {
        const g = shownRef.current.find((x) => x.seat === sl.seat && x.phase !== 'leave')
        runs.current.push({ key: ++runSeq.current, seat: sl.seat, guest: g?.id ?? -1, phase: 'ready', slot: k, t: 0, from: platingPlace(readyAlong(k)), kind: kindFor(g?.id) })
        redraw()
      } else if (r && (!sl || !sl.plate || sl.seat !== r.seat)) {
        runs.current = runs.current.filter((x) => x !== r)
        redraw()
      }
      // (a later dish's carrier dish while it waits there)
      const cr = carriers.current[k]
      if (cr) cr.visible = !!sl && !sl.plate && sl.landed + sl.flying > 0
      // (how long it's been ready to go: what's for it all down on it, nothing more on its way)
      readyFor.current[k] = sl && sl.landed > 0 && sl.flying === 0 ? readyFor.current[k] + step : 0
      // (and how long since the first of it was set down there, whatever's still on its way to it: item 1033)
      firstFor.current[k] = sl && sl.landed > 0 ? firstFor.current[k] + step : 0
    }
    for (const b of passQ.current) if (b.server === undefined) b.wait += step
    // (item 838, the Tester window's: those whose food's done and on its way (their bowls or dish set out at the serving counter, their
    // plate at the plating place, a server carrying theirs): not hurried out hungry at closing (Roasting's SHOP.hurry), as three were who'd
    // ordered an hour before, their squid done at 03:29 and still at the counter at 04:39)
    ON_ITS_WAY.clear()
    IN_HAND.clear()
    for (const b of passQ.current) ON_ITS_WAY.add(b.guest)
    for (let k = 0; k < READY_SLOTS; k++) {
      const sl = PLATING.slots[k]
      if (!sl) continue
      const g = shownRef.current.find((x) => x.seat === sl.seat && x.phase !== 'leave')
      if (g) ON_ITS_WAY.add(g.id)
    }
    for (const w of waiters.current) {
      if (w.seat === undefined || w.seat < 0) continue
      const g = shownRef.current.find((x) => x.seat === w.seat && x.phase !== 'leave')
      if (g) ON_ITS_WAY.add(g.id)
      // (item 1023, the Tester window's 878: in their hands already, on the way out to them or putting it down: 195 was sent off at his 20
      // minutes with his squid in a server's hands)
      if (g && IN_HAND_PHASES.has(w.phase)) IN_HAND.add(g.id)
    }
    // (item 1005: and their tokkuri, poured, waiting at the station or on its way out: the Tester window's 874 saw one set down the minute its
    // customer was sent off at their time)
    if (sakeJob.current) ON_ITS_WAY.add(sakeJob.current.guest)
    const sitting = (n: number) => shownRef.current.some((x) => x.seat === n && (x.phase === 'sit' || x.phase.startsWith('wc')))
    /** a slot of the plating place ready to go, for a customer sat at their place, that no server's on their way for */
    // (the one that's waited the longest, not the first along: in a rush the plating place's last slot waited behind the others coming
    // ready again and again, its food holding two of the tray's four places (item 317))
    const readySlot = () => {
      let best = -1
      for (let k = 0; k < READY_SLOTS; k++) {
        const sl = PLATING.slots[k]
        // (ready by the last of it set down; the longest out by the first, item 1033)
        if (sl && readyFor.current[k] >= READY_S && sitting(sl.seat) && !waiters.current.some((x) => x.slot === k) &&
          (best < 0 || firstFor.current[k] > firstFor.current[best])) best = k
      }
      return best
    }

    // the kitchen's plater (the third cook, or with none the second, between his rounds of the orders; the owner's at the fire): when the plating place's stack of clean plates runs low, across the
    // kitchen to the racks for a few and back with them to the plating place, set down there for plating on, and back to their place
    {
      const pl = platerRun.current
      // (the third cook at their place with nothing to do (the second cook doing it is Roasting's to tell: he may be off fetching))
      if (plater?.role === 'sous') idleTick(plater.id, pl.phase === 'idle' && FIRE_TEND.want === null && !SHOP.leaving, dt)
      // (item 1393: theirs who's come to it, this one's run done)
      if (pl.phase === 'idle' && platerNow?.id !== plater?.id) redraw()
      // (someone to keep the fire: the grill asks them rather than dropping the coals in itself)
      FIRE_TEND.tender = !!given && !ownerServes && open
      CRATE.tended = FIRE_TEND.tender
      const home = () => (plater ? inBar(`crew-${plater.id}`, ownerAt()) : ownerAt()).setY(0)
      /** which way the one at their place faces, in the bar's frame (null: no one there to match) */
      const yawOfCrew = () => {
        const o = plater ? markOf(`crew-${plater.id}`) : null, f = frame.current
        if (!o || !f) return null
        const q = f.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(o.getWorldQuaternion(new THREE.Quaternion()))
        const z = new THREE.Vector3(0, 0, 1).applyQuaternion(q)
        return Math.atan2(z.x, z.z)
      }
      const walk = (then: () => void) => {
        let d = Math.min(pl.len, pl.t * SERVER_SPEED)
        let { p, dir } = alongPath(pl.path, d)
        // (item 1133, its third batch: a body's length behind one of the staff walking just ahead of them the same way; a server stood where
        // their way ends (or on their own way to it and nearer) waited for a body's length short of it, a while at most, as the servers do)
        const adv = step * paceOfStaff(plater?.id), hold = followHold(p, dir, PLATER_KEY)
        if (hold > 0) { pl.t = Math.max(0, pl.t - adv * hold); d = Math.min(pl.len, pl.t * SERVER_SPEED); ({ p, dir } = alongPath(pl.path, d)) }
        else if (STAFF_FOLLOW.on && pl.len > 0 && d > pl.len - STAFF_R && (pl.queued ?? 0) < QUEUE_MOST && placeTaken(PLATER_KEY, pl)) {
          pl.queued = (pl.queued ?? 0) + adv
          const g = staffGoing.current.get(PLATER_KEY)
          if (g) g.waitedAt = performance.now()
          pl.t = Math.max(0, pl.t - adv); d = Math.min(pl.len, pl.t * SERVER_SPEED); ({ p, dir } = alongPath(pl.path, d))
        } else if (d <= pl.len - STAFF_R) pl.queued = 0
        // (item 1133, its seventh batch: one of the staff coming at them on their line, or stood on it: a step aside, as the servers take)
        const ho = headOnStep(p, dir, d, pl.len, PLATER_KEY, step)
        p.x += ho.x; p.z += ho.z
        pl.pos.copy(p)
        // (turned to the way quickly but not at once: setting off from their place, they snapped round from how they stood there)
        if (dir.x || dir.z) pl.yawTo = Math.atan2(dir.x, dir.z)
        if (d >= pl.len) { pl.t = 0; then() }
      }
      // (going: stood in for from just how the one at their place stands)
      const away = (on: boolean) => {
        if (on) { const y = yawOfCrew(); if (y !== null) pl.yaw = pl.yawTo = y }
        // (item 1057: the owner standing in, setting off now (not on from another of these): from where he's drawn at his fire, not his place)
        if (on && !plater && OWNER_OUT.by !== 'plate' && pl.path.length) {
          const at = bossNow()
          if (Math.hypot(at.x - pl.pos.x, at.z - pl.pos.z) > 0.05) {
            const to = pl.path[pl.path.length - 1].clone()
            pl.pos.copy(at)
            pl.path = kitchenRoute(at, to)
            if (pl.path.length && pl.path[pl.path.length - 1].distanceTo(to) > 0.02) pl.path.push(to)
            pl.len = pathLength(pl.path)
          }
        }
        if (plater) PLATER_OUT.id = on ? plater.id : null; else ownerAway('plate', on)
      }
      // (worn out, at half pace (the owner's))
      pl.t += step * paceOfStaff(plater?.id)
      // (item 1133, its third batch: keeping back behind no one yet this frame (followHold, as they walk))
      const plGoing = staffGoing.current.get(PLATER_KEY)
      if (plGoing) plGoing.behind = -1
      // (item 1006: what's left at a station cooking by itself goes on at the game's pace, not his, to where he's to see to it (FINISH_S
      // short of its end: the fryer's basket lifted on its timer, the fries draining on the rack, the soup kept at the simmer); the shop
      // shut, it's put by)
      if (SHOP.leaving && KITCHEN.left.length) KITCHEN.left = []
      for (const l of KITCHEN.left) l.t = Math.min(l.of - FINISH_S, l.t + step)
      // (the cooker cooking, by the game's clock; cooked, full and keeping warm, said in the kitchen's log (the owner's))
      {
        const r = kamaTick(RICE.kama, step)
        RICE.kama = r.kama
        if (r.cooked) { RICE.rice = RICE.batch; onSay?.('chef', LINES[lang].riceDone) }
        // (the soup's pot heating up in its well, the same)
        // (as fast as the well's heat has it: not at all with it off)
        const s = potTick(SOUP.pot, step * heatRate(heatNow(SOUP.heat, SOUP.pot)))
        SOUP.pot = s.pot
        if (s.hot) { SOUP.left = SOUP.batch; onSay?.('chef', LINES[lang].soupDone) }
      }
      /** where they stand at the cooker; its top, where the rice goes in */
      const kamaSpot = () => { marks.current.delete('cooker-front'); return inBar('cooker-front', home()).setY(0) }
      const kamaTop = () => { marks.current.delete('cooker-top'); return inBar('cooker-top', home()) }
      /** where they stand at the rice-ball counter's board, and the board (Decor's PrepCounter, item 129) */
      const prepSpot = () => { marks.current.delete('prep-front'); return inBar('prep-front', home()).setY(0) }
      const prepBoard = () => { marks.current.delete('prep-board'); return inBar('prep-board', home()) }
      // (item 392: the garnishes' grater on the rice-ball counter, and where one stands at it; none drawn, null)
      const graterAt = () => (markOf('prep-grater') ? inBar('prep-grater', home()) : null)
      const garnishSpot = () => { marks.current.delete('prep-garnish-front'); return inBar('prep-garnish-front', home()).setY(0) }
      /** the open sack of rice (by the sake, just past the kitchen's edge): its middle, the kitchen's edge nearest it (the route there), and
       * where they stand at it, stepped down off the kitchen's floor to it */
      const sackSpots = () => {
        marks.current.delete('RiceSackOpenSet')
        const at = inBar('RiceSackOpenSet', home()).setY(0)
        const c0 = counters[0], d = at.clone().sub(c0.at)
        const a = THREE.MathUtils.clamp(d.dot(c0.along), kitchen.along[0] + 0.2, kitchen.along[1] - 0.2)
        const l = THREE.MathUtils.clamp(d.dot(c0.lay), kitchen.lay[0] + 0.2, kitchen.lay[1] - 0.2)
        const edge = c0.at.clone().addScaledVector(c0.along, a).addScaledVector(c0.lay, l).setY(0)
        return { at, edge, front: at.clone().add(edge.clone().sub(at).setY(0).setLength(0.34)) }
      }
      /** where they stand at the two skewer holders on the cook table's front (the used ones' right of the notch, the clean ones' left of it):
       * the nearest spot on the floor clear of the table (right under one, they stood half in the table's face) */
      const skTraySpot = () => skewerSpot('skewer-tray', home())
      const skHolderSpot = () => skewerSpot('skewer-holder', home())
      const faceTo = (v: THREE.Vector3) => { pl.yawTo = Math.atan2(v.x - pl.pos.x, v.z - pl.pos.z) }
      /** where they stand on the kitchen's floor to reach something on (or by) the cook table: the nearest spot clear of it that a way reaches
       * from where they are (game/kitchenPath's reachSpot; the nearest side alone (standClear) could be one no way reaches: the sake stand,
       * moved along the table's back by the owner, was reached from the gap between the table and the bar, the way there none, and the
       * second cook walked the straight line through the table and the fire bed and back, the hearth's guard throwing him out of it a metre
       * and more each frame (the owner, 2026-11-15: the dayaudit, 193 pushes, 20 jumps of 1.7 m)) */
      const reachOf = (v: THREE.Vector3) => {
        const blocks = kitchenBlocks()
        if (!blocks.length) return v.clone().setY(0)
        const k = kitchenOf(counters)
        const [a, l] = reachSpot(flat(v), flat(pl.pos), { x0: k.along[0], z0: k.lay[0], x1: k.along[1], z1: k.lay[1] }, blocks)
        const c0 = counters[0]
        return c0.at.clone().addScaledVector(c0.along, a).addScaledVector(c0.lay, l).setY(0)
      }
      /** the middle of what's drawn of something (its node's origin is wherever its model put it: the bucket's is the cook table's) */
      const middleOf = (name: string) => {
        marks.current.delete(name)
        const o = markOf(name), f = frame.current
        if (!o || !f) return home()
        f.updateWorldMatrix(true, false)
        return f.worldToLocal(new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()))
      }
      const crateAt = () => middleOf('coal-crate')
      const bucketAt = () => middleOf('WaterBucket')
      /** where the bucket's dipped from: a step toward it in his own place when it's by it (the third cook's bay), or null: from further off
       * (the second cook plating from the board, the bucket moved in edit mode), the floor by it, as for anything on the table */
      const dipFrom = () => {
        const b = bucketAt(), h = home()
        const d = Math.hypot(b.x - h.x, b.z - h.z)
        return d < DIP_NEAR ? h.clone().lerp(b.setY(h.y), Math.max(0, d - DIP_REACH) / d) : null
      }
      /** a step or two straight to a spot in his own place: no way round the table to find (the kitchen's ways go round it, out of his bay) */
      const stepTo = (to: THREE.Vector3, phase: typeof pl.phase) => { pl.path = [pl.pos.clone(), to.clone()]; pl.len = pathLength(pl.path); pl.phase = phase; pl.t = 0 }
      const soupPot = () => middleOf('miso-pot')
      /** where one stands to stir the soup: before the counter's front across from the pot, as far out from it as at the cooker (on the line
       * through the cooker's own place square across the counter). Item 387: it was the pot's middle moved by the cooker's step back from
       * its own; the pot stands further in on the counter than the cooker, and that put them in the counter to the chest, the top through
       * them (the owner's 「有個致命的問題動作都會深陷進模型去」) */
      const soupStand = () => frontOf(soupPot(), kamaSpot(), kamaTop())
      const hearthAt = () => { marks.current.delete('FirePit'); return inBar('FirePit', home()) }
      /** where the water's thrown from: his own bay at the table's far end (Roasting's SOUS_AT), facing in over the hearth's near side */
      const hearthSpot = () => home()
      /** the sack of binchotan on the floor past the table's far end, where the crate's filled from */
      const coalSackAt = () => middleOf('coal-sack')
      /** where he stands to lift an armful out of it: the side of it a way reaches from where he is, the shortest walk (game/kitchenPath's
       * reachSpot): out of his bay past the table's end, on the sack's kitchen side. (Its nearest clear spot was between the table's side and
       * the counter, off the kitchen's floor: no way found there, he walked the straight line through the table's end, and the table's guard
       * put him out of it a frame at a time, to one side and then the other, four leaps a trip (item 54).) */
      const sackReach = () => {
        const blocks = kitchenBlocks()
        if (!blocks.length) return coalSackAt().setY(0)
        const c0 = counters[0], k = kitchenOf(counters)
        const [a, l] = reachSpot(flat(coalSackAt()), flat(pl.pos), { x0: k.along[0], z0: k.lay[0], x1: k.along[1], z1: k.lay[1] }, blocks)
        return c0.at.clone().addScaledVector(c0.along, a).addScaledVector(c0.lay, l).setY(0)
      }
      /** (item 1035, the Tester window's 889) where he stands to lift an armful out: the sack's reach (sackReach) SACK_STEP_OFF further off
       * it, so his round body's foot stays clear of the sack as he bends into it (at the reach, PASS_ROOM off its side, it went 10 cm in);
       * the reach itself if that's on another thing's room */
      const sackStand = () => {
        const at = sackReach(), c = coalSackAt().setY(0)
        const out = at.clone().sub(c).setY(0)
        if (out.lengthSq() < 1e-8) return at
        const p = at.clone().addScaledVector(out.normalize(), SACK_STEP_OFF), q = flat(p)
        return kitchenBlocks().some((b) => q[0] > b.x0 && q[0] < b.x1 && q[1] > b.z0 && q[1] < b.z1) ? at : p
      }
      /** turned to face something where they stand, quickly but not at once, for `dur` seconds; then on */
      const turnTo = (v: THREE.Vector3, dur: number, then: () => void) => {
        pl.yawTo = Math.atan2(v.x - pl.pos.x, v.z - pl.pos.z)
        if (pl.t > dur) { pl.t = 0; then() }
      }
      const setOff = (to: THREE.Vector3, phase: typeof pl.phase) => {
        pl.path = kitchenRoute(pl.pos, to)
        // (home: the last step onto just where they stand at their place (the route stops at the nearest clear floor, as much as 0.7 off:
        // the one at their place shown again there, they jumped))
        if ((phase === 'home' || phase === 'toFill' || phase === 'toHearth' || phase === 'toSake') && pl.path.length && pl.path[pl.path.length - 1].distanceTo(to) > 0.02) pl.path.push(to.clone())
        pl.len = pathLength(pl.path)
        pl.phase = phase
        pl.t = 0
      }
      /** (item 1029) something more pressing for him just now than another customer's bowls: the fire's call, a dish left at its station
       * at its end, the plating place running low, a tokkuri asked for SAKE_FIRST ago (what he'd see to before them back at his place) */
      const platerPressed = () => {
        if (FIRE_TEND.want && !FIRE_TEND.done) return true
        if (KITCHEN.left.some((l) => l.t >= l.of - FINISH_S)) return true
        if (platerGoes(PLATING.stock, PLATING.coming, PLATE_RACK.n + LOW_RACK.n)) return true
        const mNow = minutesNow()
        return !sakeJob.current && sakeOverdue(SAKE.want.map((g) => (guestSeat(g) >= 0 ? mNow - (SAKE_MIN.get(g) ?? mNow) : -1)))
      }
      /** a customer's dish from the stove, the fryer or the board (items 461, 469, the owner's 「用平底鍋來煎料」「可以炸薯條、天婦羅」)
       * taken to make: to its station, made there (the burner lit, the basket let down, the rice rolled), then to the serving counter with
       * it, as the bowls are; the first asked for (one sat at the bar just now) first; more of the same with it as its station allows
       * (game/station's kitchenBatch: the fryer's basket three, the board and the little pot two, a pan one), as many as there are rows
       * free at the serving counter to set them out in */
      const takeKitchen = () => {
        // (item 1006: not one for a station with something left cooking at it)
        const k = KITCHEN.want.findIndex((x) => guestSeat(x.guest) >= 0 && !stationBusy(x.id))
        if (k < 0) return
        const w = KITCHEN.want.splice(k, 1)[0]
        const station = stationOf(w.id) ?? 'stove'
        // (not kept from starting while the serving counter's full: it's set out when it's made, the rows freed by then, or held till one is)
        const free = Math.max(1, freeRowsNow()), more: { guest: number; seat: number }[] = []
        for (let i = 0; i < KITCHEN.want.length && 1 + more.length < Math.min(kitchenBatch(w.id), free); ) {
          const x = KITCHEN.want[i]
          if (x.id === w.id && guestSeat(x.guest) >= 0) { more.push({ guest: x.guest, seat: guestSeat(x.guest) }); KITCHEN.want.splice(i, 1) } else i++
        }
        kitchenJob.current = { guest: w.guest, seat: guestSeat(w.guest), id: w.id, station, of: batchSeconds(w.id, 1 + more.length), row: freeRow(), more }
        pl.pos.copy(home())
        // (item 1362: what's made of the shop's own food got ready at the board first (the potatoes peeled and cut, the sweet potato sliced and
        // all of it dipped in the batter), then to its station)
        if (prepSeconds(w.id, 1 + more.length) > 0) setOff(prepSpot(), 'toPrep')
        else setOff(station === 'board' ? prepSpot() : inBar(`${station}-front`, home()).setY(0), 'toStation')
        away(true)
      }
      /** (item 1006) whether a dish's station has something left cooking at it by itself (its basket down, its pot on) */
      function stationBusy(id: string) {
        const st = stationOf(id) ?? 'stove'
        for (const l of KITCHEN.left) if (l.station === st) return true
        return false
      }
      /** (item 835) off to put the rice on: the cooker's empty, to the open sack for the next pot's rice, then to the sink to wash it */
      const riceRun = () => {
        dayPrep.current.rice = true
            // (the cooker's empty: to the open sack for the next pot's rice, over the kitchen's edge to it, then to the sink to wash it)
            pl.pos.copy(home())
            const sk = sackSpots()
            pl.path = [...kitchenRoute(pl.pos, sk.edge), sk.front]
            pl.len = pathLength(pl.path)
            pl.phase = 'toSack'
            pl.t = 0
            away(true)
      }
      /** (item 835) off to make the soup, or top up a pot run low */
      const soupRun = () => {
        dayPrep.current.soup = true
            // (or run low, hot: the next pot's worth made and added, the pot kept hot (item 207))
            // (the soup's pot empty (the day's start): to it to make it, water and dashi in and the miso stirred in, then it heats in its well)
            pl.pos.copy(home())
            pl.making = true
            setOff(soupStand(), 'toSoup')
            away(true)
      }
      /** off for plates for the plating place's stack: off the low rack by the table while it has any (a few steps), else across the kitchen
       * to the racks */
      const goPlates = () => {
        // (called out as they go: the plates short (item 324))
        if (plater) crewCall(lang, 'plates', plater.id)
        pl.pos.copy(home())
        pl.src = plateSource(LOW_RACK.n)
        pl.path = kitchenRoute(pl.pos, pl.src === 'low' ? lowFront() : rackFront(rackNow()))
        pl.len = pathLength(pl.path)
        pl.phase = 'toRack'
        away(true)
      }
      if (!given || ownerServes) {
        // (nobody to plate: a bar on its own, or the owner out serving it all himself; the plating place's stack kept up as it's used, and
        // the rice cooked by itself)
        // (the low rack kept full off the racks, and the plating place's stack off it first)
        if (open && LOW_RACK.n < LOW_FULL && PLATE_RACK.n > 0) { LOW_RACK.n += 1; PLATE_RACK.n -= 1 }
        if (open && PLATING.stock < STACK_CAP) {
          if (LOW_RACK.n > 0) { PLATING.stock += 1; LOW_RACK.n -= 1 } else if (PLATE_RACK.n > 0) { PLATING.stock += 1; PLATE_RACK.n -= 1 }
        }
        // (a pot set on only with rice (or the soup's makings) in stock, and only as much as there is (item 199: made full from nothing))
        if (open && riceGoes(RICE.kama) && anyInStock(['Onigiri'])) { RICE.kama = setOn(); RICE.batch = batchOf('Onigiri', RICE_FULL) }
        if (open && soupGoes(SOUP.pot) && anyInStock(['MisoSoup'])) { SOUP.pot = setSoup(); SOUP.batch = batchOf('MisoSoup', SOUP_BOWLS) }
        if (open && washGoes(SKEWERS.s)) SKEWERS.s = washAll(SKEWERS.s)
      } else if (pl.phase === 'idle') {
        // (the second cook, plating with no third cook to: not while he's fetching an order or skewering it at the board)
        // (the owner doing it, with no third cook: not while he's off on another job, the washing up (item 216: two of him at once))
        // (and not with the shop open till the third cook's in at his place (game/shopState's ON_DUTY: his walk in from the door done): sent off
        // from his place while he was still out at the door or on his way, which was where his mark was, and home to it, he went out to the
        // steps and jumped back (item 411))
        if (pl.t > 0.5 && (!!plater || (ownerFree('plate') && !bossAway())) && platerFree(!!plater && FETCHER.id === plater.id, FETCHER.busy) && !(plater && open && !ON_DUTY.in.has(plater.id)) && !plater?.off) {
          pl.t = 0
          // (item 835: how long the oldest of each of his three jobs for those sat at the bar has been waited on (ms), -1 none he can take now)
          const tq = performance.now(), atBar = open && !SHOP.leaving && !!STATION_OBJ.group
          const ageOf = (g: number, at?: number) => (guestSeat(g) >= 0 ? tq - (at ?? tq) : -1)
          const jobAges = {
            // (item 1098: only with no server in to fill them)
            bowls: atBar && !bowlJob.current && !bowlsToServers() && freeRow() >= 0 && bowlsNow() ? BOWLS.want.reduce((m, x) => Math.max(m, ageOf(x.guest, x.at)), -1) : -1,
            kitchen: atBar && !kitchenJob.current ? KITCHEN.want.reduce((m, x) => (stationBusy(x.id) ? m : Math.max(m, ageOf(x.guest, x.at))), -1) : -1,
            sake: atBar && !sakeJob.current ? SAKE.want.reduce((m, g) => Math.max(m, ageOf(g, SAKE_AT.get(g))), -1) : -1,
          }
          // (item 1005, the Tester window's 874: a tokkuri asked for SAKE_FIRST of the game's minutes ago poured next, ahead of the rice and
          // soup runs, the bowls and the dishes: the oldest of the three went first, and a dish off the stove asked for at the door was
          // always older than the sake asked for at the bar, so with him at the stove 30 to 55 minutes at a time, 6 of 19 were never poured)
          const mNow = minutesNow()
          const pourFirst = atBar && !sakeJob.current && sakeOverdue(SAKE.want.map((g) => (guestSeat(g) >= 0 ? mNow - (SAKE_MIN.get(g) ?? mNow) : -1)))
          if (open && !SHOP.leaving && FIRE_TEND.want && !FIRE_TEND.done) {
            // (the fire's asked for: charcoal from the crate, or water from the bucket on the table by his bay, first of all)
            pl.pos.copy(home())
            pl.fire = FIRE_TEND.want
            away(true)
            if (pl.fire === 'tidy') {
              // (the irons at his right hand in his bay: taken up and the bed raked over where he stands, none of it walked (item 108))
              pl.path = []; pl.len = 0; pl.phase = 'rake'; faceTo(hearthAt())
              IRONS.until = performance.now() + RAKE_S * 1000
            } else if (pl.fire === 'coal') {
              // (in his bay the crate's at his right hand: turned to it, a handful taken, turned back and tipped in, none of it walked (the
              // owner's); with too little in it for a handful, first out to the sack on the floor for an armful to fill it)
              if (CRATE.left >= COAL_PER_ADD.max || SUPPLIES.coal() < 1) { pl.path = []; pl.len = 0; pl.phase = 'turnCrate' }
              else setOff(sackStand(), 'toCoalSack')
              // (called out: the fire wanting coal (item 324))
              if (plater) crewCall(lang, 'coal', plater.id)
            } else { const near = dipFrom(); if (near) stepTo(near, 'toBucket'); else setOff(reachOf(bucketAt()), 'toBucket') }
          } else if (!kitchenJob.current && KITCHEN.left.some((l) => l.t >= l.of - FINISH_S)) {
            // (item 1006: a dish left at its station to cook by itself, at its end: back to it to see to it and take it out, before all but
            // the fire (the fries or the soup kept from going over))
            const k = KITCHEN.left.findIndex((l) => l.t >= l.of - FINISH_S)
            const l = KITCHEN.left.splice(k, 1)[0]
            kitchenJob.current = { guest: l.guest, seat: l.seat, id: l.id, station: l.station, of: l.of, row: l.row, more: l.more, back: true, t0: l.t }
            pl.pos.copy(home())
            setOff(l.station === 'board' ? prepSpot() : inBar(`${l.station}-front`, home()).setY(0), 'toStation')
            away(true)
          } else if (open && !SHOP.leaving && !dayPrep.current.rice && riceGoes(RICE.kama) && anyInStock(['Onigiri'])) {
            // (item 837, the Tester window's: the day's first pot of rice put on first thing, before the plates: the plates went first, then
            // only with no one waiting, and the day's rice was ready 45 to 77 minutes after the doors opened, the soup 57 to 89, the first to
            // ask for them going without. The rice the longest to come, its cooking going on by itself once it's on; the plates are wanted only
            // once the first fish is off the fire, a good while after the first order)
            riceRun()
          } else if (open && !SHOP.leaving && !dayPrep.current.soup && soupGoes(SOUP.pot) && anyInStock(['MisoSoup'])) {
            soupRun()
          } else if (open && !SHOP.leaving && platerGoes(PLATING.stock, PLATING.coming, PLATE_RACK.n + LOW_RACK.n)) {
            // (the plating place running low: plates before anything else but the fire, nothing done coming off the fire can be served without
            // one (item 207); seen to as it runs low, not once it's bare, and before a late dish or a pour of sake (item 630: bare 45% of a
            // rush, and a third of the time still with it after the sake, the third cook off at a station while the low rack stood full))
            goPlates()
          } else if (!pourFirst && open && !SHOP.leaving && riceGoes(RICE.kama) && anyInStock(['Onigiri']) && BOWLS.want.some((x) => x.rice && guestSeat(x.guest) >= 0)) {
            // (item 835, the Tester window's: the rice's pot empty with someone sat waiting on a bowl of it: put on next, after the fire and the
            // plates; at the bottom of his list (below the late dishes, the sake, the bowls, the till and the skewers) it stood empty five hours
            // of a rush's evening, its bowls never filled. The longest to come (washed, then cooked), so the first of the two)
            riceRun()
          } else if (!pourFirst && open && !SHOP.leaving && (soupGoes(SOUP.pot) || topUpGoes(SOUP.pot, SOUP.left)) && anyInStock(['MisoSoup']) && BOWLS.want.some((x) => x.soup && guestSeat(x.guest) >= 0)) {
            soupRun()
          } else if (!pourFirst && jobAges.bowls >= 0 && jobAges.bowls >= jobAges.kitchen && jobAges.bowls >= jobAges.sake) {
            // (item 835: a customer's bowls, a dish off the stove, the fryer or the board, and a tokkuri: whichever's been waited on longest
            // taken first (from when it was asked for); the late dish (KITCHEN_DUE_MS from its asking, which was at the door) went before all
            // the rest, and in a rush one always was: of 34 who'd asked for rice or soup 20 had none)
            // (a customer's rice and soup (items 205, 206): over to the cooker for the rice, to the pot for the soup, both filled by hand,
            // then to the serving counter with them; only with some ready to fill (bowlsNow, item 207), and a place at the counter to set
            // them down in (another customer's may wait there already: item 207))
            const b = nextBowls()
            if (b) {
              bowlJob.current = { ...b, by: 'plater', stage: b.rice ? 'rice' : 'soup', t: 0, riceFill: 0, soupFill: 0, W: null, row: freeRow() }
              bowlRun.current = 1
              // (the clean bowls out of the cabinets for it as it's begun, the soup's renge with it (item 600))
              takeBowlsFor(b)
              pl.pos.copy(home())
              setOff(b.rice ? riceStand() : soupFillAt().stand, b.rice ? 'toRiceBowl' : 'toSoupBowl')
              away(true)
            }
          } else if (!pourFirst && jobAges.kitchen >= 0 && jobAges.kitchen >= jobAges.sake) {
            // (a dish from the stove, the fryer or the board waited on long enough: made before the sake's poured, the plates fetched and the
            // bowls filled (item 461's evening: below them all, it was never come to while the sake kept coming, and those who'd ordered only
            // a dish off the stove sat with nothing for three hours of the shop's, or went))
            // (its station a long while from the plating place: the stack topped up first if it's short of full (item 630))
            if (PLATING.stock + PLATING.coming < STACK_CAP && PLATE_RACK.n + LOW_RACK.n > 0) goPlates()
            else takeKitchen()
          } else if (open && !SHOP.leaving && SAKE.want.length && !sakeJob.current && STATION_OBJ.group) {
            // (item 630: its own again: put in under the late dish's (f166ab30), a sake was poured only when a dish was late too, a second
            // one's over the one being poured, and with none asked for, an empty one queued (the grating and the rice balls held for it))
            // (a customer's tokkuri of sake (item 177, the owner's: "the way it goes looks odd, and not professional"): over to the sake station
            // on the serving counter, the open bottle kept there in reach, and poured by hand; left there with its cup for a server to carry out
            // (the stand on the cook table is out of everyone's reach: its bottle lifted and poured itself, and the tokkuri appeared at the seat))
            const guest = SAKE.want.shift()!, seat = guestSeat(guest)
            // (not at the bar to be found just now: back in the queue for a little later; gone (or none: an empty one queued by the old
            // mix-up above), let go of, not round the queue for ever, the grating and the rice balls held for it (item 630))
            if (seat < 0) { if (guestHere(guest)) SAKE.want.push(guest) }
            else {
              sakeJob.current = { guest, seat, pourer: 'plater', t: -1 }
              sakeSpots.current.delete(seat)
              sakeSpotOf(seat)
              pl.pos.copy(home())
              setOff(stationSpot(), 'toSake')
              away(true)
            }
          } else if (open && !SHOP.leaving && !kitchenJob.current && STATION_OBJ.group && KITCHEN.want.some((x) => guestSeat(x.guest) >= 0 && !stationBusy(x.id))
            && PLATING.stock + PLATING.coming < STACK_CAP && PLATE_RACK.n + LOW_RACK.n > 0) {
            // (a dish at its station is a long while away from the plating place: its stack topped up first (item 630: with it gone, what
            // came off the fire waited for a plate))
            goPlates()
          } else if (open && !SHOP.leaving && !kitchenJob.current && STATION_OBJ.group && KITCHEN.want.some((x) => guestSeat(x.guest) >= 0 && !stationBusy(x.id))) {
            takeKitchen()
          } else if (tillCall.current.who >= 0 && tillCall.current.staff < 0 && !cashierIn() && given) {
            // (someone waiting at the till with no cashier sat at it, no server free for it: round to the back of it to ring them up (item 203);
            // the till's back reached from the kitchen as the takeaway stand behind it is (standSpots))
            tillCall.current.staff = TILL_BY_PLATER
            pl.pos.copy(home())
            setOff(standSpots().edge, 'toTillBack')
            pl.path.push(tillStaffSpot())
            pl.len = pathLength(pl.path)
            away(true)
          } else if (open && !SHOP.leaving && washGoes(SKEWERS.s) && !waiters.current.some((x) => SK_PHASES.has(x.phase))
            && (SKEWERS.s.clean <= WASH_LOW || !platerGoes(PLATING.stock, PLATING.coming, PLATE_RACK.n + LOW_RACK.n))) {
            // (the used skewers piling up, or the clean ones' bucket nearly empty, and no server already on it: to the used bucket by the plating
            // place for all of them. The skewers are the third cook's to wash (CLAUDE.md's kitchen crew: 三廚…洗串); it was only with no server
            // hired, and the servers, always serving first, never got to them: on an ordinary evening 38 lay dirty and none were washed in 200 s,
            // and the bucket ran dry (item 237, tests/e2e/_skewerflow220.mjs))
            pl.pos.copy(home())
            setOff(skTraySpot(), 'toSkTray')
            away(true)
          // (made before the plates are seen to when someone's waiting for a bowl of it (item 205: in a rush the plates always wanted, and the
          // soup and the rice were never made: the bowls waited all evening))
          // (the rice first when both are empty (item 346): the cooker's the longest to come (washed, then a quarter minute cooking), and the soup
          // heats in its well by itself once it's made; soup first, the first bowls of rice came half a minute after the doors opened)
          } else if (open && !SHOP.leaving && riceGoes(RICE.kama) && anyInStock(['Onigiri']) && (BOWLS.want.some((x) => x.rice) || !platerGoes(PLATING.stock, PLATING.coming, PLATE_RACK.n + LOW_RACK.n))) {
            riceRun()
          } else if (open && !SHOP.leaving && (soupGoes(SOUP.pot) || topUpGoes(SOUP.pot, SOUP.left)) && anyInStock(['MisoSoup']) && (BOWLS.want.some((x) => x.soup) || topUpGoes(SOUP.pot, SOUP.left) || !platerGoes(PLATING.stock, PLATING.coming, PLATE_RACK.n + LOW_RACK.n))) {
            soupRun()
          } else if (open && !SHOP.leaving && lowGoes(LOW_RACK.n, LOW_RACK.coming, PLATE_RACK.n)) {
            // (the low rack by the table run low, nothing else wanting: across to the racks for a carry of plates to fill it)
            pl.pos.copy(home())
            pl.path = kitchenRoute(pl.pos, rackFront(rackNow()))
            pl.len = pathLength(pl.path)
            pl.phase = 'toRackLow'
            pl.t = 0
            away(true)
          } else if (open && !SHOP.leaving && trayWants(ONIGIRI_TRAY.n, RICE.rice, RICE.kama)) {
            // (nothing else wanting and the rice cooked: to the rice-ball counter to shape rice balls onto its tray, up to its three (item
            // 129, the owner's, 2026-11-15: the third cook shaping them, seen))
            pl.pos.copy(home())
            setOff(prepSpot(), 'toShape')
            away(true)
          } else if (open && !SHOP.leaving && performance.now() / 1000 - soupAt.current > SOUP_EVERY) {
            // (nothing else wanting: to the miso soup now and then, to stir it as it's kept warm)
            soupAt.current = performance.now() / 1000
            pl.pos.copy(home())
            // (before it, as at the cooker beside it on the warming counter: the nearest clear spot to its middle was round its back, on the
            // counter's edge of the kitchen's floor, and the way there went through the counter)
            setOff(soupStand(), 'toSoup')
            away(true)
          } else if (open && !SHOP.leaving && performance.now() / 1000 - grateAt.current > GRATE_EVERY && graterAt()) {
            // (nothing else wanting: to the garnishes' corner of the rice-ball counter, to grate daikon for what goes out with the fish (item
            // 392, the owner's 「不見得只能料理飯糰」), a few strokes on the grater, and back)
            grateAt.current = performance.now() / 1000
            pl.pos.copy(home())
            setOff(garnishSpot(), 'toGrate')
            away(true)
          }
        }
      } else if (pl.phase === 'toCrate') walk(() => { pl.phase = 'takeCoal'; faceTo(crateAt()) })
      else if (pl.phase === 'turnCrate') turnTo(crateAt(), 0.35, () => { pl.phase = 'takeCoal' })
      else if (pl.phase === 'takeCoal' && pl.t > 0.6) { pl.phase = 'turnBack'; pl.t = 0 }
      else if (pl.phase === 'turnBack') turnTo(hearthAt(), 0.35, () => { pl.phase = 'feedCoal' })
      // (the crate low: an armful out of the sack on the floor, carried back into his bay and into the crate (paid for out of the stock as
      // it goes in: SUPPLIES.refillCrate), then the handful out of it)
      else if (pl.phase === 'toCoalSack') walk(() => { pl.phase = 'liftSack'; faceTo(coalSackAt()) })
      else if (pl.phase === 'liftSack' && pl.t > 0.9) setOff(home(), 'toFill')
      else if (pl.phase === 'toFill') walk(() => { pl.phase = 'fillCrate' })
      else if (pl.phase === 'fillCrate') {
        if (pl.t < 0.3) pl.yawTo = Math.atan2(crateAt().x - pl.pos.x, crateAt().z - pl.pos.z)
        else if (pl.t > 0.9) {
          CRATE.left += SUPPLIES.refillCrate(Math.max(0, CRATE_FULL - CRATE.left))
          pl.phase = 'takeCoal'
          pl.t = 0
        }
      }
      else if (pl.phase === 'rake' && pl.t > RAKE_S) {
        // (raked: the ash knocked off and the coals drawn together (Roasting does it on seeing it done); turned back as he stands)
        FIRE_TEND.done = 'tidy'
        FIRE_TEND.want = null
        pl.phase = 'settle'
        pl.t = 0
      }
      else if (pl.phase === 'toBucket') walk(() => { pl.phase = 'scoopWater'; faceTo(bucketAt()) })
      // (back from a step in his bay straight to where he stands; from the floor by the table, the way round to it)
      else if (pl.phase === 'scoopWater' && pl.t > 0.8) { if (dipFrom()) stepTo(hearthSpot(), 'toHearth'); else setOff(hearthSpot(), 'toHearth') }
      else if (pl.phase === 'toHearth') walk(() => { pl.phase = pl.fire === 'water' ? 'sprinkle' : 'feedCoal'; faceTo(hearthAt()) })
      else if ((pl.phase === 'feedCoal' || pl.phase === 'sprinkle') && pl.t > 0.8) {
        // (the sticks in, or the water splashed on: the grill does the rest; he's in his bay already, turned back as he stands there. What
        // was asked for done: not asked again before the grill's seen it's done (he went straight back for a second handful))
        FIRE_TEND.done = pl.phase === 'feedCoal' ? 'coal' : 'water'
        FIRE_TEND.want = null
        pl.path = []; pl.len = 0
        pl.phase = 'settle'
        pl.t = 0
      } else if (pl.phase === 'toSake') walk(() => { pl.phase = 'pourSake'; pl.yawTo = stationYaw() })
      // (at the station, square on to it: a tokkuri set out, the bottle taken up in both hands, poured, set back, a cup put by it (the
      // beats, game/sakePour; the bottle and the hands posed from them below); poured, left there for a server, and home)
      else if (pl.phase === 'pourSake') {
        const j = sakeJob.current
        if (j && j.pourer === 'plater') j.t = Math.min(POUR_TOTAL, pl.t)
        if (!j || j.pourer !== 'plater' || pl.t >= POUR_TOTAL) setOff(home(), 'home')
      }
      // (a customer's bowls: at the cooker, square on to it, the rice scooped beat by beat; at the pot the soup ladled; to the counter with
      // them, set down there for a server; they gone meanwhile, the bowls put by, and home)
      else if (pl.phase === 'toRiceBowl') walk(() => { const j = bowlJob.current; if (j) { j.W = riceFillAt(); j.t = 0; pl.yawTo = Math.atan2(j.W.face.x, j.W.face.z) } pl.phase = 'riceBowl' })
      else if (pl.phase === 'riceBowl') {
        const j = bowlJob.current
        if (!j) setOff(home(), 'home')
        else {
          j.t = Math.min(RICE_LEN, pl.t)
          if (pl.t >= RICE_LEN) {
            const r = takeRice(RICE.rice, RICE.kama)
            RICE.rice = r.rice; RICE.kama = r.kama; RICE.lid = 0
            j.riceFill = 1
            if (j.soup) { j.stage = 'soup'; setOff(soupFillAt().stand, 'toSoupBowl') }
            else { j.stage = 'toPass'; setOff(passSpot(), 'toBowlPass') }
          }
        }
      }
      else if (pl.phase === 'toSoupBowl') walk(() => { const j = bowlJob.current; if (j) { j.W = soupFillAt(); j.t = 0; pl.yawTo = Math.atan2(j.W.face.x, j.W.face.z) } pl.phase = 'soupBowl' })
      else if (pl.phase === 'soupBowl') {
        const j = bowlJob.current
        if (!j) setOff(home(), 'home')
        else {
          j.t = Math.min(SOUP_LEN, pl.t)
          if (pl.t >= SOUP_LEN) {
            const b = takeBowl(SOUP.pot, SOUP.left)
            SOUP.pot = b.pot; SOUP.left = b.left
            j.soupFill = 1
            j.stage = 'toPass'
            setOff(passSpot(), 'toBowlPass')
          }
        }
      }
      else if (pl.phase === 'toBowlPass') walk(() => { pl.phase = 'bowlPut'; pl.yawTo = stationYaw() })
      else if (pl.phase === 'bowlPut' && pl.t > BOWL_PUT_S) {
        // (left at the counter in their row for a server, and the plater free for the next customer's (item 207); they gone meanwhile,
        // put by)
        const j = bowlJob.current
        if (j && guestSits(j.guest, j.seat)) passQ.current.push({ guest: j.guest, seat: j.seat, rice: j.rice, soup: j.soup, row: j.row ?? 0, up: 0, down: 0, wait: 0 })
        // (put by: into the sink to be washed (item 600))
        else if (j) { WARE.sink = addWares(WARE.sink, { rice: j.rice ? 1 : 0, soup: j.soup ? 1 : 0, renge: j.soup ? 1 : 0 }); WARE.ver++ }
        bowlJob.current = null
        // (item 1029, the Tester window's 883: another customer's bowls waiting that can be filled, a row free at the counter for them and
        // nothing more pressing: straight back from here to the cooker or the pot for them, up to BOWL_RUN in a go. One at a time, home
        // between, the rice and soup waited 35 to 59 minutes for someone to fill them, most of each one's six minutes his walk)
        const more = bowlRunGoes(bowlRun.current, { pressing: platerPressed(), row: freeRow() >= 0,
          fillable: open && !SHOP.leaving && !!STATION_OBJ.group && !bowlsToServers() && bowlsNow() }) ? nextBowls() : null
        if (more) {
          bowlRun.current++
          bowlJob.current = { ...more, by: 'plater', stage: more.rice ? 'rice' : 'soup', t: 0, riceFill: 0, soupFill: 0, W: null, row: freeRow() }
          takeBowlsFor(more)
          setOff(more.rice ? riceStand() : soupFillAt().stand, more.rice ? 'toRiceBowl' : 'toSoupBowl')
        } else {
          bowlRun.current = 0
          setOff(home(), 'home')
        }
      }
      // (a dish at its station: made there (KITCHEN.cooking: the stove's flame, the pan, the fryer's basket go by it), to the counter with it,
      // set down in its row for a server; they gone meanwhile, put by)
      // (item 1362: at the board with what's made of the shop's own food: the potatoes peeled and cut into sticks, or the sweet potato sliced and
      // the prawns, the slices and the shiso dipped in the batter, the knife going (StaffFigure's prep); then on to the fryer with it)
      else if (pl.phase === 'toPrep') walk(() => { pl.phase = 'prepCut'; faceTo(inBar('prep-board', pl.pos)) })
      else if (pl.phase === 'prepCut') {
        const j = kitchenJob.current
        if (!j) setOff(home(), 'home')
        else if (pl.t >= prepSeconds(j.id, 1 + j.more.length)) setOff(inBar(`${j.station}-front`, home()).setY(0), 'toStation')
      }
      else if (pl.phase === 'toStation') walk(() => {
        const j = kitchenJob.current
        pl.phase = 'cookStation'
        // (item 1006: back to one left cooking: on from how far it's got, to see to its end)
        if (j?.back) pl.t = Math.max(j.t0 ?? 0, j.of - FINISH_S)
        if (j) faceTo(j.station === 'board' ? inBar('prep-board', pl.pos) : inBar(`${j.station}-top`, pl.pos))
      })
      else if (pl.phase === 'cookStation') {
        const j = kitchenJob.current
        if (!j) { KITCHEN.cooking = null; setOff(home(), 'home') }
        else if (!j.back && leftToCook(j.id) && pl.t >= LOAD_S && pl.t < j.of - FINISH_S) {
          // (item 1006: in, and left to cook by itself (the basket on its timer, the pot coming to the simmer): back to his other work, and
          // to it again at its end)
          KITCHEN.left.push({ guest: j.guest, seat: j.seat, id: j.id, station: j.station, of: j.of, t: pl.t, row: j.row, more: j.more })
          kitchenJob.current = null
          KITCHEN.cooking = null
          setOff(home(), 'home')
        } else {
          KITCHEN.cooking = { id: j.id, station: j.station, t: pl.t, of: j.of }
          if (pl.t >= j.of) { KITCHEN.cooking = null; setOff(passSpot(), 'toDishPass') }
        }
      }
      else if (pl.phase === 'toDishPass') walk(() => { pl.phase = 'dishPut'; pl.yawTo = stationYaw() })
      else if (pl.phase === 'dishPut' && pl.t > BOWL_PUT_S) {
        // (each portion set out in a row of its own, for those still sat; one with no row free yet held on to till one is (a server's
        // lifted what was there))
        const j = kitchenJob.current
        const held: { guest: number; seat: number }[] = []
        if (j) for (const p of [{ guest: j.guest, seat: j.seat }, ...j.more]) {
          if (!guestSits(p.guest, p.seat)) continue
          const r = freeRow()
          if (r < 0) { held.push(p); continue }
          passQ.current.push({ guest: p.guest, seat: p.seat, rice: false, soup: false, dish: j.id, row: r, up: 0, down: 0, wait: 0 })
        }
        if (j && held.length) { j.guest = held[0].guest; j.seat = held[0].seat; j.more = held.slice(1); pl.t = BOWL_PUT_S * 0.5 }
        else { kitchenJob.current = null; setOff(home(), 'home') }
      }
      else if (pl.phase === 'toSoup') walk(() => { pl.phase = 'stir'; pl.stirAt = soupFillAt(); faceTo(soupPot()) })
      else if (pl.phase === 'stir' && pl.t > (pl.making ? MAKE_S : STIR_S)) {
        // (made: in its well heating up (the water for it metered as the rice's is))
        // (or a hot pot run low topped up with as much as it takes to fill it, still hot (item 207))
        if (pl.making && SOUP.pot.state === 'hot') { SOUP.left += batchOf('MisoSoup', Math.max(0, SOUP_BOWLS - SOUP.left)); meterWater('cooking', 6); pl.making = false }
        else if (pl.making) { SOUP.pot = setSoup(); SOUP.batch = batchOf('MisoSoup', SOUP_BOWLS); meterWater('cooking', 10); pl.making = false; soupAt.current = performance.now() / 1000 }
        pl.stirAt = undefined
        setOff(home(), 'home')
      }
      else if (pl.phase === 'toRack') walk(() => {
        pl.phase = 'take'
        const at = pl.src === 'low' ? lowTop() : rackTop(rackNow())
        pl.yawTo = Math.atan2(at.x - pl.pos.x, at.z - pl.pos.z)
      })
      else if (pl.phase === 'take' && pl.t > 0.5) {
        // (off the racks into their hands, as many as the plating place's stack wants)
        if (pl.src === 'low') { pl.n = platesToBring(PLATING.stock, LOW_RACK.n); LOW_RACK.n -= pl.n }
        else { pl.n = platesToBring(PLATING.stock, PLATE_RACK.n); PLATE_RACK.n -= pl.n }
        PLATING.coming = pl.n
        pl.path = kitchenRoute(pl.pos, plating.in.clone().setY(0))
        pl.len = pathLength(pl.path)
        pl.phase = 'toPass'
        pl.t = 0
      } else if (pl.phase === 'toPass') walk(() => {
        pl.phase = 'put'
        pl.yawTo = Math.atan2(plating.at.x - pl.pos.x, plating.at.z - pl.pos.z)
      })
      else if (pl.phase === 'put' && pl.t > 0.5) {
        // (all of them set down, even with a plate or two put back on the stack meanwhile: none is ever lost)
        PLATING.stock += pl.n
        PLATING.coming = 0
        pl.n = 0
        // (item 1393: the last step onto their own place with it, as from everywhere else (setOff): stood short of it, they leapt to it, 0.96 m
        // in a frame, as they were themselves again there)
        setOff(home(), 'home')
      }
      // ---- the low rack by the table filled: a carry off the racks, across to it, set down on it
      else if (pl.phase === 'toRackLow') walk(() => { pl.phase = 'takeLow'; faceTo(rackTop(rackNow())) })
      else if (pl.phase === 'takeLow' && pl.t > 0.5) {
        pl.n = lowToBring(LOW_RACK.n, PLATE_RACK.n)
        PLATE_RACK.n -= pl.n
        LOW_RACK.coming = pl.n
        setOff(lowFront(), 'toLow')
      } else if (pl.phase === 'toLow') walk(() => { pl.phase = 'putLow'; faceTo(lowTop()) })
      else if (pl.phase === 'putLow' && pl.t > 0.5) {
        LOW_RACK.n += pl.n
        LOW_RACK.coming = 0
        pl.n = 0
        setOff(home(), 'home')
      } else if (pl.phase === 'home') walk(() => { pl.phase = 'settle' })
      else if (pl.phase === 'settle') {
        // (turned to face as they do at their place, then they're themselves again there: turned at once, they snapped round)
        const want = yawOfCrew()
        const turn = want === null ? 0 : Math.atan2(Math.sin(want - pl.yaw), Math.cos(want - pl.yaw))
        if (want !== null) pl.yawTo = want
        if (Math.abs(turn) < 0.03 || pl.t > 0.6) {
          if (want !== null) pl.yaw = pl.yawTo = want
          pl.phase = 'idle'
          away(false)
        }
      }
      else if (pl.phase === 'toSack') walk(() => { pl.phase = 'scoopRaw'; faceTo(sackSpots().at) })
      // ---- the iron skewers (game/skewers): the used tray's all picked up, washed at the sink, put back in the holder by the board
      else if (pl.phase === 'toSkTray') walk(() => { pl.phase = 'takeSk'; faceTo(inBar('skewer-tray', pl.pos)) })
      else if (pl.phase === 'takeSk' && pl.t > 0.6) {
        SKEWERS.s = pickUpDirty(SKEWERS.s)
        setOff(sinkFront(), 'toSkSink')
      } else if (pl.phase === 'toSkSink') walk(() => {
        pl.phase = 'washSk'
        SINK.washing = true
        faceTo(inBar('SinkBasinFloor', endOf(1)))
        if (plater) STAFF_TALK.push(crewWord(performance.now() + 0.7, plater.id, LINES[lang].skewerWash, 2400))
      })
      else if (pl.phase === 'washSk' && pl.t > SKEWER_WASH_S) {
        SINK.washing = false
        soapPlate(); meterWater('dish')
        setOff(skHolderSpot(), 'toHolder')
      } else if (pl.phase === 'toHolder') walk(() => { pl.phase = 'putSk'; faceTo(inBar('skewer-holder', pl.pos)) })
      // (ringing someone up at the till (item 203): behind it, facing them, till they've paid; then home)
      else if (pl.phase === 'toTillBack') walk(() => { pl.phase = 'atTill'; tillCall.current.there = tillCall.current.who >= 0; faceTo(payOf(counters).spot) })
      else if (pl.phase === 'atTill') {
        const tc = tillCall.current
        if (tc.who >= 0 && !tc.there) tc.there = true
        // (item 1403: nor with the next in line on their way up: gone and called round again)
        if (tc.who < 0 && pl.t > 0.6 && !tillLine.current.length && !stepping.current) { tc.staff = -1; tc.there = false; setOff(home(), 'home') }
      }
      else if (pl.phase === 'putSk' && pl.t > 0.5) {
        SKEWERS.s = putBackClean(SKEWERS.s)
        rattleSound()
        setOff(home(), 'home')
      }
      else if (pl.phase === 'scoopRaw' && pl.t > SCOOP_S) {
        // (a pot's worth scooped into the bowl; back up onto the kitchen's floor and to the sink with it)
        const sk = sackSpots()
        pl.path = [pl.pos.clone(), sk.edge, ...kitchenRoute(sk.edge, sinkFront()).slice(1)]
        pl.len = pathLength(pl.path)
        pl.phase = 'toSink'
        pl.t = 0
      } else if (pl.phase === 'toSink') walk(() => { pl.phase = 'wash'; RICE.washing = true; faceTo(inBar('SinkBasinFloor', endOf(1))) })
      else if (pl.phase === 'wash' && pl.t > WASH_S) {
        // (washed, the water run off it, to the stove with it)
        RICE.washing = false
        meterWater('cooking', 20)
        setOff(kamaSpot(), 'toKama')
      } else if (pl.phase === 'toKama') walk(() => { pl.phase = 'load'; faceTo(kamaTop()) })
      else if (pl.phase === 'load' && pl.t > 0.8) {
        // (into the pot, its lid on, the fire under it: cooking, as much as was in stock)
        RICE.kama = setOn()
        RICE.batch = batchOf('Onigiri', RICE_FULL)
        setOff(home(), 'home')
      }
      else if (pl.phase === 'toShape') walk(() => { pl.phase = 'shape'; faceTo(prepBoard()) })
      else if (pl.phase === 'toGrate') walk(() => { pl.phase = 'grate'; const g = graterAt(); if (g) faceTo(g) })
      else if (pl.phase === 'grate' && (pl.t > GRATE_S || (FIRE_TEND.want && !FIRE_TEND.done) || SAKE.want.length)) setOff(home(), 'home')
      else if (pl.phase === 'shape' && pl.t > SHAPE_EACH) {
        // (one shaped, its rice out of the cooker, set on the tray; another while it wants more and nothing's called them, else back)
        const r = takeRice(RICE.rice, RICE.kama)
        RICE.rice = r.rice
        RICE.kama = r.kama
        ONIGIRI_TRAY.n = Math.min(TRAY_MAX, ONIGIRI_TRAY.n + 1)
        if (open && !SHOP.leaving && trayWants(ONIGIRI_TRAY.n, RICE.rice, RICE.kama) && !(FIRE_TEND.want && !FIRE_TEND.done) && !SAKE.want.length) pl.t = 0
        else setOff(home(), 'home')
      }
      // (the way they face turned to the way they're to face, by time (commuteWalk's turnEase): set at once, they snapped round, over a
      // hundred times a minute at double speed (item 242))
      if (pl.yawTo !== undefined) pl.yaw = pl.phase === 'idle' ? pl.yawTo : turnToward(pl.yaw, pl.yawTo, step)
      const o = platerObj.current
      if (o) {
        o.visible = pl.phase !== 'idle'
        o.position.copy(pl.pos)
        // (down on the genkan's stone where their way crosses it, item 203; clear of its edges, item 1431; up on the kitchen's dais while they're over it,
        // stepped down off it at the rice sack, and up onto it and down off it as their round bottom has them, none of it in its edge, item 1457)
        o.position.y += standStaff(counters, o, pl.yaw, tick(dt)) + stoolLift(o, pl.pos, tick(dt))
        o.rotation.y = pl.yaw
        // (item 1085: no longer drawn back off the work counter at the bowls, the grater and the board (item 509: its top's slab was at his
        // head's widest, 2 cm off it): the counter's at half his height now (bar.ts's WORK_TOP))
        // (never the idle fanning of a cook at his place: his hands are full with the work here; bent forward to it: well down to the
        // sack on the floor, over the bucket on the table and the hearth to tip the coals in or splash the water, a little over the crate and
        // the soup)
        o.userData.fetcher = true
        o.userData.fanNow = false
        const bend = (k: number) => Math.sin(Math.PI * Math.min(1, pl.t / k))
        o.userData.lean = pl.phase === 'liftSack' ? 0.5 * bend(0.8) : pl.phase === 'feedCoal' || pl.phase === 'sprinkle' || pl.phase === 'scoopWater' ? 0.32 * bend(0.8)
          : pl.phase === 'rake' ? 0.26 * bend(RAKE_S)
          : pl.phase === 'takeCoal' ? 0.18 * bend(0.6) : pl.phase === 'fillCrate' ? 0.22 * Math.sin(Math.PI * Math.max(0, Math.min(1, (pl.t - 0.2) / 0.7))) : pl.phase === 'stir' ? 0.14
          : pl.phase === 'shape' ? 0.12 : pl.phase === 'grate' ? 0.16 : pl.phase === 'pourSake' ? 0.06 : pl.phase === 'cookStation' || pl.phase === 'prepCut' ? 0.12 : 0
        // (item 1133, its ninth batch: one squeezing past behind them at their work: leaned in to it a little more, out of the way, eased in and out)
        const atWork = pl.phase === 'cookStation' || pl.phase === 'stir' || pl.phase === 'shape' || pl.phase === 'grate' || pl.phase === 'prepCut'
        platerTuck.current += ((atWork && (SQUEEZE_BY.get(o) ?? 0) > performance.now() ? 1 : 0) - platerTuck.current) * Math.min(1, dt * SQUEEZE_RATE)
        if (platerTuck.current > 0.002) o.userData.lean = (o.userData.lean ?? 0) + SQUEEZE_LEAN * platerTuck.current
        // (bent at the waist at the work counter as anywhere (item 1085: it was bent where the counter's top was, 72% of his height, his chin
        // and glasses under its slab otherwise (item 509); the counter's at half his height now, under his waist: bar.ts's WORK_TOP))
        // (shaping a rice ball: both hands cupped round it before them, pressed together and turned, three presses to one (StaffFigure))
        o.userData.shape = pl.phase === 'shape' || (pl.phase === 'cookStation' && kitchenJob.current?.station === 'board') ? pl.t / SHAPE_EACH : undefined
        // (item 1362: peeling, cutting and dipping at the board: the knife hand going, the other holding what's cut)
        o.userData.prep = pl.phase === 'prepCut'
        // (at the stove or the fryer (items 461, 469): the right hand on the pan's handle (tossing it now and then) or the basket's, the left by
        // the pan or on the counter)
        COOK_HANDS_ON.v = false
        if (pl.phase === 'cookStation' && kitchenJob.current && kitchenJob.current.station !== 'board') {
          const st = kitchenJob.current.station, grip = markOf(`${st}-grip`), mid = markOf(`${st}-top`)
          if (grip && mid) {
            grip.getWorldPosition(COOK_HANDS.right)
            if (st === 'stove') COOK_HANDS.right.y += Math.max(0, Math.sin(pl.t * 2.3)) ** 10 * 0.05
            mid.getWorldPosition(COOK_HANDS.left)
            COOK_HANDS.left.y += 0.06
            COOK_HANDS_ON.v = true
          }
        }
        // (pouring the sake: both hands on the open bottle, a tokkuri, a cup, where the pour has them (item 177))
        o.userData.handsAt = pl.phase === 'pourSake' && SAKE_HANDS_ON.v ? SAKE_HANDS
          : (pl.phase === 'riceBowl' || pl.phase === 'soupBowl') && BOWL_HANDS_ON.v ? BOWL_HANDS
            : pl.phase === 'stir' && STIR_HANDS_ON.v ? STIR_HANDS : pl.phase === 'grate' && GRATE_ON.v ? GRATE_HANDS
              : pl.phase === 'cookStation' && COOK_HANDS_ON.v ? COOK_HANDS
                : WASH_BOWL_ON.v && RICE_WASH_PHASES.has(pl.phase) ? WASH_BOWL_HANDS
                  : SK_HANDS_ON.v && (pl.phase === 'toSkSink' || pl.phase === 'toHolder') ? SK_HANDS
                    : SACK_PL_ON.v && pl.phase === 'liftSack' ? SACK_PL_HANDS
                      : BOWL_CARRY_ON.v && (pl.phase === 'toBowlPass' || pl.phase === 'toSoupBowl' || pl.phase === 'bowlPut') ? BOWL_CARRY
                        // (item 1133: ringing a customer up in the cashier's place)
                        : pl.phase === 'atTill' && PAY_HANDS.on ? PAY_HANDS : undefined
        // (item 1035: lifting an armful out of the binchotan sack, both hands down into its mouth a hand's breadth apart, a little in from its
        // rim on his side, till the armful's up in his arms (the carry): bent into it with his hands hanging, they went in through its side)
        SACK_PL_ON.v = false
        if (pl.phase === 'liftSack' && pl.t < SACK_REACH_T) {
          const sk = markOf('coal-sack')
          if (sk) {
            SACK_BOX.setFromObject(sk).getCenter(SACK_C)
            o.getWorldPosition(SACK_P)
            SACK_DIR.copy(SACK_C).sub(SACK_P).setY(0)
            if (SACK_DIR.lengthSq() < 1e-8) SACK_DIR.set(0, 0, 1)
            SACK_DIR.normalize()
            SACK_ACR.set(-SACK_DIR.z, 0, SACK_DIR.x)
            const half = Math.min(SACK_BOX.max.x - SACK_BOX.min.x, SACK_BOX.max.z - SACK_BOX.min.z) / 2
            // (off the top of the pile, not down among it: 16 cm in, his hand was in the sack's own side)
            SACK_C.addScaledVector(SACK_DIR, -half * 0.3).setY(SACK_BOX.max.y - half * 0.12)
            SACK_PL_HANDS.left.copy(SACK_C).addScaledVector(SACK_ACR, -half * 0.35)
            SACK_PL_HANDS.right.copy(SACK_C).addScaledVector(SACK_ACR, half * 0.35)
            SACK_PL_ON.v = true
          }
        }
        // (grating: the right hand with the daikon up and down the grater's length, pressed down on the way out, eased back; the left holding
        // the grater's near end; their places on the grater the world's (item 392))
        GRATE_ON.v = false
        GRATING.on = false
        if (pl.phase === 'grate') {
          const gm = markOf('prep-grater'), fr = frame.current
          if (gm && fr) {
            // (the daikon's cut end down the grater and up it again, pressed down going away from them, lifted a little coming back; held by
            // its top, slanted back toward them at 51 degrees over the grater (its 13 cm); the left hand on the grater's near end. In the
            // world, in the counter's own measure (S: its scale in the world), the daikon's: in the bar's, it came 10 cm short of the grater)
            const gW = gm.getWorldPosition(new THREE.Vector3()), S = gm.getWorldScale(new THREE.Vector3()).y
            const dir = gW.clone().sub(fr.localToWorld(pl.pos.clone())).setY(0).normalize(), side = new THREE.Vector3(dir.z, 0, -dir.x)
            const k = (pl.t * 1.7) % 1, out = k < 0.62 ? k / 0.62 : 1 - (k - 0.62) / 0.38
            const s0 = Math.min(1, pl.t / 0.4)
            GRATING.cut.copy(gW).addScaledVector(dir, (-0.04 + 0.08 * out) * s0 * S)
              .add(new THREE.Vector3(0, (k < 0.62 ? 0.002 : 0.012 * Math.sin(Math.PI * (k - 0.62) / 0.38)) * S, 0))
            GRATING.hand.copy(GRATING.cut).add(new THREE.Vector3(0, 0.101 * S, 0)).addScaledVector(dir, -0.082 * S).addScaledVector(side, -0.008 * S)
            GRATE_HANDS.right.copy(GRATING.hand)
            GRATE_HANDS.left.copy(gW).addScaledVector(dir, -0.085 * S).addScaledVector(side, 0.05 * S).add(new THREE.Vector3(0, 0.016 * S, 0))
            GRATE_ON.v = true
            GRATING.on = true
          }
        }
      }
      // (what's in their hands is held at the height a server's tray is: as it's held up on the kitchen's dais, a step lower off it (their
      // figure's own place has the dais's height in it already, and what they held rode 16 cm over their hands); item 1457: as high as the dais has
      // them, up onto it and down off it with them)
      const heldBase = () => pl.pos.clone().setY(pl.pos.y + daisHas(platerObj.current))
      // (the rice in its bowl in their hands: washing it, to the pot with it (going in at 'load'); scooped out of the pot, to the tub with it)
      const pb = platerBowl.current
      if (pb && o) {
        const holding = RICE_WASH_PHASES.has(pl.phase)
        pb.visible = holding
        // (both hands out in front, holding it (or the plates))
        o.userData.carry = holding || (pl.n > 0 && pl.phase !== 'idle') || pl.phase === 'toBowlPass' || pl.phase === 'bowlPut'
          || (bowlJob.current?.by === 'plater' && (pl.phase === 'toSoupBowl'))
        if (holding) {
          // (held out before them by its own size (BOWL_HOLD), both hands on its sides)
          const hands = heldBase().add(new THREE.Vector3(0, HELD_AT[1] * STAFF_SCALE + 0.02, BOWL_HOLD).applyAxisAngle(UP_Y, pl.yaw))
          // (swirled in the water as it's washed)
          if (pl.phase === 'wash') hands.add(new THREE.Vector3(Math.sin(pl.t * 9) * 0.02, -0.03, Math.cos(pl.t * 9) * 0.02))
          const k = pl.phase === 'load' ? Math.min(1, pl.t / 0.6) : pl.phase === 'scoopRaw' ? Math.min(1, pl.t / SCOOP_S) : 0
          const over = pl.phase === 'scoopRaw' ? inBar('RiceSackOpenSet', hands).setY(hands.y - 0.1) : kamaTop()
          pb.position.lerpVectors(hands, over, Math.sin(Math.PI * k) * 0.6)
          // (item 1035, the Tester window's 889: at the sink washed down in its basin, swirled under the tap, not held at the carry's height before
          // him there, under the sink's top, his hands 33 cm into its cabinet; carried up to it and from it with its foot just over the top, as
          // the skewers are (the last LIFT_UP of the way there, the first LIFT_HOLD and LIFT_DOWN of the way from it); the bowl's origin its foot)
          if (pl.phase === 'toSink' || pl.phase === 'wash' || pl.phase === 'toKama') {
            const top = sinkTopBar()
            if (Number.isFinite(top)) {
              const clear = top + LIFT_CLEAR
              if (pl.phase === 'wash') {
                const basin = inBar('SinkBasinFloor', pb.position)
                const e0 = Math.min(1, pl.t / WASH_DIP_S, Math.max(0, WASH_S - pl.t) / WASH_DIP_S), e = e0 * e0 * (3 - 2 * e0)
                const lifted = pb.position.clone().setY(Math.max(pb.position.y, clear))
                pb.position.copy(lifted).lerp(basin.setY(basin.y + 0.01).add(new THREE.Vector3(Math.sin(pl.t * 9) * 0.02, 0, Math.cos(pl.t * 9) * 0.02)), e)
              } else {
                const d = Math.min(pl.len, pl.t * SERVER_SPEED)
                const k2 = pl.phase === 'toSink' ? (LIFT_UP - (pl.len - d - LIFT_END)) / LIFT_UP : (LIFT_DOWN - (d - LIFT_HOLD)) / LIFT_DOWN
                if (k2 > 0) { const c = Math.min(1, k2), sm = c * c * (3 - 2 * c); pb.position.y += sm * Math.max(0, clear - pb.position.y) }
              }
            }
          }
          pb.rotation.z = pl.phase === 'load' ? Math.sin(Math.PI * k) * 1.1 : 0
          const rice = pb.getObjectByName('bowl-rice')
          if (rice) rice.scale.setScalar(pl.phase === 'load' ? Math.max(0.01, 1 - k) : pl.phase === 'scoopRaw' ? Math.max(0.01, k) : 1)
          riceBowlHands(pb, pl.yaw)
        }
        WASH_BOWL_ON.v = holding
      }
      // (the rice ball between their hands as they shape it, turned a little with each press; its nori wrapped on at the last)
      const ball = platerBall.current
      if (ball && o) {
        const on = pl.phase === 'shape'
        ball.visible = on
        if (on) {
          const k = pl.t / SHAPE_EACH
          ball.position.copy(heldBase()).add(new THREE.Vector3(0, (SHAPE_HAND.y + 0.03) * STAFF_SCALE, (SHAPE_HAND.z + 0.01) * STAFF_SCALE).applyAxisAngle(UP_Y, pl.yaw))
          ball.rotation.set(0, pl.yaw + Math.sin(k * Math.PI * 6) * 0.25, 0)
          const nori = ball.getObjectByName('ball-nori')
          if (nori) nori.visible = k > 0.75
        }
      }
      // (the bundle of skewers in their hands, from the tray to the holder; scrubbed to and fro at the sink)
      const sk = platerSkewers.current
      SK_HANDS_ON.v = false
      if (o) o.userData.scrub = undefined
      if (sk && o) {
        const has = pl.phase === 'toSkSink' || pl.phase === 'washSk' || pl.phase === 'toHolder' || pl.phase === 'putSk' || (pl.phase === 'takeSk' && pl.t > 0.3)
        sk.visible = has
        if (has) {
          o.userData.carry = true
          // (item 1032, the Tester window's 884: washed down in the basin as the servers wash theirs (StaffFigure's scrub, the bundle in the right
          // hand a little under it, item 675), not held at his waist before him and jiggled: his left hand 7 cm into the sink's cabinet as he
          // scrubbed, 19 as he came up to it. And carried up to the sink and away from it with the hands just over its top, as the servers'
          // trays and bundles are (item 693: over the last LIFT_UP of the way there, the first LIFT_HOLD and LIFT_DOWN of the way from it), both
          // hands on the bundle where it's held up)
          const leaving = pl.phase === 'toHolder' && pl.t < SK_LEAVE_S
          const hr = (pl.phase === 'washSk' || leaving) && frame.current ? o.getObjectByName('handR') : undefined
          if (hr && frame.current && pl.phase === 'washSk') {
            o.userData.scrub = SK_SCRUB.t = pl.t
            frame.current.worldToLocal(hr.getWorldPosition(SK_AT))
            sk.position.copy(SK_AT)
            sk.position.y -= SK_WASH_DOWN
          } else {
            sk.position.copy(heldBase()).add(new THREE.Vector3(0, HELD_AT[1] * STAFF_SCALE + 0.02, HELD_AT[2] * STAFF_SCALE).applyAxisAngle(UP_Y, pl.yaw))
            const d = Math.min(pl.len, pl.t * SERVER_SPEED), top = sinkTopBar()
            const k = pl.phase === 'toSkSink' ? (LIFT_UP - (pl.len - d - LIFT_END)) / LIFT_UP : pl.phase === 'toHolder' ? (LIFT_DOWN - (d - LIFT_HOLD)) / LIFT_DOWN : 0
            if (k > 0 && Number.isFinite(top) && frame.current) {
              const c = Math.min(1, k), sm = c * c * (3 - 2 * c)
              const lift = sm * Math.max(0, top + LIFT_CLEAR - o.position.y - (HELD_AT[1] - LIFT_HANDS) * STAFF_SCALE)
              if (lift > 1e-4) {
                sk.position.y += lift
                SK_SIDE.set(Math.cos(pl.yaw), 0, -Math.sin(pl.yaw))
                frame.current.localToWorld(SK_HANDS.left.copy(sk.position).addScaledVector(SK_SIDE, -SK_GRIP * STAFF_SCALE))
                frame.current.localToWorld(SK_HANDS.right.copy(sk.position).addScaledVector(SK_SIDE, SK_GRIP * STAFF_SCALE))
                SK_HANDS_ON.v = true
              }
            }
            // (the first moment from the sink: the hands kept in the basin as they were (the scrub held where it last was) while they come up
            // to the grip over the counter (StaffFigure eases to handsAt over its REACH_S), the bundle from the right hand to the grip with them;
            // let go of at once, they dropped to the waist's carry first, the right hand 5 cm into the cabinet as he turned away)
            if (leaving && hr && frame.current) {
              o.userData.scrub = SK_SCRUB.t
              frame.current.worldToLocal(hr.getWorldPosition(SK_AT))
              SK_AT.y -= SK_WASH_DOWN
              const e = Math.min(1, pl.t / SK_LEAVE_S)
              sk.position.lerpVectors(SK_AT, sk.position, e * e * (3 - 2 * e))
            }
          }
          sk.rotation.set(0, pl.yaw, 0)
        }
      }
      // (the charcoal in both hands, crate to hearth, tipped in; the dipper of water, bucket to hearth, splashed; the dipper stirring the soup)
      const pc = platerCoal.current, pd = platerDipper.current
      if (o && pc && pd) {
        // (where the hands are, bent forward with them (from the waist: drawn back as far as StaffFigure draws them, item 387))
        const hands = heldBase().add(new THREE.Vector3(0, HELD_AT[1] * STAFF_SCALE + 0.02, HELD_AT[2] * STAFF_SCALE)
          .applyAxisAngle(X_AXIS, o.userData.lean ?? 0).add(new THREE.Vector3(0, 0, (o.userData.leanBack ?? 0) * STAFF_SCALE)).applyAxisAngle(UP_Y, pl.yaw))
        const coal = (pl.phase === 'takeCoal' && pl.t > 0.3) || (pl.phase === 'toHearth' && pl.fire === 'coal') || pl.phase === 'feedCoal' || pl.phase === 'turnBack'
        // (an armful out of the sack, carried to the crate and set into it)
        const armful = (pl.phase === 'liftSack' && pl.t > 0.45) || pl.phase === 'toFill' || (pl.phase === 'fillCrate' && pl.t < 0.75)
        pc.visible = coal || armful
        if (coal) {
          o.userData.carry = true
          // (leant over and tipped in towards the coals)
          const k = pl.phase === 'feedCoal' ? Math.min(1, pl.t / 0.5) : 0
          pc.position.copy(hands).lerp(hearthAt().setY(hands.y), k * 0.35)
          pc.rotation.set(k * 1.2, pl.yaw, 0, 'YXZ')
          pc.scale.setScalar(pl.phase === 'feedCoal' && pl.t > 0.55 ? Math.max(0.01, 1 - (pl.t - 0.55) / 0.25) : 1)
        } else if (armful) {
          o.userData.carry = true
          // (bigger, held in both arms; lowered into the crate as it's filled)
          const k = pl.phase === 'fillCrate' ? Math.max(0, Math.min(1, (pl.t - 0.3) / 0.45)) : 0
          pc.position.copy(hands).lerp(crateAt().setY(hands.y - 0.08), k * 0.5)
          pc.rotation.set(0, pl.yaw, 0, 'YXZ')
          pc.scale.setScalar(1.7 * (pl.phase === 'fillCrate' && pl.t > 0.6 ? Math.max(0.01, 1 - (pl.t - 0.6) / 0.15) : 1))
        }
        const dip = (pl.phase === 'scoopWater' && pl.t > 0.3) || (pl.phase === 'toHearth' && pl.fire === 'water') || pl.phase === 'sprinkle' || pl.phase === 'stir'
        pd.visible = dip
        if (dip) {
          o.userData.carry = true
          let tip = 0, at = hands
          if (pl.phase === 'sprinkle') {
            // (a flick out over the hearth, the water thrown)
            const k = Math.min(1, pl.t / 0.6)
            at = hands.clone().lerp(hearthAt().setY(hands.y + 0.05), Math.sin(Math.PI * k) * 0.4)
            tip = Math.sin(Math.PI * k) * 1.4
          } else if (pl.phase === 'stir') {
            // (round and round in the pot: the dipper and the hands up over its near half, over the counter's top (item 387: at the hands' rest,
            // under the top, they went into the counter's front); the left on its rim)
            const W = (pl.stirAt ??= soupFillAt()), fr = frame.current
            const over = W.top.clone().addScaledVector(W.face, -0.7 * W.r).setY((W.rimTop ?? W.top.y) + 0.06)
            const turn = new THREE.Vector3(Math.sin(pl.t * 5) * 0.04, 0, Math.cos(pl.t * 5) * 0.04)
            at = over.clone().lerp(W.top.clone().setY(over.y), 0.45).add(turn).add(new THREE.Vector3(0, -0.04, 0))
            tip = 0.6
            if (fr) {
              fr.localToWorld(STIR_HANDS.right.copy(over).add(turn))
              const nearR = W.rimR ? W.rimR(W.face.clone().negate()) : W.r
              fr.localToWorld(STIR_HANDS.left.copy(W.top).addScaledVector(W.face, -(nearR + 0.05)).addScaledVector(W.right, 0.12).setY((W.rimTop ?? W.top.y) + 0.01))
              STIR_HANDS_ON.v = true
            }
          }
          pd.position.copy(at)
          pd.rotation.set(tip, pl.yaw, 0, 'YXZ')
          const w = pd.getObjectByName('dipper-water')
          if (w) w.visible = pl.phase !== 'stir' && !(pl.phase === 'sprinkle' && pl.t > 0.35)
        }
      }
      // (the plates in their hands, out in front of them)
      const ps = platerStack.current
      if (ps && o) {
        ps.visible = pl.n > 0 && pl.phase !== 'idle'
        if (ps.visible) {
          const k = pl.phase === 'take' || pl.phase === 'takeLow' ? Math.min(1, pl.t / 0.4) : pl.phase === 'put' || pl.phase === 'putLow' ? 1 - Math.min(1, pl.t / 0.4) : 1
          const hands = heldBase().add(new THREE.Vector3(0, HELD_AT[1] * STAFF_SCALE + 0.02, HELD_AT[2] * STAFF_SCALE).applyAxisAngle(UP_Y, pl.yaw))
          const from = pl.phase === 'put' ? platingPlace(PLATE_STACK_ALONG).addScaledVector(plating.across, PLATE_STACK_ACROSS)
            : pl.phase === 'putLow' || (pl.phase === 'take' && pl.src === 'low') ? lowTop() : rackTop(rackNow())
          ps.position.lerpVectors(from, hands, k * k * (3 - 2 * k))
          ps.children.forEach((c, i) => { c.visible = i < pl.n })
        }
      }
    }

    // the servers, each by their duty (game/plates: one on the floor, one at the dishes; a lone one does both): what's plated at the plating place to
    // its customer; the plates done with, cleared to the sink, their sticks into the bin beside it; washed there into the dish dryer; dried,
    // back to the racks
    // (the servers only, not the second cook after them (item 845): his entry's put on after the drawing, so for a frame it may not be there yet)
    // (item 1393: those on today: one alone does both duties, the other's place empty or its server on their way home)
    const nServers = ownerServes ? waiters.current.length : Math.min(waiters.current.length, Math.max(1, floorN))
    /** a server's walk in or out a step on: their place and facing, how much of them shows, their stretch and nod */
    const walkCommute = (o: THREE.Group, tr: Trip, w: { pos: THREE.Vector3; yaw: number }) => {
      const pose = tripStep(tr, tick(dt), 1.1, (v) => (o.parent ? o.parent.localToWorld(v.clone()) : v.clone()))
      if (pose.door) DOOR_BOUND.add(o); else DOOR_BOUND.delete(o)
      w.pos.copy(pose.p)
      if (pose.yaw !== null) w.yaw = turnToward(w.yaw, pose.yaw, tick(dt))
      o.position.copy(w.pos)
      // (down on the genkan's stone crossing it, item 203, and over the door's steps, clear of them (item 1431: guestbar/doorStand); up on the sink's step
      // stool over it, item 221)
      o.position.y += standStaff(counters, o, w.yaw, tick(dt)) + stoolLift(o, w.pos, tick(dt))
      o.rotation.y = w.yaw
      ;(w as { look?: number }).look = w.yaw
      o.visible = pose.shown
      o.userData.fade = tr.done ? 1 : pose.vis
      o.userData.nod = pose.nod
      o.userData.stretch = pose.stretch
      // (off to home or just in: the shop's tray left at the shop, their hands at their sides (item 797, the owner's 「下班身上還有餐盤」))
      o.userData.trayDown = true
    }
    /** (item 1407) that walk over, or called off: its fading, nod and stretch off them (they went with the redraw after) */
    const walked = (o: THREE.Group) => { o.userData.fade = 1; o.userData.nod = 0; o.userData.stretch = false }
    // takeaways (game/takeout): each order's customer in at the door to the genkan's edge, waiting there, and once their box is in their
    // hands out again; the box in a server's hands as they carry it out
    {
      const way = takeoutWay
      let changed = false
      // (item 1134: one up at the till, or thanking there and stepping away from it (a body's length and a little): the next bag's not turned
      // for and those paying wait meanwhile, both from the next frame)
      // (item 1403: and how many orders nobody's come for yet: the shop doesn't shut on them)
      SHOP.toFetch = open ? TAKEOUT.orders.reduce((n, o) => (o.gone || visitors.current.has(o.id) ? n : n + 1), PHONE.at || PHONE.take ? 1 : 0) : 0
      // (item 1403: and one let in out of turn on their way up to it, or stood there for their bag)
      tillTaken.current = [...visitors.current.values()].some((x) => x.phase === 'toTill' || x.phase === 'atTill' || (x.phase === 'out' && !!x.till && x.pos.distanceTo(x.till) < TILL_CLEAR)
        || (!!x.cut && (x.phase === 'in' || x.phase === 'wait')))
      // (item 1134: a place taken: someone in it, or on their way to it (those going out of the door are gone by the time one coming in gets
      // there); the first place free to move up to: no one in it, and whoever's on their way out from it some way off)
      const taken = (slot: 0 | 1, me: Visitor | null) => [...visitors.current.values()].some((x) => x !== me && x.phase !== 'out' && x.slot === slot)
      const firstFree = (me: Visitor | null) => !taken(0, me) && ![...visitors.current.values()].some((x) => x !== me && x.phase === 'out' && !!way && x.pos.distanceTo(way.wait) < TILL_CLEAR)
      /** (item 1403) one stood out before the door let in out of turn, straight up to the till: theirs packed and on the stand for them, the one in the corner still
       * waiting on theirs (a walk-in's supper being cooked), nobody at the till or on their last steps up to it (those in line to pay wait for them, as for a bag
       * handed over), and someone at the counter to hand it over:
       * a rider whose bag was ready stood out there the 64 minutes a walk-in in the corner waited for theirs */
      const cutIn = (v: Visitor) => {
        // (on the stand, not `ready`: that's its box packed and still in the kitchen, and it's not once it's carried out)
        if (!TAKEOUT_STAND.bags.includes(v.id) || !bagsIn() || tillTaken.current || TILL_STATE.k >= 0 || stepping.current || bagGo.current) return false
        for (const x of visitors.current.values()) {
          if (x === v || x.slot !== 0 || x.phase === 'out') continue
          if (x.phase !== 'wait' || x.moving || x.order.ready || x.order.taken || TAKEOUT_STAND.bags.includes(x.id)) return false
        }
        return true
      }
      /** (item 1134) their bag in hand: their thanks (a rider's for the road; a customer's for their supper to come: they said they'd eaten
       * well, the diners' word as they pay), and a little bow to where it came from before they turn and go, from where they stand */
      const thanked = (v: Visitor) => {
        // (item 1403: nobody at the counter to ring them up: paid as it was handed to them)
        const due = owes(v)
        if (due) settle(due)
        v.wait = v.pos.clone(); v.phase = 'out'; v.t = 0; v.thankS = v.takeAt ? TAKE_S.back + 0.05 : THANK_S; changed = true
        onSay?.('guest', LINES[lang].takeoutThanks(v.id, v.rider), v.id)
      }
      for (const o of TAKEOUT.orders) {
        if (visitors.current.has(o.id) || o.handed || (open && staffAtDoor())) continue
        if (!way || !open) { if (o.ready) { o.taken = true; o.handed = true; o.gone = true } continue }
        // (item 1403: one rung in, or an app's, not till its time (game/guests/phoneOrders' hasCome))
        if (!hasCome(o, minutesNow())) continue
        o.came = true
        // (item 1134: the first place if no one's in it or on their way to it, the second if not (game/takeout's TAKEOUT_MAX: never more than
        // two orders, and an order's kept till its customer's out of the door))
        const slot: 0 | 1 = taken(0, null) ? 1 : 0
        visitors.current.set(o.id, { id: o.id, rider: o.rider, order: o, phase: 'in', t: 0, fade: 0, fadeT: 0, pos: (doorLead.start ?? way.door).clone(), yaw: 0,
          wait: way.wait.clone(), slot, reach: 0, bow: 0, thankS: 0, lean: 0, leanAt: 0, hi: 0 })
        changed = true
      }
      for (const v of visitors.current.values()) {
        v.t += step
        const sp = SPEED * walkSpeedOf(kindOf(v.id).kind)
        if (!way || !open) { v.order.gone = true; visitors.current.delete(v.id); changed = true; continue }
        if (v.phase === 'in') {
          // (item 832, the owner's 「客人進門會從外面顯示，再進來。」: in from the street as the seated ones are (doorLead: shown out past the bed,
          // up the steps, a beat at the sliding door as it's opened for them), then on in to where they wait; they were shown in the genkan)
          // (item 1134: the corner by the till someone else's (theirs or on their way to it): out before the door they stop, on the way in
          // past the bed (doorLead.outD), and stand there till it's free, their time held; then on in, the way they were going)
          // (the second in by the place to the side out there (`via`, theirs from the start, so they never jump from one way to another))
          v.via ??= v.slot === 1 && !!doorLead.outside
          // (item 1403: or, their bag waiting, let in out of turn: on in straight to the till, square on to it, the corner still the other's)
          if (v.slot === 1 && v.outside && !v.cut && cutIn(v)) {
            v.cut = true
            v.wait = (v.till ??= payOf(counters).spot.setY(0)).clone()
            v.side = v.wait.clone().add(counters[0].lay)
            v.cutVia = cutBy(way.door, v.wait, way.wait)
          }
          const out = v.slot === 1 && v.via && !v.cut && !firstFree(v)
          if (v.slot === 1 && !out && !v.cut) v.slot = 0
          if (out && v.t * sp > doorLead.outD) v.t = doorLead.outD / sp
          v.outside = out && v.t * sp >= doorLead.outD - 1e-6
          const by = v.cutVia ? [v.cutVia] : []
          const path = doorLead.len ? [...(v.via ? doorLead.via : doorLead.pts), way.door, ...by, v.wait] : [way.door, ...by, v.wait]
          const len = pathLength(path), raw = v.t * sp, doorD = v.via ? doorLead.viaWaitD : doorLead.waitD
          const d = Math.min(len, doorLead.len ? withPause(raw, doorD, DOOR_STEP_IN_S * sp) : raw)
          // (item 1393: one of the staff in the doorway just then let by first, stood at the door)
          // (item 1462: and whoever's on their way out through it)
          if (doorLead.len && raw >= doorD && raw < doorD + DOOR_STEP_IN_S * sp && (staffAtDoor() || doorWaits(false, v.doorWait ?? 0))) { v.t -= step; v.doorWait = (v.doorWait ?? 0) + step }
          const { p, dir } = alongPath(path, d)
          onWay(visitorObjs.current.get(v.id), path, d, false, doorLead.len ? doorD : undefined, out ? doorLead.outD : undefined)
          v.pos.copy(p).setY(0)
          // (stood out there, turned to the door they're waiting to go in at)
          v.yaw = v.outside ? Math.atan2(doorLead.pts[1].x - v.pos.x, doorLead.pts[1].z - v.pos.z) : Math.atan2(dir.x, dir.z)
          v.fade = Math.min(1, d / 0.6 + v.t / FADE_S)
          if (d >= len) {
            v.phase = 'wait'; v.t = 0
            // (item 1134: a word as they come up to the till (a rider's: the order they've come for), the cashier's answer a moment on)
            onSay?.('guest', LINES[lang].takeoutHi(v.id, v.rider, v.order.by === 'call'), v.id)
            v.hi = 1
          }
        } else if (v.phase === 'toTill' || v.phase === 'atTill') {
          // (called up by the cashier with their bag: to where those paying stand, at the counter's open end (item 1409: nearest the cashier, the
          // register stood between them); there, square on to the counter, their hand up over it as the bag comes out to them)
          v.fade = 1
          // (there, stood there: their time put back to nought on arriving, the walk from their place was walked again, from it (item 51:
          // up to the till, back a body's length at a step to where they'd waited, and up to the till again))
          const to = (v.till ??= payOf(counters).spot.setY(0)), len = v.wait.distanceTo(to), d = v.phase === 'atTill' ? len : Math.min(len, v.t * sp)
          v.pos.lerpVectors(v.wait, to, len ? d / len : 1)
          if (v.phase === 'toTill' && len > 1e-3) v.yaw = Math.atan2(to.x - v.wait.x, to.z - v.wait.z)
          if (d >= len && v.phase === 'toTill') { v.phase = 'atTill'; v.t = 0 }
          if (v.phase === 'atTill') v.yaw = Math.atan2(counters[0].lay.x, counters[0].lay.z)
          // (their hand up to it as it's held out to them, there as it is)
          const giving = bagGo.current?.id === v.id && reaches(bagGo.current.clock)
          v.reach = giving ? Math.min(1, v.reach + step / TAKE_S.out) : Math.max(0, v.reach - step / TAKE_S.out)
          if (v.order.handed) thanked(v)
        } else if (v.phase === 'wait' && v.order.gone && !v.order.handed) {
          // (given up waiting for it (Roasting's patience, item 203): off out of the door without it, no thanks)
          v.wait = v.pos.clone()
          v.phase = 'out'; v.t = 0; v.thankS = 0; changed = true
        } else if (v.phase === 'wait') {
          v.fade = 1
          const off = v.wait.clone().sub(v.pos).setY(0), far = off.length()
          v.moving = far > 0.01
          // (a server come out to the step with their bag (no cashier at the till): turned square on to them, their hand out for it)
          const srv = waiters.current.find((w) => w.phase === 'hand' && w.box === v.id)
          if (v.moving) {
            v.pos.addScaledVector(off, Math.min(far, sp * step) / far)
            v.yaw = Math.atan2(off.x, off.z)
          } else {
            // (item 1134: turned to the till, where their bag will come from, give or take their own way of standing: a little one way, a
            // while on, a little another (they stood square on to the step, still as posts))
            if (v.t >= v.leanAt) {
              v.lean = WAIT_LEANS[Math.floor(hashOf(v.id, Math.floor(v.leanAt * 7)) * WAIT_LEANS.length) % WAIT_LEANS.length]
              v.leanAt = v.t + WAIT_TURN_S * (0.7 + 0.8 * hashOf(v.id + 3, Math.floor(v.leanAt * 5)))
            }
            const to = srv ? srv.pos : (v.side ??= tillSide(way.wait))
            v.yaw = Math.atan2(to.x - v.pos.x, to.z - v.pos.z) + (srv ? 0 : v.lean)
          }
          v.reach = srv && !v.moving ? Math.min(1, v.reach + step / TAKE_REACH_S) : Math.max(0, v.reach - step / TAKE_REACH_S)
          // (the cashier's answer to their word as they came in (item 1134), a moment after it; none at the till, none)
          if (v.hi === 1 && v.t > 0.9) {
            v.hi = 2
            if (bagsIn()) STAFF_TALK.push(crewWord(performance.now() + v.id * 0.001, COUNTER_WHO[bagSeat()] || 'role:cashier', LINES[lang].takeoutHiBack(v.rider), 2600))
          }
          // (no one to bring it (no server, the owner busy with nothing to walk), the box is at the till for them a moment after it's packed)
          if (!waiters.current.length && v.order.ready && v.t > 1.5) { v.order.taken = true; v.order.handed = true }
          if (v.order.handed) thanked(v)
        } else {
          // (item 1134: their bag in hand (`thankS`: they got it), the hand brought down with it and a little bow of thanks, still turned to
          // where it came from; then round and off)
          v.bow = v.thankS > 0 && v.t < v.thankS ? v.t / v.thankS : 0
          // (item 1409: from over the counter, their hand with it back off it, down before them and to their side (game/guests/bagGive's takeWay))
          const root = TILL_FRAME.root, body = v.takeAt && visitorObjs.current.get(v.id)?.getObjectByName('held')?.parent?.parent
          if (v.takeAt && root && body && v.reach > 0 && v.t < TAKE_S.back) {
            if (!v.home) {
              const size = folkSize(v.id), r = root.worldToLocal(body.localToWorld(HB_AT.fromArray(carriedAt(size))))
              v.home = takeWay([r.x, r.y - TILL_FRAME.top, r.z], root.worldToLocal(body.getWorldPosition(HB_AT)).x, size)
            }
            const h = alongWay(v.home, eased(v.t / TAKE_S.back), BAG_HOME)
            root.localToWorld(v.takeAt.set(h[0], TILL_FRAME.top + h[1], h[2]))
          } else v.reach = v.takeAt ? 0 : Math.max(0, v.reach - step / TAKE_REACH_S)
          // (back out of the door with it, fading on the last stretch, and no quicker than FADE_S; item 832: out through the sliding door (a
          // moment just in from it as it's slid), down the steps and out over the bed to the street, faded there)
          if (v.t >= v.thankS) {
            const by = v.cutVia ? [v.cutVia] : []
            const path = doorLead.len ? [v.wait, ...by, way.door, ...[...doorLead.pts].reverse()] : [v.wait, ...by, way.door]
            const len = pathLength(path), raw = (v.t - v.thankS) * sp, fadeOver = doorLead.len ? 0.3 : 0.9
            // (item 1219: their moment at it DOOR_PULL_BACK further in than just in from it, as the customers' (stood there they were half out
            // through its shut leaves), and held at it as it's slid open for them (DOOR_BOUND, the door's: stood still, it didn't know they
            // were going, and opened only as they set off again, their front in its leaves before it was open), till they're out past it)
            const stopAt = Math.max(0, len - doorLead.len - DOOR_PULL_BACK)
            const d = Math.min(len, doorLead.len ? withPause(raw, stopAt, DOOR_SLIDE_S * sp) : raw)
            // (item 1462: whoever's on their way in through it let by first, stood there)
            if (raw < stopAt) v.doorWait = 0
            else if (doorLead.len && raw < stopAt + DOOR_SLIDE_S * sp && doorWaits(true, v.doorWait ?? 0)) { v.t -= step; v.doorWait = (v.doorWait ?? 0) + step }
            const vg = visitorObjs.current.get(v.id)
            if (vg) { if (doorLead.len && d >= stopAt - 0.05 && d < len - doorLead.len + 0.45) DOOR_BOUND.add(vg); else DOOR_BOUND.delete(vg) }
            const { p, dir } = alongPath(path, d)
            onWay(vg, path, d, false, doorLead.len ? stopAt : undefined)
            v.pos.copy(p).setY(0)
            v.yaw = Math.atan2(dir.x, dir.z)
            if (len - d < fadeOver) v.fadeT += step
            v.fade = Math.max(0, Math.min(1, Math.max((len - d) / fadeOver, 1 - v.fadeT / FADE_S)))
            if (d >= len && v.fade <= 0) { v.order.gone = true; visitors.current.delete(v.id); changed = true }
          }
        }
        const g = visitorObjs.current.get(v.id)
        if (g) {
          g.position.copy(v.pos)
          // (item 1134: and as far aside as they've stepped for whoever's passing them (the crowd's, above): they weren't in it, and those paying
          // walked through them, they through each other)
          const off = crowd.current.off.get(visitorKey(v.id))
          if (off) { g.position.x += off.x; g.position.z += off.z }
          // (turned to the way they face a moment at a time: set at once, they spun round as they took their bag and went)
          g.rotation.y = turnToward(g.rotation.y, v.yaw, step * 1.5)
          // (up and down the sliding door's steps as the seated ones (item 832: they walk them now); item 1431: and by the till drawn off the genkan's edge,
          // which was up to 0.08 in them all the while they waited there, and as they bowed)
          standGuest(counters, g, v.id, step, thanksLean(v.bow ?? 0))
        }
      }
      // (the stand: with someone at the counter, the first bag on it whose customer's waiting turned round for, taken up and brought round, and (its
      // customer called up to where those paying stand) held out at the counter's open end into their hand; nobody there, what's on it given out at once)
      // (item 1409: whose it is with two at the counter, its times and its ways: game/guests/bagGive)
      {
        const S = TAKEOUT_STAND, places = bagSlots.current, fb = frame.current, root = TILL_FRAME.root
        const giveNow = (id: number) => { const v = visitors.current.get(id); if (v) v.order.handed = true }
        if (TILL_STATE.k >= 0) tillTurn.current = 'pay'
        let go = bagGo.current
        // (whoever had it up from their seat, or its customer gone (the shop shut): given out, or let go)
        if (go && go.clock.h < 0 && (!root || !visitors.current.has(go.id) || !seatIn(go.me.seat))) { giveNow(go.id); go = bagGo.current = null; bagDone() }
        // (item 1403: one whose customer's still to come kept on it for them)
        const kept = (x: number) => visitors.current.has(x) || TAKEOUT.orders.some((o) => o.id === x && !o.handed && !o.gone)
        if (!bagsIn() && S.bags.some((x) => (visitors.current.get(x)?.phase ?? 'in') !== 'in')) {
          S.bags = S.bags.filter((x) => { if ((visitors.current.get(x)?.phase ?? 'in') === 'in') return true; giveNow(x); return false })
        }
        if (S.bags.some((x) => !kept(x))) S.bags = S.bags.filter(kept)
        // (each its own place on it from when it's set down, the one furthest from the chair's back first (STAND_FILL): in a row from the first, the
        // second moved over as the first was taken)
        for (const id of places.keys()) if (!S.bags.includes(id)) places.delete(id)
        for (const id of S.bags) if (!places.has(id)) places.set(id, STAND_FILL.find((k) => ![...places.values()].includes(k)) ?? 0)
        // (not while someone's paying at the till (item 203: she turned round for a bag in the middle of ringing someone up, the drawer open behind
        // her), or on their last steps up to it (`stepping`))
        // (item 1134: nor while the last one's still at the till, thanking and stepping away from it: the next, called up, walked into them)
        // (turn about with those waiting to pay, while there are any: they come up to the one place)
        // (item 1403: nor with the shop's phone ringing for whoever'd turn for it, or them on it; and one who owes for theirs called up to the till to pay first, whoever'd
        // take it there and not on the phone either: their bag turned for once they have, before anyone else's)
        if (!go && root && fb && bagsIn() && TILL_STATE.k < 0 && !stepping.current && !phoneFirst(bagSeat())) {
          const paid = S.bags.find((x) => { const v = visitors.current.get(x); return v?.phase === 'atTill' && (!v.pay || v.pay.done) })
          // (item 1403: one let in out of turn, stood at the till, before anyone: the till's taken while they are)
          const cut = S.bags.find((x) => { const v = visitors.current.get(x); return !!v?.cut && v.phase === 'wait' && !v.moving })
          // (item 1495: nor while the first in the till's line is on their way down for their shoes, or at the step in them, set off as the till would be
          // free (LINE_GOING): called up meanwhile (theirs ready only after they'd set off), they stood at the step through the takeaway's turn, the step
          // theirs, those coming in kept at the cupboard and those going out up in the room; their bag's turned for next, after them)
          const id = paid ?? cut ?? (!tillTaken.current && (!tillLine.current.length || tillTurn.current === 'pay') && !LINE_GOING.size ? S.bags.find((x) => visitors.current.get(x)?.phase === 'wait') : undefined)
          const v = id === undefined ? undefined : visitors.current.get(id), due = v && paid === undefined ? owes(v) : null
          const b = id === undefined ? null : standBags.current[places.get(id) ?? 0], me = b ? giverOf(bagSeat()) : null
          if (v && due && takesPay(due.card)) {
            const by = seatFor(due.card ? 'card' : 'cash', stoolIn())
            if (!phoneFirst(by)) {
              v.wait = v.pos.clone(); v.phase = 'toTill'; v.t = 0; v.pay = due
              tillTurn.current = 'bag'
              STAFF_TALK.push(crewWord(performance.now() + v.id * 0.001, COUNTER_WHO[by] || 'role:cashier', LINES[lang].takeoutCall, 2400))
              const at = fb.localToWorld(cashierHands(by))
              GAZE.set(v.id, { x: at.x, z: at.z, until: performance.now() + 1400 })
            }
          } else if (id !== undefined && b && me) {
            go = bagGo.current = { id, me, from: bagAt(me.seat, b), clock: newBagClock(), said: false }
            tillTurn.current = 'bag'
            // (item 1134: their eyes on whoever turns for it (theirs, they can tell), before they step up)
            const at = fb.localToWorld(cashierHands(me.seat))
            GAZE.set(id, { x: at.x, z: at.z, until: performance.now() + 1400 })
          }
        }
        const p = BAG_POSE, hb = handBag.current
        let mine = false
        if (go && root && fb) {
          const v = visitors.current.get(go.id), c = go.clock, top = TILL_FRAME.top
          // (held out once it's before them and its customer's up at the till; theirs once it's in their hand (item 1134: it was given on the clock, whether
          // they were there yet or not), whoever gave it bringing their hand home)
          if (bagStep(c, step, bagReady(go.me, go.from, c), v?.phase === 'atTill', (v?.reach ?? 1) >= 1)) { giveNow(go.id); handOff.current = { id: go.id, t: 0 } }
          bagPose(go.me, go.from, c, p)
          if (p.up && S.bags.includes(go.id)) S.bags = S.bags.filter((x) => x !== go!.id)
          if (p.up && v?.phase === 'wait') { v.wait = v.pos.clone(); v.phase = 'toTill'; v.t = 0 }
          if (p.up && v && !v.takeAt) v.takeAt = root.localToWorld(new THREE.Vector3(TAKE_AT[0], top + TAKE_AT[1], TAKE_AT[2]))
          if (c.g >= 0 && !go.said) {
            go.said = true
            STAFF_TALK.push(crewWord(performance.now() + go.id * 0.001, COUNTER_WHO[go.me.seat] || 'role:cashier', LINES[lang].takeoutHand(!!v?.rider), 2800))
          }
          // (the bag in their hand, from off the table till it's the customer's: over from under the one hand to under the other, where it'll hang from
          // their fist (HeldKraftBag), turned as it'll hang there)
          mine = p.up && c.h < 0
          if (hb && mine) {
            fb.worldToLocal(root.localToWorld(hb.position.set(p.at[0], top + p.at[1], p.at[2])))
            hb.quaternion.setFromAxisAngle(UP_Y, p.yaw).premultiply(root.getWorldQuaternion(HP_Q)).premultiply(fb.getWorldQuaternion(HP_Q).invert())
            if (p.pass > 0 && v && heldPose(v, HB_AT, HB_Q)) { hb.position.lerp(HB_AT, p.pass); hb.quaternion.slerp(HB_Q, p.pass) }
          }
          // (their hands (BAG_HANDS), their turn and their lean: roasting/crewWalk's, and the owner's)
          BAG_OVER.seat = go.me.seat; BAG_OVER.turn = p.turn; BAG_OVER.lean = p.lean; BAG_OVER.hands = p.hands
          root.localToWorld(BAG_HANDS.right.set(p.right[0], top + p.right[1], p.right[2]))
          root.localToWorld(BAG_HANDS.left.set(p.left[0], top + p.left[1], p.left[2]))
          if (c.h >= BAG_S.home) { bagGo.current = null; bagDone() }
        }
        standBags.current.forEach((b, k) => { if (b) b.visible = false; for (const at of places.values()) if (b && at === k) b.visible = true })
        if (hb) {
          const ho = handOff.current
          if (ho && fb && !mine) {
            // (item 1134: handed over, kept where it hangs in their hand till their own is drawn there (their figure's drawn again with it a
            // frame or two on): a blink of an empty hand between)
            const v = visitors.current.get(ho.id)
            ho.t += step
            if (!v || ho.t > HAND_OFF_S || bagShown(v) || !heldPose(v, HB_AT, HB_Q)) { handOff.current = null; hb.visible = false }
            else { hb.visible = true; hb.position.copy(HB_AT); hb.quaternion.copy(HB_Q) }
          } else hb.visible = mine
        }
      }
      if (changed) setVisitorList([...visitors.current.values()].map((v) => ({ id: v.id, rider: v.rider, has: v.phase === 'out' })))
      // (the bench: in to a free place on it and sat down; called to a stool, handed over where they sit; given up, out of the door)
      let benchChanged = false
      if (way) {
        for (const id of BENCH.ids) {
          if (sitters.current.has(id) || staffAtDoor()) continue
          // (a place no one's sat in or on their way to: those going out are up off theirs, and with every place counted (the bench full, one
          // going) the next in was sat on the first, on someone's lap (item 411); one just called away is still sat there till they're on
          // their way to their stool (a frame or two): theirs only if there's no other)
          const places = Array.from({ length: BENCH_SEATS }, (_, k) => k), on = [...sitters.current.values()].filter((x) => x.phase !== 'out')
          const taken = new Set(on.map((x) => x.spot)), held = new Set(on.filter((x) => !x.handed).map((x) => x.spot))
          // (nor the owner's, sat there (item 1056))
          if (BOSS_BENCH.k >= 0) { taken.add(BOSS_BENCH.k); held.add(BOSS_BENCH.k) }
          const free = places.findIndex((k) => !taken.has(k)), spot = Math.max(0, free >= 0 ? free : places.findIndex((k) => !held.has(k)))
          sitters.current.set(id, { id, phase: 'in', t: 0, fade: 0, fadeT: 0, pos: way.door.clone(), yaw: 0, spot })
          benchChanged = true
        }
      }
      for (const v of sitters.current.values()) {
        // (item 1406: waiting for a server at the bar as the customers do)
        const wo = v.phase === 'sit' ? undefined : sitterObjs.current.get(v.id)
        v.t += step * (wo ? 1 - holdAtBar(SITTER_KEY - v.id, wo.position, wo.rotation.y, step) : 1)
        const sp = SPEED * walkSpeedOf(kindOf(v.id).kind)
        // (its place on the bench where the bench is now, moved by hand or not)
        // (the marks not there for a frame (the bench put back as the shop shuts): their place as last found, not the bench's place as laid
        // before it was moved, a step off (the day's audit, 2026-11-15: one on the bench 0.84 across in a frame at 04:01))
        const laid = way?.benchSpots[v.spot], bm = BENCH_MARKS.get(v.spot), fb = frame.current
        const found = !!(laid && bm && fb)
        if (found) v.at = (v.at ?? new THREE.Vector3()).copy(fb!.worldToLocal(bm!.getWorldPosition(BENCH_AT[v.spot])))
        const at = v.at ?? laid
        if (!way || !at) { sitters.current.delete(v.id); benchChanged = true; continue }
        // (which way the bench faces, as it stands now: across its row of places, away from the wall; and a step out in front of their place, the
        // way to it and from it bending there, clear of the shoe cupboard by the wall)
        // (the bench their place is on: its first place and its last)
        const b0 = v.spot - (v.spot % BENCH_EACH), m0 = BENCH_MARKS.get(b0), m1 = BENCH_MARKS.get(b0 + BENCH_EACH - 1)
        if (m0 && m1 && fb) {
          fb.worldToLocal(m0.getWorldPosition(BENCH_A)); fb.worldToLocal(m1.getWorldPosition(BENCH_B)); BENCH_B.sub(BENCH_A)
          BENCH_B.set(-BENCH_B.z, 0, BENCH_B.x).normalize()
          v.face = (v.face ?? new THREE.Vector3()).copy(BENCH_B)
        } else if (v.face) BENCH_B.copy(v.face)
        // (never found yet: across the bench as it's laid, its yaw turned a quarter)
        else BENCH_B.set(Math.sin(BENCH_PLACE.yaw), 0, Math.cos(BENCH_PLACE.yaw))
        const before = BENCH_BEFORE.copy(at).addScaledVector(BENCH_B, 0.42)
        // (in by way of where their pair's to stand: stopped on it, out of their shoes, and up the step (item 412))
        if (v.phase === 'in' && !v.shoeAt) v.shoeAt = shoeSpotOf(v.spot, [way.door, before, at]) ?? undefined
        const walk = v.shoeAt ? [way.door, v.shoeAt, before, at] : [way.door, before, at]
        if (BENCH.up.has(v.id)) {
          // (called: up off the bench and on in to their stool from here (setShown's way in starts where they sat))
          BENCH.up.delete(v.id)
          benchFrom.current.set(v.id, v.pos.clone())
          // (their shoes off the stone into the cubby of the place they're called to, put away for them (item 203))
          const seat = guestsNow.current.find((x) => x.id === v.id)?.seat
          if (v.shoes && seat !== undefined) { SHOE_CELLS.shoes.set(seat % SHOE_CUBBIES, shoeKey(v.id)); benchShoesIn.current.add(v.id) }
          v.shoes = undefined
          v.handed = true; v.t = 0
        }
        // (kept, sat as they were, till the one walking in to the stool is there in their place: let go at once, there was a frame or two of
        // no one on the bench between)
        if (v.handed) {
          if (shownRef.current.some((x) => x.id === v.id) || v.t > 3) { sitters.current.delete(v.id); benchChanged = true }
          continue
        }
        // (sat there, or on their way to it, on none of the bench's lists (its list made afresh under them: a live update of the code, or lost),
        // or the shop shutting or past its last call: sent out, not left sat there for good (item 328, the owner's, 2026-11-18: 「還一堆客人坐著?」:
        // six still sat on the benches the next day, the shop kept from shutting by them till its last minute))
        if ((v.phase === 'sit' || v.phase === 'in') && !BENCH.gone.has(v.id) && !BENCH.up.has(v.id) &&
          (!BENCH.ids.includes(v.id) || SHOP.closing || LAST_CALL.on)) {
          BENCH.ids = BENCH.ids.filter((x) => x !== v.id)
          BENCH.since.delete(v.id)
          BENCH.gone.add(v.id)
        }
        // (sent away still on their way in: out from where they are, not from the place they never reached (the day's audit, 2026-11-15: one
        // 2.22 across in a frame at 04:01, the shop shutting, back to their place on the bench and out from there))
        if (BENCH.gone.has(v.id) && v.phase !== 'out') {
          // (back the way they came: round the corner in front of the bench again if they'd passed it)
          // (how far in they'd got, the stop at their pair as it went; past the corner in front of the bench or not)
          if (v.phase === 'in') {
            v.outFrom = v.pos.clone()
            const got = Math.min(pathLength(walk), withPause(v.t * sp, v.stepIn ?? 0, SHOE_OFF_S * sp))
            v.outVia = got > pathLength(walk.slice(0, walk.length - 1))
          }
          // (item 1431: and up off the bench, not walked out as they sat there, the seat's height off the floor)
          v.phase = 'out'; v.t = 0; v.fadeT = 0; benchChanged = true
        }
        if (v.phase === 'in') {
          // (stopped at the genkan's step a moment, out of their shoes and up onto the boards in their socks, the pair left on the stone toes out
          // (item 203: the bench is on the room's boards))
          const len = pathLength(walk), hold = SHOE_OFF_S * sp, at0 = (v.stepIn ??= v.shoeAt ? way.door.distanceTo(v.shoeAt) : stepAt(walk)), raw = v.t * sp
          const d = Math.min(len, withPause(raw, at0, hold)), { p, dir } = alongPath(walk, d)
          onWay(sitterObjs.current.get(v.id), walk, d, false, at0)
          v.bow = at0 > 0 && raw >= at0 && raw < at0 + hold ? (raw - at0) / hold : -1
          if (at0 > 0 && raw >= at0 + hold * 0.55 && !v.shoes) {
            // (the pair left where they stood, toes out, in their place in the row; item 1431: down on the genkan's rug, not as high as the room's floor, in the air)
            const spot = v.shoeAt ?? shoeSpotOf(v.spot, walk), r = shoeRow.current
            if (spot) v.shoes = { at: spot.clone().setY(genkanY(counters, spot)), yaw: r ? Math.atan2(r.toes.x, r.toes.z) : v.yaw + Math.PI }
          }
          v.pos.copy(p)
          v.yaw = turnSmooth(v.yaw, Math.atan2(dir.x, dir.z), Math.min(step, 0.1))
          v.fade = Math.min(1, d / 0.6 + v.t / FADE_S)
          if (raw >= len + hold) { v.phase = 'sit'; v.t = 0; v.bow = -1; benchChanged = true }
        } else if (v.phase === 'sit') {
          v.fade = 1
          v.pos.copy(at)
          // (sat facing into the room, their back to the wall)
          const yaw = Math.atan2(BENCH_B.x, BENCH_B.z)
          v.yaw += Math.atan2(Math.sin(yaw - v.yaw), Math.cos(yaw - v.yaw)) * Math.min(1, step * 6)
        } else {
          // (going: down onto the stone to their own pair, a moment there stepping back into them, and out of the door (item 412: they stopped
          // at the step's edge, the pair a stride off going from the row); with none down there (never got out of them), straight out)
          if (v.outShoe === undefined) v.outShoe = v.shoes ? v.shoes.at.clone().setY(0) : null
          const sh = v.outShoe
          const back = v.outFrom ? [v.outFrom, ...(v.outVia ? [before] : []), ...(sh ? [sh] : []), way.door] : [at, before, ...(sh ? [sh] : []), way.door]
          const len0 = pathLength(back)
          v.stepOut ??= sh ? pathLength(back.slice(0, back.length - 1)) : len0
          const on = v.stepOut
          const hold = (v.outHold ??= sh ? SHOE_OFF_S * sp : 0), raw = v.t * sp, len = len0 + hold
          const d = Math.min(len0, withPause(raw, on, hold)), { p, dir } = alongPath(back, d)
          onWay(sitterObjs.current.get(v.id), back, d, false, on)
          v.bow = hold > 0 && raw >= on && raw < on + hold ? (raw - on) / hold : -1
          if (v.shoes && raw >= on + hold * 0.55) v.shoes = undefined
          v.pos.copy(p)
          v.yaw = turnSmooth(v.yaw, Math.atan2(dir.x, dir.z), Math.min(step, 0.1))
          if (len - raw < 0.9) v.fadeT += step
          v.fade = Math.max(0, Math.min(1, Math.max((len - raw) / 0.9, 1 - v.fadeT / FADE_S)))
          if (raw >= len && v.fade <= 0) { BENCH.gone.delete(v.id); sitters.current.delete(v.id); benchChanged = true }
        }
        const g = sitterObjs.current.get(v.id)
        if (g) {
          g.position.copy(v.pos)
          // (and as far aside as they've stepped for whoever they're passing (the crowd's, above); sat down, what's left of it eases back to
          // nothing there, not snapped away)
          const off = crowd.current.off.get(SITTER_KEY - v.id)
          if (off) { g.position.x += off.x; g.position.z += off.z }
          // (shown once they're where they are: put in the scene between this and the frame's drawing, they were drawn a frame at the
          // bar's middle first, a flash there as each came (item 242))
          if (!placedOnce.has(g)) { placedOnce.add(g); g.visible = true; g.rotation.y = v.yaw }
          // (and those on the bench as they sit down, get up and go)
          g.rotation.y = turnToward(g.rotation.y, v.yaw, step * 1.5)
          // (a little bow at the step, down to their shoes)
          // (item 1463: from their feet the way they face, their figure's stoop: their group was tipped over the bar's x, forward only as far
          // as they happened to face along it (a sixth of their bowing aside))
          v.stoop = v.bow !== undefined && v.bow >= 0 ? 0.16 * Math.sin(Math.PI * v.bow) : 0
          if (import.meta.env?.DEV) g.userData.stoop = v.stoop
          // (item 1431: as high as they clear the genkan's floor and its edges, leant as they are: guestbar/doorStand)
          standGuest(counters, g, v.id, step, 0, v.phase === 'sit')
        }
      }
      if (benchChanged) {
        // (the places taken, for the owner let down over the bench (item 1056))
        BOSS_BENCH.taken.clear()
        for (const v of sitters.current.values()) if (v.phase !== 'out') BOSS_BENCH.taken.add(v.spot)
        setSitterList([...sitters.current.values()].map((v) => ({ id: v.id, sat: v.phase === 'sit' })))
      }
      waiters.current.forEach((w, wi) => {
        const b = waiterBoxes.current[wi]
        if (!b) return
        b.visible = w.phase === 'toTill' || w.phase === 'hand' || w.phase === 'toStand' || w.phase === 'standPut'
        if (b.visible) {
          // (on their tray, where a plate rides (trayAt, below): up on the kitchen's dais as it's held, a step lower off it; it was 2 cm into
          // the tray and never came down off the dais; item 1457: as high as the dais has them, up onto it and down off it with them)
          b.position.copy(w.pos).add(TRAY_OFF.fromArray(HELD_AT).setY(HELD_AT[1] + 0.02).multiplyScalar(STAFF_SCALE).applyAxisAngle(UP_Y, w.look ?? w.yaw))
          // (not down into the genkan with the step's edge under them: they stand on the step up, the room's floor, as they hand it over)
          b.position.y += daisHas(waiterObjs.current[wi])
          b.quaternion.setFromAxisAngle(UP_Y, w.look ?? w.yaw)
          // (item 1134: held out at the step, into the customer's hand as it comes out to it, where it'll hang from their fist, turned so)
          const v = w.phase === 'hand' ? visitors.current.get(w.box ?? -1) : undefined
          if (v && v.reach > 0 && heldPose(v, HB_AT, HB_Q)) {
            const e = v.reach * v.reach * (3 - 2 * v.reach)
            b.position.lerp(HB_AT, e)
            b.quaternion.slerp(HB_Q, e)
          }
        }
      })
    }
    // (glass broken on the floor whose sweeper's no longer on it (gone home, let go): free for the next)
    for (const sp of SPILLS.list) {
      const by = sp.by === null ? null : waiters.current[sp.by]
      // (item 1304: or on their way for the broom and the pan in the stock room first)
      if (sp.by !== null && (!by || by.spill !== sp.key || (by.phase !== 'sweepGo' && by.phase !== 'sweepLook' && by.phase !== 'sweep' && by.phase !== 'wipeFloor'
        && !(by.kitNext === 'sweep' && KIT_LANE.has(by.phase))
        // (item 1346: the drinks lying near it being put back first, the sweeping things still to be fetched)
        && !(by.kit === undefined && STRAY_PHASES.has(by.phase))))) sp.by = null
    }
    // (item 1329, the owner's 「外場看到第一時間應該要處理」: glass just broken on the floor: the floor's nearest to it, whatever they're about,
    // calls out at once (the staff their word to the room, keep clear; the owner serving the floor himself cross, who broke it (item 1298));
    // the first of them free goes for it straight away (the idle round's first thing, game/spills' sweeps). They'd said it only once they'd
    // walked up to it, after everything else they'd had to do)
    if (SPILLS.list.length || spillCalled.current.size) {
      for (const k of spillCalled.current) {
        let there = false
        for (const x of SPILLS.list) if (x.key === k) there = true
        if (!there) spillCalled.current.delete(k)
      }
      const f = frame.current
      for (const sp of SPILLS.list) {
        if (spillCalled.current.has(sp.key) || !f) continue
        const at = f.worldToLocal(SPILL_AT.set(sp.at[0], sp.at[1], sp.at[2]))
        let near = -1, nd = Infinity
        for (let j = 0; j < waiters.current.length; j++) {
          // (the floor's: not the second cook come out to help (H), they're back in the kitchen)
          if (j === H || !waiterObjs.current[j]?.visible) continue
          const x = waiters.current[j], d = Math.hypot(x.pos.x - at.x, x.pos.z - at.z)
          if (d < nd) { nd = d; near = j }
        }
        if (near < 0) continue
        spillCalled.current.add(sp.key)
        // (the staff: keep clear of it (sweepSay's second); once they're at it with the broom, the other two (sweepLook))
        const id = ownerServes ? 'owner' : crewAt(near)?.id
        const word = ownerServes ? LINES[lang].whoBroke(WHO_BROKE.n++) : LINES[lang].sweepSay(1)
        if (id) STAFF_TALK.push(crewWord(performance.now() + near, id, word, 2800))
      }
    }
    // (items 1299, 1303: a drink off the floor whose picker's no longer on it (gone home, called off): theirs no more, put down where it is if
    // it was in their hand, for the next)
    for (const sd of FRIDGE_STOCK.out) {
      if (sd.by === undefined || sd.sip) continue
      const by = waiters.current[sd.by]
      if (!by || (by.stray !== sd && by.stray2 !== sd) || !STRAY_PHASES.has(by.phase)) strayDown(sd)
    }
    // (item 1300: a drink of their own's empty in a bin by the sink: gone once its lid's down over it (its shutting heard); one whose drinker's
    // no longer on it (gone home, called off) gone with them; the fridge free for the next once no one's on one)
    if (OWN_BINNED.size) {
      const now = performance.now()
      for (const [sd, b] of OWN_BINNED) {
        if (now < b.at) continue
        if (now < SINK_BIN.lids[b.kind].until) { b.at = SINK_BIN.lids[b.kind].until + OWN_SHUT_MS; continue }
        OWN_BINNED.delete(sd)
        binLidSound('shut', b.mouth, 0.5)
        const i = FRIDGE_STOCK.out.indexOf(sd)
        if (i >= 0) drinkGone(i)
      }
    }
    for (let i = FRIDGE_STOCK.out.length - 1; i >= 0; i--) {
      const sd = FRIDGE_STOCK.out[i]
      if (!sd.sip || OWN_BINNED.has(sd)) continue
      const by = sd.by === undefined ? undefined : waiters.current[sd.by]
      if (!by || by.sip !== sd || !OWN_PHASES.has(by.phase)) drinkGone(i)
    }
    if (OWN_SIP.by !== null) { const by = waiters.current[OWN_SIP.by]; if (!by || !OWN_PHASES.has(by.phase)) OWN_SIP.by = null }
    // (one of the staff at it as the shop's being left: the night's shutting waits for them (App's leaving poll))
    if (OWN_SIP.by !== null && SHOP.leaving && waiters.current[OWN_SIP.by]?.sipOwner === false) SHOP.sipAt = performance.now()
    // (item 1349: and the floor's close-up as the shop's left: the papers taken up, the pairs and the baskets' tissues after them, to the sink,
    // washed and put away; the night's shutting waits for it, as for a drink of their own, at most CH_HOLD_MS from when the leaving began. The
    // stock keeper takes the rubbish bin's bag out once the tissues are in it (BASKETS.busy: any still in a basket, or on a hand or a tray on
    // its way to the bin): waiting for all of it, the pairs' washing and putting away as well, he set off 8 s later)
    {
      const now = performance.now()
      if (!SHOP.leaving) { closeFrom.current = -1; BASKETS.busy = false }
      else {
        if (closeFrom.current < 0) closeFrom.current = now
        // (item 1407: and their cloths washed and hung up)
        const left = !!given && !ownerServes && waiters.current.some((x, j) => j !== H && !!servers[j] && !x.out && (x.phase !== 'idle' || closeNext(j) >= 0 || chFor(j) || ragLeft(j)))
        const hold = left && now - closeFrom.current < CH_HOLD_MS
        if (hold) SHOP.sipAt = now
        let tissues = waiters.current.some((x) => (x.chBalls ?? 0) > 0 || (x.chHand ?? 0) > 0)
        if (!tissues) for (const v of BASKETS.n.values()) if (v > 0) { tissues = true; break }
        BASKETS.busy = hold && tissues
      }
    }
    // (item 1304: a set of the sweeping things whose holder's let it go (gone, back at their place): back on its stand. Who holds the stock
    // room's lane, out of it once they're past the aisle before its doorway on their way out; the stock keeper kept stood aside while one does
    // (STORE_PASS), and the noren pushed aside the way they're going as they go through its doorway)
    for (let k = 0; k < SWEEP_KIT.by.length; k++) {
      const by = SWEEP_KIT.by[k], hw = by === null ? undefined : waiters.current[by]
      if (by !== null && (!hw || hw.kit !== k || hw.phase === 'idle')) {
        if (hw && hw.kit === k) { hw.kit = undefined; hw.kitNext = undefined; hw.kitGlass = false }
        SWEEP_KIT.by[k] = null
        SWEEP_KIT.out[k] = false
      }
    }
    // (item 1407: a cloth whose holder's let it go (a server gone, the owner serving the floor himself; whoever swept back from it) on its hook again)
    for (const c of CLOTHS.list) {
      if (c.by < 0) continue
      const hw = waiters.current[c.by]
      if (hw && (c.kind === 'floor' ? FLOOR_CLOTH.has(hw.phase) : !ownerServes && c.by !== H && !!servers[c.by] && !!hw.arrived)) continue
      c.by = -1
      if (c.kind === 'table') c.used = 0
    }
    clothsHeld(CLOTHS.list, minutesNow())
    {
      let lane = false, taken = false, push = 0, dir = 1
      const sl = storeLane
      for (const w of waiters.current) {
        if (w.inLane && !KIT_LANE.has(w.phase) && ((w.phase !== 'sweepGo' && w.phase !== 'tidyGo' && w.phase !== 'back' && w.phase !== 'strayGo' && w.phase !== 'prepGo') || rampedAlong(w.t, w.len) >= (w.laneOut ?? 0) + 0.2)) {
          w.inLane = false
          w.laneOut = undefined
        }
        if (!w.inLane) continue
        lane = true
        // (item 1407: in it, or at its doorway: not yet, still on their way along the aisle)
        if ((w.phase !== 'kitGo' && w.phase !== 'clothGo') || w.len - rampedAlong(w.t, w.len) < LANE_NEAR) taken = true
        if (sl && Math.hypot(w.pos.x - sl.mid.x, w.pos.z - sl.mid.z) < 0.3) {
          const yaw = w.look ?? w.yaw
          push = 1
          dir = Math.sin(yaw) * sl.in.x + Math.cos(yaw) * sl.in.z >= 0 ? 1 : -1
        }
      }
      if (lane) STORE_PASS.until = performance.now() + 600
      LANE_TAKEN.on = taken
      STORE_STATE.walk = push
      STORE_STATE.walkDir = dir
    }
    // (item 1133, its third batch: where each of the staff walking is now and how they went since the frame before (the plater's moved
    // already this frame, the servers next), for keeping back behind one another (followHold); no one's keeping back yet this frame)
    // (item 1459: the gates' lines in the world, for the commuters' ways (commuteWalk's tripStep))
    if (frame.current && gateLines.length) gateLinesToWorld(gateLines, frame.current.matrixWorld)
    {
      const sg = staffGoing.current
      // (item 1133, its seventh batch: this frame's count, for who's lately stepped aside for those coming at them (headOnStep); which way
      // they stepped for whom forgotten a while after they're by)
      const ht = ++headTick.current
      // (item 1133: the kitchen's note of the pieces on a tray, of those on one still (carryTo))
      for (const key of CARRIED_NODES.keys()) if (!SERVICE.carried.has(key)) CARRIED_NODES.delete(key)
      if ((ht & 63) === 0) for (const [key, v] of headSide.current) if (v.at < ht - 30) headSide.current.delete(key)
      const note = (k: number, p: THREE.Vector3, shown: boolean) => {
        const ho = headOff.current.get(k), hx = p.x - (ho?.x ?? 0), hz = p.z - (ho?.z ?? 0)
        let s = sg.get(k)
        if (!s) { s = { x: p.x, z: p.z, vx: 0, vz: 0, shown, behind: -1, waitedAt: -1e9, hx, hz, hvx: 0, hvz: 0 }; sg.set(k, s) }
        if (step > 0 && shown && s.shown) { s.vx = (p.x - s.x) / step; s.vz = (p.z - s.z) / step; s.hvx = (hx - s.hx) / step; s.hvz = (hz - s.hz) / step }
        else { s.vx = 0; s.vz = 0; s.hvx = 0; s.hvz = 0 }
        s.x = p.x; s.z = p.z; s.hx = hx; s.hz = hz; s.shown = shown
        // (the plater's own, as they walked this frame, kept)
        if (k !== PLATER_KEY) s.behind = -1
      }
      waiters.current.forEach((w, wi) => note(wi, w.pos, !!waiterObjs.current[wi]?.visible))
      note(PLATER_KEY, platerRun.current.pos, !!platerObj.current?.visible)
      // (item 1133, its fifth batch: and the cooks stood at their work: the kitchen's people less the servers, in the kitchen, still since
      // the frame before)
      const fb = frame.current, sc = standingCooks.current
      let n = 0
      // (item 1133, its seventh batch: and all those a walker steps aside for (headOnStep): the staff going, where their ways have them (not
      // one leaping, a phase begun somewhere else); the cooks walking in the kitchen; the stock keeper)
      const hos = headOthers.current
      let h = 0
      const other = (key: number, x: number, z: number, vx: number, vz: number, steps: boolean, id?: unknown, bar = false) => {
        const e = hos[h] ?? (hos[h] = { key: 0, x: 0, z: 0, vx: 0, vz: 0, steps: false, trip: false, bar: false })
        e.key = key; e.x = x; e.z = z; e.vx = vx; e.vz = vz; e.steps = steps; e.trip = typeof id === 'string' && !!COMMUTERS.get(id)?.trip; e.bar = bar
        h++
      }
      if (STAFF_PASS.on) for (const [k, s] of sg) if (s.shown && s.hvx * s.hvx + s.hvz * s.hvz < WALK_MOST * WALK_MOST) other(k, s.hx, s.hz, s.hvx, s.hvz, true, undefined, atBar(k))
      if (fb && (STAFF_PAST.on || STAFF_PASS.on)) for (const o of KITCHEN_FOLK) {
        if (!o.visible || !o.parent || waiterObjs.current.includes(o as THREE.Group)) continue
        fb.worldToLocal(o.getWorldPosition(PAST_AT))
        const was = cookWas.current.get(o)
        if (!was) { cookWas.current.set(o, { x: PAST_AT.x, z: PAST_AT.z }); continue }
        const still = step > 0 && Math.hypot(PAST_AT.x - was.x, PAST_AT.z - was.z) < STAND_V * step
        const vx = step > 0 ? (PAST_AT.x - was.x) / step : 0, vz = step > 0 ? (PAST_AT.z - was.z) / step : 0
        was.x = PAST_AT.x; was.z = PAST_AT.z
        if (!inKitchenArea(PAST_AT)) {
          // (item 1393: out on the floor, on their way in or out with the shop open: those at work there step aside for them too)
          if (STAFF_PASS.on && !still && o !== platerObj.current && vx * vx + vz * vz < WALK_MOST * WALK_MOST) other(COOK_KEY + o.id, PAST_AT.x, PAST_AT.z, vx, vz, false, o.userData.staffId)
          continue
        }
        if (still) {
          if (!STAFF_PAST.on) continue
          const e = sc[n] ?? (sc[n] = { x: 0, z: 0 })
          e.x = PAST_AT.x; e.z = PAST_AT.z; e.o = o
          n++
        }
        // (item 1133, its seventh batch: walking, at a walk; the plater's among the staff going already)
        else if (STAFF_PASS.on && o !== platerObj.current && vx * vx + vz * vz < WALK_MOST * WALK_MOST) other(COOK_KEY + o.id, PAST_AT.x, PAST_AT.z, vx, vz, false, o.userData.staffId)
      }
      standingN.current = n
      // (item 1133, its seventh batch: and the stock keeper (they walked through one of them coming the other way out on the floor))
      const so = STOCKER_FIG.o, sw = stockerWas.current
      if (fb && so?.visible && so.parent) {
        fb.worldToLocal(so.getWorldPosition(PAST_AT))
        const vx = sw.seen && step > 0 ? (PAST_AT.x - sw.x) / step : 0, vz = sw.seen && step > 0 ? (PAST_AT.z - sw.z) / step : 0
        sw.x = PAST_AT.x; sw.z = PAST_AT.z; sw.seen = true
        if (STAFF_PASS.on && vx * vx + vz * vz < WALK_MOST * WALK_MOST) other(STOCKER_KEY, PAST_AT.x, PAST_AT.z, vx, vz, false, stocker?.id)
      } else sw.seen = false
      headOthersN.current = h
    }
    // (item 1237: the bar bare whenever the shop's shut for the night: as the page opens with it shut (a new page's papers were all down, and
    // the getting ready took each up and laid another, as if swapping them), and as the night begins, the shop no longer open and its
    // leaving over (every one taken up by then: whoever was cut short, the shop shut at the latest 40 s after they set off). `open` is the
    // shop's being run (App's ai), true all through the leaving: false only a frame or two after SHOP.leaving, once it's redrawn. Wiped again
    // only in the getting ready)
    const on = open || SHOP.leaving
    if (seats.length && (SHIKI.fresh || (shikiOn.current && !on))) {
      if (!on) {
        for (let s = 0; s < seats.length; s++) SHIKI.away.add(s)
        SHIKI.wiped.clear()
        SHIKI.swept.clear()
        SHIKI.swap.clear()
        SHIKI.used.clear()
      }
      SHIKI.fresh = false
    }
    shikiOn.current = on
    ballAt.shown.fill(false)
    waiters.current.forEach((w, wi) => {
      // (item 1393: a floor place with nobody at it)
      if (!ownerServes && wi !== H && !servers[wi]) return
      const home = homeOf(wi)
      // (coming in as the shop opens: in at the front door, along the aisle and through their gate to their place, each at their own
      // moment, unseen before it; no work till they're there)
      if (!ownerServes && !w.arrived && wi !== H) {
        const o = waiterObjs.current[wi], id = servers[wi]?.id ?? `server${wi}`
        if (!w.in) {
          // (item 1117: as the shop opens, or each at their own time of the day's getting ready before it (game/shopState's comeInNow); not
          // yet: unseen, at home still; come while the time was skipped over, there at their place)
          const how = comeInNow(id, minutesNow())
          if (how === 'wait') { if (o) o.visible = false; return }
          if (o && how === 'walk') {
            const way = [home.at.clone(), ...home.way.slice(1).map((v) => v.clone()), ...(home.counter ? [aisleCorner(counters[home.counter])] : []), doorOf(counters)]
            way.push(...doorOutOf(counters))
            w.in = makeTrip(id, 'in', commuteWay(way).reverse(), SHOP.open && !LATE_IN.has(id) ? delayOf(id, SHOP.day + 0.5) * 0.8 + 0.8 : 0.2, paceOf(id))
          } else {
            w.arrived = true
            clockIn(id, minutesNow())
            if (o) o.visible = true
            // (item 1407: the doors open already: their cloth on them)
            if (open) giveCloth(wi)
          }
        }
        if (w.in && offToday(wi) && mayTurnBack(id)) {
          // (item 1393: off today before they're in at their place: turned back the way they came, walked out below)
          w.out = turnBack(w.in)
          w.in = undefined
          w.arrived = true
          SHOP.walking.add(id)
        } else if (w.in && o) {
          walkCommute(o, w.in, w)
          if (!w.in.done) return
          walked(o)
          w.in = undefined
          w.arrived = true
          w.pos.copy(home.at)
          w.yaw = home.yaw
        }
      }
      // (nothing to do just now, or at something: for how they tire (game/shopState's STAFF_IDLE, data/staff's activityOf))
      if (!ownerServes && wi !== H) idleTick(servers[wi]?.id, (w.phase === 'idle' || w.phase === 'toWait') && w.run === null && !SHOP.leaving, dt)
      // (item 845: the second cook busy while he's out; at the board his own figure's (CrewWalk) is the one that tells)
      else if (wi === H && aide && HELPER_OUT.id === aide.id) idleTick(aide.id, false, dt)
      const duty = ownerServes ? 'all' : dutyOf(wi, nServers)
      // (the tray at their hands wherever they are: its height is as it's held standing up on the kitchen's dais, so down on the customers'
      // floor it comes down the dais's step with them (it stayed up, a plate riding 14 cm over their hands out on the floor))
      // (item 1392: as their figure draws it: up the dais's step with them as their figure is put up it (below, `o.position.y`), and down in
      // the genkan as it is; and at its floor's top (TRAY_SEAT). It was a step under the figure's tray on the dais and off it alike (the
      // figure's on the floor off it; this, the dais's height less a step): what was set on it was drawn under its floor, a plate in its
      // rim and under it, the round's pairs, rests and soy dishes under it, the hand on its rim 5 cm below it)
      const onDais = () => {
        const d = DAIS_D.copy(w.pos).sub(counters[0].at), a = d.dot(counters[0].along), l = d.dot(counters[0].lay)
        return a > kitchen.along[0] && a < kitchen.along[1] && l > kitchen.lay[0] && l < kitchen.lay[1]
      }
      // (item 691: up on the step stool with them too, as it lifts their figure (eased, stoolLift): left out, what was on the tray stayed down a
      // stool's height under it as they stood at the sink and the first steps off it, 0.3 m, the Tester window's 690)
      // (item 1406: or put down on the bar beside a place they clear, `trayOff` from them)
      const trayAt = () => w.pos.clone().add((w.trayOff ? TRAY_OFF.set(w.trayOff[0], TRAY_SEAT * STAFF_SCALE, w.trayOff[1]) : TRAY_OFF.fromArray(OBON_AT).setY(TRAY_SEAT).multiplyScalar(STAFF_SCALE))
        .applyAxisAngle(UP_Y, w.look ?? w.yaw)).add(TRAY_UP.set(0, (w.lift ?? 0)
          + (waiterObjs.current[wi] ? (standOf(waiterObjs.current[wi]!)?.y ?? 0) + (stoolLifts.current.get(waiterObjs.current[wi]!) ?? 0) : 0), 0))
      const run = () => runs.current.find((x) => x.key === w.run)
      // (their way bent in past what stands out from the first counter's wall (item 387: aisleSqueeze); the way back's walked from its end,
      // where they are: bent from there)
      // (item 1406: `side`: sideways along the bar, facing it)
      const go = (path: THREE.Vector3[], phase: WaiterPhase, side = false) => {
        w.side = side; w.offBar = AT_SQUARE.has(w.phase); w.queued = 0
        // (item 1057: the owner serving the floor himself, setting off from his place (hidden there till now))
        const setsOff = ownerServes && w.phase === 'idle'
        const c0 = counters[0], line = -aisleOf(c0)
        const zones = stoolLine && wallKeep.current.boxes.length ? aisleSqueeze(wallKeep.current.boxes, line, stoolLine.back, SERVER_HALF) : []
        const back = phase === 'back'
        // (items 1031, 1034: down the middle of the kitchen's narrow ways, the gate's way in by the till counter's end among them; item 1380: not
        // the owner's ways for a drink of his own, laid for him already (hisWay: his head and his belly kept off what's by them): moved to the
        // crew's middle, he came back from the fridges by the plate rack's side of it, his head 2 cm into the rack)
        const mid = w.sipOwner && (phase === 'sipGo' || phase === 'sipBinGo') ? path : narrowWay(path)
        const bent = squeezePath(back ? [...mid].reverse() : mid, c0, line, zones)
        // (item 675: back from tipping what they cleared into the sink, their tray picked up off its top and lowered as they go; item 689: and
        // from washing up there, their hands up out of it over its top a step before they come down to their sides (let down at once, the
        // hands went through its cabinet as they turned away from it, 13 cm))
        w.fromSink = (back && (w.phase === 'drop' || w.phase === 'chTip' || w.phase === 'wash' || w.phase === 'handwash' || w.phase === 'skWash' || w.phase === 'clothWash'))
          // (item 1349: and the pairs washed by hand at it, off to the cabinet with them)
          || (phase === 'unloadCarry' && w.phase === 'chWash')
          // (and off to the racks with the washer's or the basket's plates on it (item 689: held at their waist, it was in the cabinet as they
          // took them out, 7.5 cm): taken up over the top, lowered on the way)
          || (phase === 'unloadCarry' && (w.phase === 'unloadTake' || w.phase === 'basketTake'))
          // (and the washed skewers carried off to their holder: up out of the basin over the top first, the bundle with the hands)
          || (phase === 'skHolderGo' && w.phase === 'skWash')
        w.path = back && bent !== mid ? bent.reverse() : bent; w.len = pathLength(w.path); w.phase = phase; w.t = 0
        // (item 722: off from waiting by the takeaway stand: a way begun at their place inside their gate (the ways out all are) set off on
        // from the stand, round what's in the kitchen, straight on to its next turn (back in to their place first, they passed the stand again:
        // the way to the chef goes round the cook table's end by it); one begun where they stand is from there already)
        if (w.waitAt && phase !== 'toWait') {
          w.waitAt = undefined
          const flatTo = (a: THREE.Vector3, b: THREE.Vector3) => Math.hypot(a.x - b.x, a.z - b.z)
          if (!back && w.path.length && flatTo(w.path[0], home.at) < 0.05 && flatTo(w.pos, home.at) > 0.05) {
            const rest = w.path.length > 1 ? w.path.slice(1) : w.path
            w.path = [...kitchenRoute(w.pos, rest[0]).slice(0, -1), ...rest]
            w.len = pathLength(w.path)
          }
        }
        // (item 1057, the owner's 「當我把老闆位移時，我再把玻璃瓶飲料類打碎，它會瞬間順移」: the one at the fire let down a step off his place (on
        // his round's line), this figure of him set off from his place and that one hidden: 1.4 m in a frame. From where he's drawn, round
        // what's in the kitchen to the way's next turn)
        if (setsOff && !back && w.path.length) {
          const at = bossNow(), flat = (a: THREE.Vector3, b: THREE.Vector3) => Math.hypot(a.x - b.x, a.z - b.z)
          if (flat(at, w.pos) > 0.05) {
            const rest = flat(w.path[0], w.pos) < 0.05 && w.path.length > 1 ? w.path.slice(1) : w.path
            w.path = [...kitchenRoute(at, rest[0]).slice(0, -1), ...rest]
            w.len = pathLength(w.path)
            w.pos.copy(at)
          }
          // (item 1386: and turned as that one stood, turning to his way from there: shown at once as this one last stood, turned another way,
          // through his own eyes the view swung round)
          const yaw = bossYaw()
          if (yaw !== null) w.look = yaw
        }
        // (item 1386, the owner's 「剛剛老闆去喝飲料的時候，我再切老闆視角發現有BUG!」: and back to where that one stands, not his serving place
        // inside the gate: from a drink of his own, of a morning with the shop shut, the way back ended 1.5 m short of him at the fire, and he
        // was shown there at once as the floor let him go)
        if (ownerServes && wi !== H && back && w.path.length) {
          const at = bossNow(), flat = (a: THREE.Vector3, b: THREE.Vector3) => Math.hypot(a.x - b.x, a.z - b.z)
          if (flat(at, w.path[0]) > 0.05) {
            const rest = flat(w.path[0], home.at) < 0.05 && w.path.length > 1 ? w.path.slice(1) : w.path
            w.path = [...kitchenRoute(at, rest[0]).slice(0, -1), ...rest]
            w.len = pathLength(w.path)
          }
        }
        // (item 1380: the owner off for a drink of his own, his way across the kitchen laid for him from where he sets off (hisWay): the crew's,
        // from where he stands at the fire pushed out of the cook table at its far end, went a metre the wrong way first and back; and his way
        // back to the fire from it so too; off to anything else, his hands' way as it was before it (handsBack))
        if (ownerServes && wi !== H) {
          if (!phase.startsWith('sip') && !(back && sipHandsKept.current !== undefined)) handsBack()
          else if ((phase === 'sipGo' || back) && w.path.length > 2) { w.path = hisWay(w.path, true); w.len = pathLength(w.path) }
        }
        w.homeTurn = undefined
        w.still = 0
      }
      const walk = (then: () => void) => {
        // (from a standstill they pick up their pace over the first fifth of a second, not off at full speed at once (item 183, the owner's:
        // "the staff are far too stiff"))
        let d = rampedAlong(w.t, w.len)
        let { p, dir } = alongPath(w.path, d)
        // (item 1406: slowing down over the last of the way up to the bar, getting going over the first of it from it with their tray coming up
        // off it, and slower sideways along it (barWipe): that much of their time taken back)
        const pace = (w.side ? sidePace(w.len - d) : INTO_SQUARE.has(w.phase) ? slowIn(w.len - d) : 1) * (w.put && w.offBar && !w.side ? slowOut(d) : 1)
        const mine = adv * pace
        if (pace < 1) { w.t = Math.max(0, w.t - (adv - mine)); d = rampedAlong(w.t, w.len); ({ p, dir } = alongPath(w.path, d)) }
        // (item 1406: and not in to a place whose stool's still out, its customer just up off it: on the aisle behind it till it's in)
        const last = w.path.length - 1
        const leg = INTO_SQUARE.has(w.phase) && !w.side && last > 0 ? Math.hypot(w.path[last].x - w.path[last - 1].x, w.path[last].z - w.path[last - 1].z) : 0
        const stool = leg > 0 && w.seat >= 0 && SEAT_PULL.has(w.seat)
        // (item 659 d's next: the owner on his way home just ahead of them, on their line: slowed behind him, at a stand at a body's width,
        // so what they carry stays where it is on the tray (they're not pushed aside); stood, the stand-aside steps them off his way. No
        // longer than SERVER_HOLD_MOST at a time)
        // (item 1133, its third batch: and a body's length behind one of the staff walking just ahead of them the same way)
        // (item 1406: and a step short of another at the bar with no room to go by behind them)
        // (item 1459: and a step outside one of the bar's gates while someone's coming through it the other way, or just ahead the same way)
        const gateWait = w.side ? 0 : gateHold(wi, w.path, d, step)
        const hold = Math.max(BOSS_BED.passing && !ownerServes ? serverHold(p, dir, wi, adv) : 0, followHold(p, dir, wi), w.side ? 0 : holdAtBar(-1 - wi, p, Math.atan2(dir.x, dir.z), adv), gateWait)
        if (hold > 0) { w.t = Math.max(0, w.t - mine * hold); d = rampedAlong(w.t, w.len); ({ p, dir } = alongPath(w.path, d)) }
        // (item 1133: another server stood where this way ends, or nearer it on their own way there (two sent to the one place: the pass, the
        // rice, the sink): they stop a body's length short of it and wait for them to step off it (they stood in each other there); a while
        // at most (QUEUE_MOST), in case the other's there to stay)
        else if (w.len > 0 && (w.queued ?? 0) < QUEUE_MOST && ((d > w.len - STAFF_R && placeTaken(wi, w)) || (stool && d > w.len - leg))) {
          w.queued = (w.queued ?? 0) + adv
          // (item 1133, its third batch: in line for it, the next a body's length behind them (followHold))
          const g = staffGoing.current.get(wi)
          if (g) g.waitedAt = performance.now()
          w.t = Math.max(0, w.t - mine); d = rampedAlong(w.t, w.len); ({ p, dir } = alongPath(w.path, d))
        } else if (d <= w.len - STAFF_R && !stool) w.queued = 0
        onWay(waiterObjs.current[wi], w.path, d)
        if (!w.side) {
          // (item 1133, its fifth batch: by a cook stood at their work, a step aside from them)
          const po = pastStep(p, dir, d, w.len, wi, step)
          p.x += po.x; p.z += po.z
          // (item 1133, its seventh batch: one of the staff coming at them on their line: each to their own side)
          const ho = headOnStep(p, dir, d, w.len, wi, step, gateWait >= 1 && GATE_SWITCH.wait)
          p.x += ho.x; p.z += ho.z
        }
        w.pos.copy(p)
        // (item 1145: a short first leg off a sharp turn (stepping back out from beside a customer to the aisle) walked turning to the next)
        const pv = STAFF_PIVOT.on ? pivotDir(w.path, d, false, PIVOT_DIR, w.offBar ? OFF_BAR : STEP_OUT) : null
        // (item 1406: facing the bar as they go sideways along it, and over the first step back from it as their tray's taken up)
        if (w.seat >= 0 && (w.side || (w.put && w.offBar && d < OFF_FACE))) faceBar(w, w.seat)
        else if (pv) w.yaw = Math.atan2(pv.x, pv.z)
        else if (dir.x || dir.z) w.yaw = Math.atan2(dir.x, dir.z)
        if (d >= w.len) { w.t = 0; then() }
      }
      const face = (at: THREE.Vector3) => { w.yaw = Math.atan2(at.x - w.pos.x, at.z - w.pos.z) }
      /** at a place to clear it: its plate up off the bar onto the tray (none there any more, its paper changed all the same) */
      const takePlate = (r: PlateRun | undefined) => {
        if (r) { r.phase = 'taken'; r.from = plateAt(r.seat); faceBar(w, r.seat); if (r.ware?.chops) CHOPS_OFF.add(r.seat) }
        w.lay = undefined
        w.phase = 'clearTake'
      }
      /** (item 1406) on from where they stand at the bar at place `from` to `to` at `n`: sideways along it, the next one along and nothing in the
       * way, else by the aisle */
      const alongBar = (from: number, n: number, to: THREE.Vector3, phase: WaiterPhase) => {
        if (sideways(wi, w.pos, from, n, to)) go([w.pos.clone(), to.clone()], phase, true)
        else go(barToBar(w.pos, from, n, to), phase)
      }
      /** (item 1237) in the getting ready, done at place `from`, on to the next place no one else is on: wiping, the nearest still to wipe; laying the
       * papers, the nearest wiped and still bare. None left, or the doors opened meanwhile, back to their place (item 1407: their cloth tucked in at
       * their waist, no longer taken back to the sink's rail first) */
      const prepOn = (from: number) => {
        let n = -1
        if (!open && !SHOP.leaving && !offToday(wi)) n = w.prepLay ? layNext(wi) : wipeFrom(wi)
        if (w.prepLay || n < 0) w.pass = undefined
        if (n >= 0) {
          w.seat = n
          alongBar(from, n, w.pass ? wipeSpot(n, w.pass.dir) : squareAt(n), 'prepGo')
        } else go(upToBar(backPath(wi, from), from, w.pos), 'back')
      }
      /** (item 1407) their cloth's wiped a place */
      const wore = () => { const n = clothOf(CLOTHS.list, wi, 'table'); if (n >= 0) CLOTHS.list[n].used++ }
      /** (item 1406) sideways along the bar wiping it, facing it: on past each place while the next one's to wipe too, slowing to a stop a little
       * past the last (barWipe's PASS); the cloth drawn back to them there, then on as prepOn has it */
      const passOn = () => {
        const ps = w.pass, st = seats[w.seat]
        if (!ps || !st) { w.pass = undefined; go(backPath(wi, nearestSeat(w.pos)).slice(0, -1).concat(w.pos.clone()), 'back'); return }
        faceBar(w, w.seat)
        if (ps.done >= 0) {
          ps.done += adv
          if (ps.done >= PASS.hand) { w.pass = undefined; prepOn(w.seat) }
          return
        }
        if (open || SHOP.leaving || offToday(wi)) ps.next = -1
        ps.t += adv
        const off = ((w.pos.x - st.mid.x) * st.along.x + (w.pos.z - st.mid.z) * st.along.z) * ps.dir
        ps.v = passSpeed(ps.v, ps.next >= 0 ? Infinity : PASS.lead - off, adv)
        w.pos.addScaledVector(st.along, ps.dir * ps.v * adv)
        // (half way to the next place, this one's done; the last, as they stop)
        const nx = ps.next >= 0 ? seats[ps.next] : undefined
        const end = nx ? Math.abs((nx.mid.x - st.mid.x) * st.along.x + (nx.mid.z - st.mid.z) * st.along.z) / 2 : PASS.lead - 0.004
        if (off + ps.v * adv < end) return
        SHIKI.wiped.add(w.seat)
        wore()
        // (the doors opened meanwhile: its paper down and its setting out at once, as the others' were as they opened)
        if (open) { SHIKI.away.delete(w.seat); setNow(w.seat) }
        if (ps.next >= 0) { w.seat = ps.next; ps.next = passNext(prepAs(wi), seatsPer, passable, w.seat, ps.dir) }
        else { ps.done = 0; ps.more = !open && !SHOP.leaving && !offToday(wi) && wipeNext(wi) >= 0 }
      }
      /** (items 1299, 1303) off to the nearest drink lying on the floor that no one's on (theirs from now), along `lead` from where they are
       * (none: from their place, out through their gate and along the aisle), the `nth` of their round; false none */
      /** (item 1346) the other drink let go of (put down where it is, if it's in their hand), for the next to take up */
      const strayLet2 = () => {
        const sd2 = w.stray2
        w.stray2 = undefined
        if (sd2 && sd2.by === wi) strayDown(sd2)
        if (wi < STRAY_HELD2.length) { STRAY_HELD2[wi].set = false; STRAY_HELD2[wi].pass = false }
      }
      /** (item 1346) whether the other drink's still theirs and lying there to be taken up */
      const strayFree2 = (sd2: StrayDrink) => FRIDGE_STOCK.out.includes(sd2) && sd2.by === wi && strayReady({ ...sd2, by: undefined })
      const strayStart = (lead: THREE.Vector3[] | undefined, nth: number, pick?: StrayDrink) => {
        // (item 1346: or the one given, the one lying near broken glass)
        const at = pick ? strayStand(pick, w.pos) : null, near = pick ? (at ? { sd: pick, stand: at } : null) : strayNear(w.pos, !!stowAt)
        if (!near) return false
        near.sd.by = wi
        w.stray = near.sd; w.strayTo = undefined; w.strayPutAt = undefined; w.strayPush = undefined; w.strayN = nth
        // (item 1346: another lying near it (STRAY_REACH) with a place to go back to: theirs too, taken up on the same round in the left hand)
        strayLet2()
        const two = STRAY_ROUND.pair && wi < STRAY_HELD2.length ? strayPairOf(near.sd) : undefined
        if (two) { two.by = wi; w.stray2 = two }
        go(lead ? [...lead, near.stand] : [...backPath(wi, nearestSeat(near.stand)).slice(0, -1), near.stand], 'strayGo')
        return true
      }
      /** (items 1299, 1303) done with the drinks on the floor, or called off one (put down where it is if it's in hand): back to their place;
       * (item 1346) or, the drinks near broken glass put back first, on for the sweeping things and to the glass (strayToKit) */
      const strayEnd = () => {
        if (w.stray && w.stray.by === wi) strayDown(w.stray)
        strayLet2()
        w.stray = undefined; w.strayTo = undefined; w.strayPutAt = undefined; w.strayPush = undefined; w.strayN = undefined; w.strayOpen = undefined
        if (w.spill !== undefined && w.kit === undefined && strayToKit()) return
        go([...backPath(wi, nearestSeat(w.pos)).slice(0, -1), w.pos.clone()], 'back')
      }
      /**
       * (item 1346, the owner's 「我發現有兩個酒瓶掉地板時，老闆會分兩次來回走」: one broken before the fridges and one lying whole beside it, he
       * fetched the sweeping things, swept and wiped right beside the whole one, took them back to the stock room and only then came out again
       * for it) the glass theirs (w.spill) and the drinks lying near it put back first, their hands free: now along the aisle to the stock
       * room for a set of the sweeping things (as kitStart, from where they are), and out with it to the glass; the lane someone else's or no
       * set free, the glass let go of for the next (false)
       */
      const strayToKit = () => {
        const sp = SPILLS.list.find((x) => x.key === w.spill), k = sp && sp.by === wi && !SHOP.leaving && kitWay() ? kitFree(wi) : -1
        if (!sp || k < 0 || !storeLane) { if (sp && sp.by === wi) sp.by = null; w.spill = undefined; return false }
        SWEEP_KIT.by[k] = wi
        w.kit = k; w.kitNext = 'sweep'; w.kitGlass = false; w.inLane = true; w.laneOut = undefined
        STORE_PASS.until = performance.now() + 600
        const here = nearestSeat(w.pos)
        go([w.pos.clone(), aisleBeside(here), ...turnTo1(seats[here].counter), storeLane.aisle.clone()], 'kitGo')
        return true
      }
      /** (items 1299, 1303) on with the drink in the right hand: to its fridge (its place looked for again: the stock keeper may have filled it
       * meanwhile), or none left in either, to the stock room with it (item 1299); neither, put down */
      const strayOn = () => {
        const sd = w.stray
        if (!sd) { strayEnd(); return }
        const to = strayHome(sd), at = to ? strayPutSpot(to) : null
        if (to && at) { w.strayTo = to; go([w.pos.clone(), at], 'strayCarry') }
        else if (!strayToStore()) { strayDown(sd); strayEnd() }
      }
      /** (item 1299) no room for the drink in hand in either fridge: along the aisle to before the stock room's doorway with it (strayStowGo,
       * and on as the sweeping things are fetched); false without the stock room */
      const strayToStore = () => {
        const sl = storeLane
        if (!sl || !stowAt) return false
        // (item 1346: another in the left put down here first: one at a time into the stock room's crates)
        strayLet2()
        const here = nearestSeat(w.pos)
        w.strayTo = undefined; w.strayPutAt = undefined; w.strayPush = undefined
        go([w.pos.clone(), aisleBeside(here), ...turnTo1(seats[here].counter), sl.aisle.clone()], 'strayStowGo')
        return true
      }
      /** (item 1380, the owner's 「老闆拿飲料可以走這一道比較快，動線規劃要自然」) from their place out to the aisle beside the seat `n` and on to
       * `to`: a server through their own gate; the owner through whichever is the shorter way (for a drink, the gate at the second counter's
       * far end, right by the fridges: through the till's, by his own way out, it was round the whole bar, 30 m each way) */
      const sipOut = (n: number, to: THREE.Vector3) => {
        if (!ownerServes) return offAisle([...backPath(wi, n).slice(0, -1), to.clone()])
        let best: THREE.Vector3[] = [], far = Infinity
        homes.forEach((_, gi) => {
          const p = offAisle([...backPathOf(ownerHomeBy(gi), n).slice(0, -1), to.clone()]), d = pathLength(p)
          if (d < far) { far = d; best = p }
        })
        return best
      }
      /** (item 1380) a way along the aisle to somewhere off to its side (its last three points: along the aisle, to the seat's place on it nearest
       * there, over to there): off the aisle slantwise as it comes up beside them, not on past it to the seat's place and back (game/staff/aisleCut) */
      const offAisle = (p: THREE.Vector3[]) => {
        const n = p.length
        if (n < 3) return p
        const k = leaveAt(p[n - 3], p[n - 2], p[n - 1])
        return k === null ? p : [...p.slice(0, n - 2), ...(k > 0 ? [p[n - 3].clone().lerp(p[n - 2], k)] : []), p[n - 1]]
      }
      /** (item 1380) and a way from somewhere off the aisle's side onto it (its first three points: from there, to the seat's place on the aisle,
       * on along it): onto it slantwise ahead, not back to the seat's place first */
      const ontoAisle = (p: THREE.Vector3[]) => {
        if (p.length < 3) return p
        const k = joinAt(p[1], p[2], p[0])
        return k === null ? p : [p[0], ...(k < 1 ? [p[1].clone().lerp(p[2], k)] : []), ...p.slice(2)]
      }
      /**
       * (item 1300, the owner's 「在閉店時，會隨機觸發去拿飲料喝」) off to a fridge for a drink of their own if it's time (game/service/selfDrink):
       * the owner now and then, the shop shut and the floor his (sipDue); `after`, one of the floor's servers, their night's work done, some
       * nights before they go home (sipAfterWork); no one else at it. What they like of what's there (sipPlace), out through their gate and
       * along the aisle to stand before its fridge as to put a drink back in it. False: not now (nothing there for them: the owner looks again
       * in a while, a server not tonight)
       */
      const sipStart = (after: boolean) => {
        if (OWN_SIP.by !== null || wi >= OWN_HANDS.length || wi === H) return false
        const crew = ownerServes ? null : crewAt(wi)
        if (!ownerServes && !crew) return false
        const key = crew ? crew.id : 'owner', mins = minutesNow(), plan = sipPlanAt(OWN_SIP.plans.get(key), mins, Math.random())
        OWN_SIP.plans.set(key, plan)
        if (after ? !sipAfterWork(plan, OWN_SIP.staffNight) : !sipDue(plan, 'owner', mins, OWN_SIP.last)) return false
        const pick = sipPlace(crew ? 'staff' : 'owner', crew ? crew.look : null, ownerLate(getClock().minute))
        const stand = pick ? strayPutSpot(pick.to, STRAY_PUT_Z, crew ? STRAY_PUT_X : OWN_PUT_X) : null
        if (!pick || !stand) {
          OWN_SIP.plans.set(key, after ? { ...plan, had: SIP_MOST.staff } : { ...plan, next: mins + 30 })
          return false
        }
        OWN_SIP.by = wi
        OWN_SIP.last = mins
        if (after) OWN_SIP.staffNight = plan.night
        OWN_SIP.plans.set(key, sipHad(plan, mins, Math.random()))
        w.sip = undefined; w.sipTo = pick.to; w.sipN = Math.random() < 0.5 ? 2 : 3; w.sipOwner = ownerServes; w.sipSaid = false
        w.sipBin = undefined; w.sipOver = undefined; w.sipDrop = undefined; w.sipLanded = undefined
        // (item 1380: his hands' way as it is now, put back after (handsBack))
        if (ownerServes && sipHandsKept.current === undefined) sipHandsKept.current = OWNER_WAY.hands
        // (item 1380: the owner off the aisle to before it, out past its doors' swing (where he steps back to with it, too), to step in between
        // them once they're wide (sipIn): walked on in as they swung open, they went 2.8 cm into his head (0.62 across) and hand)
        const front = ownerServes ? strayPutSpot(pick.to, OWN_SIP_Z, OWN_PUT_X) : null
        go(sipOut(nearestSeat(stand), front ?? stand), 'sipGo')
        return true
      }
      /** (item 1300) done with a drink of their own (`done`: at the bins, back across the kitchen to their place), or called off it (one in
       * hand gone with them; from the floor back through their gate, as from a drink put back) */
      const sipEnd = (how: 'done' | 'off') => {
        const sd = w.sip
        if (sd && !OWN_BINNED.has(sd)) { const i = FRIDGE_STOCK.out.indexOf(sd); if (i >= 0) drinkGone(i) }
        if (OWN_SIP.by === wi) OWN_SIP.by = null
        const kind = w.sipBin
        w.sip = undefined; w.sipTo = undefined; w.sipN = undefined; w.sipOwner = undefined; w.sipSaid = undefined; w.sipBin = undefined
        w.sipOver = undefined; w.sipDrop = undefined; w.sipLanded = undefined
        const b = how === 'done' && kind ? binSpot(kind, 0) : null
        if (b) {
          const inner = kitchenRoute(homeOf(wi).at, b.before)
          if (!inner.length || inner[inner.length - 1].distanceTo(b.before) > 0.02) inner.push(b.before.clone())
          go([...inner, w.pos.clone()], 'back')
        } else if (onDais()) go(kitchenRoute(homeOf(wi).at, w.pos), 'back')
        else go(sipOut(nearestSeat(w.pos), w.pos), 'back')
      }
      /** (item 1300) drunk: back in through their gate and across the kitchen to the bins by the sink with the empty (a can or a bottle to the
       * recycling, a paper pack to the rubbish), to stand before them as the stock keeper does */
      const sipToBin = () => {
        const sd = w.sip, kind = sd ? binOf(emptyOf(sd.id)) : null
        const b = kind ? binSpot(kind, 0) : null
        if (!sd || !kind || !b) { sipEnd('off'); return }
        w.sipBin = kind
        // (item 1380: the owner in by whichever gate is the shorter way to the bins, the one by the fridges as a rule)
        const n = nearestSeat(w.pos)
        let best: THREE.Vector3[] = [], far = Infinity, laidFrom = 0
        for (const way of ownerServes ? homes.map((_, gi) => backPathOf(ownerHomeBy(gi), n)) : [backPath(wi, n)]) {
          const out = way.slice(0, -1).reverse()
          let cut = out.findIndex(inKitchenAt)
          if (cut < 0) cut = out.length - 1
          // (item 1380: the owner on along his own way in (laid for him, down the middle between the plate rack and the root sacks inside the gate
          // by the fridges) as long as it's heading for the bins (what's walked of it and what's left of the straight line to them no more than
          // OWN_KEEP over the straight line from where it came in), the crew's only from there: the crew's from the gate on, he went by nearer
          // the rack, his head 2 cm into it)
          else if (ownerServes) {
            const far = (p: THREE.Vector3, q: THREE.Vector3) => Math.hypot(p.x - q.x, p.z - q.z), from = far(out[cut], b.before)
            for (let k = cut + 1, run = 0; k < out.length && inKitchenAt(out[k]); k++) {
              run += far(out[k - 1], out[k])
              if (run + far(out[k], b.before) > from + OWN_KEEP) break
              cut = k
            }
          }
          const lead = out.slice(0, cut + 1), inner = kitchenRoute(lead[lead.length - 1], b.before)
          if (!inner.length || inner[inner.length - 1].distanceTo(b.before) > 0.02) inner.push(b.before.clone())
          // (off from where they drank onto the aisle ahead, and on up to before the bins)
          const p = ontoAisle([w.pos.clone(), ...lead.slice(0, -1), ...inner]), d = pathLength(p)
          if (d < far) { far = d; best = p; laidFrom = Math.max(1, p.length - inner.length) }
        }
        // (across the kitchen, the owner's laid for him, his hands drawn in along it: from where he leaves his own way in, that kept as it was
        // laid (laid again with the rest, drawn tight to the bins nearly straight on, it came back by the rack's side of the middle, as the crew's))
        go([...(ownerServes ? [...best.slice(0, laidFrom), ...hisWay(best.slice(laidFrom), true)] : best), b.stand.clone()], 'sipBinGo')
      }
      /** (item 1407, the owner's 「這裡放掛勾，掛幾條抹布，都從這拿，有需要洗滌再從流理台洗完再拿回來晾乾」) from their place to the cloths' hooks in the stock
       * room, its lane theirs from now (one at a time, as for the sweeping things) */
      const clothStart = () => {
        w.inLane = true; w.laneOut = undefined; w.washed = false; w.ragWait = undefined
        STORE_PASS.until = performance.now() + 600
        go(homeToLane(wi), 'clothGo')
      }
      /** (item 1407) done for the day (the shop shut, or off early), asked every quarter of a second they stand at their place: their cloth washed at the
       * sink if it's wiped anything, and hung up to dry. True: off to it, or waiting for the sink or the lane. Waited too long (or no hooks in the lane),
       * it's put away as it is */
      const clothAway = () => {
        const n = clothOf(CLOTHS.list, wi, 'table')
        if (n < 0) return false
        const c = CLOTHS.list[n]
        w.ragWait = (w.ragWait ?? 0) + 0.25
        if (w.ragWait <= RAG_WAIT && clothWay()) {
          if (c.used > 0) { if (sinkFree(wi)) go(kitchenRoute(home.at, sinkFront()), 'clothSinkGo') }
          else if (kitLaneFree(wi)) clothStart()
          return true
        }
        if (c.used > 0) clothWashed(c, minutesNow())
        c.by = -1
        return false
      }
      /** (item 1407) not in to the hooks after all (the lane someone else's too long with customers in, the hooks moved out of it): back to their place */
      const clothOff = () => {
        if (!SHOP.leaving && !offToday(wi)) giveCloth(wi)
        w.washed = false
        w.inLane = false
        go([...homeToLane(wi), w.pos.clone()], 'back')
      }
      /** (item 1407) done at the hooks: out along the lane, straight on to the bar with their cloth in the getting ready if there's any of it left to wipe, else
       * back to their place */
      const clothLeave = () => {
        const way = clothWay()
        w.hang = undefined; w.take = undefined; w.washed = false
        if (way) w.laneOut = pathLength(way.lane)
        const n = way && !open && !SHOP.leaving && !ownerServes && !offToday(wi) && ragLeft(wi) ? wipeFrom(wi) : -1
        if (way && n >= 0) {
          w.round = 'prep'; w.roundT = 0; w.papers = 0; w.prepLay = false; w.seat = n
          const to = w.pass ? wipeSpot(n, w.pass.dir) : squareAt(n)
          go([...way.lane.slice().reverse(), ...turnTo1(seats[n].counter), behind(to, n), to], 'prepGo')
        } else go([...homeToLane(wi), ...(way ? way.lane.slice(1) : [w.pos.clone()])], 'back')
      }
      /** (item 1407) what their cloth wants, as far as it can be seen to now (plates' nextChore): none of their own, someone else at the hooks, they wait to
       * clear a place ('wait'); to be washed, the sink someone else's, it does as it is */
      const ragNeed = (): ClothNeed | 'wait' | undefined => {
        if (ownerServes) return undefined
        const need = clothNeed(CLOTHS.list, wi)
        if (need !== 'none') return need && sinkFree(wi) ? need : undefined
        if (clothWay() && clothAny(CLOTHS.list, 'table', minutesNow()) >= 0) return kitLaneFree(wi) ? 'none' : 'wait'
        giveCloth(wi)
        return undefined
      }
      /** (item 1304) off for a set of the sweeping things (`k`, on the stand), for the glass they're on or the aisle's sweep: the lane theirs
       * from now (one at a time) */
      const kitStart = (k: number, next: 'sweep' | 'tidy') => {
        SWEEP_KIT.by[k] = wi
        w.kit = k; w.kitNext = next; w.kitGlass = false; w.inLane = true; w.laneOut = undefined
        STORE_PASS.until = performance.now() + 600
        go(homeToLane(wi), 'kitGo')
      }
      /** (item 1304) the kit moved out of the lane meanwhile (edit mode): its set back on its stand, the glass let go for the next (swept as
       * before it was there), and back to their place */
      const kitDrop = () => {
        const k = w.kit
        if (k !== undefined && SWEEP_KIT.by[k] === wi) { SWEEP_KIT.by[k] = null; SWEEP_KIT.out[k] = false }
        const sp = w.spill === undefined ? undefined : SPILLS.list.find((x) => x.key === w.spill)
        if (sp && sp.by === wi) sp.by = null
        w.kit = undefined; w.kitNext = undefined; w.kitGlass = false; w.spill = undefined; w.broom = false
        go([...homeToLane(wi), w.pos.clone()], 'back')
      }
      /** (item 1304) in from before the doorway along the lane to the stand */
      const kitIn = () => { const kw = kitWay(); if (kw) go(kw.lane, 'kitIn'); else kitDrop() }
      /** (item 1304) out from the stand with a set along the lane to what it's for: the glass they were sent for (or any other no one's on), or
       * the stretch of the aisle to sweep; nothing (swept meanwhile, the doors open): put straight back */
      const kitOut = () => {
        const kw = kitWay()
        if (!kw) { kitDrop(); return }
        const out = [...kw.lane].reverse(), what = w.kitNext
        w.kitNext = undefined
        w.laneOut = pathLength(kw.lane)
        if (what === 'sweep') {
          let sp = SPILLS.list.find((x) => x.key === w.spill)
          if (!sp && !SHOP.leaving) { sp = SPILLS.list.find((x) => x.by === null); if (sp) { sp.by = wi; w.spill = sp.key } }
          const to = sp ? spillPath(wi, sp) : null
          if (sp && to && to.length >= 2) { go([...out, ...turnTo1(seats[nearestSeat(to[to.length - 2])].counter), ...to.slice(-2)], 'sweepGo'); return }
          w.spill = undefined
        } else if (what === 'tidy' && !open && !SHOP.leaving && seats[w.seat]) { go([...out, ...turnTo1(seats[w.seat].counter), aisleBeside(w.seat)], 'tidyGo'); return }
        w.phase = 'kitPut'
        w.t = 0
      }
      /** (item 1304) the sweeping things back (item 1407: and the floor's cloth): out along the lane to their place */
      const kitDone = () => {
        w.hang = undefined; w.take = undefined
        const kw = kitWay()
        // (items 1299, 1303: the sweeping things back, a drink lying on the floor before the fridges (the owner come to glass broken there,
        // others not broken about it): out along the lane to it, and it put back, before going back)
        if (kw && !SHOP.leaving && wi !== H && strayStart([...kw.lane].reverse(), 0)) w.laneOut = pathLength(kw.lane)
        else if (kw) { w.laneOut = pathLength(kw.lane); go([...homeToLane(wi), ...kw.lane.slice(1)], 'back') }
        else go([...homeToLane(wi), w.pos.clone()], 'back')
      }
      /** (item 1381) who they are at the bins by the sink */
      const tossWho = `server${wi}`
      /** (item 1381) what of what they've cleared goes in the bins by the sink (game/staff/binRound's tossPlan: what's left on the plates, the
       * bottles and cans on the tray), and where they stand to them; null: nothing, or the bins not found (straight to the sink, as before) */
      const tossFor = (): TossJob | null => {
        const keys = new Set(w.carry ?? [])
        const taken = runs.current.filter((x) => keys.has(x.key) && x.phase === 'taken' && !x.binned)
        // (a bin's bag out with the stocker (to the front with it, a new one not yet in): its part left on the plates for the sink)
        const rubbish = SINK_BIN.out !== 'rubbish', recycle = SINK_BIN.out !== 'recycle'
        const plan = tossPlan(taken.map((r) => {
          const shown = !r.bare && !!r.glass && !!r.drink
          return { key: r.key, scraps: rubbish && !r.bare && ((r.sticks ?? 1) > 0 || (r.bones ?? 0) > 0 || !!r.tissue || !!r.balled || (shown && emptyOf(r.drink!) === 'pack')),
            empty: recycle && shown && emptyOf(r.drink!) !== 'pack' }
        }))
        const spot = plan ? tossSpot() : null
        if (!plan || !spot) return null
        return { ...plan, ...spot, scraped: 0, landed: 0, lifted: false, shut: false, held: [], heldOf: -1, bottle: [], emptyOf: -1 }
      }
      /** (item 1381) their hold on the bins let go: the lid theirs no longer (it's its own again from where it is), what's half taken up put
       * back where it lay */
      const tossLet = () => {
        const tj = w.toss
        w.toss = undefined
        if (tj) { tossPutBack(tj.held); tossPutBack(tj.bottle); tj.held.length = 0; tj.bottle.length = 0 }
        if (SINK_BIN.at?.who === tossWho) { SINK_BIN.at = null; SINK_BIN.lids.rubbish.held = null }
      }
      /** (item 1381) done at the bins, or not going in to them after all: on to the sink with the plates, out by the step before them */
      const tossOff = () => {
        const before = w.toss?.before
        // (the tray lifted on from where it is now to the sink's top (item 1381: from the lids' height, or their waist))
        w.liftFrom = w.lift ?? 0
        tossLet()
        const to = sinkFront(), inner = kitchenRoute(before ?? w.pos, to)
        go([w.pos.clone(), ...(before ? [before.clone()] : []), ...inner.slice(1)], 'clearBack')
      }
      /** (item 1381) at the step out before the bins (or waiting there): in to them if no one else is at them; waited long enough, on to the
       * sink with it all */
      const tossNext = () => {
        const tj = w.toss
        if (!tj) { tossOff(); return }
        if (!sinkBinsBusy(tossWho)) {
          // (what goes in worked out afresh: a bag taken out meanwhile (the stocker was at them) leaves its part for the sink)
          const now = tossFor()
          if (!now) { tossOff(); return }
          w.toss = now
          atSinkBins(tossWho)
          go([w.pos.clone(), now.stand.clone()], 'tossIn')
          return
        }
        if (w.phase === 'tossWait') { if (w.t > TOSS_WAIT_MOST) tossOff(); return }
        w.phase = 'tossWait'
        w.t = 0
        face(tj.stand)
      }
      /** (item 1381) a frame at the bins (guestbar/binToss): turned to them first; the rubbish lid where the hand has it (tossLid); each
       * scrape's lot taken up off its plates into the hand and let fall into the bin, each empty taken up off the tray and pushed in through
       * the hole (drawn with the hand, tossHands); at the end all that was left on the plates counted in (binThrow, the lids not lifted on
       * their own), and on to the sink */
      const tossStep = () => {
        const tj = w.toss, f = frame.current
        if (!tj || !f) { tossOff(); return }
        atSinkBins(tossWho)
        const look = w.look ?? w.yaw
        if (w.t < 0.05 && Math.abs(Math.atan2(Math.sin(w.yaw - look), Math.cos(w.yaw - look))) > TOSS_TURN_FIRST) { w.t = 0; return }
        const now = performance.now(), L = SINK_BIN.lids.rubbish, k = tossLid(tj.beats, w.t)
        if (k !== null) { L.held = k; L.heldUntil = now + 300 } else if (tj.lifted) L.held = null
        const b = tossBeatAt(tj.beats, w.t), lid = markOf('SinkBinLid'), mouth = markOf('SinkBinTop'), rec = markOf('SinkBinRecLid')
        if (!tj.lifted && b.name === 'lift') { tj.lifted = true; if (lid) binLidSound('lift', lid.getWorldPosition(SOUND_AT)) }
        if (tj.lifted && !tj.shut && (b.name === 'empty' || b.name === 'done')) { tj.shut = true; if (lid) binLidSound('shut', lid.getWorldPosition(SOUND_AT), 0.6) }
        // (each scrape's lot in hand as it's lifted off the plates; in the bin at its stroke's end, gone)
        for (let n = tj.scraped; n < tj.scrape.length; n++) {
          const sk = scrapeK(tj.beats, w.t, n)
          if (sk < SCRAPE_TAKE) break
          if (tj.heldOf !== n) {
            const objs: THREE.Object3D[] = []
            for (const key of tj.scrape[n]) {
              const r = runs.current.find((x) => x.key === key), g = runObjs.current.get(key)
              if (r && g) objs.push(...scrapsOf(g, !!r.glass && !!r.drink && emptyOf(r.drink) === 'pack', []))
            }
            holdOf(objs, tj.held)
            tj.heldOf = n
          }
          if (sk < 1) break
          goneIn(tj.held)
          tj.held.length = 0
          tj.heldOf = -1
          tj.scraped = n + 1
          for (const key of tj.scrape[n]) { const r = runs.current.find((x) => x.key === key); if (r) { r.scraped = true; if (r.balled) r.ballIn = true } }
          if (mouth) binDropSound('pack', mouth.getWorldPosition(SOUND_AT))
        }
        // (each empty in hand as it's taken up off the tray; in through the hole at its stroke's end, gone)
        for (let j = tj.landed; j < tj.empty.length; j++) {
          const ek = emptyK(tj.beats, w.t, j)
          if (ek < EMPTY_TAKE) break
          const r = runs.current.find((x) => x.key === tj.empty[j]), g = runObjs.current.get(tj.empty[j])
          if (tj.emptyOf !== j) { const bt = g ? bottleOf(g) : null; holdOf(bt ? [bt] : [], tj.bottle); tj.emptyOf = j }
          if (ek < 1) break
          goneIn(tj.bottle)
          tj.bottle.length = 0
          tj.emptyOf = -1
          tj.landed = j + 1
          if (r?.drink && rec) binDropSound(emptyOf(r.drink), rec.getWorldPosition(SOUND_AT))
        }
        if (w.t >= tossEnd(tj.beats)) {
          const keys = new Set(w.carry ?? [])
          binThrow(runs.current.filter((x) => keys.has(x.key) && x.phase === 'taken'), false)
          tossOff()
        }
      }
      const adv = step * paceOfStaff(crewAt(wi)?.id)
      w.t += adv
      // (item 1421: clearing a place, its soy dish moved off its paper and back; none to move, that gone by at once)
      dishStep(w)
      // (item 1381: taken off their way to the bins or from them by anything else (the shop shut, what they carried gone): their hold let go)
      if (w.toss && w.phase !== 'tossGo' && w.phase !== 'tossWait' && w.phase !== 'tossIn' && w.phase !== 'toss') tossLet()
      // (the customer gone meanwhile: what was being carried to them put down, and the server goes back)
      if ((w.phase === 'fetch' || w.phase === 'pickup' || w.phase === 'go' || w.phase === 'set' || w.phase === 'toBowlWith' || w.phase === 'bowlWith') && !sitting(w.seat)) {
        dropBowls((b) => !(b.server === wi && b.with))
        for (const k of w.keys) {
          SERVICE.carried.delete(k)
          SERVICE.claimed.delete(k)
        }
        w.keys = []
        const r = run()
        // (a plate carried for them and never eaten off: back on the plating place's stack, or the racks with that full)
        if (r && r.phase === 'carry') {
          runs.current = runs.current.filter((x) => x !== r)
          if (PLATING.stock < STACK_CAP) PLATING.stock += 1
          else PLATE_RACK.n = putBack(PLATE_RACK.n, 1)
          redraw()
        }
        w.run = null
        w.slot = undefined
        w.pick = undefined
        // (back over the corners already passed, from where they are: none still ahead of them)
        const walked = w.phase === 'go' || w.phase === 'fetch' ? Math.min(w.len, w.t * SERVER_SPEED) : w.len
        const passed: THREE.Vector3[] = []
        for (let i = 1, at = 0; i < w.path.length - 1; i++) {
          at += w.path[i].distanceTo(w.path[i - 1])
          if (at < walked) passed.push(w.path[i])
        }
        go(w.phase === 'set' ? backPath(wi, w.seat).slice(0, -1).concat(w.pos.clone())
          : w.phase === 'fetch' ? [home.at.clone(), ...passed, w.pos.clone()]
            : [...fetchPath(wi), ...(w.phase === 'go' ? passed : []), w.pos.clone()], 'back')
        w.seat = -1
      }
      /** (item 207) what a server's filled themself, on their tray at once (no counter between), and the filling done */
      const trayFilled = (j: BowlJob) => {
        passQ.current.push({ guest: j.guest, seat: j.seat, rice: j.rice, soup: j.soup, row: -1, server: wi, up: 1, down: 0, wait: 0 })
        bowlJob.current = null
      }
      /** (item 1098) a customer's bowls begun by this server: the clean ones out of the cabinets, over to the cooker (or the pot) for them;
       * `food`, the plating place's slot their food's ready at: claimed, to be gone for after with the bowls on the tray */
      const fillFor = (b: { guest: number; seat: number; rice: boolean; soup: boolean }, food?: number) => {
        bowlJob.current = { ...b, by: wi, server: wi, stage: b.rice ? 'rice' : 'soup', t: 0, riceFill: 0, soupFill: 0, W: null }
        takeBowlsFor(b)
        w.thenFood = food !== undefined
        if (food !== undefined) { w.slot = food; w.seat = PLATING.slots[food]!.seat }
        const to = b.rice ? riceStand() : soupFillAt().stand, path = kitchenRoute(w.pos, to)
        if (!path.length || path[path.length - 1].distanceTo(to) > 0.02) path.push(to.clone())
        go(path, b.rice ? 'toRiceFill' : 'toSoupFill')
      }
      /** the bowls filled and on the tray: out to the customer with them; (item 1098) their food ready, over to the plating place for it
       * first, the bowls either side of where its plate goes, and out with it (as with bowls taken up at the counter with it, item 207) */
      const filledOut = (j: BowlJob) => {
        trayFilled(j)
        const k = w.slot
        if (w.thenFood && k !== undefined && PLATING.slots[k]?.seat === w.seat && sitting(w.seat)) {
          w.thenFood = false
          const b = passQ.current.find((x) => x.server === wi && x.guest === j.guest)
          if (b) b.with = true
          const path = kitchenRoute(w.pos, pickupSpot)
          if (!path.length || path[path.length - 1].distanceTo(pickupSpot) > 0.02) path.push(pickupSpot.clone())
          go(path, 'fetch')
          return
        }
        // (the food gone meanwhile (its customer up and away): its slot let go, the bowls out on their own)
        if (w.thenFood) { w.thenFood = false; w.slot = undefined; w.seat = -1 }
        w.phase = 'bowlUp'; w.t = BOWL_UP_S
      }
      /** (item 207) customers' bowls waiting at the counter taken out: the oldest set, and one more for a seat at the same counter on the same
       * tray; over to the counter for them. Whether they went */
      /** (item 842, the Tester window's: in a rush the third cook alone couldn't keep up (of 54 who'd asked for rice or soup 43 had none, nine
       * tokkuri never poured; he stood idle 21 s of the evening) whether a free server lends him a hand with a customer's bowls or their
       * tokkuri, filled or poured by the server and taken straight out, as with no third cook (the paths for that already there): only while
       * he's at a job of his own and the oldest of these has waited HELP_AFTER_MS since it was asked for */
      /** (item 1029) how long the oldest of those sat at the bar has waited for their bowls, or their tokkuri (the game's minutes; -1 none) */
      const oldestWait = (kind: 'bowls' | 'sake') => {
        const now = minutesNow()
        return kind === 'bowls' ? BOWLS.want.reduce((m, x) => Math.max(m, guestSeat(x.guest) >= 0 ? now - (x.min ?? now) : -1), -1)
          : SAKE.want.reduce((m, g) => Math.max(m, guestSeat(g) >= 0 ? now - (SAKE_MIN.get(g) ?? now) : -1), -1)
      }
      const platerSwamped = (kind: 'bowls' | 'sake', second = false) => {
        if (!plater || !open || SHOP.leaving) return false
        const busy = platerRun.current.phase !== 'idle' || !!kitchenJob.current || !!sakeJob.current || !!bowlJob.current
        if (!busy) return false
        // (only a server with nothing of their own to do (the Tester window's 872: from 18:00 they were idle 0 to 10% of each hour, so a
        // bowl filled by them was food left longer at the plating place and dirty plates longer at their seats): nothing ready to carry out,
        // no dirty plate waiting to be cleared that no one's on. The second cook (item 845) clears nothing, and goes for the food first)
        if (!second) {
          if (readySlot() >= 0) return false
          const onIt = new Set(waiters.current.flatMap((x) => x.carry ?? []))
          if (runs.current.some((r) => r.phase === 'dirty' && !onIt.has(r.key) && !stillAt(r))) return false
        }
        // (by the game's clock (the Tester window's: of the wall's, it was twenty of the game's minutes at x2, ten at x1))
        return oldestWait(kind) >= HELP_AFTER
      }
      const takeBowls = () => {
        const waiting = passQ.current.filter((b) => b.server === undefined && guestSits(b.guest, b.seat)).sort((a, b) => b.wait - a.wait)
        if (!waiting.length) return false
        const first = waiting[0], c = seats[first.seat]?.counter
        const more = waiting.filter((b) => b !== first && seats[b.seat]?.counter === c).slice(0, TRAY_SETS - 1)
        for (const b of [first, ...more]) b.server = wi
        const to = passSpot(), path = kitchenRoute(w.pos, to)
        if (!path.length || path[path.length - 1].distanceTo(to) > 0.02) path.push(to.clone())
        go(path, 'toBowlPass')
        return true
      }
      if (w.phase === 'idle' && wi === H && aide) {
        // (item 845) back at his board from a trip for the floor: turned to it, and handed back to his own figure there (Roasting's)
        const board = boardOf(HELPER_V)
        if (HELPER_OUT.id === aide.id) {
          if (board && Math.hypot(w.pos.x - board.x, w.pos.z - board.z) > 0.05) { go(kitchenRoute(homeOf(wi).at, w.pos), 'back'); return }
          w.yaw = boardYaw()
          if (Math.abs(Math.atan2(Math.sin(w.yaw - (w.look ?? w.yaw)), Math.cos(w.yaw - (w.look ?? w.yaw)))) < 0.12) { HELPER_OUT.id = null; w.handBack = 2 }
        } else if (w.t >= 0.25) {
          w.t = 0
          if (board) { w.pos.copy(board); w.yaw = w.look = boardYaw() }
          // (only from his board, no round of his own on and none waiting for him, the shop open and him on duty)
          const free = open && !SHOP.leaving && !!board && helper?.id === aide.id && HELPER_OUT.atBoard && !FETCHER.busy && HELPER_OUT.queued === 0
            && ON_DUTY.in.has(aide.id) && !ON_DUTY.out.has(aide.id)
          const serversBusy = waiters.current.every((x, i) => i === H || !servers[i] || offToday(i) || (x.phase !== 'idle' && x.phase !== 'toWait'))
          if (free) {
            const out = (path: THREE.Vector3[], phase: WaiterPhase) => { HELPER_OUT.id = aide.id; go(path, phase) }
            const ready = readySlot()
            const bowlsWait = !STATION_OBJ.group ? -1
              : passQ.current.reduce((m, b) => (b.server === undefined && guestSits(b.guest, b.seat) ? Math.max(m, b.wait) : m), -1)
            const sj = sakeJob.current
            const poured = sj && sj.server === undefined && sj.t >= POUR_TOTAL && guestSits(sj.guest, sj.seat)
            // (item 1004: a takeaway packed, its customer waiting in the genkan for it, no one on the way with it, from the serving counter's
            // front, as the servers take it: the oldest)
            const mNow = minutesNow()
            const box = takeoutWay && SERVE_COUNTER.out ? TAKEOUT.orders.filter(boxDue).sort((a, b) => (a.readyMin ?? mNow) - (b.readyMin ?? mNow))[0] : undefined
            const jobs = helperJobs({ free, serversBusy, foodWait: ready >= 0 ? firstFor.current[ready] : -1, bowlsWait,
              boxWait: box ? mNow - (box.readyMin ?? mNow) : -1,
              // (item 1098: the servers' with both busy, as the third cook's were with him at a job of his own)
              swampedBowls: !!STATION_OBJ.group && !bowlJob.current && BOWLS.want.length > 0
                && (bowlsToServers() ? serversBusy && oldestWait('bowls') >= HELP_AFTER : platerSwamped('bowls', true)),
              swampedSake: !!STATION_OBJ.group && !sj && SAKE.want.length > 0 && platerSwamped('sake', true),
              pouredWait: poured ? minutesNow() - (SAKE_MIN.get(sj.guest) ?? minutesNow()) : -1,
              // (item 1029: how long they've waited, for which goes first)
              fillWait: oldestWait('bowls'), pourWait: oldestWait('sake') })
            for (const job of jobs) {
              // (a takeaway: out by the gate nearest the till (the first), as a server takes one, and handed over or set on the stand)
              if (job === 'box' && box && SERVE_COUNTER.out) {
                boxClaimed.current.add(box.id)
                w.box = box.id
                helperGate.current = 0
                out(kitchenRoute(homeOf(wi).at, SERVE_COUNTER.out), 'toBox')
                return
              }
              // (what's plated and has waited, both servers busy: over to the plating place for it, and out with it)
              if (job === 'food') {
                w.slot = ready
                w.seat = PLATING.slots[ready]!.seat
                out(kitchenRoute(w.pos, pickupSpot), 'fetch')
                return
              }
              // (a customer's bowls filled and waiting at the counter as long)
              if (job === 'bowls' && takeBowls()) { HELPER_OUT.id = aide.id; return }
              // (the third cook swamped: a customer's rice and soup filled by him, at the cooker and the pot, and taken straight out)
              if (job === 'fill') {
                const b = nextBowls()
                if (b) {
                  bowlJob.current = { ...b, by: wi, server: wi, stage: b.rice ? 'rice' : 'soup', t: 0, riceFill: 0, soupFill: 0, W: null }
                  takeBowlsFor(b)
                  const to = b.rice ? riceStand() : soupFillAt().stand, path = kitchenRoute(w.pos, to)
                  if (!path.length || path[path.length - 1].distanceTo(to) > 0.02) path.push(to.clone())
                  out(path, b.rice ? 'toRiceFill' : 'toSoupFill')
                  return
                }
              }
              // (and a tokkuri: poured by him at the station and taken out; or one poured there and waiting as long, the servers busy)
              if (job === 'pour' || job === 'tokkuri') {
                let j = sakeJob.current
                if (!j && job === 'pour') {
                  const guest = SAKE.want.shift()!, seat = guestSeat(guest)
                  if (seat < 0) { if (guestHere(guest)) SAKE.want.push(guest) }
                  else { j = sakeJob.current = { guest, seat, pourer: wi, t: -1, server: wi }; sakeSpots.current.delete(seat); sakeSpotOf(seat) }
                }
                if (j && ((j.pourer === wi && j.t < 0) || (job === 'tokkuri' && j.server === undefined && j.t >= POUR_TOTAL && guestSits(j.guest, j.seat)))) {
                  j.server = wi
                  const to = stationSpot(), path = kitchenRoute(w.pos, to)
                  if (!path.length || path[path.length - 1].distanceTo(to) > 0.02) path.push(to.clone())
                  out(path, 'toSakePass')
                  return
                }
              }
            }
          }
        }
      } else if (w.phase === 'idle') {
        // (looked about every quarter of a second, not every frame; the owner serving with no server hired: not while he's off washing up
        // (item 216))
        // (nor while he's away from his place at the fire (item 1057: carried off and let down across the room, he was hidden there and
        // stood at his place at once to go out from it): once he's back at it)
        // (item 1393: one off today takes nothing more on: home, below; item 1407: their cloth put away first)
        if (w.t >= 0.25 && offToday(wi) && !ownerServes && wi !== H && !w.out && ragLeft(wi)) {
          w.t = 0
          clothAway()
        } else if (w.t >= 0.25 && !offToday(wi) && !(ownerServes && (!ownerFree('serve') || bossAway()))) {
          w.t = 0
          // (not at their place: the day's first moment, stood where it was before the kitchen's floor was looked at (in the miso pot): over to it)
          // (or by the takeaway stand, waiting there (item 722))
          const place = w.waitAt ?? home.at
          if (open && !SHOP.leaving && Math.hypot(w.pos.x - place.x, w.pos.z - place.z) > 0.05) { go(kitchenRoute(home.at, w.pos), 'back'); return }
          // (glass broken on the floor (game/spills; the owner's): with a broom and the pan, swept up, no one else on it. Item 1329, the owner's
          // 「外場看到第一時間應該要處理」: the first thing a free one of the floor does, ahead of a takeaway's box, food ready to carry out, the
          // rice and the soup, the sake; the one at the dishes too while no other's stood free to (sweeps). It was after all those, and only
          // with no plate ready: in a rush it lay there till the plating place was empty)
          if (!SHOP.leaving && SPILLS.list.some((x) => x.by === null)
            && sweeps(duty, waiters.current.some((x, j) => j !== wi && j !== H && x.phase === 'idle' && x.run === null && !!waiterObjs.current[j]?.visible))) {
            const spill = SPILLS.list.find((x) => x.by === null)!
            const toSpill = spillPath(wi, spill)
            // (item 1304, the owner's 「老闆掃碎片時先去那裡拿、掃完倒進垃圾桶再放回去（外場要掃時也一樣）」: the broom and the pan fetched from
            // the stock room's far corner first: neither set free, the lane someone else's or the stock keeper about a chore, not yet; no stock
            // room, as before)
            const kitK = toSpill && kitWay() ? kitFree(wi) : -2
            if (toSpill && kitK !== -1) {
              spill.by = wi
              w.spill = spill.key
              // (item 1346: a drink lying whole near it: put back first on the way, their hands still free, then for the sweeping things
              // (strayToKit); with the set in hand it was left for a second trip out once the set was back in the stock room)
              const near = STRAY_ROUND.spill && kitK >= 0 && wi !== H && wi < STRAY_HELD.length ? strayNearSpill(spill) : undefined
              if (near && strayStart(undefined, 0, near)) return
              if (kitK >= 0) { kitStart(kitK, 'sweep'); return }
              w.broom = true
              go(toSpill, 'sweepGo')
              return
            }
          }
          // (a takeaway's box packed and its customer waiting for it in the genkan: out to them with it before anything else, no one
          // else's on the way with it)
          const box = takeoutWay && !SHOP.leaving ? TAKEOUT.orders.find(boxDue) : undefined
          if (box && (duty !== 'dish' || nServers < 2)) {
            boxClaimed.current.add(box.id)
            w.box = box.id
            // (from the serving counter, once it's there (item 167): to its front; else the plating place, as before)
            go(SERVE_COUNTER.out ? kitchenRoute(homeOf(wi).at, SERVE_COUNTER.out) : fetchPath(wi), 'toBox')
            return
          }
          // (a customer's food set out at the plating place, ready, or their bowls of rice and soup waiting at the counter: whichever's waited
          // the longer carried out first, by either server, before a tokkuri or anything of their own (item 207: the bowls first, and the floor's
          // server went from them to the sake and back while the food done off the fire waited at the plating place a quarter of an hour, as
          // long as three quarters; the food first always, and in a rush the bowls were never taken: three of twenty-one who'd asked for rice
          // had it, one of ten their soup))
          const ready = SHOP.leaving ? -1 : readySlot()
          const bowlsWait = SHOP.leaving || !STATION_OBJ.group ? -1
            : passQ.current.reduce((m, b) => (b.server === undefined && guestSits(b.guest, b.seat) ? Math.max(m, b.wait) : m), -1)
          // (the food first, as long as the bowls haven't waited BOWLS_LATE: a calm evening's food waited behind the bowls (item 207))
          // (item 835, the Tester window's: not only once they'd waited BOWLS_LATE as well: in a rush there was always food at the plating place
          // newer than them, and the bowls stood at the counter 6 to 12 minutes, its two rows full and the third cook kept from setting more)
          // (the food's wait from the first of it set down, item 1033)
          if (bowlsWait >= 0 && (ready < 0 || bowlsWait >= firstFor.current[ready]) && takeBowls()) return
          // (item 1098, the owner's 「我覺得打飯 + 味僧湯，可以交給服務員就好，動線規劃好即可。」: a customer's rice and soup the servers' to fill
          // (bowlsToServers), at the warmer's cooker and pot, as the third cook did and set them down at the serving counter for a server to
          // carry out apart from the food: the customer whose food's ready with their bowls to fill has them filled on the way to it and goes
          // out with both on one tray; others' as soon as there's nothing ready to carry, or ahead of what's plated that's waited less
          // (kitchenCrew's bowlsBeforeFood))
          const fills = !!STATION_OBJ.group && !SHOP.leaving && open && (duty !== 'dish' || nServers < 2) && !bowlJob.current && BOWLS.want.length > 0 && bowlsToServers()
          if (fills && ready >= 0) {
            const b = nextBowls(PLATING.slots[ready]!.seat)
            if (b) { fillFor(b, ready); return }
          }
          if (fills && bowlsBeforeFood(fillableWait(), ready >= 0 ? firstFor.current[ready] : -1)) {
            const b = nextBowls()
            if (b) { fillFor(b); return }
          }
          if (ready >= 0) {
            w.slot = ready
            w.seat = PLATING.slots[ready]!.seat
            go(fetchPath(wi), 'fetch')
            return
          }
          // (items 1299, 1303, the owner's 「若他發現地上有其他飲品他會放回去」「服務員看到也會把飲料放回去，並低咕唸」: a drink lying on the
          // floor before the fridges (taken out and dropped or thrown there, not broken; one on a table is left): a server with no food ready
          // to carry out (either of them, the one at the dishes too), or the owner serving the floor himself, goes to it empty-handed, takes
          // it up and puts it back in its place in its fridge, muttering; one each. Ahead of the rice and soup to fill and the sake to pour (put
          // after them, in a busy evening there was always one and it lay there all along: tests/e2e/_stray1299.mjs, 90 s and no one went to
          // it); broken glass no one's on first for the floor's server (below), and before the bar's wiped and the floor's swept in the
          // getting ready
          if (!SHOP.leaving && wi !== H && wi < STRAY_HELD.length && FRIDGE_STOCK.out.length
            && (duty === 'dish' || !SPILLS.list.some((x) => x.by === null)) && strayStart(undefined, 0)) return
          // (item 1300, the owner's 「在閉店時，會隨機觸發去拿飲料喝」: the shop shut and the floor his, free at his fire (CAT_FEED.free: nothing
          // asked of him, the player not at his fire), no cat calling: now and then a drink of his own from the fridges (sipStart))
          if (ownerServes && !open && !SHOP.leaving && CAT_FEED.free && !CAT_FEED.call && sipStart(false)) return
          // (a customer's rice and soup waiting at the serving counter (items 205, 206): over for them and out to them on the tray; with no one
          // in the kitchen to fill them (the owner serving it all), filled by the server, at the cooker and the pot, and taken straight out)
          if (STATION_OBJ.group && !SHOP.leaving && (duty !== 'dish' || nServers < 2)) {
            const j = bowlJob.current
            if (!j && open && (bowlsToServers() || platerSwamped('bowls')) && BOWLS.want.length) {
              const b = nextBowls()
              if (b) { fillFor(b); return }
            }
          }
          // (a customer's tokkuri poured and waiting at the sake station (item 177): over for it, no one else on it, and out to them with it on
          // the tray; with no plater to pour it, poured by the server themself first)
          if (STATION_OBJ.group && !SHOP.leaving && (duty !== 'dish' || nServers < 2)) {
            let j = sakeJob.current
            if (!j && open && (!given || ownerServes || platerSwamped('sake')) && SAKE.want.length) {
              const guest = SAKE.want.shift()!, seat = guestSeat(guest)
              if (seat < 0) { if (guestHere(guest)) SAKE.want.push(guest) }
              else { j = sakeJob.current = { guest, seat, pourer: wi, t: -1, server: wi }; sakeSpots.current.delete(seat); sakeSpotOf(seat) }
            }
            if (j && ((j.pourer === wi && j.t < 0) || (j.server === undefined && j.t >= POUR_TOTAL && guestSits(j.guest, j.seat)))) {
              j.server = wi
              const to = stationSpot(), path = kitchenRoute(w.pos, to)
              if (!path.length || path[path.length - 1].distanceTo(to) > 0.02) path.push(to.clone())
              go(path, 'toSakePass')
              return
            }
          }
          // (item 1210, the owner's 「下班時候的紙要收掉，且墊紙放桌上還用手擦很怪」: the shop shut and empty, before they go home: along the bar
          // seat by seat, each place's paper taken up, a cloth in hand; the papers off overnight, laid new in the getting ready. Item 1237, the
          // owner's 「店一結束外場會把桌檯上的餐桌紙都收光」: every one taken up, the floor's servers off one list (closeNext); not wiped now)
          if (SHOP.leaving && given && !ownerServes && wi !== H && !w.out) {
            const n = closeNext(wi)
            if (n >= 0) {
              w.seat = n
              // (item 1216: the papers taken up to go on the left; item 1273: no cloth (the cloths are on the sink's rail, and nothing's wiped
              // now))
              w.round = 'close'; w.papers = 0; w.roundT = 0
              go(upToBar(backPath(wi, n), n), 'closeGo')
              return
            }
            // (item 1349, the owner's 「下班時，筷子得洗、得收，垃圾桶也得清」: along the bar with their tray for the places' pairs and the
            // baskets' tissues, one of the floor at a time. Item 1392: the rests and the soy dishes with them, before the papers now (none's
            // taken up from under its dish: closeNext waits for it), the others' papers taken up behind them)
            const c = chFor(wi) ? chNext(wi) : -1
            if (c >= 0) {
              w.seat = c; w.chPairs = 0; w.chBalls = 0; w.chHand = 0; w.chX = undefined; w.chGot = 0
              go(backPath(wi, c), 'chGo')
              return
            }
            // (item 1407, the owner's 「有需要洗滌再從流理台洗完再拿回來晾乾」: that done, their cloth washed and hung up to dry for tomorrow)
            if (clothAway()) return
          }
          // (item 1117, the owner's 「再還未營業前員工就應該得陸續先進店裡來忙一些前置作業。」: the shop not open yet, in for its getting ready.
          // Item 1237, the owner's 「等到要開業時才會擦過一遍再全部鋪上」: the bar wiped all along first, then a new paper laid at each place, the
          // floor's servers off one list; done, at their place till the doors open. Item 1291, the owner's 「在擦桌子時，不必拿餐墊紙」: the bar wiped
          // with the cloth alone in hand, the new papers taken out at their place only then and laid along (barPrep's prepStart). Item 1407, the
          // owner's 「這裡放掛勾，掛幾條抹布，都從這拿」: the cloth fetched off the stock room's hooks first, and on from there to the bar with it)
          if (!open && !SHOP.leaving && given && !ownerServes && wi !== H) {
            const has = ragLeft(wi), way = has ? null : clothWay()
            const what = prepStart(prepAs(wi), has, !way || kitLaneFree(wi),
              waiters.current.some((x, j) => j !== wi && (x.phase === 'prepPass' || x.phase === 'prepWipe' || (x.phase === 'prepGo' && !x.prepLay))))
            if (what === 'cloth' && way) { clothStart(); return }
            if (what === 'cloth') giveCloth(wi)
            // (the papers: on the left as many as are still to be laid (what's over goes back with them))
            const n = what === 'cloth' || what === 'wipe' ? wipeFrom(wi) : what === 'papers' ? layNext(wi) : -1
            if (n >= 0) {
              w.round = 'prep'; w.roundT = 0
              w.prepLay = what === 'papers'
              w.papers = w.prepLay ? papersToLay(barRound.r, satAt) : 0
              if (w.prepLay) w.pass = undefined
              w.seat = n
              go(upToBar(backPath(wi, n), n, w.pass ? wipeSpot(n, w.pass.dir) : squareAt(n)), 'prepGo')
              return
            }
          }
          // (item 1392, the owner's 「碟子跟筷架都沒收，直接蓋下去?」: the papers all down, every place's setting out of the cabinets under the
          // racks on a tray, one of the floor at a time: at each place its rest by the paper's near edge, its pair on the rest, its soy dish on
          // the paper (game/service/barSet))
          if (!open && !SHOP.leaving && given && !ownerServes && wi !== H && setFor(wi)) {
            w.seat = -1
            w.trayRests = undefined; w.trayDishes = undefined; w.trayPairs = undefined; w.setOrder = undefined; w.setSteps = undefined
            go(kitchenRoute(w.pos, rackFront(rackNow(PLATE_RACK.n + 1))), 'setGo')
            return
          }
          // (item 1407: the bar ready without their wiping any of it: a cloth of their own fetched for the day)
          if (!open && !SHOP.leaving && given && !ownerServes && wi !== H && !ragLeft(wi) && clothPick(CLOTHS.list, 'table', minutesNow()) >= 0 && kitLaneFree(wi) && clothWay()) {
            clothStart()
            return
          }
          // (item 1238, the owner's 「閉店時，有人物在店內時，應該要找事做。」: the bar ready and the doors not open yet (they stood at their
          // places till then, seven seconds and more): the floor swept along behind the stools, a place's stretch of the aisle at a time, the
          // floor's servers off one list (game/service/barPrep's sweepJob), the hand broom and the pan out as for broken glass; out from their
          // place, the cloth and the papers put by first; done, back at their place till the doors open)
          if (!open && !SHOP.leaving && given && !ownerServes && wi !== H && SPILLS.list.length === 0) {
            // (item 1304: the broom and the pan fetched from the stock room's corner first, as for broken glass: neither set free, the lane
            // someone else's or the stock keeper about a chore, not yet; no stock room, as before)
            const kitK = kitWay() ? kitFree(wi) : -2
            const n = kitK === -1 ? -1 : tidyNext(wi)
            if (n >= 0) {
              w.seat = n
              if (kitK >= 0) { kitStart(kitK, 'tidy'); return }
              w.broom = true
              go(backPath(wi, n).slice(0, -1), 'tidyGo')
              return
            }
          }
          const slot = readySlot()
          const spoken = new Set(waiters.current.flatMap((x) => x.carry ?? []))
          // (not while its customer's still sat there with their rice or soup (item 600): their bowls and chopsticks cleared with it once
          // they've gone, one trip, not two)
          const dirtyNow = runs.current.filter((r) => r.phase === 'dirty' && !spoken.has(r.key) && !stillAt(r))
          // (the sink and the dryer one server's at a time)
          const atSink = !sinkFree(wi)
          // (the used skewers due a wash and no one on it already)
          const skewersDue = washGoes(SKEWERS.s) && !atSink && !waiters.current.some((x) => SK_PHASES.has(x.phase)) && !['toSkTray', 'takeSk', 'toSkSink', 'washSk', 'toHolder', 'putSk'].includes(platerRun.current.phase)
          // (the shop shut and going home: nothing new taken on; what's left is put away overnight with the closing)
          // (the player's washing up handed to the owner while he serves the floor himself (item 166): his next chore, once there's nothing
          // ready to carry out; the counter's stack in with the rest)
          const asked = open && ownerServes && HAND_WASH.ask === 'wash' && slot < 0 && dirty.current > 0 && !SHOP.leaving
          if (asked) { HAND_WASH.ask = null; PILE.n = 0 }
          // (someone waiting at the till with no cashier: round to the back of it to ring them up, before anything else (item 203))
          const tc = tillCall.current
          if (tc.who >= 0 && tc.staff < 0 && !cashierIn() && given) {
            tc.staff = wi
            const st = standSpots(), to = tillStaffSpot()
            // (from waiting by the stand (item 722): up to the kitchen's edge the way they came down, and on round to the till, as from their place)
            const path = w.waitAt ? [w.pos.clone(), st.edge.clone(), to] : [...kitchenRoute(home.at, st.edge), to]
            path[0] = w.pos.clone()
            go(path, 'tillGo')
            return
          }
          // (item 1098: the dishes' server fills a customer's rice and soup too, ahead of their washing up, once it's waited HELP_FILL (as the
          // second cook goes out for it) and no kind of bowl's run short in the cabinets (what the filling needs is what they wash): in a rush
          // the floor's server is at the food, and the bowls were filled by them alone, the dishes' server at the sink every time
          // (tests/e2e/_route1098: 0 of 26))
          // (item 1486: not while the washer wants them (done with its clean plates in it, or empty with two loads' worth in the sink): under
          // the auto-run's rush the bowls kept them from it all night, two loads washed and the sink at 24 of the staff's; another at the sink, it
          // isn't theirs to see to)
          if (duty === 'dish' && nServers >= 2 && open && !SHOP.leaving && !!STATION_OBJ.group && !bowlJob.current && bowlsToServers() && fillableWait() >= HELP_FILL
            && (atSink || !washerCalls(staffSink(dirty.current, PILE.n), PLATE_RACK.n, DRYER, wareCount(WARE.washer)))) {
            const ws = addWares(WARE.sink, WARE.washer)
            if (!wareUrgent(ws, WARE.cab) && !wareOut(ws, WARE.cab)) {
              const b = nextBowls()
              if (b) { fillFor(b); return }
            }
          }
          const chore = SHOP.leaving ? null : asked ? 'handwash' : nextChore({ duty, serve: slot >= 0, dirty: dirtyNow.length, sink: atSink ? 0 : staffSink(dirty.current, PILE.n), rack: PLATE_RACK.n,
            // (the draining basket left as it is till the shop opens (the owner, 2026-11-15: "four clean ones in the basket to start, right?":
            // the day's first four, dry already, were carried off to the racks the moment the page came up, the basket bare); the player may)
            dryer: atSink ? { n: 0, left: null } : DRYER, drain: atSink || !open ? { n: 0, left: null } : DRAIN, skewers: skewersDue && (washUrgent(SKEWERS.s) ? 'urgent' : true),
            dirtyAge: dirtyNow.reduce((m, r) => Math.max(m, r.t), 0),
            // (the bowls, the renge and the chopsticks in the sink and the washer (item 600))
            wares: atSink ? undefined : { sink: wareCount(WARE.sink), wash: wareWashNow(WARE.sink, WARE.cab), washer: wareCount(WARE.washer),
              urgent: wareUrgent(addWares(WARE.sink, WARE.washer), WARE.cab), out: wareOut(addWares(WARE.sink, WARE.washer), WARE.cab) },
            // (someone on the bench waiting for a seat (item 600))
            seatWait: BENCH.ids.length > 0,
            // (item 1407: what their cloth for the bar wants)
            cloth: ragNeed() })
          if (chore === 'serve') {
            // (item 1098: the customer's bowls still to fill, filled on the way to it, as the floor's server does, and out with it)
            const b = !bowlJob.current && open && !!STATION_OBJ.group && bowlsToServers() ? nextBowls(PLATING.slots[slot]!.seat) : null
            if (b) fillFor(b, slot)
            else {
              // (across the kitchen to the chef for it)
              w.slot = slot
              w.seat = PLATING.slots[slot]!.seat
              go(fetchPath(wi), 'fetch')
            }
          } else if (chore === 'cloth') {
            // (item 1407: with none of their own, to the hooks for one; with theirs worn, to the sink with it, on from there to the hooks)
            if (ragLeft(wi)) go(kitchenRoute(home.at, sinkFront()), 'clothSinkGo'); else clothStart()
          } else if (chore === 'clear') {
            // (out through their gate to the dirty plates, the longest waiting first and up to two more at that counter, nearest first)
            // (the longest left first: the list is in the order they were set, not left)
            const first = dirtyNow.reduce((a, r) => (r.t > a.t ? r : a), dirtyNow[0])
            const c = seats[first.seat].counter
            const more = dirtyNow.filter((r) => r !== first && seats[r.seat].counter === c)
              .sort((a, b) => seats[a.seat].mid.distanceTo(seats[first.seat].mid) - seats[b.seat].mid.distanceTo(seats[first.seat].mid)).slice(0, 2)
            w.carry = [first.key, ...more.map((r) => r.key)]
            w.seat = first.seat
            go(upToBar(backPath(wi, first.seat), first.seat), 'clearGo')
          } else if (chore === 'wash' || chore === 'unload' || chore === 'handwash' || chore === 'unbasket') {
            // (across the kitchen to the sink: to wash what's in it into the washer under it (or by hand into the draining basket while the washer's
            // busy: the owner's, 2026-11-10), or to take the washer's clean plates, or the basket's dry ones, back to the racks)
            go(kitchenRoute(home.at, sinkFront()), chore === 'wash' ? 'washGo' : chore === 'unload' ? 'unloadGo' : chore === 'handwash' ? 'handGo' : 'basketGo')
          } else if (chore === 'skewers') {
            // (across the kitchen to the used skewers' bucket on the cook table's front, all of them out of it, to the sink with them)
            go(kitchenRoute(home.at, skewerSpot('skewer-tray', home.at)), 'skTrayGo')
          } else if (!chore && duty === 'dish' && !!STATION_OBJ.group && open && !SHOP.leaving && !bowlJob.current && bowlsToServers() && bowlsNow()) {
            // (item 1098: the dishes' server with nothing at the sink fills a customer's rice and soup too, the warmer across the kitchen
            // from it, and takes them out)
            const b = nextBowls()
            if (b) fillFor(b)
          } else if (!chore && waitsByStand(duty) && !w.waitAt) {
            // (item 722, the owner's 「她在幹嘛?如果是閒置狀態請在外帶位」: nothing to do a moment (WAIT_AFTER), the floor's server goes
            // down to the takeaway stand behind the cashier and waits there, facing out to the room and the door, where a takeaway's bag is
            // set down; stood at their place inside their gate, they were by the cook table's pots, seeming to do nothing there)
            w.still = (w.still ?? 0) + 0.25
            if (w.still >= WAIT_AFTER) {
              const st = standSpots()
              const path = [...kitchenRoute(home.at, st.edge), st.reach]
              path[0] = w.pos.clone()
              go(path, 'toWait')
            }
          }
        }
      } else if (w.phase === 'fetch' && wi === H && HELPER_OUT.queued > 0) {
        // (item 845: an order come in for the second cook on his way over for a plate, his hands still empty: back to his board for it, the
        // plate left for the servers (his own orders waited on him for nearly half his time out, tests/e2e/_helper845.mjs))
        w.slot = undefined
        w.seat = -1
        go(kitchenRoute(homeOf(wi).at, w.pos), 'back')
      } else if (w.phase === 'fetch') walk(() => { w.phase = 'pickup'; face(plating.at) })
      // ---- ringing up at the till with no cashier (item 203): behind it facing the customer, the register theirs till the customer's paid
      else if (w.phase === 'tillGo') walk(() => {
        w.phase = 'tillAt'
        const tc = tillCall.current
        tc.there = tc.who >= 0
        face(payOf(counters).spot)
      })
      else if (w.phase === 'tillAt') {
        const tc = tillCall.current
        if (tc.who >= 0 && !tc.there) tc.there = true
        // (paid and gone, or no one waiting any more: back the way they came)
        if (tc.who < 0 && w.t > 0.6 && !tillLine.current.length && !stepping.current) {
          tc.staff = -1
          tc.there = false
          const st = standSpots()
          go([...kitchenRoute(home.at, st.edge), w.pos.clone()], 'back')
        }
      }
      // ---- the iron skewers (game/skewers): the used bucket emptied into their hands, washed at the sink, put back in the clean ones' bucket
      else if (w.phase === 'skTrayGo') walk(() => { w.phase = 'skTake'; face(inBar('skewer-tray', w.pos)) })
      else if (w.phase === 'skTake' && w.t > 0.6) { SKEWERS.s = pickUpDirty(SKEWERS.s); go(kitchenRoute(w.pos, sinkFront()), 'skSinkGo') }
      else if (w.phase === 'skSinkGo') walk(() => {
        w.phase = 'skWash'
        face(inBar('SinkBasinFloor', endOf(1)))
        const id = ownerServes ? 'owner' : crewAt(wi)?.id
        if (id) STAFF_TALK.push(crewWord(performance.now() + 0.7 + wi, id, LINES[lang].skewerWash, 2400))
      })
      else if (w.phase === 'skWash' && w.t > SKEWER_WASH_S) { soapPlate(); meterWater('dish'); go(kitchenRoute(w.pos, skewerSpot('skewer-holder', w.pos)), 'skHolderGo') }
      else if (w.phase === 'skHolderGo') walk(() => { w.phase = 'skPut'; face(inBar('skewer-holder', w.pos)) })
      // ('back' walks its way from its end to its start, so it's given from their place to where they are, as every other way back is: given the
      // other way round, they were at their place the moment they set off, walked back out to the holder and were at their place again)
      else if (w.phase === 'skPut' && w.t > 0.5) { SKEWERS.s = putBackClean(SKEWERS.s); rattleSound(); go(kitchenRoute(home.at, w.pos), 'back') }
      else if (w.phase === 'sweepGo') walk(() => {
        // (at the broken glass: facing it, a look at it before the broom's down (item 1298, the owner's 「他應該氣撲撲的說，是誰打破的!」: the
        // owner cross, his face set and a huff (ownerWalker)); a word: the staff's to the room as they set to it (mind your step, I'll sweep
        // it; the shards, I've got them), the keep-clear said the moment it broke (item 1329: spillCalled); the owner's cross one only if no
        // one of the floor was about to say it then, his said as it broke)
        w.phase = 'sweepLook'
        const sp = SPILLS.list.find((x) => x.key === w.spill)
        if (sp && frame.current) face(frame.current.worldToLocal(SPILL_AT.set(sp.at[0], sp.at[1], sp.at[2])))
        if (sp && (!ownerServes || !spillCalled.current.has(sp.key))) {
          spillCalled.current.add(sp.key)
          const id = ownerServes ? 'owner' : crewAt(wi)?.id
          const word = ownerServes ? LINES[lang].whoBroke(WHO_BROKE.n++) : LINES[lang].sweepSay(sp.key % 2 === 0 ? 0 : 2)
          if (id) STAFF_TALK.push(crewWord(performance.now() + wi, id, word, 2800))
        }
      })
      else if (w.phase === 'sweepLook') { if (w.t > (ownerServes ? CROSS_S : LOOK_S)) { w.phase = 'sweep'; w.t = 0 } }
      else if (w.phase === 'sweep') {
        // (the glass swept up as they go (the shards drawn in: Spills), the drink left on the floor; swept, the broom put by and the cloth out
        // to wipe it dry (item 116: the glass first, then the wet))
        const sp = SPILLS.list.find((x) => x.key === w.spill)
        if (sp) sp.left = Math.max(0, 1 - w.t / SWEEP_S)
        // (item 1304: in the pan, to be emptied into the can in the stock room before it's put back)
        if (sp && w.kit !== undefined) w.kitGlass = true
        if (sp && nextClean(sp.left, sp.wet) === 'wipe') { w.phase = 'wipeFloor'; w.t = 0; w.broom = false }
        else if (!sp) w.phase = 'wipeFloor'
      }
      else if (w.phase === 'wipeFloor') {
        // (down on the floor with the cloth, wiping round and round over the drink till it's dry; done, gone, and back the way they came)
        // (item 1407: the floor's cloth, off the back of the pan put down beside them first and laid over it again after, wet)
        const sp = SPILLS.list.find((x) => x.key === w.spill), l = CLOTHS.list, byPan = w.kit !== undefined, from = byPan ? FLOOR_FETCH : 0, to = from + FLOOR_WIPE_S
        let fc = clothOf(l, wi, 'floor')
        if (fc < 0) { fc = clothAny(l, 'floor', minutesNow()); if (fc >= 0) l[fc].by = wi }
        if (sp) sp.wet = Math.max(0, 1 - Math.max(0, w.t - from) / FLOOR_WIPE_S)
        if (fc >= 0 && w.t >= to && w.t - adv < to) clothWashed(l[fc], minutesNow())
        if (!sp || (nextClean(sp.left, sp.wet) === 'done' && w.t >= to + (byPan ? FLOOR_LAY : 0))) {
          SPILLS.list = SPILLS.list.filter((x) => x.key !== w.spill)
          w.spill = undefined
          // (any more glass broken that no one's on: straight on to it along the aisle, and only then back (the owner's, 2026-11-11: he went
          // back to his place after each and came out again for the next))
          const next = SHOP.leaving ? undefined : SPILLS.list.find((x) => x.by === null)
          const to = next ? spillPath(wi, next) : null
          const here = nearestSeat(w.pos)
          if (next && to && to.length >= 2) {
            next.by = wi
            w.spill = next.key
            w.broom = true
            const there = nearestSeat(to[to.length - 2])
            const turn = seats[here].counter === seats[there].counter ? [] : [aisleCorner(counters[seats[here].counter === 0 ? seats[there].counter : seats[here].counter])]
            go([w.pos.clone(), seats[here].aisle.clone(), ...turn, ...to.slice(-2)], 'sweepGo')
          }
          // (item 1304: the broom and the pan taken back to the stock room first)
          else if (w.kit !== undefined) { w.phase = 'kitHold'; w.t = 0; w.broom = true }
          // (items 1299, 1303: a drink lying on the floor near by: put back on the way, before going back)
          else if (!SHOP.leaving && wi !== H && strayStart([w.pos.clone()], 0)) { /* (off to it) */ }
          else go([...backPath(wi, here).slice(0, -1), w.pos.clone()], 'back')
        }
      }
      // (item 1238: at a place's stretch of the aisle, swept: turned along the aisle the way the sweep's going (to the next not swept yet, or
      // on as they came), stooped with the hand broom and the pan (StaffFigure's sweep, as for broken glass) a while; then on along the aisle
      // to the next no one else is on, round the corner to the other counter's once their own's done, or back to their place; the doors
      // opened meanwhile, back at once)
      else if (w.phase === 'tidyGo') walk(() => {
        w.phase = 'tidy'
        w.t = 0
        // (its stretch taken as swept from now: the next one looked for is another)
        SHIKI.swept.add(w.seat)
        const n = tidyNext(wi), st = seats[w.seat]
        if (st) {
          const to = n >= 0 && seats[n].counter === st.counter ? seats[n].aisle.clone().sub(st.aisle).setY(0) : null
          const dir = to && to.lengthSq() > 1e-6 ? to : st.along.clone().multiplyScalar(Math.cos(w.yaw - Math.atan2(st.along.x, st.along.z)) >= 0 ? 1 : -1)
          w.yaw = Math.atan2(dir.x, dir.z)
        }
      })
      else if (w.phase === 'tidy' && (w.t >= TIDY_S || open)) {
        const from = w.seat
        const n = open || SHOP.leaving || offToday(wi) ? -1 : tidyNext(wi)
        if (n >= 0) {
          // (along the aisle from where they are to beside the next place, round the corner where the counters' aisles meet for the other's)
          const ca = seats[from].counter, cn = seats[n].counter
          w.seat = n
          go([w.pos.clone(), ...(ca === cn ? [] : [aisleCorner(counters[ca === 0 ? cn : ca])]), aisleBeside(n)], 'tidyGo')
        }
        // (item 1304: the broom and the pan taken back to the stock room first)
        else if (w.kit !== undefined) { w.phase = 'kitHold'; w.t = 0 }
        else go([...backPath(wi, from).slice(0, -2), w.pos.clone()], 'back')
      }
      // (item 1304, the owner's 「角落會放一些掃地用具，給需要的人使用」, 「老闆掃碎片時先去那裡拿、掃完倒進垃圾桶再放回去（外場要掃時也一樣）」:
      // the broom and the pan fetched from the stock room's far corner and taken back there, one at a time along its lane (inLane): along the
      // aisle to before its doorway, stood there till the stock keeper's stepped aside (STORE_PASS), in along the lane to the stand, facing it)
      else if (w.phase === 'kitGo') walk(() => {
        if (kitClear()) kitIn()
        else { w.phase = 'kitWait'; w.t = 0; if (storeLane) face(storeLane.out) }
      })
      else if (w.phase === 'kitWait') { if (kitClear() || w.t > KIT_WAIT_MOST) kitIn() }
      else if (w.phase === 'kitIn') walk(() => {
        const kw = kitWay()
        if (kw) face(kw.ahead)
        // (item 1407: for broken glass, a floor cloth off its hook over them first, for what's spilt with it)
        w.take = !w.broom && w.kitNext === 'sweep' && hooksByKit() && clothOf(CLOTHS.list, wi, 'floor') < 0 ? clothAny(CLOTHS.list, 'floor', minutesNow()) : -1
        w.phase = w.take >= 0 ? 'kitCloth' : !w.broom ? 'kitTake' : w.kitGlass ? 'kitDump' : 'kitPut'
        w.t = 0
      })
      else if (w.phase === 'kitCloth') {
        const c = CLOTHS.list[w.take ?? -1]
        if (c && c.by < 0 && hookAt(w.t, false, true, HOOK).took) c.by = wi
        if (w.t >= HOOK_BEAT.reach + HOOK_BEAT.hold + 0.1) { w.phase = 'kitTake'; w.t = 0 }
      }
      // (a set taken up off the stand: both hands to it, the pan's grip and the broom's handle (KIT_HANDS), up off it once they're on it, the
      // broom let down to hang from the right hand as they straighten, the pan level in the left (StaffFigure's broomLay); then out along the
      // lane to what it's for)
      // (shown in the hand first, gone off the stand a frame after, and the other way round as it's put back (kitPut): whichever of the
      // stand, the hand and this is brought up to date first in a frame, there's never a frame with neither (the owner's pan was put back
      // so, a frame with no set), only one with both, the one on the other)
      else if (w.phase === 'kitTake') {
        if (w.t >= KIT_GRAB && w.kit !== undefined && !SWEEP_KIT.out[w.kit]) {
          if (w.broom) SWEEP_KIT.out[w.kit] = true
          else w.broom = true
        }
        if (w.t >= KIT_TAKE_S) kitOut()
      }
      // (swept, with the set in hand: back to the stock room with it once the lane's free and the stock keeper's at his place, stood where
      // they swept till then; the kit moved out of the lane meanwhile, back to their place as before it was there)
      else if (w.phase === 'kitHold') {
        if (!kitWay()) kitDrop()
        else if (kitLaneFree(wi)) {
          const here = nearestSeat(w.pos)
          w.inLane = true
          w.laneOut = undefined
          STORE_PASS.until = performance.now() + 600
          go([w.pos.clone(), aisleBeside(here), ...turnTo1(seats[here].counter), storeLane!.aisle.clone()], 'kitGo')
        }
      }
      // (glass swept up in the pan: out over the can in the corner in the left hand and tipped, the shards heard going in)
      else if (w.phase === 'kitDump') {
        if (w.t >= KIT_TIP_AT && w.t - adv < KIT_TIP_AT) canTip(SWEEP_KIT.mouth, true)
        if (w.t >= KIT_DUMP_S) { w.kitGlass = false; w.phase = 'kitPut'; w.t = 0 }
      }
      // (the set put back on the stand as it was taken up: the broom laid back over the pan, both hands to it, let go of; then back to their
      // place, out along the lane)
      else if (w.phase === 'kitPut') {
        const k = w.kit ?? 0
        if (w.t >= KIT_SET) {
          if (SWEEP_KIT.out[k]) SWEEP_KIT.out[k] = false
          else w.broom = false
        }
        if (w.t >= KIT_PUT_S) {
          SWEEP_KIT.by[k] = null
          SWEEP_KIT.out[k] = false
          w.broom = false
          w.kit = undefined
          w.kitGlass = false
          // (item 1407: the floor's cloth, in hand as the set's let go of, hung up again on its hook, wet)
          const fc = clothOf(CLOTHS.list, wi, 'floor')
          if (fc >= 0 && wi < HOOK_HANDS.length && hooksByKit()) {
            HOOK_HANDS[wi].left.copy(KIT_HANDS[wi].left)
            HOOK_HANDS[wi].right.copy(KIT_HANDS[wi].right)
            w.hang = fc
            w.phase = 'kitHang'
            w.t = 0
          } else kitDone()
        }
      }
      else if (w.phase === 'kitHang') {
        const c = CLOTHS.list[w.hang ?? -1]
        if (c && c.by === wi && hookAt(w.t, true, false, HOOK).hung) c.by = -1
        if (w.t >= hookLen(true, false)) kitDone()
      }
      // (items 1299, 1303: come up to the drink on the floor: facing it, a mutter to themselves over the first of their round and every third
      // after (strayMutters; the owner grumbling), stooped to it (the owner squatted, as for the sweep), the right hand to it, up off the floor
      // in it as they straighten, to their side)
      else if (w.phase === 'strayGo') walk(() => {
        const sd = w.stray, mid = sd && FRIDGE_STOCK.out.includes(sd) ? strayMid(sd, STRAY_V) : null
        if (!sd || !mid) { strayEnd(); return }
        face(mid)
        w.phase = 'strayUp'
        w.t = 0
        if (strayMutters(w.strayN ?? 0)) {
          const id = ownerServes ? 'owner' : crewAt(wi)?.id, L = LINES[lang]
          if (id) STAFF_TALK.push({ ...crewWord(performance.now() + 0.3 + wi, id, ownerServes ? L.strayOwner(STRAY_SAID.n++) : L.strayMutter(STRAY_SAID.n++), 2600), soft: true })
        }
      })
      else if (w.phase === 'strayUp') {
        const sd = w.stray
        if (!sd || !FRIDGE_STOCK.out.includes(sd)) strayEnd()
        else {
          // (in their hand from here: drawn where it's held (below), not where it lay)
          if (w.t >= STRAY_GRAB && !sd.held) sd.held = true
          if (w.t >= STRAY_UP_S) {
            // (item 1346: another lying near by, theirs from the start: on to it with this one in hand, while this one still has a place to go
            // back to and that one's still lying there; else (strayOn) its place looked for again (the stock keeper may have filled it
            // meanwhile): none left in either fridge, to the stock room with it (item 1299))
            const sd2 = w.stray2, at2 = sd2 && strayFree2(sd2) && strayHome(sd) ? strayStand(sd2, w.pos) : null
            if (at2) go([w.pos.clone(), at2], 'strayGo2')
            else { strayLet2(); strayOn() }
          }
        }
      }
      // (item 1346: on to the other with the first at their side; facing it, stooped to it again, the left hand to it, up in it as they
      // straighten; gone meanwhile, on to the first's fridge)
      else if (w.phase === 'strayGo2') walk(() => {
        const sd = w.stray, sd2 = w.stray2, mid = sd2 && strayFree2(sd2) ? strayMid(sd2, STRAY_V) : null
        if (!sd || !FRIDGE_STOCK.out.includes(sd)) { strayEnd(); return }
        if (!mid) { strayLet2(); strayOn(); return }
        face(mid)
        w.phase = 'strayUp2'
        w.t = 0
      })
      else if (w.phase === 'strayUp2') {
        const sd = w.stray, sd2 = w.stray2
        if (!sd || !FRIDGE_STOCK.out.includes(sd)) strayEnd()
        else if (!sd2 || !FRIDGE_STOCK.out.includes(sd2)) { strayLet2(); strayOn() }
        else {
          if (w.t >= STRAY_GRAB && !sd2.held) sd2.held = true
          if (w.t >= STRAY_UP_S) strayOn()
        }
      }
      // (item 1346: the first in its place, the other passed from the left to the right before the chest, the fridge's door still open; then
      // on with it to its own place, as the first was)
      else if (w.phase === 'strayPass') {
        const sd2 = w.stray2
        if (!sd2 || !FRIDGE_STOCK.out.includes(sd2)) { w.stray = undefined; strayEnd() }
        else if (w.t >= STRAY_PASS_S) {
          const R = STRAY_HELD[wi], carry = ownerServes ? STRAY_CARRY_OWNER : STRAY_CARRY
          R.set = true; R.at.copy(carry); R.q.copy(STRAY_TURN); R.was.copy(carry); R.qWas.copy(STRAY_TURN)
          STRAY_HELD2[wi].set = false; STRAY_HELD2[wi].pass = false
          w.strayOpen = w.strayTo?.[0]
          w.stray = sd2; w.stray2 = undefined; w.strayTo = undefined; w.strayPutAt = undefined; w.strayPush = undefined
          w.strayN = (w.strayN ?? 0) + 1
          strayOn()
        }
      }
      // (carried to its fridge in the right hand at their side; a step short of it while a customer's at it, till they've gone)
      else if (w.phase === 'strayCarry') {
        const n = w.strayTo?.[0] ?? 0
        if (FRIDGE_CUSTOMERS[n] > 0 && w.len - rampedAlong(w.t, w.len) < 0.45) w.t = Math.max(0, w.t - adv)
        walk(() => {
          if (fridges?.[n]) w.yaw = fridges[n].yaw + Math.PI
          w.phase = 'strayPut'
          // (item 1346: its door held open since the first went in: the hand up to its place at once)
          w.t = w.strayOpen === n ? STRAY_DOOR : 0
          w.strayOpen = undefined
          w.strayPutAt = undefined
        })
      }
      // (at it, its door swung open: the hand up before its place and in, the drink set down in it in front of the others of its kind (pushing
      // them back a place as they slide, SLIDE_S) or alone in it, its clink; the shop's stock as it was before it was taken out. Not while the
      // player has something in hand (a drink being dragged moves in the list); its place gone meanwhile, another of its kind, or set down)
      else if (w.phase === 'strayPut') {
        const sd = w.stray, to = w.strayTo
        if (!sd || !to) strayEnd()
        else if (w.strayPutAt === undefined) {
          if (!FRIDGE_STOCK.out.includes(sd)) strayEnd()
          else if (w.t >= STRAY_IN && !document.body.classList.contains('is-carrying')) {
            const [n, r, k] = to, had = FRIDGE_STOCK.counts[n]?.[r]?.[k] ?? 0
            if (putDrinkBack(FRIDGE_STOCK.out.indexOf(sd), n, [r, k])) {
              w.strayPutAt = performance.now()
              w.strayPush = had > 0
              bottleClink(isCan(sd.id), FRIDGE_AT[n])
            } else {
              const again = strayHome(sd), at = again ? strayPutSpot(again) : null
              if (again && at && again[0] === n) { w.strayTo = again; w.t = STRAY_DOOR }
              else if (again && at) { w.strayTo = again; go([w.pos.clone(), at], 'strayCarry') }
              else if (!strayToStore()) { strayDown(sd); strayEnd() }
            }
          }
        } else if (w.stray2?.held && FRIDGE_STOCK.out.includes(w.stray2)) {
          // (item 1346: the other in the left: passed over to the right as soon as the hand's out of its place)
          if (performance.now() - w.strayPutAt >= ((w.strayPush ? SLIDE_S : 0) + 0.05) * 1000) { w.phase = 'strayPass'; w.t = 0 }
        } else if (performance.now() - w.strayPutAt >= ((w.strayPush ? SLIDE_S : 0) + 0.35) * 1000) {
          // (in: on to the next lying there, a mutter now and then; none, back)
          strayLet2()
          w.stray = undefined; w.strayTo = undefined; w.strayPutAt = undefined; w.strayPush = undefined
          // (item 1346: broken glass of theirs waiting: on for the sweeping things now (strayEnd), the rest lying further off after)
          if (SHOP.leaving || w.spill !== undefined || !strayStart([w.pos.clone()], (w.strayN ?? 0) + 1)) strayEnd()
        }
      }
      // (item 1299, its row's 「放不回去的（那一格已滿…）放到吧台或收進倉庫，照真的店怎麼做自己判斷」: no room for it in its kind's places in
      // either fridge (the stock keeper's filled them meanwhile): not set down on the bar (a bottle no one's paid for in among the customers'
      // things), into the stock room with it, the back stock's, as the sweeping things are fetched (one at a time along its lane, the stock
      // keeper stood aside first: item 1304): in along the lane to the crates and the cartons along its back wall, bent to them, put down in
      // among them; out along the lane again, on to the next lying on the floor or back to their place)
      else if (w.phase === 'strayStowGo') walk(() => { if (storeLane) face(storeLane.out); w.phase = 'strayStowWait'; w.t = 0 })
      else if (w.phase === 'strayStowWait') {
        if (!w.inLane && kitLaneFree(wi)) { w.inLane = true; w.laneOut = undefined }
        const sl = storeLane
        if (!sl || !stowAt || !w.stray) strayEnd()
        else if (w.inLane && (kitClear() || w.t > KIT_WAIT_MOST)) {
          go([sl.aisle.clone(), sl.out.clone(), sl.mid.clone(), sl.inside.clone(), stowAt.stand.clone()], 'strayStowIn')
        }
      }
      else if (w.phase === 'strayStowIn') walk(() => { if (stowAt) face(stowAt.face); stowFit(); w.phase = 'strayStow'; w.t = 0 })
      else if (w.phase === 'strayStow') {
        const sd = w.stray, f = frame.current
        if (sd && w.t >= STRAY_STOW_AT && FRIDGE_STOCK.out.includes(sd) && stowBack(FRIDGE_STOCK.out.indexOf(sd)) && f) {
          bottleClink(isCan(sd.id), f.localToWorld(STRAY_W.copy(w.pos)))
        }
        if (w.t >= STRAY_STOW_S) {
          const sl = storeLane, lane = sl && stowAt ? [stowAt.stand.clone(), sl.inside.clone(), sl.mid.clone(), sl.out.clone(), sl.aisle.clone()] : [w.pos.clone()]
          const nth = (w.strayN ?? 0) + 1
          w.stray = undefined; w.strayTo = undefined; w.strayPutAt = undefined; w.strayPush = undefined
          w.laneOut = pathLength(lane)
          if (SHOP.leaving || wi === H || !strayStart(lane, nth)) { w.strayN = undefined; go([...homeToLane(wi), ...lane.slice(0, -1).reverse()], 'back') }
        }
      }
      // ---- (item 1300, the owner's 「在閉店時，會隨機觸發去拿飲料喝」: a drink of their own, the shop shut. Before its fridge as for putting a
      // drink back (a step short of it while a customer's at it); its door let swing open, the right hand in to the front one of its place, drawn
      // out and up before the chest, its clink, the shop's stock less one (App books it as its own use); a step back off the doors' swing, the
      // left hand to its top: opened (a can's tab, a bottle's cap, a carton's straw: each its sound); drunk standing there in two or three
      // mouthfuls (sipBeat: gulps heard, the eyes screwed up), a word to themselves after the first; back in through their gate and across the
      // kitchen to the bins by the sink, its lid up, the empty let fall into its bin and heard landing; back to their place. Called off (the
      // floor no longer the owner's), back from where they are)
      else if (w.phase === 'sipGo') {
        const n = w.sipTo?.[0] ?? 0
        if (w.sipOwner !== ownerServes) sipEnd('off')
        else {
          if (FRIDGE_CUSTOMERS[n] > 0 && w.len - rampedAlong(w.t, w.len) < 0.45) w.t = Math.max(0, w.t - adv)
          walk(() => {
            if (fridges?.[n]) w.yaw = fridges[n].yaw + Math.PI
            // (item 1380: the owner before it, out past its doors' swing: on in between them once they're wide)
            const stand = w.sipOwner && w.sipTo ? strayPutSpot(w.sipTo, STRAY_PUT_Z, OWN_PUT_X) : null
            if (stand) { w.path = [w.pos.clone(), stand]; w.len = pathLength(w.path); w.phase = 'sipIn' }
            else w.phase = 'sipTake'
            w.t = 0
          })
        }
      }
      else if (w.phase === 'sipIn') {
        // (item 1380: the owner, before his fridge, waits on its doors swinging open, and steps in between them once they're wide)
        const a = w.path[0], b = w.path[w.path.length - 1], n = w.sipTo?.[0] ?? 0
        if (!a || !b || !w.sipTo || !STRAY.hosts[n] || w.sipOwner !== ownerServes) sipEnd('off')
        else if (w.t < 0.05 && (FRIDGE_STATE[n]?.swing ?? 1) < OWN_WIDE) w.t = 0
        else {
          w.pos.lerpVectors(a, b, kitEase(w.t / OWN_STEP_S))
          if (w.t >= OWN_STEP_S) { w.phase = 'sipTake'; w.t = 0 }
        }
      }
      else if (w.phase === 'sipTake') {
        const to = w.sipTo
        if (!to || !STRAY.hosts[to[0]] || w.sipOwner !== ownerServes) sipEnd('off')
        else if (!w.sip && w.t >= OWN_GRAB) {
          // (the front one of its place taken hold of; not while the player has a drink in hand (it moves in the list); its place emptied
          // meanwhile, back)
          const [n, r, k] = to
          if (document.body.classList.contains('is-carrying')) w.t = OWN_GRAB
          else if (!FRIDGE_STOCK.units[n]?.[r]?.[k] || (FRIDGE_STOCK.counts[n]?.[r]?.[k] ?? 0) <= 0) sipEnd('off')
          else {
            const had = FRIDGE_STOCK.out.length
            pullOut(n, [r, k], shelfLayout(n, r).xs[k] ?? 0, 0.16)
            const sd = FRIDGE_STOCK.out.length > had ? FRIDGE_STOCK.out[FRIDGE_STOCK.out.length - 1] : undefined
            if (!sd) sipEnd('off')
            else {
              sd.by = wi; sd.held = true; sd.sip = true
              w.sip = sd
              bottleClink(isCan(sd.id), FRIDGE_AT[n])
              SELF_DRINK.onTake?.(sd.id, w.sipOwner ? null : crewAt(wi)?.id ?? null)
            }
          }
        } else if (w.sip && w.t >= OWN_TAKEN) {
          // (in hand before the chest: a step back off its doors' swing, still facing it; the owner back to before its middle, item 1380)
          const back = w.sipOwner ? strayPutSpot(to, OWN_SIP_Z, OWN_PUT_X) : strayPutSpot(to, OWN_DRINK_Z)
          w.path = [w.pos.clone(), back ?? w.pos.clone()]
          w.len = pathLength(w.path)
          w.phase = 'sipStep'
          w.t = 0
        }
      }
      else if (w.phase === 'sipStep') {
        const a = w.path[0], b = w.path[w.path.length - 1]
        if (!w.sip || !a || !b || w.sipOwner !== ownerServes) sipEnd('off')
        else {
          w.pos.lerpVectors(a, b, kitEase(w.t / OWN_STEP_S))
          if (w.t >= OWN_STEP_S) { w.phase = 'sipOpen'; w.t = 0; OWN_TICK[wi].crack = false }
        }
      }
      else if (w.phase === 'sipOpen') {
        const sd = w.sip
        if (!sd || w.sipOwner !== ownerServes) sipEnd('off')
        else {
          const T = OWN_TICK[wi]
          if (w.t >= OWN_CRACK && !T.crack) { T.crack = true; drinkOpenSound(emptyOf(sd.id), OWN_HANDS[wi].right, SIP_FIZZ.has(sd.id)) }
          if (w.t >= OWN_OPEN_S) { w.phase = 'sipDrink'; w.t = 0; T.gulp = -1 }
        }
      }
      else if (w.phase === 'sipDrink') {
        const sd = w.sip, n = w.sipN ?? 2
        if (!sd || w.sipOwner !== ownerServes) sipEnd('off')
        else {
          const b = sipBeat(w.t, n, OWN_BEAT_T), T = OWN_TICK[wi]
          if (b && b.beat === 'hold' && b.k * SIP_HOLD >= 0.3) {
            const gi = b.i * 16 + Math.floor((b.k * SIP_HOLD - 0.3) / OWN_GULP)
            if (gi !== T.gulp) { T.gulp = gi; sipGulp(OWN_HANDS[wi].right) }
          }
          if (b && b.i === 0 && b.beat === 'rest' && !w.sipSaid) {
            w.sipSaid = true
            const id = w.sipOwner ? 'owner' : crewAt(wi)?.id, L = LINES[lang]
            const line = w.sipOwner ? (ownerLate(getClock().minute) ? L.sipOwnerLate(OWN_SAID.n++) : L.sipOwner(OWN_SAID.n++)) : L.sipStaff(OWN_SAID.n++)
            if (id) STAFF_TALK.push({ ...crewWord(performance.now() + 0.2 + wi, id, line, 2600), soft: true })
          }
          if (!b) sipToBin()
        }
      }
      else if (w.phase === 'sipBinGo') {
        if (!w.sip || w.sipOwner !== ownerServes) sipEnd('off')
        else walk(() => {
          const sd = w.sip, kind = w.sipBin, f = frame.current, host = sd ? STRAY.hosts[sd.unit] : undefined
          const b = kind && f && host && sd ? binSpot(kind, shelfTall(sd.id) * STRAY_HOLD_AT * host.getWorldScale(OWN_V).x / Math.max(1e-6, f.getWorldScale(OWN_V2).x)) : null
          if (!b || !kind || !f) { sipEnd('off'); return }
          face(b.mouth)
          w.sipOver = b.over
          w.phase = 'sipBin'
          w.t = 0
          SINK_BIN.lids[kind].until = Math.max(SINK_BIN.lids[kind].until, performance.now() + OWN_LID_MS)
          binLidSound('lift', f.localToWorld(b.mouth.clone()))
        })
      }
      else if (w.phase === 'sipBin') {
        const sd = w.sip, kind = w.sipBin, f = frame.current
        if (!sd || !kind || !w.sipOver || !f) sipEnd('off')
        else {
          // (its lid kept up till the empty's in (the game's pace: up through a pause, not shut over the hand by the wall's clock))
          if (!w.sipLanded) SINK_BIN.lids[kind].until = Math.max(SINK_BIN.lids[kind].until, performance.now() + 250)
          if (!w.sipDrop && w.t >= OWN_DROP) {
            // (let go of over its mouth: down into it from there, turning over as it falls)
            const g = STRAY.drawn.get(sd), host = STRAY.hosts[sd.unit], o = waiterObjs.current[wi]
            const holdY = shelfTall(sd.id) * STRAY_HOLD_AT, b = binSpot(kind, 0)
            if (g && host && o && b) {
              g.updateWorldMatrix(true, false)
              const kb = host.getWorldScale(OWN_V).x / Math.max(1e-6, f.getWorldScale(OWN_V2).x)
              w.sipDrop = { from: f.worldToLocal(g.localToWorld(new THREE.Vector3(0, holdY, 0))), to: b.mouth.clone().setY(b.land + holdY * kb * 0.6),
                q: g.getWorldQuaternion(new THREE.Quaternion()), axis: new THREE.Vector3(1, 0, 0).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion())), t: w.t }
            } else w.sipDrop = { from: w.sipOver.clone(), to: w.sipOver.clone(), q: new THREE.Quaternion(), axis: new THREE.Vector3(1, 0, 0), t: w.t }
          }
          if (w.sipDrop && !w.sipLanded && w.t >= w.sipDrop.t + OWN_FALL) {
            // (in: heard landing, the bin the fuller by it; gone once its lid's down over it)
            w.sipLanded = true
            const waste = emptyOf(sd.id), mouth = f.localToWorld(w.sipOver.clone().setY(w.sipDrop.to.y))
            SINK_BIN.b = toss(SINK_BIN.b, waste)
            binDropSound(waste, mouth)
            OWN_BINNED.set(sd, { at: Math.max(SINK_BIN.lids[kind].until, performance.now()) + OWN_SHUT_MS, kind, mouth })
          }
          if (w.sipLanded && w.t >= OWN_BIN_S) sipEnd('done')
        }
      }
      else if (w.phase === 'toBox') walk(() => { w.phase = 'boxTake'; face(takeoutOf().at) })
      else if (w.phase === 'boxTake' && w.t > 0.45) {
        // (the bag up off the cook table (Roasting lets its food go with it): with a cashier at the till, across the kitchen and down off its
        // floor to the takeaway stand behind them; else back across the kitchen, out through their gate to the step)
        const o = TAKEOUT.orders.find((x) => x.id === w.box)
        if (o) o.taken = true
        if (bagsIn() || !visitors.current.has(w.box ?? -1)) {
          const st = standSpots()
          const path = [...kitchenRoute(SERVE_COUNTER.out ?? pickupSpot, st.edge), st.reach]
          path[0] = w.pos.clone()
          go(path, 'toStand')
        } else {
          const path = [...kitchenRoute(SERVE_COUNTER.out ?? pickupSpot, home.at), ...tillPath(wi).slice(1)]
          path[0] = w.pos.clone()
          go(path, 'toTill')
        }
      } else if (w.phase === 'toStand') walk(() => { w.phase = 'standPut'; face(standSpots().at) })
      // (there by the stand (item 722): waiting, turned the way their place faces, out to the room and the door)
      else if (w.phase === 'toWait') walk(() => { w.phase = 'idle'; w.waitAt = w.pos.clone(); w.yaw = home.yaw; w.seat = -1 })
      else if (w.phase === 'standPut' && w.t > 0.45) {
        // (set down on it for the cashier; back the way they came)
        if (w.box !== undefined) TAKEOUT_STAND.bags.push(w.box)
        boxClaimed.current.delete(w.box ?? -1)
        w.box = undefined
        // (the floor's server, who waits here anyway with nothing to do (item 722): stays, turned out to the room; walked back in to their
        // place, they came straight out again)
        // (not the second cook (item 1004): back to his board)
        if (wi !== H && waitsByStand(duty)) { w.phase = 'idle'; w.waitAt = w.pos.clone(); w.yaw = home.yaw; w.t = 0; w.still = 0 }
        // (the way they came, from their place to here: walked from its end, here, back to its start (the owner's item 36: given from here,
        // they were back inside their gate the moment they set off, walked out to the stand again, and were at their place again, at a jump
        // each time, every takeaway the cashier handed over)
        // (and from where that way began to their place round what's in the kitchen (item 173): the way out began at the serving counter
        // (item 167), and their place put straight before it, the last of it went straight through the low rack, the warmer and the cook
        // table's corner: pushed out of the table, a jump each time, a dozen a night)
        else go([...kitchenRoute(home.at, w.path[0] ?? w.pos).slice(0, -1), ...w.path.slice(0, -1).map((v) => v.clone()), w.pos.clone()], 'back')
      } else if (w.phase === 'toTill') walk(() => {
        w.phase = 'hand'
        const v = visitors.current.get(w.box ?? -1)
        if (v) face(v.pos)
        const id = ownerServes ? 'owner' : crewAt(wi)?.id
        if (id) STAFF_TALK.push(crewWord(performance.now() + wi, id, LINES[lang].takeoutHand(!!v?.rider), 3000))
      })
      // (item 1134: once the customer's hand is out to it and it's in it (a while at most, in case they never come to it))
      else if (w.phase === 'hand' && w.t > 0.6 && ((visitors.current.get(w.box ?? -1)?.reach ?? 1) >= 1 || w.t > 2.5)) {
        // (into their hands; back the way they came, in through their gate; the cashier's copy kept in their hand till theirs is drawn)
        const v = visitors.current.get(w.box ?? -1)
        if (v) { v.order.handed = true; handOff.current = { id: v.id, t: 0 } }
        boxClaimed.current.delete(w.box ?? -1)
        w.box = undefined
        go(tillPath(wi).slice(0, -1).concat(w.pos.clone()), 'back')
      }
      // (the sake station (item 177): there, square on to it; their own to pour first (no plater), or lifted onto the tray as it waits)
      else if (w.phase === 'toSakePass') walk(() => {
        w.yaw = stationYaw()
        const j = sakeJob.current
        if (!j || j.server !== wi) go(kitchenRoute(homeOf(wi).at, w.pos), 'back')
        else if (j.pourer === wi && j.t < POUR_TOTAL) { w.phase = 'sakePour'; j.t = 0 }
        else w.phase = 'sakeUp'
      })
      else if (w.phase === 'sakePour') {
        const j = sakeJob.current
        if (j) j.t = Math.min(POUR_TOTAL, w.t)
        if (!j) go(kitchenRoute(homeOf(wi).at, w.pos), 'back')
        else if (w.t >= POUR_TOTAL) { w.phase = 'sakeUp'; w.t = 0 }
      }
      else if (w.phase === 'sakeUp') {
        const j = sakeJob.current
        if (!j || !guestSits(j.guest, j.seat)) { sakeJob.current = null; go(kitchenRoute(homeOf(wi).at, w.pos), 'back') }
        else {
          j.up = Math.min(1, w.t / SAKE_UP_S)
          if (w.t >= SAKE_UP_S) {
            // (on the tray: back across the kitchen to their place, out through their gate, along the aisle and in beside the customer)
            go(outWay(wi, w.pos, j.seat), 'sakeGo')
          }
        }
      }
      else if (w.phase === 'sakeGo') walk(() => {
        const j = sakeJob.current
        if (!j) { go(kitchenRoute(homeOf(wi).at, w.pos), 'back'); return }
        w.phase = 'sakeSet'
        face(sakeSpotOf(j.seat).at)
        const id = ownerServes ? 'owner' : crewAt(wi)?.id
        if (id) STAFF_TALK.push(crewWord(performance.now() + wi, id, LINES[lang].sakeServe(j.guest), 2600))
      })
      else if (w.phase === 'sakeSet') {
        const j = sakeJob.current
        if (j) j.down = Math.min(1, w.t / SAKE_SET_S)
        if (!j || w.t >= SAKE_SET_S) {
          // (down at their place, the cup by it: theirs (Roasting has them drink it); they gone meanwhile, it's taken back with the server)
          if (j && guestSits(j.guest, j.seat)) { SAKE_SEATS.add(j.seat); SAKE.ready.add(j.guest); SAKE.served++ }
          const seat = j?.seat ?? nearestSeat(w.pos)
          sakeJob.current = null
          go(backPath(wi, seat).slice(0, -1).concat(w.pos.clone()), 'back')
        }
      }
      // (a customer's bowls: at the counter, taken up onto the tray; or filled by the server themself at the cooker and the pot; out to the
      // customer's place and set down there, rice on their left, soup on their right)
      else if (w.phase === 'toBowlPass') walk(() => {
        const b = passQ.current.find((x) => x.server === wi)
        if (!b) go(kitchenRoute(homeOf(wi).at, w.pos), 'back')
        else { w.phase = 'bowlUp'; w.t = 0; face(passAt(Math.max(0, b.row), 'rice').lerp(passAt(Math.max(0, b.row), 'soup'), 0.5)) }
      })
      else if (w.phase === 'toRiceFill') walk(() => { const j = bowlJob.current; if (!j) { go(kitchenRoute(homeOf(wi).at, w.pos), 'back'); return } j.W = riceFillAt(); j.t = 0; w.yaw = Math.atan2(j.W.face.x, j.W.face.z); w.phase = 'bowlRice'; w.t = 0 })
      else if (w.phase === 'bowlRice') {
        const j = bowlJob.current
        if (!j) go(kitchenRoute(homeOf(wi).at, w.pos), 'back')
        else {
          j.t = Math.min(RICE_LEN, w.t)
          if (w.t >= RICE_LEN) {
            const r = takeRice(RICE.rice, RICE.kama)
            RICE.rice = r.rice; RICE.kama = r.kama; RICE.lid = 0
            j.riceFill = 1
            if (j.soup) { j.stage = 'soup'; const to = soupFillAt().stand, path = kitchenRoute(w.pos, to); if (!path.length || path[path.length - 1].distanceTo(to) > 0.02) path.push(to.clone()); go(path, 'toSoupFill') }
            else filledOut(j)
          }
        }
      }
      else if (w.phase === 'toSoupFill') walk(() => { const j = bowlJob.current; if (!j) { go(kitchenRoute(homeOf(wi).at, w.pos), 'back'); return } j.W = soupFillAt(); j.t = 0; w.yaw = Math.atan2(j.W.face.x, j.W.face.z); w.phase = 'bowlSoup'; w.t = 0 })
      else if (w.phase === 'bowlSoup') {
        const j = bowlJob.current
        if (!j) go(kitchenRoute(homeOf(wi).at, w.pos), 'back')
        else {
          j.t = Math.min(SOUP_LEN, w.t)
          if (w.t >= SOUP_LEN) {
            const b = takeBowl(SOUP.pot, SOUP.left)
            SOUP.pot = b.pot; SOUP.left = b.left
            j.soupFill = 1
            filledOut(j)
          }
        }
      }
      else if (w.phase === 'bowlUp') {
        // (those whose customer's gone meanwhile put by; the rest lifted onto the tray)
        dropBowls((b) => b.server !== wi || guestSits(b.guest, b.seat))
        const mine = passQ.current.filter((b) => b.server === wi)
        if (!mine.length) go(kitchenRoute(homeOf(wi).at, w.pos), 'back')
        else {
          for (const b of mine) b.up = Math.min(1, w.t / BOWL_UP_S)
          if (w.t >= BOWL_UP_S) {
            // (on the tray: back across the kitchen to their place, out through their gate, along the aisle and in beside the first customer)
            go(outWay(wi, w.pos, mine[0].seat), 'bowlGo')
          }
        }
      }
      else if (w.phase === 'bowlGo') walk(() => {
        const b = passQ.current.find((x) => x.server === wi)
        if (!b) { go(kitchenRoute(homeOf(wi).at, w.pos), 'back'); return }
        w.phase = 'bowlSet'
        faceBar(w, b.seat)
        const id = ownerServes ? 'owner' : crewAt(wi)?.id
        if (id) STAFF_TALK.push(crewWord(performance.now() + wi, id, LINES[lang].sideServe(b.guest, b.rice, b.soup), 2600))
        lookUpAt(b.seat, w.pos)
      })
      else if (w.phase === 'bowlSet') {
        const b = passQ.current.find((x) => x.server === wi)
        if (b) b.down = Math.min(1, w.t / BOWL_SET_S)
        if (!b || w.t >= BOWL_SET_S) {
          // (down at their place: theirs (Roasting has them eat them); they gone meanwhile, taken back with the server)
          if (b && guestSits(b.guest, b.seat)) setBowls(b)
          dropBowls((x) => x !== b, (x) => guestSits(x.guest, x.seat))
          const seat = b?.seat ?? nearestSeat(w.pos)
          // (the next set on the tray: along the aisle to its place, at the same counter (item 207)); their customer gone, put by
          const next = passQ.current.find((x) => x.server === wi && guestSits(x.guest, x.seat))
          dropBowls((x) => x.server !== wi || x === next)
          if (next) go([w.pos.clone(), aisleBeside(seat), aisleBeside(next.seat), besideSeat(next.seat)], 'bowlGo')
          else go(backPath(wi, seat).slice(0, -1).concat(w.pos.clone()), 'back')
        }
      }
      else if (w.phase === 'pickup' && (w.pick !== undefined || pickupReady(w.slot, w.t))) {
        if (w.pick === undefined) {
          // (what's set out for the seat taken up off the plating place, once nothing more's flying to it: its plate, if one's laid there, onto the
          // tray, and the food with it; the slot free)
          const k = w.slot ?? -1
          w.keys = [...SERVICE.waiting.entries()].filter(([, n]) => n === w.seat).map(([key]) => key)
          for (const key of w.keys) {
            SERVICE.waiting.delete(key)
            SERVICE.claimed.add(key)
          }
          const r = runs.current.find((x) => x.phase === 'ready' && x.slot === k)
          if (r) {
            r.phase = 'carry'
            r.slot = undefined
            w.run = r.key
            // (item 1133, the owner's 「外場與內場交接」: taken up in the right hand from where it lies onto the tray on the left (pick), at the
            // plating place's size till then (it was on the tray in a frame, a size bigger); the owner at the fire hands it over with a word
            // now and then, and they answer)
            const po = runObjs.current.get(r.key)
            if (po && STAFF_PICK.on) {
              w.pick = 0
              w.pickFrom = (w.pickFrom ?? new THREE.Vector3()).copy(po.position)
              const id = crewAt(wi)?.id
              if (id && !ownerServes && performance.now() - OWNER_GRILL.seenAt < 1000) crewHandOff(lang, id)
            } else po?.scale.setScalar(1)
          }
          if (k >= 0) PLATING.slots[k] = null
          w.slot = undefined
        } else w.pick += adv
        if (w.pick === undefined || w.pick >= PICK_REACH + PICK_LIFT) {
          if (w.pick !== undefined) runObjs.current.get(w.run ?? -1)?.scale.setScalar(1)
          w.pick = undefined
          // (that customer's bowls waiting at the counter taken out with it, on the same tray beside the plate: a meal goes out together (item
          // 207: a trip of their own each, the bowls had both servers going all evening, the food left waiting at the plating place behind them))
          // (item 1420: a dish only if it goes on the tray beside the plate (obon's withDish: the long plate and a dish's plate won't both): else
          // it's taken out on a trip of its own)
          const runKind = runs.current.find((x) => x.key === w.run)?.kind ?? 'round'
          const withIt = passQ.current.find((b) => b.server === undefined && b.seat === w.seat && guestSits(b.guest, b.seat) && (!b.dish || !!withDish(runKind, dishOnTray(b.dish))))
          if (withIt) {
            withIt.server = wi
            withIt.with = true
            const to = passSpot(), path = kitchenRoute(w.pos, to)
            if (!path.length || path[path.length - 1].distanceTo(to) > 0.02) path.push(to.clone())
            go(path, 'toBowlWith')
          } else {
            const rt = routeTo(w.seat, wi)
            rt.path[0] = w.pos.clone()
            go(rt.path, 'go')
          }
        }
      } else if (w.phase === 'toBowlWith') walk(() => {
        const b = passQ.current.find((x) => x.server === wi && x.with)
        w.phase = 'bowlWith'
        w.t = 0
        if (b && b.row >= 0) face(passAt(b.row, 'rice').lerp(passAt(b.row, 'soup'), 0.5))
      })
      else if (w.phase === 'bowlWith') {
        const b = passQ.current.find((x) => x.server === wi && x.with)
        if (b) b.up = Math.min(1, w.t / BOWL_UP_S)
        if (!b || w.t >= BOWL_UP_S) {
          // (on the tray with the food: out through their gate, along the aisle, in beside the customer)
          go(outWay(wi, w.pos, w.seat), 'go')
        }
      } else if (w.phase === 'go') walk(() => {
        w.phase = 'set'; faceBar(w, w.seat)
        const id = crewAt(wi)?.id
        if (id) STAFF_TALK.push(crewWord(performance.now() + wi, id, LINES[lang].serveSay(Math.floor(Math.random() * 3)), 2600))
        lookUpAt(w.seat, w.pos)
      })
      else if (w.phase === 'set' && w.t > 0.4) {
        // (down at their place: the plate, and what's on it with it; their bowls brought with it too (item 207)); heard as it's set down (item 320)
        const r = run()
        if (r && frame.current) plateDownSound(frame.current.localToWorld(plateAt(w.seat).clone()))
        if (r && r.phase === 'carry') r.phase = 'set'
        for (const b of passQ.current) if (b.server === wi && b.with && guestSits(b.guest, b.seat)) setBowls(b)
        dropBowls((b) => !(b.server === wi && b.with), (b) => guestSits(b.guest, b.seat))
        for (const k of w.keys) {
          SERVICE.carried.delete(k)
          SERVICE.claimed.delete(k)
          SERVICE.delivered.add(k)
        }
        // (its turn kept for Roasting to lay what's on it by, till it's laid (item 228))
        w.keys = []
        w.run = null
        // (on the way back, the dirty plates left along this counter that nobody's gone for, the nearest first, a tray's three: taken up as
        // they go by, to the sink with them (item 53: only the floor's server cleared, and only with nothing to carry, and on an ordinary
        // evening nearly three of the eight seats stood with a dirty plate on them at any time, not to be sat at till it's cleared))
        const spoken = new Set(waiters.current.flatMap((x) => x.carry ?? []))
        const hereN = w.seat, here = seats[hereN]
        // (not the second cook (item 845): back to his board and his own orders, which wait for him while he's out (a quarter of his time
        // out was the dirty plates to the sink))
        // (item 1407: nor without a cloth of their own, or with theirs worn out)
        const rags = ownerServes ? undefined : clothNeed(CLOTHS.list, wi)
        const by = SHOP.leaving || wi === H || rags === 'none' || rags === 'must' ? [] : onTheWay(here.counter, runs.current.filter((x) => x.phase === 'dirty' && !spoken.has(x.key) && !stillAt(x))
          .map((x) => ({ run: x, counter: seats[x.seat].counter, far: seats[x.seat].mid.distanceTo(here.mid) })))
        if (by.length) {
          w.carry = by.map((x) => x.run.key)
          w.seat = by[0].run.seat
          go([w.pos.clone(), aisleBeside(hereN), seats[w.seat].aisle.clone(), squareAt(w.seat)], 'clearGo')
        }
        // (back the shortest way to their place, in through their gate)
        else go(backPath(wi, w.seat).slice(0, -1).concat(w.pos.clone()), 'back')
      } else if (w.phase === 'back') {
        // (item 1406: and waiting on it for another at the bar, as on any way of theirs)
        // (item 1459: and a step outside their gate while someone's coming out through it, or just ahead going in; walked from its end (12-11:
        // left out, those on their way back in never waited for it: the second cook on his way back met a server coming out, 9 cm apart))
        const gateWait = gateHold(wi, w.path, rampedAlong(w.t, w.len), step, true)
        const held = Math.max(holdAtBar(-1 - wi, w.pos, w.yaw, adv), gateWait)
        if (held > 0) w.t = Math.max(0, w.t - adv * held)
        // (picking up their pace on the way back too (item 183))
        const d = rampedAlong(w.t, w.len)
        const { p, dir } = alongPath(w.path, w.len - d)
        // (item 1462: those stepping aside for them see them on round its corners: seen going straight on, a customer by the till stepped aside for them as they turned off)
        onWay(waiterObjs.current[wi], w.path, w.len - d, true)
        // (item 1133, its seventh batch: stepping aside on it as on any way of theirs (walk()): past the cooks stood at their work, and for the
        // staff coming at them or stood on it (on their way back they stepped aside for no one: the one coming at them stepped half of it, and
        // they went through each other); walked from the way's end, so the way they go is the other way along it)
        if (STAFF_PASS.on) {
          BACK_DIR.set(-dir.x, 0, -dir.z)
          const po = pastStep(p, BACK_DIR, d, w.len, wi, step)
          p.x += po.x; p.z += po.z
          const ho = headOnStep(p, BACK_DIR, d, w.len, wi, step, gateWait >= 1 && GATE_SWITCH.wait)
          p.x += ho.x; p.z += ho.z
        }
        w.pos.copy(p)
        // (item 1145: stepping back out from beside the customer to the aisle, turned to the way on as they go: pivotDir)
        const pv = STAFF_PIVOT.on ? pivotDir(w.path, d, true, PIVOT_DIR, w.offBar ? OFF_BAR : STEP_OUT) : null
        w.yaw = pv ? Math.atan2(pv.x, pv.z) : Math.atan2(-dir.x, -dir.z)
        // (item 1386: the owner, there again: turned to the way his own figure faces before he's let go to it (shown at once turned another
        // way, through his own eyes the view swung round); HOME_TURN_MOST at most, in case it's turning itself)
        const settle = d >= w.len && ownerServes && wi !== H ? bossYaw() : null
        if (settle !== null) {
          w.yaw = settle
          w.homeTurn = (w.homeTurn ?? 0) + adv
        }
        const turned = settle === null || (w.homeTurn ?? 0) > HOME_TURN_MOST || Math.abs(Math.atan2(Math.sin(settle - (w.look ?? settle)), Math.cos(settle - (w.look ?? settle)))) < 0.06
        if (d >= w.len && turned) {
          w.homeTurn = undefined
          // (item 1380: the owner at his place again from a drink of his own, his hands' way as it was before it)
          if (ownerServes && wi !== H) handsBack()
          w.phase = 'idle'
          w.pos.copy(home.at)
          w.yaw = home.yaw
          w.t = 0
          w.seat = -1
          w.broom = false
          // (item 1216: back at their place from a round along the bar: the papers put by)
          w.round = undefined; w.papers = undefined; w.roundT = undefined; w.pass = undefined
          w.hang = undefined; w.take = undefined; w.washed = undefined; w.ragWait = undefined
        }
      } else if (w.phase === 'clearGo' || w.phase === 'clearBack') walk(() => {
        if (w.phase === 'clearGo') {
          // (at the seat: the plate up off the bar onto the tray)
          takePlate(nextToTake(w.carry, runs.current))
        } else {
          face(inBar('SinkBasinFloor', endOf(1)))
          w.phase = 'drop'
          // (item 1186: the rubbish bin's lid up for the crumpled papers tossed into it as the plates are tipped in (binThrow keeps it up after))
          // (item 1381: not those in the bin already, put in by hand at it on the way)
          if ((w.carry ?? []).some((k) => { const x = runs.current.find((y) => y.key === k); return !!x?.balled && !x.ballIn })) SINK_BIN.lids.rubbish.until = Math.max(SINK_BIN.lids.rubbish.until, performance.now() + 900)
        }
      })
      // (the clean pair laid once it's wiped and its new paper's down (item 600; item 1406: one after the other, it was while the cloth was
      // still going over it))
      else if (w.phase === 'clearTake' && w.t >= clearStart('lay') && laidAgain(w) && w.t >= CLEAR_LEN) {
        wore()
        // (item 1157: its new paper down)
        SHIKI.used.delete(w.seat)
        SHIKI.swap.delete(w.seat)
        // (item 1210: down on a place that had none (taken up the night before, not readied yet), as on any)
        SHIKI.away.delete(w.seat)
        // (another dirty plate at this counter still to take: on along the aisle to it; or back in through their gate, across to the sink)
        // (item 1406: in the order they went for them, each taken at its own place; another at the one they're at, taken from where they stand)
        const next = nextToTake(w.carry, runs.current)
        if (next && next.seat === w.seat) { takePlate(next); w.t = 0 }
        else if (next) {
          const from = w.seat
          w.seat = next.seat
          go(barToBar(w.pos, from, next.seat), 'clearGo')
        } else {
          const back = upToBar(backPath(wi, w.seat), w.seat, w.pos).reverse()
          // (item 1381: what's left on the plates and the empties to the bins by the sink first, to the step out before them)
          const tj = tossFor()
          if (tj) {
            w.toss = tj
            const inner = kitchenRoute(home.at, tj.before)
            if (!inner.length || inner[inner.length - 1].distanceTo(tj.before) > 0.02) inner.push(tj.before.clone())
            go([...back, ...inner.slice(1)], 'tossGo')
          } else go([...back, ...kitchenRoute(home.at, sinkFront()).slice(1)], 'clearBack')
        }
      }
      // (item 1381: to the bins by the sink with what they've cleared: at the step out before them, in if no one's at them, else waiting
      // there; in to them, turned the way they stand to them; at them)
      else if (w.phase === 'tossGo') walk(tossNext)
      else if (w.phase === 'tossWait') { if (!sinkBinsBusy(tossWho) || w.t > TOSS_WAIT_MOST) tossNext() }
      else if (w.phase === 'tossIn') {
        atSinkBins(tossWho)
        walk(() => { w.yaw = w.toss?.yaw ?? w.yaw; w.phase = 'toss'; w.t = 0 })
      }
      else if (w.phase === 'toss') tossStep()
      else if (w.phase === 'prepGo') walk(() => {
        faceBar(w, w.seat)
        w.t = 0
        // (item 1237: there to lay its new paper, or to wipe it (its paper taken up first if one's still down))
        // (item 1406: or the first of a stretch of them, wiped going along)
        if (w.prepLay) w.phase = 'prepLay'
        else if (w.pass) { w.phase = 'prepPass'; w.pass.v = 0; w.pass.t = 0; w.pass.done = -1; w.pass.next = passNext(prepAs(wi), seatsPer, passable, w.seat, w.pass.dir) }
        else { w.phase = 'prepWipe'; w.prepTake = !SHIKI.away.has(w.seat) }
      })
      // (item 1407, the owner's 「有需要洗滌再從流理台洗完再拿回來晾乾」: their cloth worn, or done with for the day: at the sink, out of their waist and rubbed
      // under the tap, wrung out over the basin (StaffFigure's scrub and wring), and on to the hooks with it held before them; kept, wet as it is, with
      // none dry there to change it for)
      else if (w.phase === 'clothSinkGo') walk(() => {
        face(inBar('SinkBasinFloor', endOf(1)))
        w.phase = 'clothWash'
        const o = waiterObjs.current[wi]
        if (o) washSplash(o.getWorldPosition(SOUND_AT))
      })
      else if (w.phase === 'clothWash') {
        const o = waiterObjs.current[wi], f = frame.current
        // (the water wrung out of it into the basin)
        for (const [at, x] of WRUNG) if (o && f && w.t >= at && w.t - adv < at) {
          o.localToWorld(DROP_FROM.set(x, 0.7, 0.57))
          f.localToWorld(DROP_TO.copy(inBar('SinkBasinFloor', endOf(1))))
          drip({ from: DROP_FROM, to: DROP_TO.set(DROP_FROM.x, DROP_TO.y + 0.02, DROP_FROM.z), kind: 'water' })
        }
        if (w.t >= CLOTH_WASH_S) {
          const n = clothOf(CLOTHS.list, wi, 'table'), now = minutesNow()
          if (n >= 0) clothWashed(CLOTHS.list[n], now)
          meterWater('dish')
          if (n >= 0 && (SHOP.leaving || offToday(wi) || clothPick(CLOTHS.list, 'table', now) >= 0) && clothWay()) {
            w.washed = true
            go([...kitchenRoute(w.pos, home.at), ...homeToLane(wi).slice(1)], 'clothGo')
          } else go(kitchenRoute(home.at, w.pos), 'back')
        }
      }
      // (along the aisle to before the stock room's doorway, as for the sweeping things; in once the lane's theirs and the stock keeper's stepped aside.
      // With customers in, not for long: back to their place with the one they have)
      else if (w.phase === 'clothGo') walk(() => { w.phase = 'clothWait'; if (storeLane) face(storeLane.out) })
      else if (w.phase === 'clothWait') {
        if (!w.inLane && kitLaneFree(wi)) { w.inLane = true; w.laneOut = undefined; STORE_PASS.until = performance.now() + 600 }
        if (open && !SHOP.leaving && !offToday(wi) && w.t > (ragLeft(wi) ? CLOTH_WAIT : RAG_WAIT)) clothOff()
        else if (w.inLane && (kitClear() || w.t > KIT_WAIT_MOST)) { const way = clothWay(); if (way) go(way.lane, 'clothIn'); else clothOff() }
      }
      // (before the hooks: the one they've brought on its own hook, a dry one off its; done for the day, only hung up; with none of their own, only taken, wet if
      // there's none dry)
      else if (w.phase === 'clothIn') walk(() => {
        const way = clothWay(), l = CLOTHS.list, n = clothOf(l, wi, 'table'), done = SHOP.leaving || offToday(wi), now = minutesNow()
        if (way) face(way.ahead)
        w.take = done ? -1 : n >= 0 ? clothPick(l, 'table', now) : clothAny(l, 'table', now)
        w.hang = done || w.take >= 0 ? n : -1
        if (w.hang >= 0 || w.take >= 0) w.phase = 'clothHook'; else clothLeave()
      })
      else if (w.phase === 'clothHook') {
        const l = CLOTHS.list, hang = w.hang ?? -1, take = w.take ?? -1, h = hookAt(w.t, hang >= 0, take >= 0, HOOK)
        if (h.hung && l[hang].by === wi) l[hang].by = -1
        // (in their right hand from then, hung from it; back at their waist as the hand comes back)
        if (h.took && l[take].by < 0) { l[take].by = wi; w.rag = { out: true, t: WAIST_S, flat: 0, soak: 0, roll: 0 } }
        if (w.t >= hookLen(hang >= 0, take >= 0)) clothLeave()
      }
      else if (w.phase === 'closeGo') walk(() => { faceBar(w, w.seat); w.phase = 'closeTake'; w.t = 0 })
      else if (w.phase === 'closeTake' && w.t >= paperLen(true, false, false)) {
        // (item 1210: its paper off for the night; on along the aisle to the next place with one down that no one else is on (item 1237: round
        // the corner to the other counter's once their own's are done), or back to their place, and from there home)
        // (item 1216: folded onto those on their left hand)
        w.papers = (w.papers ?? 0) + 1
        SHIKI.away.add(w.seat)
        SHIKI.swap.delete(w.seat)
        SHIKI.used.delete(w.seat)
        const n = closeNext(wi)
        if (n >= 0) {
          const from = w.seat
          w.seat = n
          alongBar(from, n, squareAt(n), 'closeGo')
        } else go(upToBar(backPath(wi, w.seat), w.seat, w.pos), 'back')
      }
      // (item 1349: on the round for the pairs, at a place: its pair off its rest onto the tray, then the basket it shares with the next emptied
      // onto it (closeUp's chopsPlace); on to the next, or back in through their gate and across to the sink with them)
      else if (w.phase === 'chGo') walk(() => {
        faceBar(w, w.seat)
        w.chX = { pair: pairHere(w.seat), basket: basketHere(w.seat, wi), rest: restHere(w.seat), dish: dishHere(w.seat) }
        w.chGot = 0
        w.chHand = 0
        w.phase = 'chTake'
        w.t = 0
      })
      else if (w.phase === 'chTake') {
        const x = w.chX ?? { pair: false, basket: -1 }, p = chopsPlace(x.pair, x.basket >= 0, !!x.rest, !!x.dish)
        let got = w.chGot ?? 0
        // (taken up off its rest: from now the one in the hand (layWare's), its rest bare)
        if (x.pair && !(got & CH_GOT.grab) && w.t >= PAIR_GRAB) { got |= CH_GOT.grab; CHOPS_OFF.add(w.seat); WARE.ver++ }
        if (x.pair && !(got & CH_GOT.pair) && w.t >= p.pairEnd) { got |= CH_GOT.pair; w.chPairs = (w.chPairs ?? 0) + 1 }
        // (item 1392, the owner's 「碟子跟筷架都沒收，直接蓋下去?」: then its rest, and then its soy dish, each taken up off the place (from then in
        // the hand: layWare's) and set on the tray, the rests side by side, the dishes nested)
        if (x.rest && !(got & CH_GOT.restUp) && w.t >= p.rest + REST_GRAB) { got |= CH_GOT.restUp; SETTING_OFF.rest.add(w.seat); SETTING_OFF.ver++ }
        if (x.rest && !(got & CH_GOT.rest) && w.t >= p.restEnd) { got |= CH_GOT.rest; (w.trayRests ?? (w.trayRests = [])).push(w.seat) }
        if (x.dish && !(got & CH_GOT.dishUp) && w.t >= p.dish + DISH_GRAB) { got |= CH_GOT.dishUp; SETTING_OFF.dish.add(w.seat); SETTING_OFF.ver++ }
        if (x.dish && !(got & CH_GOT.dish) && w.t >= p.dishEnd) { got |= CH_GOT.dish; (w.trayDishes ?? (w.trayDishes = [])).push(w.seat) }
        // (the tissues up out of the basket in the hand, the basket empty; on the tray as the hand's back to it)
        if (x.basket >= 0 && !(got & CH_GOT.take) && w.t >= p.basket + BALLS_UP) {
          got |= CH_GOT.take
          w.chHand = BASKETS.n.get(x.basket) ?? 0
          BASKETS.n.set(x.basket, 0)
          BASKETS.ver++
        }
        if (x.basket >= 0 && !(got & CH_GOT.balls) && w.t >= p.end) { got |= CH_GOT.balls; w.chBalls = (w.chBalls ?? 0) + (w.chHand ?? 0); w.chHand = 0 }
        w.chGot = got
        if (w.t >= p.end) {
          const from = w.seat, n = chNext(wi)
          w.chX = undefined
          if (n >= 0) { w.seat = n; go(seatToSeat(w.pos, from, n), 'chGo') }
          else {
            w.seat = -1
            if ((w.chPairs ?? 0) + (w.chBalls ?? 0) + settingsOn(w) > 0) {
              const back = backPath(wi, from).reverse()
              back[0] = w.pos.clone()
              go([...back, ...kitchenRoute(home.at, sinkFront()).slice(1)], 'chSinkGo')
            } else go(backPath(wi, from), 'back')
          }
        }
      }
      else if (w.phase === 'chSinkGo') walk(() => {
        face(inBar('SinkBasinFloor', endOf(1)))
        // (the rubbish bin's lid up for the tissues tossed into it as the tray's tipped)
        if ((w.chBalls ?? 0) > 0) SINK_BIN.lids.rubbish.until = Math.max(SINK_BIN.lids.rubbish.until, performance.now() + 900)
        w.phase = 'chTip'
        w.t = 0
      })
      else if (w.phase === 'chTip' && w.t >= CH_TIP_S) {
        // (the tissues in the rubbish bin, the pairs in the soaking pot, to be washed there by hand)
        const n = w.chBalls ?? 0
        if (n > 0) { SINK_BIN.b = toss(SINK_BIN.b, 'tissue', BALL_SHEETS * n); SINK_BIN.lids.rubbish.until = Math.max(SINK_BIN.lids.rubbish.until, performance.now() + 500) }
        w.chBalls = 0
        // (item 1392: and the rests and dishes into the basin, washed with them)
        if ((w.chPairs ?? 0) + settingsOn(w) > 0) {
          w.phase = 'chWash'
          w.t = 0
          const o = waiterObjs.current[wi]
          if (o) washSplash(o.getWorldPosition(SOUND_AT))
        } else go(kitchenRoute(home.at, w.pos), 'back')
      }
      else if (w.phase === 'chWash' && washUpT(w) >= setLoadS(loadKinds(w))) {
        // (washed under the tap: on the tray, across to the cabinets under the racks, into its drawers there (unloadPut); item 1392: the rests
        // and the dishes with them, put away there till they're set again in the getting ready; each kind taken up out of the sink onto the
        // tray by hand first, the last of their washing (washUpT))
        soapPlate(); meterWater('dish')
        w.ware = { ...noWares(), chops: w.chPairs ?? 0 }
        w.chPairs = 0
        w.chUnload = true
        WARE.ver++
        go(kitchenRoute(w.pos, rackFront(rackNow(PLATE_RACK.n + 1))), 'unloadCarry')
      }
      // (item 1392, the owner's 「碟子跟筷架都沒收，直接蓋下去?」: at the cabinets under the racks, each place's rest, pair and soy dish still to
      // set out put on the tray, a kind at a time (the dishes a stack, the rests a handful, the pairs a bundle), the first place to go to's on
      // top; the pairs as many as there are clean, for the places gone to first)
      else if (w.phase === 'setGo') walk(() => {
        const ri = rackNow(PLATE_RACK.n + 1)
        face(rackTop(ri))
        const order = setOrderFor(wi), top = order.slice().reverse()
        const rests = top.filter((s) => SETTING_OFF.rest.has(s)), dishes = top.filter((s) => SETTING_OFF.dish.has(s)), pairs: number[] = []
        for (const s of order) {
          if (!CHOPS_OFF.has(s)) continue
          const l = layPlace(WARE.cab)
          if (!l.laid) break
          WARE.cab = l.cab
          pairs.push(s)
        }
        if (pairs.length) WARE.ver++
        w.trayRests = rests
        w.trayDishes = dishes
        w.trayPairs = pairs.reverse()
        w.setOrder = order.filter((s) => rests.includes(s) || dishes.includes(s) || pairs.includes(s))
        w.setFrom = cabFront(ri)
        if (!w.setOrder.length) { w.setOrder = undefined; go(kitchenRoute(home.at, w.pos), 'back'); return }
        w.phase = 'setLoad'
      })
      // (loaded: out through their gate to the first place)
      else if (w.phase === 'setLoad' && w.t >= setLoadS(loadKinds(w))) {
        const n = w.setOrder?.[0] ?? -1
        if (n < 0) { w.setOrder = undefined; go(kitchenRoute(home.at, w.pos), 'back') }
        else { w.seat = n; go(outWay(wi, w.pos, n), 'setTo') }
      }
      // (at a place: turned to it, what of it's on the tray (the top of each kind) set one after another)
      else if (w.phase === 'setTo') walk(() => {
        faceBar(w, w.seat)
        w.setSteps = setSteps(topIs(w.trayRests, w.seat), topIs(w.trayPairs, w.seat), topIs(w.trayDishes, w.seat))
        w.phase = 'setPut'
      })
      else if (w.phase === 'setPut') {
        const s = w.seat, steps = w.setSteps ?? NO_STEPS
        // (each on the bar from its beat's SET_DOWN, off the tray: BarTableware draws the rest and the dish at their place again, BarChopsticks
        // the pair on its rest)
        if (topIs(w.trayRests, s) && setDown(w.t, steps, 'rest')) { w.trayRests!.pop(); SETTING_OFF.rest.delete(s); SETTING_OFF.ver++ }
        if (topIs(w.trayPairs, s) && setDown(w.t, steps, 'pair')) { w.trayPairs!.pop(); CHOPS_OFF.delete(s); WARE.ver++ }
        if (topIs(w.trayDishes, s) && setDown(w.t, steps, 'dish')) { w.trayDishes!.pop(); SETTING_OFF.dish.delete(s); SETTING_OFF.ver++ }
        if (w.t >= setLen(steps)) {
          w.setOrder?.shift()
          const n = w.setOrder?.[0] ?? -1
          w.setSteps = undefined
          if (n >= 0) { w.seat = n; go(seatToSeat(w.pos, s, n), 'setTo') }
          else {
            // (the round done; a pair left on the tray (none should be) back in the cabinets' drawers, not lost)
            const left = w.trayPairs?.length ?? 0
            if (left) { WARE.cab = addWares(WARE.cab, { ...noWares(), chops: left }); WARE.ver++ }
            w.seat = -1
            w.setOrder = undefined; w.trayRests = undefined; w.trayDishes = undefined; w.trayPairs = undefined; w.setFrom = undefined
            go(backPath(wi, s), 'back')
          }
        }
      }
      else if ((w.phase === 'prepWipe' && w.t >= paperLen(!!w.prepTake, false, true)) || (w.phase === 'prepLay' && w.t >= paperLen(false, true, false))) {
        const from = w.seat
        if (w.phase === 'prepWipe') {
          // (item 1237: wiped bare; yesterday's paper, if one was still down, onto those on their left hand first)
          if (w.prepTake) { w.papers = (w.papers ?? 0) + 1; SHIKI.away.add(from); SHIKI.used.delete(from) }
          SHIKI.wiped.add(from)
          wore()
        } else {
          // (item 1210: its new paper down; item 1216: laid by hand off those on their left)
          w.papers = Math.max(0, (w.papers ?? 0) - 1)
          SHIKI.away.delete(from)
          // (the one in hand drawn on a frame or two more where it's laid, till the bar's papers have it again: none missing between)
          heldLinger.current[wi] = 2
          // (item 1349 set its clean pair on its rest here, drawn out from under the papers. Item 1392: its rest, its pair and its soy dish set
          // once the papers are all down, brought out on a tray (setGo))
        }
        SHIKI.swap.delete(from)
        // (the doors opened meanwhile: a place just wiped has its paper down as the others still bare had theirs as they opened (no one sat at a
        // bare place). Item 1392: and its setting out on it at once with its paper, as the others' were (setBare))
        if (open) { if (w.phase === 'prepWipe' && SHIKI.away.has(from)) SHIKI.away.delete(from); if (!SHIKI.away.has(from)) setNow(from) }
        prepOn(from)
      } else if (w.phase === 'prepPass') passOn()
      else if (w.phase === 'drop' && w.t > 0.5) {
        // (into the sink with the dirty ones; the sticks left on them into the bin beside it (the owner's); the bones and the tissues with
        // them, and the bottles and cans into the recycling bin (item 208))
        const keys = new Set(w.carry ?? [])
        const taken = runs.current.filter((x) => keys.has(x.key) && x.phase === 'taken')
        SINK_BIN.sticks += taken.reduce((n, x) => n + (x.sticks ?? 0), 0)
        // (item 1381: what wasn't put in at the bins on the way (none to put in, or waited too long for them, or a bag out) counted in
        // without the lids lifting on their own, no hand at them; a paper ball thrown in lifts its own (above))
        binThrow(taken, false)
        for (const x of taken) if (!x.bare) { SINK.dirt.push(x.dirt ?? DIRT_BASE); SINK.kinds.push(x.kind ?? 'round') }
        // (the bowls into the basin with them, the chopsticks and the renge into the soaking pot (item 600))
        for (const x of taken) if (x.ware) WARE.sink = addWares(WARE.sink, x.ware)
        WARE.ver++
        runs.current = runs.current.filter((x) => !keys.has(x.key))
        dirty.current += taken.filter((x) => !x.bare).length
        w.carry = []
        w.seat = -1
        go(kitchenRoute(home.at, w.pos), 'back')
        redraw()
      } else if (w.phase === 'washGo' || w.phase === 'unloadGo' || w.phase === 'handGo' || w.phase === 'basketGo') walk(() => {
        face(inBar(w.phase === 'basketGo' ? 'SinkRackSlot0' : 'SinkBasinFloor', endOf(1)))
        if ((w.phase === 'washGo' || w.phase === 'handGo') && servers[wi]?.id && Math.random() < 0.6) STAFF_TALK.push(crewWord(performance.now() + wi, servers[wi].id, LINES[lang].washSay(Math.floor(Math.random() * 3)), 2600))
        w.phase = w.phase === 'washGo' ? 'wash' : w.phase === 'handGo' ? 'handwash' : w.phase === 'basketGo' ? 'basketTake' : 'unloadTake'
      })
      // (the dirtier the plate on top, the longer it's scrubbed: one soaked, a rinse (game/plates' handTime))
      else if (w.phase === 'handwash' && w.t >= handTime(SINK.dirt.at(-1) ?? 1)) {
        // (the washer busy: a plate scrubbed by hand under the running tap and stood in the draining basket beside the sink, one at a time; the
        // sink washed empty or the basket full, back to their place)
        w.t = 0
        // (not the stack left on the counter (item 103): only what's over it)
        const pile = pileLeft(PILE.n, dirty.current), before = dirty.current
        const r = handOne(before - pile, DRAIN)
        r.dirty += pile
        if (r.dirty !== before) {
          dirty.current = r.dirty
          DRAIN.n = r.drain.n
          DRAIN.left = r.drain.left
          soapPlate(); meterWater('dish')
          const o = waiterObjs.current[wi]
          if (o) { washSplash(o.getWorldPosition(SOUND_AT)); window.setTimeout(() => plateClink(SOUND_AT), 520) }
          redraw()
        }
        if (dirty.current <= pile || DRAIN.n >= DRAIN_CAP || r.dirty === before) go(kitchenRoute(home.at, w.pos), 'back')
      } else if (w.phase === 'basketTake' && w.t > 0.6) {
        // (the basket's drained plates onto the tray, a trip's worth, and across to the racks with them)
        const u = unbasket(DRAIN)
        DRAIN.n = u.drain.n
        DRAIN.left = u.drain.left
        w.stack = u.take
        go(kitchenRoute(w.pos, rackFront(rackNow(PLATE_RACK.n + 1))), 'unloadCarry')
        redraw()
      }
      else if (w.phase === 'wash' && w.t >= WASH_EACH) {
        // (at the sink, the tap running: a plate washed out of the sink and stood in the dryer, its door down, one at a time; the sink washed
        // empty or the dryer full, its door shut and it started, and back to their place)
        w.t = 0
        const pile = pileLeft(PILE.n, dirty.current), before = dirty.current
        const r = washOne(before - pile, DRYER)
        r.dirty += pile
        let moved = r.dirty !== before
        if (moved) {
          dirty.current = r.dirty
          DRYER.n = r.dryer.n
          soapPlate(); meterWater('dish')
          // (heard: the splash and scrub in the soapy water, the plate stood in the dryer with a clink)
          const o = waiterObjs.current[wi]
          if (o) { washSplash(o.getWorldPosition(SOUND_AT)); window.setTimeout(() => plateClink(SOUND_AT), 330) }
          redraw()
        } else {
          // (its plates in, or none: the sink's bowls next, a bowl at a time into its bowls' rack, then the soaking pot's chopsticks and renge all
          // at once into its cutlery basket (item 600))
          const m = wareIntoWasher(WARE.sink, WARE.washer, DRYER.left !== null, WARE.cab)
          if (m.moved) {
            WARE.sink = m.sink
            WARE.washer = m.washer
            WARE.ver++
            moved = true
            soapPlate(); meterWater('dish')
            const o = waiterObjs.current[wi]
            if (o) { washSplash(o.getWorldPosition(SOUND_AT)); window.setTimeout(() => plateClink(SOUND_AT), m.moved === 'cutlery' ? 180 : 330) }
          }
        }
        // (done: nothing more goes in: the sink's plates washed (or the washer full of them) and none of its bowls or cutlery will go; or nothing
        // could be put in at all)
        const morePlates = dirty.current - pile > 0 && DRYER.n < DRYER_CAP && DRYER.left === null
        const moreWare = wareIntoWasher(WARE.sink, WARE.washer, DRYER.left !== null, WARE.cab).moved !== null
        if (!moved || (!morePlates && !moreWare)) {
          // (started: its door shut, whoever had let it down)
          if (DRYER.left === null && (DRYER.n > 0 || wareCount(WARE.washer) > 0)) { DRYER.left = DRY_S; DRYER.manual = false }
          go(kitchenRoute(home.at, w.pos), 'back')
        }
      } else if (w.phase === 'unloadTake' && w.t > 0.6) {
        // (the dryer's door down: a trip's worth of the dried plates out onto the tray, and across to the racks with them)
        const u = unload(DRYER)
        DRYER.n = u.dryer.n
        DRYER.left = u.dryer.left
        w.stack = u.take
        // (and the washed bowls, renge and chopsticks onto the tray with them, for the cabinets under the racks (item 600))
        const t = wareTrip(WARE.washer)
        WARE.washer = t.left
        w.ware = wareCount(t.take) > 0 ? t.take : undefined
        if (wareCount(WARE.washer) > 0 && DRYER.left === null) DRYER.left = 0
        WARE.ver++
        go(kitchenRoute(w.pos, rackFront(rackNow(PLATE_RACK.n + 1))), 'unloadCarry')
        redraw()
      } else if (w.phase === 'unloadCarry') walk(() => {
        const ri = rackNow(PLATE_RACK.n + 1)
        face(rackTop(ri))
        w.phase = 'unloadPut'
        // (item 1392: the round's put away by hand, a kind at a time, into the cabinets' front: loadT)
        if (w.chUnload) w.setFrom = cabFront(ri)
      })
      else if (w.phase === 'unloadPut' && w.t > (w.chUnload ? setLoadS(loadKinds(w)) : 0.5)) {
        // (set down on the rack's stack: a clink or two)
        const o = waiterObjs.current[wi]
        if (o && w.stack) { plateClink(o.getWorldPosition(SOUND_AT)); window.setTimeout(() => plateClink(SOUND_AT), 120) }
        PLATE_RACK.n = putBack(PLATE_RACK.n, w.stack ?? 0)
        w.stack = 0
        // (the bowls behind the cabinet's doors, the chopsticks and the renge in its drawers (item 600); a place left bare for want of a clean
        // pair laid now there are some)
        if (w.ware) {
          WARE.cab = addWares(WARE.cab, w.ware)
          w.ware = undefined
          WARE.ver++
          relayBare()
        }
        w.chUnload = undefined
        w.setFrom = undefined
        // (item 1392: the rests and dishes off the places put away with the pairs (off their places still: set again once the papers are down))
        w.trayRests = undefined
        w.trayDishes = undefined
        go(kitchenRoute(home.at, w.pos), 'back')
      }
      // (item 675: their tray lifted over the sink's top as they come the last of the way up to it with what they've cleared, and down again
      // over the first of the way from it after (held at their waist, it and the hands under it went into the sink's cabinet as they came up
      // and turned away, 7.5 and 25 cm): the hands under it just over the top, eased in and out along the way)
      // (item 693: the step stool's height for them this frame, taken once, here, before what's on their tray is placed (trayAt reads it): a
      // frame behind, it was over the tray by as much as they'd come down off the stool in a frame, 11 cm, as they stepped off it with the
      // washer's plates; their figure takes the same below)
      // (item 1431: and how high they stand about the genkan's edge (guestbar/doorStand), theirs and the tray's, the same way)
      if (waiterObjs.current[wi]) {
        const o = waiterObjs.current[wi]!
        stoolLift(o, w.pos, tick(dt))
        if (!w.out) standAt(counters, STAND_P.copy(w.pos), w.look ?? w.yaw, staffStand(o), tick(dt), o.userData.tilt)
      }
      w.lift = 0
      // (item 689: so too up to the washer or the draining basket for their plates, held up as they're taken onto it, and lowered on the way to
      // the racks)
      // (item 693: and the skewers carried up to the sink to be washed: held at their waist, the hands went 0.62 m on into the cabinet as they
      // came up, every time, the Tester window's)
      const liftUp = w.phase === 'clearBack' || w.phase === 'unloadGo' || w.phase === 'basketGo' || w.phase === 'skSinkGo' || w.phase === 'chSinkGo'
      const liftAt = w.phase === 'drop' || w.phase === 'unloadTake' || w.phase === 'basketTake' || w.phase === 'chTip' || washUpT(w) >= 0
      if (liftUp || liftAt || ((w.phase === 'back' || w.phase === 'unloadCarry' || w.phase === 'skHolderGo') && w.fromSink)) {
        // (kept up as they tip it in: let down at once, their hands went back into the cabinet before they reached into the basin)
        const d = rampedAlong(w.t, w.len), top = sinkTopBar(), fig = waiterObjs.current[wi]
        const k = liftAt ? 1 : liftUp ? (LIFT_UP - (w.len - d - LIFT_END)) / LIFT_UP : (LIFT_DOWN - (d - LIFT_HOLD)) / LIFT_DOWN
        if (k > 0 && fig && Number.isFinite(top)) {
          // (from their figure's own feet (up on the dais, the step stool): the hands' undersides (LIFT_HANDS of their frame under the tray's
          // height) just over the top)
          const c = Math.min(1, k), sm = c * c * (3 - 2 * c)
          w.lift = sm * Math.max(0, top + LIFT_CLEAR - fig.position.y - (HELD_AT[1] - LIFT_HANDS) * STAFF_SCALE)
        }
      }
      // (item 1381: and over the bins' lids by the sink as they come in to them with what they've cleared and as they work at them, and lifted
      // on from there to the sink's top on the way to it after (held at their waist, 0.04 under the lids, it and the hand under it on the bins'
      // side went 14 to 17 cm into the recycling bin as they came up and as that hand first went out to the rubbish lid, tests/e2e/sinkin.mjs;
      // and going on from the bins, the sink's own lift came in at once, part way up at a jump, the way to it being short): the hands'
      // undersides just over the lids, as over the sink's top)
      if (w.phase !== 'clearBack') w.liftFrom = undefined
      if (w.phase === 'tossIn' || w.phase === 'toss' || w.liftFrom !== undefined) {
        const fig = waiterObjs.current[wi], d = rampedAlong(w.t, w.len)
        if (w.liftFrom !== undefined) {
          const c = Math.min(1, d / Math.max(1e-6, BIN_LIFT_OUT * w.len)), sm = c * c * (3 - 2 * c)
          w.lift = w.liftFrom + (w.lift - w.liftFrom) * sm
        } else {
          const top = binTopBar()
          if (fig && Number.isFinite(top)) {
            const c = w.phase === 'toss' ? 1 : Math.min(1, d / Math.max(1e-6, BIN_LIFT_IN * w.len)), sm = c * c * (3 - 2 * c)
            w.lift = Math.max(w.lift, sm * Math.max(0, top + LIFT_CLEAR - fig.position.y - (HELD_AT[1] - LIFT_HANDS) * STAFF_SCALE))
          }
        }
      }
      // (item 858: and over a bar stool's seat as it comes over one (going to and from beside a customer): held at their waist, 0.33 up, the
      // hands under it 0.22, it's under the seats' tops, 0.438, and it and their hands went 3.8 to 6.6 cm into the stools. Each stool where
      // it's drawn now: tucked under the bar empty, pulled out (SEAT_PULL) with someone on it)
      if (!w.trayDown && w.phase !== 'drop') {
        const fig = waiterObjs.current[wi], yaw = w.look ?? w.yaw, reach = OBON_AT[2] * STAFF_SCALE
        const tx = w.pos.x + Math.sin(yaw) * reach, tz = w.pos.z + Math.cos(yaw) * reach
        let near = Infinity
        // (item 1420: from each stool's middle to the oblong tray's outline, across it and out along it, not to a round one's middle)
        for (let n = 0; n < seats.length; n++) {
          const st = seats[n], bx = st.aisle.x - st.stool.x, bz = st.aisle.z - st.stool.z, bl = Math.hypot(bx, bz) || 1, k = SEAT_PULL.get(n) ?? -STOOL_TUCK
          const dx = st.stool.x + (bx / bl) * k - tx, dz = st.stool.z + (bz / bl) * k - tz
          const d = offObon(dx * Math.cos(yaw) - dz * Math.sin(yaw), dx * Math.sin(yaw) + dz * Math.cos(yaw))
          if (d < near) near = d
        }
        const k = 1 - (near - OBON_STOOL_NEAR) / STOOL_TRAY_EASE
        if (k > 0 && fig) {
          const c = Math.min(1, k), sm = c * c * (3 - 2 * c)
          w.lift = Math.max(w.lift, sm * Math.max(0, STOOL_TOP + LIFT_CLEAR - fig.position.y - (HELD_AT[1] - LIFT_HANDS) * STAFF_SCALE))
        }
      }
      // (item 1392: the way they face eased now, before anything's put where their tray is: eased only as their figure was placed at the end of
      // the frame, what was on the tray was laid a frame's turn behind the tray drawn, 3 cm off it at its middle in a quick turn)
      if (!w.out) w.look = turnSmooth(w.look ?? w.yaw, w.yaw, step)
      // (item 1406: clearing a place, their tray put down on the bar beside it as they come up to it and taken up again as they leave: lifted over
      // its top before it's near its edge, out to its spot over the last of the way (barWipe's PUT, by how far they are from where they stand).
      // It was put by as they cleared it, what was on it in the air before them)
      {
        const clearing = w.phase === 'clearGo' || w.phase === 'clearTake'
        if (!clearing && w.phase !== 'clearBack' && w.phase !== 'tossGo') { w.put = undefined; w.putWas = undefined }
        if (w.put && (!clearing || w.put.seat !== w.seat) && offSquare(w.pos, w.put.seat) >= PUT.upFrom) w.put = undefined
        if (w.putWas !== undefined && offSquare(w.pos, w.putWas) >= PUT.upFrom) w.putWas = undefined
        if (clearing && w.seat >= 0 && w.put?.seat !== w.seat && offSquare(w.pos, w.seat) < PUT.upFrom && (!w.put || offSquare(w.pos, w.put.seat) >= PUT.from)) {
          w.putWas = w.put?.seat
          w.put = putFor(wi, w.seat)
        }
        const d = w.put ? offSquare(w.pos, w.put.seat) : Infinity, k = w.put ? putAt(d) : 0
        if (w.put && k > 0) {
          const yaw = w.look ?? w.yaw, dx = w.put.at.x - w.pos.x, dz = w.put.at.z - w.pos.z
          const rx = dx * Math.cos(yaw) - dz * Math.sin(yaw), fz = dx * Math.sin(yaw) + dz * Math.cos(yaw)
          w.trayOff = trayFrom(k, OBON_AT[2] * STAFF_SCALE, Math.atan2(rx, fz), Math.hypot(rx, fz), w.trayOff ?? [0, 0])
          // (item 1420: and turned about its middle as it goes, square to the counter on it, its long side along it, whichever way they came up)
          w.trayTurn = wrapPi(barYaw(w.put.seat) - yaw) * k
        } else { w.trayOff = undefined; w.trayTurn = undefined }
        const up = Math.max(w.put ? putUp(d) : 0, w.putWas !== undefined ? putUp(offSquare(w.pos, w.putWas)) : 0), was = w.putUp ?? 0
        w.putUp = up > was ? Math.min(up, was + PUT_RATE * adv) : Math.max(up, was - PUT_RATE * adv)
        const fig = waiterObjs.current[wi]
        if (fig && (w.putUp > 0 || k > 0)) w.lift = Math.max(w.lift, w.putUp * Math.max(0, top + 0.001 - fig.position.y - TRAY_FOOT * STAFF_SCALE) + putOver(k))
      }
      // what's on the tray goes where the tray goes (and, being set down, from the tray to the bar)
      const tray = trayAt()
      // (item 1392: kept for the hands (chHands, setHands) and for what's laid on it (layWare) as it is this frame: kept after the hands were asked
      // for, theirs was the frame before's, 2 cm off what's in them as they turned to a place)
      {
        const tn = trayNow.current.get(wi) ?? { at: new THREE.Vector3(), yaw: 0 }
        tn.at.copy(tray)
        tn.yaw = (w.look ?? w.yaw) + (w.trayTurn ?? 0)
        trayNow.current.set(wi, tn)
      }
      // (the bundle of skewers in their hands, from the used bucket to the clean one; scrubbed to and fro at the sink)
      const sb = serverSkewers.current
      if (sb && (SK_PHASES.has(w.phase) || sb.userData.by === wi)) {
        const has = w.phase === 'skSinkGo' || w.phase === 'skWash' || w.phase === 'skHolderGo' || w.phase === 'skPut' || (w.phase === 'skTake' && w.t > 0.3)
        sb.visible = has
        sb.userData.by = has ? wi : undefined
        const hr = has && w.phase === 'skWash' && frame.current ? waiterObjs.current[wi]?.getObjectByName('handR') : undefined
        if (hr && frame.current) {
          // (item 675: in the right hand as it scrubs in the basin (StaffFigure's scrub; the hand itself, up on the step stool with them), not
          // held at the tray's height before them, in the sink's cabinet with the hands)
          frame.current.worldToLocal(hr.getWorldPosition(SK_AT))
          sb.position.copy(SK_AT)
          sb.position.y -= SK_WASH_DOWN
          sb.rotation.set(0, w.look ?? w.yaw, 0)
        } else if (has) { sb.position.copy(tray); sb.position.y += 0.01; sb.rotation.set(0, w.look ?? w.yaw, 0) }
      }
      if (w.carry?.length) {
        let i = 0, glass = false
        // (item 1420: stacked on the oblong tray's far part (game/service/obon's PLATE_FW), the bowls before them; each turned with the tray as
        // it lay at its place, its long side across it. On the round one they were stacked over its middle, on its rim)
        const tyaw = trayNow.current.get(wi)?.yaw ?? (w.look ?? w.yaw)
        const stackAt = STACK_AT.copy(tray).addScaledVector(TRAY_FW.set(Math.sin(tyaw), 0, Math.cos(tyaw)), PLATE_FW)
        for (const key of w.carry) {
          const r = runs.current.find((x) => x.key === key)
          const o = runObjs.current.get(key)
          if (!r || !o || r.phase !== 'taken') continue
          const on = stackAt.clone().setY(tray.y + 0.006 + i * STACK_GAP)
          if (r.seat >= 0 && w.phase !== 'drop') o.rotation.y = plateOnTray(r.seat, tyaw)
          // (lifted off the bar onto the tray; and at the sink, down off it into the basin)
          if (w.phase === 'clearTake' && key === runs.current.find((x) => x.key === key && x.seat === w.seat)?.key) {
            // (lifted with the right hand once it's reached it, in a little arc onto the tray (item 231))
            const k = clearAt(w.t, 'lift')
            const sm = k * k * (3 - 2 * k)
            o.position.lerpVectors(r.from, on, sm)
            o.position.y += Math.sin(Math.PI * sm) * 0.05
          } else if (w.phase === 'drop') {
            const k = Math.min(1, w.t / 0.45)
            o.position.lerpVectors(on, dirtyAt(dirty.current + i), k * k * (3 - 2 * k))
            o.scale.setScalar(1 - (1 - IN_SINK) * k)
          } else o.position.copy(on)
          // (item 1406: which way from its middle a bottle stood on it is: the balls across from it)
          if (r.glass && r.drink) {
            const c = Math.cos(o.rotation.y), s = Math.sin(o.rotation.y), l = Math.hypot(GLASS_ON[0], GLASS_ON[2])
            GLASS_BY.x = (GLASS_ON[0] * c + GLASS_ON[2] * s) / l; GLASS_BY.z = (GLASS_ON[2] * c - GLASS_ON[0] * s) / l
            glass = true
          }
          i++
        }
        // (item 1186: each place's used paper crumpled into a ball as its plate was taken up (guestbar/paperBall): made at the paper's middle,
        // squeezed in the hands, set on the plates on the tray, carried to the sink; there tossed into the rubbish bin, its lid up for it)
        const B = ballAt, I = balls.current
        // (how many on this tray, then each: counted, not gathered into a list every frame)
        let nBalls = 0
        if (I) for (const k of w.carry) { const r = runs.current.find((x) => x.key === k); if (r && r.phase === 'taken' && r.paper) nBalls++ }
        let j = -1
        if (I) for (const k of w.carry) {
          const r = runs.current.find((x) => x.key === k)
          if (!r || r.phase !== 'taken' || !r.paper) continue
          j++
          const seat = r.seat
          if (seat < 0 || seat >= B.shown.length) continue
          ballOnTray(stackAt, i, tyaw, j, nBalls, glass ? GLASS_BY : null, B.top)
          B.q.copy(BALL_TURN[seat])
          B.s.set(1, 1, 1)
          if (w.phase === 'clearTake' && w.seat === seat) {
            const c = Math.min(1, Math.max(0, (w.t - CRUMPLE_AT) / CRUMPLE_S))
            if (c > 0.3) r.balled = true
            if (!r.balled) continue
            const mid = SHIKI_MID.at[seat]
            if (mid && frame.current) frame.current.worldToLocal(B.mid.copy(mid))
            else B.mid.copy(r.from)
            ballSqueeze(c, B.s)
            // (on the paper, lifted as it is: item 1482, not till it's gathered in flat, barWipe's crumpleAt)
            B.p.copy(B.mid).setY(B.mid.y + crumpleAt(c, B.crumple).lift + BALL_R * 0.86 * B.s.y)
            // (turned over in the hands as it's made)
            B.q.multiply(B.spin.setFromAxisAngle(UP_Y, 2.4 * c))
            const u = Math.min(1, Math.max(0, (w.t - BALL_UP_AT) / BALL_UP_S))
            if (u > 0) { const sm = u * u * (3 - 2 * u); B.p.lerp(B.top, sm); B.p.y += Math.sin(Math.PI * sm) * 0.04 }
            // (item 1406: the hand on it: clearHands)
            if (wi < BALL_HANDS.length) BALL_HANDS[wi].copy(B.p)
          } else if (w.phase === 'drop') {
            const u = w.t / TOSS_S
            if (!r.balled || r.ballIn || u >= 1) continue
            if (!binTop.current?.parent) binTop.current = scene.getObjectByName('SinkBinTop') ?? null
            if (!binTop.current || !frame.current) continue
            frame.current.worldToLocal(binTop.current.getWorldPosition(B.mouth))
            if (u < 0.78) {
              // (off the plates in a little arc to over the bin's mouth)
              const v = u / 0.78, sm = v * v * (3 - 2 * v)
              B.p.lerpVectors(B.top, B.mouth, sm)
              B.p.y += 0.03 * sm + Math.sin(Math.PI * v) * 0.1
            } else {
              // (and down in through it, gone)
              const v = (u - 0.78) / 0.22
              B.p.copy(B.mouth)
              B.p.y += 0.03 - 0.12 * v
              B.s.setScalar(1 - 0.45 * v)
            }
            B.q.multiply(B.spin.setFromAxisAngle(X_AXIS, 7 * u))
          } else {
            if (!r.balled || r.ballIn) continue
            // (item 1381: at the bins, taken up into the hand with what else was left on its plate, and let fall in (tossHands' hand, last
            // frame's))
            const tj = w.toss, sk = tj && w.phase === 'toss' && tj.heldOf >= 0 && tj.scrape[tj.heldOf]?.includes(r.key) ? scrapeK(tj.beats, w.t, tj.heldOf) : -1
            if (tj && sk >= SCRAPE_TAKE && frame.current && wi < CLEAR_HANDS.length) {
              frame.current.worldToLocal(B.p.copy(tj.hand > 0 ? CLEAR_HANDS[wi].right : CLEAR_HANDS[wi].left))
              const fall = sk > SCRAPE_FALL ? (sk - SCRAPE_FALL) / (1 - SCRAPE_FALL) : 0
              B.p.y -= BALL_R * 0.6 + 0.1 * fall * fall
              B.s.setScalar(1 - 0.5 * fall)
            } else B.p.copy(B.top)
          }
          I.setMatrixAt(seat, B.m.compose(B.p, B.q, B.s))
          B.shown[seat] = true
        }
      }
      const so = stackObjs.current[wi]
      if (so) {
        const n = w.stack ?? 0
        const carrying = n > 0 && (w.phase === 'unloadCarry' || w.phase === 'unloadPut')
        so.visible = carrying
        if (carrying) {
          const k = w.phase === 'unloadPut' ? 1 - Math.min(1, w.t / 0.45) : 1
          so.position.lerpVectors(rackTop(rackNow(PLATE_RACK.n + 1)), tray.clone().setY(tray.y + 0.006), k * k * (3 - 2 * k))
          so.children.forEach((c, i) => { c.visible = i < n })
        }
      }
      const k = w.phase === 'set' ? Math.min(1, w.t / 0.4) : 0
      const plateTo = w.seat >= 0 ? PLATE_TO.copy(seats[w.seat].plate).setY(top) : tray
      // (item 1420: where on the oblong tray: its far part with the customer's bowls or a dish going with it (game/service/obon), else its
      // middle; the round one had it over its middle, the bowls either side of it in the air)
      const tnow = trayNow.current.get(wi), tyaw = tnow?.yaw ?? (w.look ?? w.yaw), withB = passQ.current.find((b) => b.server === wi && b.with)
      const runKind = run()?.kind ?? 'round', onSpot = withB?.dish ? withDish(runKind, dishOnTray(withB.dish))?.plate ?? plateSpot(true) : plateSpot(!!withB)
      const spotAt = SPOT_AT.copy(tray).addScaledVector(TRAY_SIDE.set(Math.cos(tyaw), 0, -Math.sin(tyaw)), onSpot.s).addScaledVector(TRAY_FW.set(Math.sin(tyaw), 0, Math.cos(tyaw)), onSpot.fw)
      const hold = HOLD_AT.copy(spotAt).lerp(plateTo, k * k * (3 - 2 * k))
      hold.y += Math.sin(Math.PI * k) * 0.04
      // (item 1133: taken up off the plating place: the right hand out to it first (PICK_REACH), then up in a little arc onto the tray, and from
      // the plating place's size to the tray's)
      const pk = w.phase === 'pickup' && w.pick !== undefined && w.pickFrom ? Math.min(1, Math.max(0, (w.pick - PICK_REACH) / PICK_LIFT)) : -1
      const pe = pk > 0 ? pk * pk * (3 - 2 * pk) : 0
      if (pk >= 0) { hold.lerpVectors(PICK_AT.copy(w.pickFrom!).setY(w.pickFrom!.y - 0.006), spotAt, pe); hold.y += Math.sin(Math.PI * pe) * PICK_ARC }
      let pickHand = false
      // (item 1133, its eleventh batch: how far over they lean setting it down, if that's what their hand's at)
      let setLean = -1
      // (their bowls, brought with the food, set down as it is)
      if (w.phase === 'set') for (const b of passQ.current) if (b.server === wi && b.with) b.down = Math.min(1, w.t / 0.4)
      if (!(w.phase === 'go' || w.phase === 'set' || w.phase === 'toBowlWith' || w.phase === 'bowlWith' || pk >= 0)) w.plateFlip = undefined
      if (w.phase === 'go' || w.phase === 'set' || w.phase === 'toBowlWith' || w.phase === 'bowlWith' || pk >= 0) {
        const pr = runObjs.current.get(w.run ?? -1)
        // (the plate turned as it's set down to lie along its customer's counter (item 228: seatTurn); what's on it with it, side by side across
        // it as far apart as the plate's kind has them, turned with it. Item 1420: on the tray, its long side across it, turned with it as they
        // go (as it'll lie at its place when they're square to the bar there: plateOnTray), a half turn either way picked as it's taken up so
        // it's turned no more than a quarter onto the tray; it lay as at the plating place, the long plate out along the tray, 30 cm on 26)
        let turn = 0
        if (w.seat >= 0) {
          const lies = plateOnTray(w.seat, tyaw) - PASS_YAW
          if (w.plateFlip === undefined) w.plateFlip = Math.abs(wrapPi(lies)) > Math.PI / 2 ? Math.PI : 0
          const onTray = wrapPi(lies + w.plateFlip), ks = k * k * (3 - 2 * k)
          turn = pk >= 0 ? onTray * pe : onTray + wrapPi(seatTurn(w.seat) - onTray) * ks
        }
        if (pr && run()?.phase === 'carry') { pr.position.copy(hold.clone().setY(hold.y + 0.006)); pr.rotation.y = PASS_YAW + turn }
        // (item 1133: taken up: its size growing to the tray's, the right hand on its rim on their side as it lies and as it's lifted)
        if (pk >= 0 && pr && run()?.phase === 'carry') {
          pr.scale.setScalar(ON_TABLE + (1 - ON_TABLE) * pe)
          const f = frame.current
          if (f && wi < PICK_HANDS.length) {
            PICK_TOWARD.copy(w.pos).sub(pr.position).setY(0)
            if (PICK_TOWARD.lengthSq() < 1e-8) PICK_TOWARD.set(0, 0, 1); else PICK_TOWARD.normalize()
            f.localToWorld(PICK_HANDS[wi].copy(pr.position).addScaledVector(PICK_TOWARD, PLATE_R * 0.8 * (pr.scale.x || 1)).setY(pr.position.y + 0.012))
            pickHand = true
          }
        }
        // (item 1133, its eleventh batch: and set down before its customer the same way: the right hand onto it on the tray as they come up to
        // their place (the way's last BOWL_AHEAD), on its rim as it's set down, leaning in and up again (it slid off the tray onto the bar on its own))
        const toSet = w.phase === 'go' ? w.len - rampedAlong(w.t, w.len) : Infinity
        if (!pickHand && STAFF_PICK.on && (w.phase === 'set' || toSet < BOWL_AHEAD) && pr && run()?.phase === 'carry') {
          const f = frame.current
          if (f && wi < PICK_HANDS.length) {
            PICK_TOWARD.copy(w.pos).sub(pr.position).setY(0)
            if (PICK_TOWARD.lengthSq() < 1e-8) PICK_TOWARD.set(0, 0, 1); else PICK_TOWARD.normalize()
            f.localToWorld(PICK_HANDS[wi].copy(pr.position).addScaledVector(PICK_TOWARD, PLATE_R * 0.8 * (pr.scale.x || 1)).setY(pr.position.y + 0.012))
            pickHand = true
            setLean = w.phase === 'set' ? SET_LEAN * Math.sin(Math.PI * k) : 0
          }
        }
        const spread = PLATE_SPREAD[run()?.kind ?? 'round'], across = plating.across.clone().applyAxisAngle(UP_Y, turn)
        // (item 1333: each at its place on the plate (Roasting's, SERVICE.spot: as it lay at the plating place and will before its customer),
        // as big as the plate's drawn just now; they were side by side 3.4 cm apart, whatever their size, 2.7 cm off its edge)
        const drawn = pr?.scale.x || 1
        CARRY_ALONG.copy(plating.dir).applyAxisAngle(UP_Y, turn)
        w.keys.forEach((key, i) => {
          const sd = plateSide(i), sp = SERVICE.spot.get(key)
          // (item 1133: the piece itself there now, with its plate (carryTo))
          carryTo(key, toShop(hold.clone().addScaledVector(across, sp ? sp.across * drawn : sd.across * spread).addScaledVector(CARRY_ALONG, sp ? sp.along * drawn : 0)
            .add(new THREE.Vector3(0, 0.035 + (sp ? sp.layer : sd.layer) * 0.03, 0))))
          SERVICE.turn.set(key, turn)
          // (item 1333: and as big as its plate is drawn just now, growing with it as it's taken up off the plating place)
          SERVICE.size.set(key, pr?.scale.x || 1)
        })
      }
      const o = waiterObjs.current[wi]
      // (out on the floor, or gone to wash up for the player while the shop's shut (item 166): out either way, not at his place)
      if (ownerServes) ownerAway('serve', w.phase !== 'idle')
      // (the plate up on the tray, the bar where it was wiped down with a cloth (the owner's), from side to side (item 1406))
      // (item 1216, the owner's 「這過程還是不太OK，擦桌子記得要有抹布」 over item 1210's: as the shop shuts, and in the getting ready, at each
      // place (game/service/barPaper's beats): up to the bar's edge; its paper (if one's down) taken up by the right hand, folded, onto those
      // on the left; the bar wiped bare under the cloth; in the getting ready a new one off them, carried over its place opening out and laid.
      // Its place bare from its being lifted till the round's done there (drawn in the hand below)
      // (item 1237: as the shop shuts only taken up; in the getting ready wiped (taken up first if it's still down), or only laid)
      const seq = (w.phase === 'closeTake' || w.phase === 'prepWipe' || w.phase === 'prepLay') && w.seat >= 0
      const takeUp = w.phase === 'closeTake' || (w.phase === 'prepWipe' && !!w.prepTake), layNew = w.phase === 'prepLay', wipes = w.phase === 'prepWipe'
      const inRound = !!w.round && (w.phase === 'closeGo' || w.phase === 'closeTake' || w.phase === 'prepGo' || w.phase === 'prepWipe' || w.phase === 'prepLay'
        || w.phase === 'prepPass' || w.phase === 'back')
      if (inRound) w.roundT = (w.roundT ?? 0) + adv
      else if (w.round) { w.round = undefined; w.papers = undefined; w.roundT = undefined; w.pass = undefined }
      const seqWipe = seq ? paperWipe(w.t, takeUp, layNew, wipes) : null
      // (item 1407, the owner's 「這裡放掛勾，掛幾條抹布，都從這拿…」: their own cloth, tucked in at their waist but for when it's wanted: drawn out by the right hand
      // to wipe a place or go along the bar wiping it (folded flat under the palm), to be washed, to be hung up; tucked in again after, or as the hand comes
      // back from the hooks with another. Just washed it's carried before them (`carryWet`), hung from the right hand, the left under it for the drips.
      // StaffFigure draws it, and has the hand by way of the waist, whatever else it's at. The cloth they cleared a place with came out of the hand)
      const mine = ownerServes || wi === H ? -1 : clothOf(CLOTHS.list, wi, 'table'), ragHeld = mine >= 0 ? heldOf('table', wi) : undefined
      const rag = (w.rag ??= { out: false, t: WAIST_S, flat: 0, soak: 0, roll: 0 })
      let ragK = 0, clothTurn = 0
      if (!ragHeld) { rag.out = false; rag.t = WAIST_S; rag.flat = 0; rag.soak = 0; rag.roll = 0 }
      else {
        const c = CLOTHS.list[mine], washing = w.phase === 'clothWash', toGo = w.phase === 'prepGo' || w.phase === 'clothIn' ? w.len - rampedAlong(w.t, w.len) : Infinity
        const wipeWith = w.phase === 'clearTake' ? w.t >= clearStart('cloth') && w.t < clearStart('paper')
          : w.phase === 'prepPass' ? !!w.pass && (w.pass.done < 0 || !!w.pass.more)
          : w.phase === 'prepGo' ? !w.prepLay && !!w.pass && (rag.out || toGo < RAG_OUT) : seqWipe !== null
        // (off its hook, down before them first; at their waist just as they set off)
        const want = wipeWith || washing || (w.phase === 'clothHook' ? w.t < hookLen((w.hang ?? -1) >= 0, (w.take ?? -1) >= 0) - WAIST_BEAT.to
          : w.phase === 'clothIn' ? !!w.washed || toGo < RAG_OUT : !!w.washed && (w.phase === 'clothGo' || w.phase === 'clothWait'))
        ragTurn(rag, want)
        rag.t += adv
        ragK = rag.out ? waistMoved(rag.t) : 1 - waistMoved(rag.t)
        // (flat under the palm over the bar; by their head, on its way out to it and back, hung from the hand: flat, its edge went into their cheek)
        const flat = waistReach(rag.t) < (rag.out ? 0.5 : 0.35) && (want ? wipeWith : rag.flat > 0) ? 1 : 0, roll = clothRoll(w.t)
        rag.flat = ragK <= 0 ? 0 : rag.flat + Math.max(-adv / 0.12, Math.min(adv / 0.12, flat - rag.flat))
        rag.roll = washing ? roll * (1 - clothLift(w.t)) : Math.max(0, rag.roll - adv / 0.35)
        rag.soak = washing ? (1 - roll) * kitEase((w.t - 0.45) / 0.3) : Math.max(0, rag.soak - adv / 0.35)
        ragHeld.k = ragK; ragHeld.at = waistReach(rag.t); ragHeld.flat = rag.flat; ragHeld.soak = rag.soak; ragHeld.roll = rag.roll
        ragHeld.used = washing ? c.used * Math.max(0, 1 - w.t / CLOTH_WASH.rub) : c.used
        ragHeld.wet = Math.max(clothWet(c, minutesNow()), washing ? kitEase((w.t - 0.5) / 0.4) : 0)
      }
      if (o) o.userData.cloth = ragHeld
      const lifted = w.phase === 'clothWash' && w.t >= CLOTH_WASH.rub + CLOTH_WASH.wring
      const carryWet = rag.out && wi < CLEAR_HANDS.length && (lifted || (!!w.washed && (w.phase === 'clothGo' || w.phase === 'clothWait' || w.phase === 'clothIn')))
      // (items 1273, 1291: their hands out before them for the round only with something in them, at a place (item 1407: or the right at their waist))
      const posed = inRound && (seq || rag.out || rag.t < WAIST_S || (w.papers ?? 0) > 0)
      if (seq) {
        if (takeUp && w.t < paperStart('lift', takeUp, layNew, wipes)) SHIKI.swap.delete(w.seat)
        else SHIKI.swap.set(w.seat, { off: 0, lay: 0, at: performance.now(), bare: true })
      }
      // (item 1157: a place's used paper taken up with its plate (as it's lifted off), a new one laid once it's wiped (item 1406: it was over the
      // wipe's last stroke, the cloth still on it), before the clean chopsticks are (laid with them, it came down through them): barTableware's
      // ShikiPapers draws it)
      if (w.phase === 'clearTake' && w.seat >= 0 && SHIKI.used.has(w.seat)) {
        // (item 1186: `off` the crumpling's own progress, as the plate's lifted off it (guestbar/paperBall's CRUMPLE_AT, CRUMPLE_S))
        SHIKI.swap.set(w.seat, { off: Math.min(1, Math.max(0, (w.t - CRUMPLE_AT) / CRUMPLE_S)),
          lay: paperDown(w.t), at: performance.now() })
      }
      // (item 1406: the cloth out as a place is cleared, from their taking it to the new paper; StaffFigure's told they're wiping then, at a place
      // in the getting ready, and going along the bar)
      const cleaning = w.phase === 'clearTake' && w.seat >= 0 && clothInHand(w.t)
      const wiping = cleaning || seqWipe !== null || (w.phase === 'prepPass' && !!w.pass && w.pass.done < 0)
      if (o) o.userData.wipe = wiping ? 1 : undefined
      // (sweeping up broken glass: how long into it; the broom in hand there and back (StaffFigure, the owner's SweepBroom))
      // (wiping the floor after: stooped as they sweep, the broom put by, the cloth in their hand on the floor (item 116))
      // (wiping the floor its own: stooped as for the sweep, but the broom and the dustpan put by and the cloth in hand (item 164: the three
      // were out together, the sweep's flag kept on for the stoop))
      if (o) { o.userData.sweep = w.phase === 'sweep' || w.phase === 'tidy' ? w.t : undefined; o.userData.floorWipe = w.phase === 'wipeFloor' ? w.t : undefined; o.userData.broom = !!w.broom }
      // (item 1304: the set as it's taken up off the stand or put back on it (the broom laid over the pan eased to hanging from the right hand,
      // and back), the pan tipped over the can, both put down on the floor beside them while they wipe it after sweeping (StaffFigure's
      // poseSweepSet, the owner's SweepBroom))
      if (o) {
        o.userData.broomLay = w.phase === 'kitTake' ? 1 - kitEase((w.t - KIT_GRAB - 0.05) / 0.45) : w.phase === 'kitPut' ? kitEase((w.t - 0.1) / 0.42) : undefined
        o.userData.panTip = w.phase === 'kitDump' ? (w.t < KIT_TIP_HOLD ? kitEase((w.t - 0.3) / 0.25) : 1 - kitEase((w.t - KIT_TIP_HOLD) / 0.3)) : undefined
        o.userData.broomDown = w.phase === 'wipeFloor' && w.kit !== undefined ? true : undefined
      }
      // (item 1407: the floor's cloth: in the right hand off its hook, laid over the back of the pan as the set's taken up; off it to wipe the floor, flat under
      // the hand there, and laid over it again wet; in the right hand again as the set's put back, and hung up)
      if (o) {
        const fc = clothOf(CLOTHS.list, wi, 'floor'), held = fc >= 0 ? heldOf('floor', wi) : undefined, t = w.t
        o.userData.floorCloth = held
        if (held) {
          held.used = 0; held.wet = clothWet(CLOTHS.list[fc], minutesNow()); held.at = 0; held.flat = 0; held.soak = 0; held.roll = 0; held.turn = 0
          held.k = w.broom ? 0 : 1
          if (w.phase === 'kitTake') { held.k = 1 - clamp01((t - KIT_GRAB) / 0.25); held.flat = kitEase(t / 0.2) }
          else if (w.phase === 'kitPut') { held.k = clamp01((t - 0.3) / 0.25); held.flat = 1 }
          else if (w.phase === 'kitHang') held.flat = 1 - kitEase(t / 0.25)
          else if (w.phase === 'wipeFloor') {
            const byPan = w.kit !== undefined, from = byPan ? FLOOR_FETCH : 0, u = t - from - FLOOR_WIPE_S
            held.wet = Math.max(held.wet, clamp01((t - from) / FLOOR_WIPE_S))
            held.turn = 0.15 * Math.sin(7 * t)
            held.k = 1
            held.flat = 1
            if (t < from) { const h = from / 2; held.at = kitEase(t < h ? t / h : 2 - t / h); held.k = clamp01((t - h) / 0.1 + 0.5); held.flat = kitEase((t - h) / h) }
            else if (byPan && u > 0) { const h = FLOOR_LAY / 2; held.at = kitEase(u < h ? u / h : 2 - u / h); held.k = 1 - clamp01((u - h) / 0.1 + 0.5); held.flat = 1 - kitEase(u / h) }
          }
        }
      }
      // (item 1298: the owner come up to glass broken on his floor: cross as he looks at it and on into the sweep a little (ownerWalker's
      // BossModel face), a huff as he says who broke it (how long since)
      // (item 1300: a drink of their own: the eyes screwed up as a mouthful's tipped up at the lips, pleased a moment after)
      if (o) {
        const beat = w.phase === 'sipDrink' ? sipBeat(w.t, w.sipN ?? 2, OWN_BEAT_F) : null
        o.userData.face = ownerServes && (w.phase === 'sweepLook' || (w.phase === 'sweep' && w.t < 1.2)) ? 'mad'
          : beat?.beat === 'hold' ? 'drink' : beat?.beat === 'rest' && beat.k * (beat.last ? SIP_LAST_REST_S : 2.2) < 0.9 ? 'happy' : undefined
        o.userData.huff = ownerServes && w.phase === 'sweepLook' ? w.t : undefined
      }
      // (their tray down for an errand, and on the way back from one; up again for what's carried on it and at their place)
      // (item 1392: up again for what's washed, over the sink's top)
      if (TRAY_ERRANDS.has(w.phase) || (w.phase === 'chWash' && washUpT(w) < 0)) w.trayDown = true
      else if (w.phase !== 'back') w.trayDown = false
      // (item 845: the second cook's from the plating place, the counter or the station on, with what he takes out; none walking over for it)
      if (wi === H && (w.phase === 'idle' || w.phase === 'fetch' || w.phase === 'toBowlPass' || w.phase === 'toRiceFill' || w.phase === 'toSoupFill'
        || w.phase === 'toSakePass')) w.trayDown = true
      // (and put by from the first moment of tipping what's cleared into the sink (item 591): held before them as they came up, it was in the
      // sink's cabinet below its top, 13 cm, for the frames their hands took to reach in (StaffFigure puts it by once they're half way); stood
      // back no further, the step stool under them)
      if (o) o.userData.trayDown = !!w.trayDown || w.phase === 'drop' || w.phase === 'chTip'
      // (item 1211, the owner's 「三不五時拿個盤子+杯子也很怪」: nothing on their tray and nothing about to go on it (stood at their place or
      // waiting by the takeaway stand, on their way back with it emptied, on their way to fetch or to clear with nothing on it yet): hugged
      // upright against them (StaffFigure's HUG_AT), as servers carry an empty one; out flat again HUG_AHEAD before they're there to put
      // something on it)
      if (o) {
        const going = (w.phase === 'fetch' || w.phase === 'toSakePass' || w.phase === 'toBowlPass' || w.phase === 'toRiceFill' || w.phase === 'unloadGo'
          || (w.phase === 'clearGo' && !(w.carry ?? []).some((k) => runs.current.find((x) => x.key === k && x.phase !== 'dirty')))
          // (item 1349: out for the first of the pairs with nothing on it yet)
          || (w.phase === 'chGo' && !(w.chPairs ?? 0) && !(w.chBalls ?? 0) && !settingsOn(w))
          // (item 1392: and to the cabinets for the settings)
          || w.phase === 'setGo')
          // (item 1406: sooner for clearing: the tray's lifted over the bar's top on the way up to it)
          && w.len - rampedAlong(w.t, w.len) > (w.phase === 'clearGo' ? HUG_CLEAR : HUG_AHEAD)
        o.userData.trayEmpty = going || w.phase === 'idle' || w.phase === 'toWait'
          || (w.phase === 'back' && w.run === null && !w.keys.length && !(w.carry ?? []).length && !w.stack)
      }
      // (item 675: with it put by, what they've in their hands held before them as it would be: a takeaway's bag (drawn where a plate on the
      // tray rides), the skewers' bundle (on the tray's place but at the sink); else their hands at their sides)
      // (item 689: and as they tip what they've cleared into the sink, and up out of it after, their hands kept up over its top (let down to
      // their sides as the tray was put by, their hands went down through its top's front before they reached into it))
      // (and out for the takeaway's bag as they take it up (boxTake), so they're out for it as it's shown: let out as it showed, it hung a while
      // 18 cm off their hands, the Tester window's 688)
      if (o) o.userData.holding = w.phase === 'boxTake' || w.phase === 'toTill' || w.phase === 'hand' || w.phase === 'toStand' || w.phase === 'standPut'
        || w.phase === 'skSinkGo' || w.phase === 'skHolderGo' || w.phase === 'skPut' || (w.phase === 'skTake' && w.t > 0.3)
        || w.phase === 'drop' || w.phase === 'chTip' || (w.phase === 'back' && !!w.fromSink && (w.lift ?? 0) > 0.001)
      // (item 675: lifted over the sink's top, in their own frame (StaffFigure lifts the tray and the hands under it))
      if (o) o.userData.trayLift = (w.lift ?? 0) / STAFF_SCALE
      // (item 1406: and down on the bar beside a place they clear: how far from where it's held, in their own frame)
      if (o && w.put && wi < TRAY_OFFS.length) {
        const to = TRAY_OFFS[wi], off = w.trayOff
        to[0] = off ? off[0] / STAFF_SCALE : 0
        to[1] = off ? off[1] / STAFF_SCALE - OBON_AT[2] : 0
        o.userData.trayOff = to
        o.userData.trayTurn = w.trayTurn
      } else if (o) { o.userData.trayOff = undefined; o.userData.trayTurn = undefined }
      // (item 1381: at the bins, the tray kept in the left hand as the right works (StaffFigure, ownerWalker: put by while both hands are at a job))
      // (item 1392: and at a place on the round for the pairs, rests and dishes, at the cabinets with the settings and at a place setting them:
      // the left hand on its rim all the while (chHands, setHands); put by as the hands went out, what was on it was drawn on nothing)
      // (item 1406: and clearing a place, down on the bar beside it)
      if (o) o.userData.trayHeld = w.phase === 'toss' || TRAY_HELD.has(w.phase) || loadT(w) !== null || !!w.put || undefined
      // (item 676: a hand up against something as they go by it drawn in to their side (StaffFigure))
      if (o) { const [tl, tr] = tuckOf(o); o.userData.tuckL = tl; o.userData.tuckR = tr }
      // (washing up at the sink, by hand or into the washer: the scrubbing motion (StaffFigure's scrub))
      // (and the skewers washed in the basin too (item 675: their hands were held before them at the tray's height, in the sink's cabinet))
      // (item 1407: their cloth rubbed there, slower, and wrung out; the hands at their sides till the right has it out of their waist: up over the basin first,
      // it was still on its way back from there as the cloth came out)
      if (o) {
        o.userData.scrub = w.phase === 'wash' || w.phase === 'handwash' || w.phase === 'skWash' || (w.phase === 'chWash' && washUpT(w) < 0) ? w.t : w.phase === 'clothWash' && w.t >= WAIST_BEAT.to ? w.t * 0.5 : undefined
        o.userData.wring = w.phase === 'clothWash' ? clothRoll(w.t) : undefined
      }
      // (pouring a customer's sake themself (no plater): both hands where the pour has them (item 177)); and the tray it's carried out on
      // (clearing a place (item 231: the right hand on the plate's rim as it's taken up and set on the tray, the left on the tray). Item 1406: the
      // tray down on the bar beside it, both hands on its rims as it's put down and taken up again. At the place, the hand on the tray's side
      // (`a`) to the plate and over onto the tray with it, then resting by it; to the new paper's corner on its side; the clean pair from by the
      // tray to its rest, and back to the tray. The other (`b`) on the used paper, over onto the plates with its ball; to the new paper's corner on its
      // own side; back to the tray. barWipe's beats. Item 1407: whichever of them's the right (the tray put down on either side of them) wipes the place
      // between, with the cloth out of their waist, from the left to the right of it)
      let clearLean = 0
      const clearHands = () => {
        const f = frame.current, put = w.put
        if (!f || !put || wi >= CLEAR_HANDS.length) return false
        const V = CLEAR_V, H = CLEAR_HANDS[wi], tr = trayAt(), yaw = (w.look ?? w.yaw) + (w.trayTurn ?? 0), st = seats[put.seat], t = w.t
        // (which way along the bar the tray is from the place's middle; which side of them that is)
        const S = put.side, right = barRight(put.seat), R = S * right
        // (the plates on the tray already, and the one being taken up)
        let on = 0, r: PlateRun | undefined
        for (const key of w.carry ?? []) {
          const x = runs.current.find((y) => y.key === key)
          if (!x || x.phase !== 'taken') continue
          if (w.phase === 'clearTake' && x.seat === w.seat) r = x; else on++
        }
        // (on the tray's rims at its short ends (item 1420: the oblong one's; the round one's, with plates wider than it on it, at theirs))
        const rim = OBON_OUT.w / 2 + 0.012
        CLEAR_SIDE.set(Math.cos(yaw), 0, -Math.sin(yaw))
        V.far.copy(tr).addScaledVector(CLEAR_SIDE, rim * R).setY(tr.y + 0.01)
        V.near.copy(tr).addScaledVector(CLEAR_SIDE, -rim * R).setY(tr.y + 0.01)
        if (w.phase !== 'clearTake') { V.a.copy(V.far); V.b.copy(V.near) }
        else {
          /** a point at the place: along the bar toward the tray, back from its middle line toward them, up from its top */
          const at = (out: THREE.Vector3, along: number, back: number, up: number) => out.copy(st.mid).addScaledVector(st.along, along * S).addScaledVector(st.lay, -back).setY(top + up)
          // (the new paper's near corners as it comes down (ShikiPapers: from 4 cm up and 5 cm toward them), the hands then drawn back off it)
          const q = clearAt(t, 'paper'), left = (1 - paperDown(t)) ** 2, away = foldEase((q - PAPER_BY) / (1 - PAPER_BY))
          const edge = (out: THREE.Vector3, sd: number) => at(out, 0.24 * sd, 0.12 + 0.05 * (left + away), HAND_UP + 0.04 * left + 0.02 * away)
          const po = r ? runObjs.current.get(r.key) : undefined
          /** the plate's rim on their side, where it is now (none on it: before the place) */
          const grip = (out: THREE.Vector3) => {
            if (!po) return at(out, 0, 0.06, 0.03)
            V.w.copy(w.pos).sub(po.position).setY(0).normalize()
            return out.copy(po.position).addScaledVector(V.w, PLATE_R * 0.8 * (po.scale.x || 1)).setY(po.position.y + 0.012)
          }
          /** resting on the tray's near rim, at its corner toward the place (item 1420: by the round one, on the bar on their side of it; by the
           * oblong one there it was in the air on the side counter, its near rim out over the counter's edge; toward them from its middle, over
           * the bowls on it): clear of the bowls and the pairs lying along its end, over them */
          const rest = (out: THREE.Vector3) => out.copy(tr).addScaledVector(CLEAR_SIDE, -R * (OBON_OUT.w / 2 - 0.03))
            .addScaledVector(V.w.set(Math.sin(yaw), 0, Math.cos(yaw)), -(OBON_OUT.d / 2 - 0.006)).setY(tr.y + TRAY_RIM_UP + HAND_UP)
          const onCloth = (out: THREE.Vector3, p: number) => {
            strokeAt(p, right, STROKE)
            return out.copy(st.mid).addScaledVector(st.along, STROKE.along).addScaledVector(st.lay, STROKE.across).setY(top + RAG_UP + CLOTH_UNDER)
          }
          /** (item 1407) the right hand from where it is out to the place's left end with the cloth, over the place, and on to the new paper's corner (`sd`) as it's
           * laid (StaffFigure has it by their waist on the way there and back) */
          const withCloth = (hand: THREE.Vector3, sd: number) => {
            if (t < clearStart('wipe')) {
              const k = clearAt(t, 'cloth')
              hand.lerp(onCloth(V.c, 0), foldEase(k))
              hand.y += Math.sin(Math.PI * k) * 0.03
            } else if (q <= 0) onCloth(hand, clearAt(t, 'wipe'))
            else onCloth(hand, 1).lerp(edge(V.c, sd), foldEase(q / PAPER_FROM))
            clothTurn = STROKE.turn
          }
          // (the hand on the tray's side; from the tray's far rim and back to it round their side of what's on it, the bottle stood on a plate among it;
          // over it with nothing on it)
          const past = (e: number, full: boolean) => {
            const b = Math.sin(Math.PI * Math.min(1, Math.max(0, e)))
            V.a.y += 0.05 * b
            if (full) V.a.addScaledVector(V.w.copy(w.pos).sub(tr).setY(0).normalize(), TRAY_ROUND * b)
          }
          if (t < clearStart('set')) {
            const k = foldEase(clearAt(t, 'reach'))
            grip(V.a)
            if (k < 1) { V.a.lerpVectors(V.far, V.a, k); past(k, on > 0) }
          } else if (t < clearStart('lay')) {
            grip(V.a)
            V.a.lerp(rest(V.c), foldEase(clearAt(t, 'set')))
            if (R > 0 && t >= clearStart('cloth')) withCloth(V.a, 1)
            else if (q > 0) V.a.lerp(edge(V.c, 1), foldEase(q / PAPER_FROM))
          } else {
            edge(V.a, 1)
            const lt = t - (w.layT ?? clearStart('lay')), k = lt / CLEAR_BEAT.lay, tn = trayNow.current.get(wi)
            if (w.lay !== undefined && w.lay >= 0 && tn && pairGripAt(w.lay, layFrom(w, tn, V.c), tn.yaw + PAIR_TURN, 1 - foldEase(pairOut(lt)), V.w)) {
              f.worldToLocal(V.w)
              V.w.y += 0.012
              if (k < PAIR_FROM) V.a.lerp(V.w, foldEase(k / PAIR_FROM))
              else if (k < PAIR_BY) V.a.copy(V.w)
              else { const h = foldEase((k - PAIR_BY) / (1 - PAIR_BY)); V.a.lerpVectors(V.w, V.far, h); past(h, on > 0 || !!r) }
            } else { const h = foldEase(clearAt(t, 'lay') * 1.5); V.a.lerp(V.far, h); past(h, on > 0 || !!r) }
          }
          // (the other; with no paper to take up, on the place till the cloth)
          const ball = !!r?.paper && !!r.balled && wi < BALL_HANDS.length
          if (t < clearStart('lift')) V.b.lerpVectors(V.near, at(V.b, -0.04, 0.17, 0.05), foldEase(clearAt(t, 'reach')))
          else if (t < clearStart('cloth')) {
            at(V.b, -0.04, 0.17, 0.05).lerp(at(V.c, 0, -0.06, 0.045), foldEase((t - clearStart('lift')) / 0.18))
            if (ball) V.b.lerp(V.c.copy(BALL_HANDS[wi]).setY(BALL_HANDS[wi].y + 0.025), foldEase((t - CRUMPLE_AT) / (CRUMPLE_S * 0.6)))
          } else if (t < clearStart('lay')) {
            if (ball) V.b.copy(BALL_HANDS[wi]).setY(BALL_HANDS[wi].y + 0.025); else at(V.b, 0, -0.06, 0.045)
            if (R < 0) withCloth(V.b, -1)
            else {
              // (the left: out of the wiping's way, down on the bar by the place's end on its side)
              const k = clearAt(t, 'cloth')
              V.b.lerp(at(V.c, -0.3, 0.2, HAND_UP), foldEase(k))
              V.b.y += Math.sin(Math.PI * k) * 0.03
              if (q > 0) V.b.lerp(edge(V.c, -1), foldEase(q / PAPER_FROM))
            }
          } else { const k = foldEase(clearAt(t, 'lay') / 0.8); edge(V.b, -1).lerp(V.near, k); V.b.y += Math.sin(Math.PI * k) * 0.04 }
          // (item 1421: the hand on the soy dish's side, toward the tray or not, out to it before the used paper's crumpled up (from by the
          // tray, or from the paper), over with it to the bar before them and back; once the new paper's down, from its corner out to it there,
          // back onto the paper with it and back to the corner (the other on the paper meanwhile, or by the tray). On its rim on their side, as on
          // the plate's)
          const dg = w.dishGo ?? -1
          if (dg >= 0 && t >= clearStart('dish') && t < clearStart('lay') && (t < CRUMPLE_AT || t >= clearStart('back')) && poseHome('dish', dg, SET_V.h0)) {
            const back = t >= clearStart('back'), u = t - clearStart(back ? 'back' : 'dish')
            const up = back ? DISH_BACK.up : DISH_OFF.up, down = back ? DISH_BACK.down : DISH_OFF.down, end = back ? CLEAR_BEAT.back : DISH_OFF.off
            f.worldToLocal(V.w.copy(SET_V.h0.p))
            const hand = ((V.w.x - st.mid.x) * st.along.x + (V.w.z - st.mid.z) * st.along.z) * S > 0 ? V.a : V.b
            f.worldToLocal(V.c.copy(poseLerp(SET_V.h0, poseAside(dg, SET_V.h0, SET_V.h1), dishAway(t), SET_V.h2).p))
            V.w.copy(w.pos).sub(V.c).setY(0)
            if (V.w.lengthSq() > 1e-8) V.c.addScaledVector(V.w.normalize(), DISH_GRIP.out)
            V.c.y += DISH_GRIP.up
            if (u < up) hand.lerp(V.c, foldEase(u / up))
            else if (u < down) hand.copy(V.c)
            else hand.lerp(V.c, 1 - foldEase((u - down) / (end - down)))
          }
        }
        // (on the tray's rims, a plate's or the pair as they lie on the bar, none of the hands in its top)
        const out = putAt(offSquare(w.pos, put.seat)), low = top + handLow(out)
        if (out > 0) { V.a.y = Math.max(V.a.y, low); V.b.y = Math.max(V.b.y, low) }
        // (bent to it as the further hand's out over the bar, as on a round along it)
        const far = Math.max(Math.hypot(V.a.x - w.pos.x, V.a.z - w.pos.z), Math.hypot(V.b.x - w.pos.x, V.b.z - w.pos.z)) * f.matrixWorld.getMaxScaleOnAxis()
        clearLean = PAPER_LEAN * foldEase((far - LEAN_FROM) / (LEAN_FULL - LEAN_FROM))
        f.localToWorld((R > 0 ? H.right : H.left).copy(V.a))
        f.localToWorld((R > 0 ? H.left : H.right).copy(V.b))
        return true
      }
      /** both hands down into the sink's basin as what's cleared goes in (item 590), a hand's breadth apart across them, a little over its floor */
      const sinkHands = () => {
        const f = frame.current
        if (!f || wi >= SINK_HANDS.length || !markOf('SinkBasinFloor')) return false
        const yaw = w.look ?? w.yaw
        CLEAR_SIDE.set(Math.cos(yaw), 0, -Math.sin(yaw))
        const fl = inBar('SinkBasinFloor', endOf(1)), H = SINK_HANDS[wi]
        f.localToWorld(H.right.copy(fl).addScaledVector(CLEAR_SIDE, 0.06 * STAFF_SCALE).setY(fl.y + 0.06))
        f.localToWorld(H.left.copy(fl).addScaledVector(CLEAR_SIDE, -0.06 * STAFF_SCALE).setY(fl.y + 0.06))
        return true
      }
      /** (item 1381) at the bins by the sink (guestbar/binToss): the left hand on the tray; the right to the rubbish lid's lip and up with it,
       * to the plates and out over the bin's mouth, back to the lid and down with it, to each empty and in through the recycling lid's hole
       * (tossHand); what it's taken up carried with it (the scraps under its palm, a bottle by its neck), falling from it as it's let go */
      const tossHands = () => {
        const f = frame.current, tj = w.toss
        const lid = markOf('SinkBinLid'), rec = markOf('SinkBinRecLid'), top = markOf('SinkBinTop')
        if (!f || !tj || !lid || !rec || !top || wi >= CLEAR_HANDS.length) return false
        const H = CLEAR_HANDS[wi], A = TOSS_AT, tr = trayAt(), yaw = w.look ?? w.yaw, ws = f.getWorldScale(CH_V.s).y
        // (the hand on the bins' side working, the other on the tray's edge (tossSpot's hand: +1 their +x, StaffFigure's handR), each kept to
        // its own (handsKeep))
        const work = tj.hand > 0 ? H.right : H.left, hold = tj.hand > 0 ? H.left : H.right
        CLEAR_SIDE.set(Math.cos(yaw), 0, -Math.sin(yaw)).multiplyScalar(tj.hand)
        // (item 1420: by the oblong tray's short ends; by the round one's rim, 9 and 7 cm out, they were inside the oblong one)
        f.localToWorld(hold.copy(tr).addScaledVector(CLEAR_SIDE, -TRAY_HOLD_SIDE).setY(tr.y + 0.01))
        f.localToWorld(A.rest.copy(tr).addScaledVector(CLEAR_SIDE, TRAY_HOLD_SIDE).setY(tr.y + 0.03))
        // (the rubbish lid turned where the hand has it this frame (the sink turns it so too), the hand at its lip's edge, under its top)
        const k = tossLid(tj.beats, w.t)
        if (k !== null) lid.rotation.x = binLidTurn(k)
        let lip = LID_LIPS.get(lid)
        if (!lip) { lip = lipOf(lid); LID_LIPS.set(lid, lip) }
        lid.updateWorldMatrix(true, false)
        lid.localToWorld(A.lip.set(lip.x, lip.y * 0.3, lip.z + 0.012))
        top.getWorldPosition(A.mouth).y += TOSS_OVER * ws
        let rl = LID_LIPS.get(rec)
        if (!rl) { rl = lipOf(rec); LID_LIPS.set(rec, rl) }
        rec.updateWorldMatrix(true, false)
        rec.localToWorld(A.hole.set(rl.x, rl.y * HOLE_Y, rl.z * HOLE_Z))
        A.holeIn.copy(A.hole).y += HOLE_IN * ws
        A.hole.y += HOLE_OVER * ws
        // (over the plates on the tray, a hand's height over the top one; each empty by its neck)
        const n = (w.carry ?? []).filter((key) => runObjs.current.has(key)).length
        f.localToWorld(CH_V.a.copy(tr).setY(tr.y + 0.006 + Math.max(0, n - 1) * STACK_GAP + 0.04))
        for (let i = 0; i < tj.scrape.length; i++) (A.pick[i] ??= new THREE.Vector3()).copy(CH_V.a)
        for (let j = 0; j < tj.empty.length; j++) {
          const at = (A.bottle[j] ??= new THREE.Vector3()), g = runObjs.current.get(tj.empty[j]), bt = j === tj.emptyOf && tj.bottle[0] ? null : g ? bottleOf(g) : null
          if (bt) { TOSS_BOX.setFromObject(bt); TOSS_BOX.getCenter(at).y = TOSS_BOX.min.y + (TOSS_BOX.max.y - TOSS_BOX.min.y) * TOSS_NECK }
          else if (j !== tj.emptyOf) at.copy(CH_V.a)
        }
        A.arc = 0.05 * ws
        tossHand(tj.beats, w.t, A, work)
        // (what's in the hand with it: gathered into it as it's taken up, falling from it into the bin as it's let go)
        if (tj.heldOf >= 0) {
          const sk = scrapeK(tj.beats, w.t, tj.heldOf), fall = sk > SCRAPE_FALL ? (sk - SCRAPE_FALL) / (1 - SCRAPE_FALL) : 0
          tossCarry(tj.held, work, Math.min(1, Math.max(0, (sk - SCRAPE_TAKE) / 0.12)), (0.015 + 0.1 * fall * fall) * ws, 1 - 0.5 * fall)
        }
        if (tj.emptyOf >= 0 && tj.bottle[0]) {
          const ek = emptyK(tj.beats, w.t, tj.emptyOf), fall = ek > EMPTY_IN ? (ek - EMPTY_IN) / (1 - EMPTY_IN) : 0, b0 = tj.bottle[0]
          // (held by its neck: its foot under the hand by most of its height, the world's)
          const tall = (b0.o.userData.tossTall as number | undefined) ?? (b0.o.userData.tossTall = TOSS_BOX.setFromObject(b0.o).max.y - TOSS_BOX.min.y)
          tossCarry(tj.bottle, work, Math.min(1, Math.max(0, (ek - EMPTY_TAKE) / 0.1)), tall * TOSS_NECK + 0.06 * fall * ws, 1 - 0.6 * fall)
        }
        return true
      }
      /** (item 1349) on the round for the pairs, at a place: the left hand on the tray; the right from the tray's rim on its right (item 1392:
       * over its right part 2.5 cm up it was, its mitten in the rests' stack) out to the pair on its rest and on it as it's lifted onto the
       * tray, then out to the basket's mouth, its fingers in, and back to the tray with the tissues (closeUp's chopsPlace, layWare's (6)) (the
       * world's) */
      const chHands = () => {
        const f = frame.current, x = w.chX, tn = trayNow.current.get(wi)
        if (!f || !x || !tn || wi >= CLEAR_HANDS.length) return false
        const yaw = w.look ?? w.yaw, H = CLEAR_HANDS[wi], tr = trayAt(), p = chopsPlace(x.pair, x.basket >= 0, !!x.rest, !!x.dish), t = w.t
        const ws = f.getWorldScale(CH_V.s).y
        const ez = (k: number) => { const v = Math.min(1, Math.max(0, k)); return v * v * (3 - 2 * v) }
        CLEAR_SIDE.set(Math.cos(yaw), 0, -Math.sin(yaw))
        f.localToWorld(H.left.copy(tr).addScaledVector(CLEAR_SIDE, -TRAY_HOLD_SIDE).setY(tr.y + 0.01))
        f.localToWorld(CH_V.rest.copy(tr).addScaledVector(CLEAR_SIDE, TRAY_HOLD_SIDE).setY(tr.y + 0.01))
        H.right.copy(CH_V.rest)
        if (x.pair && t < p.pairEnd) {
          const spot = chPairSpot(tn, w.chPairs ?? 0, CH_V.c)
          if (t < PAIR_GRAB) { if (pairGripAt(w.seat, spot, tn.yaw, 0, CH_V.a)) H.right.lerp(CH_V.a.addScaledVector(UP_Y, 0.015 * ws), ez(t / PAIR_GRAB)) }
          else if (pairGripAt(w.seat, spot, tn.yaw, ez((t - PAIR_GRAB) / (p.pairEnd - PAIR_GRAB)), CH_V.a)) H.right.copy(CH_V.a).addScaledVector(UP_Y, 0.012 * ws)
          return true
        }
        // (item 1392: then out to its rest and to its soy dish, each lifted over onto the tray (layWare's (6)): the rests side by side, the
        // dishes nested)
        if (x.rest && t >= p.rest && t < p.restEnd) {
          liftHand('rest', w.seat, t - p.rest, REST_GRAB, REST_S, chRestSpot(tn, w.trayRests?.length ?? 0, CH_V.c), tn.yaw, H.right)
          return true
        }
        if (x.dish && t >= p.dish && t < p.dishEnd) {
          const i = w.trayDishes?.length ?? 0
          liftHand('dish', w.seat, t - p.dish, DISH_GRAB, DISH_S, chDishSpot(tn, i, CH_V.c), tn.yaw + i * DISH_TURN, H.right)
          return true
        }
        const at = x.basket >= 0 ? BASKETS.at.get(x.basket) : undefined
        if (at && t >= p.basket && t < p.end) {
          const u = t - p.basket
          CH_V.a.set(0, BASKET_TOP + 0.035, 0).applyMatrix4(at)
          if (u < CH_DIP) H.right.lerp(CH_V.a, ez(u / CH_DIP))
          else if (u < BALLS_UP) H.right.lerpVectors(CH_V.a, CH_V.b.set(0, BASKET_TOP + 0.012, 0).applyMatrix4(at), ez((u - CH_DIP) / (BALLS_UP - CH_DIP)))
          else {
            // (up off it and back over to the tray with them, a little arc)
            const k = ez((u - BALLS_UP) / (BASKET_S - BALLS_UP))
            CH_V.b.set(0, BASKET_TOP + 0.012, 0).applyMatrix4(at)
            f.localToWorld(chBallSpot(tn, Math.min(CH_BALLS_SHOWN - 1, w.chBalls ?? 0), CH_V.c)).addScaledVector(UP_Y, 0.04 * ws)
            H.right.lerpVectors(CH_V.b, CH_V.c, k).addScaledVector(UP_Y, Math.sin(Math.PI * k) * 0.06 * ws)
          }
        }
        return true
      }
      /** (item 1392) on the round with the settings (the world's): the left hand on the tray. At the cabinets, the right into its front for
       * each kind of thing and back over the tray with it (the pairs held by their middle, the rests by the first, the dishes by the top one);
       * as the shop shuts, into the sink for each kind washed, and into the cabinets with it, the same back to front (loadT);
       * at a place, from the tray's rim on its right out to the one to set (the top of its kind on the tray), on it as it's carried over and set
       * down at its place, and back (barSet's beats, layWare's (8)) */
      const setHands = () => {
        const f = frame.current, tn = trayNow.current.get(wi)
        if (!f || !tn || wi >= CLEAR_HANDS.length) return false
        const yaw = w.look ?? w.yaw, H = CLEAR_HANDS[wi], tr = trayAt(), ws = f.getWorldScale(CH_V.s).y
        CLEAR_SIDE.set(Math.cos(yaw), 0, -Math.sin(yaw))
        f.localToWorld(H.left.copy(tr).addScaledVector(CLEAR_SIDE, -TRAY_HOLD_SIDE).setY(tr.y + 0.01))
        f.localToWorld(CH_V.rest.copy(tr).addScaledVector(CLEAR_SIDE, TRAY_HOLD_SIDE).setY(tr.y + 0.01))
        H.right.copy(CH_V.rest)
        const lt = loadT(w)
        if (lt !== null) {
          const i = setLoadIndex(lt), kind = loadKind(w, i), from = w.setFrom, sw = w.phase === 'chWash' ? sinkWareAt() : null
          if (!kind || !(sw || from)) return true
          const n = trayN(w, kind), grip = (kind === 'pair' ? 0.012 : SET_GRIP[kind]) * ws, k = setLoaded(lt, i), e = setEase(sw ? sinkOver(k) : k)
          if (sw && kind === 'pair') {
            // (the pairs by their middle, as they're turned from standing in the pot to lying on the tray: layWare's (6))
            potStick(tn, sw.pot, 0, Math.min(WARE.sink.chops, POT_PAIRS_SHOWN - 1), 1, 1 - e, CH_V.a, CH_V.q)
            f.localToWorld(CH_V.a.add(CH_V.b.set(CHOP_MID, 0, 0).applyQuaternion(CH_V.q)))
            CH_V.a.addScaledVector(UP_Y, grip)
            if (k <= 0) H.right.lerp(CH_V.a, setEase(setReach(lt, i)))
            else H.right.copy(CH_V.a).addScaledVector(UP_Y, (SET_ARC * Math.sin(Math.PI * e) + overRim(1 - e) + (tn.at.y - sw.pot.y) * sinkRise(k)) * ws)
            return true
          }
          // (where it's held on the tray, and where its batch lies on it from: the same out in the cabinet's front as it's taken out)
          if (kind === 'pair') { chPairSpot(tn, 0, CH_V.c).addScaledVector(CH_V.b.set(Math.cos(tn.yaw), 0, -Math.sin(tn.yaw)), CHOP_MID); chPairSpot(tn, 0, CH_V.b) }
          else if (kind === 'rest') { chRestSpot(tn, 0, CH_V.c); chRestSpot(tn, 0, CH_V.b) }
          else { chDishSpot(tn, n - 1, CH_V.c); chDishSpot(tn, 0, CH_V.b) }
          // (or in the sink's basin: the first of the rests, the top of the dishes)
          if (sw) { if (kind === 'rest') sinkRestSpot(sw, 0, CH_V.a); else sinkDishSpot(sw, n - 1, CH_V.a) } else if (from) CH_V.a.copy(from).add(CH_V.c).sub(CH_V.b)
          f.localToWorld(CH_V.a)
          f.localToWorld(CH_V.c)
          if (k <= 0) { H.right.lerp(CH_V.a.addScaledVector(UP_Y, grip), setEase(setReach(lt, i))); return true }
          H.right.lerpVectors(CH_V.a, CH_V.c, e)
            .addScaledVector(UP_Y, (SET_ARC * Math.sin(Math.PI * e) + overRim(1 - e)) * ws + grip + (sw ? (CH_V.c.y - CH_V.a.y) * sinkRise(k) : 0))
          return true
        }
        const steps = w.setSteps, at = steps ? setAt(w.t, steps) : null
        if (!at) return true
        const s = w.seat, k = at.k, kind = at.step
        const m = k < SET_UP ? 0 : k < SET_DOWN ? setEase((k - SET_UP) / (SET_DOWN - SET_UP)) : 1
        if (kind === 'pair') {
          if (!pairGripAt(s, chPairSpot(tn, Math.max(0, (w.trayPairs?.length ?? 1) - 1), CH_V.c), tn.yaw, 1 - m, CH_V.a)) return true
          CH_V.a.addScaledVector(UP_Y, 0.012 * ws)
        } else {
          if (!poseHome(kind, s, SET_V.h0)) return true
          if (m >= 1) CH_V.a.copy(SET_V.h0.p)
          else {
            const list = kind === 'rest' ? w.trayRests : w.trayDishes, i = Math.max(0, (list?.length ?? 1) - 1)
            poseBar(kind === 'rest' ? chRestSpot(tn, i, CH_V.c) : chDishSpot(tn, i, CH_V.c), kind === 'rest' ? tn.yaw : tn.yaw + i * DISH_TURN, SET_V.h0, SET_V.h1)
            CH_V.a.copy(m > 0 ? poseLerp(SET_V.h1, SET_V.h0, m, SET_V.h2).p : SET_V.h1.p)
          }
          CH_V.a.addScaledVector(UP_Y, SET_GRIP[kind] * SET_V.h0.s.y)
        }
        if (k < SET_UP) H.right.lerp(CH_V.a, setEase(k / SET_UP))
        else if (k < SET_DOWN) H.right.copy(CH_V.a)
        else H.right.lerpVectors(CH_V.a, CH_V.rest, setEase((k - SET_DOWN) / (1 - SET_DOWN)))
        return true
      }
      /** (item 1304) both hands at the sweeping things (the world's): on the set's pan's grip and broom's handle where it stands (taken up, put
       * back), or the left out over the can's mouth and the right at their side where it hangs, the broom from it (emptying the pan) */
      const kitHands = () => {
        const f = frame.current, k = w.kit
        if (!f || k === undefined || wi >= KIT_HANDS.length || !SWEEP_KIT.ready) return false
        const KH = KIT_HANDS[wi]
        if (w.phase !== 'kitDump') {
          KH.left.copy(SWEEP_KIT.grip[k])
          KH.right.copy(SWEEP_KIT.cane[k])
          // (item 1407: down to them from the hook the floor's cloth was on, the left from their side)
          const e = w.phase === 'kitTake' && (w.take ?? -1) >= 0 ? 1 - kitEase(w.t / 0.36) : 0
          if (e > 0) { KH.left.lerp(ownPoint(HAND_DOWN.L, HOOK_V), e); KH.right.lerp(CLOTH_HOOKS.at[w.take!], e) }
          return true
        }
        KH.left.copy(SWEEP_KIT.mouth)
        ownPoint(HAND_DOWN.R, KH.right)
        return true
      }
      /** a point of their own frame (StaffFigure's) in the world, as they stand this frame */
      const ownPoint = (p: THREE.Vector3, out: THREE.Vector3) => {
        const yaw = w.look ?? w.yaw, c = Math.cos(yaw), s = Math.sin(yaw)
        out.set(w.pos.x + (p.x * c + p.z * s) * STAFF_SCALE, w.pos.y + p.y * STAFF_SCALE, w.pos.z + (p.z * c - p.x * s) * STAFF_SCALE)
        return frame.current ? frame.current.localToWorld(out) : out
      }
      /** (item 1407) at the cloths' hooks (the world's; barCloth's hookAt): the right hand out to the one they've brought's hook, over to the one they take, and
       * back to them (one to do, only to that one), lifted over each hook's tip on the way on and off it; the left at their side, or down to it from under the
       * one just washed. From the sweeping things put back, from where the hands let go of them */
      const hookHands = () => {
        const f = frame.current, hang = w.phase === 'kitCloth' ? -1 : w.hang ?? -1, take = w.phase === 'kitHang' ? -1 : w.take ?? -1, first = hang >= 0 ? hang : take
        if (!f || first < 0 || wi >= KIT_HANDS.length || !CLOTH_HOOKS.ready) return false
        const KH = KIT_HANDS[wi], h = hookAt(w.t, hang >= 0, take >= 0, HOOK), put = w.phase === 'kitHang'
        const at = (n: number, out: THREE.Vector3) => (n === 1 ? out.copy(CLOTH_HOOKS.at[first]) : n === 2 ? out.copy(CLOTH_HOOKS.at[take]) : n === 3 ? ownPoint(HOOK_BACK, out)
          : put ? out.copy(HOOK_HANDS[wi].right) : ownPoint(w.washed ? CLOTH_CARRY.right : HOOK_FROM, out))
        at(h.from, KH.right).lerp(at(h.to, HOOK_V), h.k)
        KH.right.y += HOOK_LIFT * f.matrixWorld.getMaxScaleOnAxis() * Math.min(kitEase(h.k / (h.from ? 0.12 : 0.5)), kitEase((1 - h.k) / (h.to < 3 ? 0.12 : 0.5)))
        ownPoint(HAND_DOWN.L, KH.left)
        if ((put || w.washed) && w.t < 0.35) KH.left.lerp(put ? HOOK_HANDS[wi].left : ownPoint(CLOTH_CARRY.left, HOOK_V), 1 - kitEase(w.t / 0.35))
        return true
      }
      // (items 1299, 1303: a drink off the floor: the hand out to it where it lies, in hand, or putting it in its place (strayPose, below once
      // the figure's where it's drawn this frame): the staff's both hands where they're asked (StaffFigure's handsAt), the owner's right
      // (ownerWalker's holdR); stooped to it on the floor (the owner squatted) till they straighten with it)
      const strayReach = !!w.stray && wi < STRAY_HANDS.length && (w.phase === 'strayUp' || w.phase === 'strayCarry' || STRAY_STOWING.has(w.phase)
        // (item 1346: on to another near by and taking it up in the left, and passing it over to the right)
        || w.phase === 'strayGo2' || w.phase === 'strayUp2' || w.phase === 'strayPass'
        || (w.phase === 'strayStow' && w.t < STRAY_STOW_AT + 0.05) || (w.phase === 'strayPut'
        && (w.strayPutAt === undefined || !!w.stray2?.held || performance.now() - w.strayPutAt < ((w.strayPush ? SLIDE_S : 0) + 0.05) * 1000)))
      // (item 1300: a drink of their own: the right hand to it in its fridge, in hand, opened with the left, drunk, thrown away (sipPose, below
      // once the figure's where it's drawn this frame); stooped to one on the bottom shelf)
      const sipReach = !!w.sipTo && wi < OWN_HANDS.length && (w.phase === 'sipTake' || w.phase === 'sipStep' || w.phase === 'sipOpen'
        || w.phase === 'sipDrink' || w.phase === 'sipBinGo' || w.phase === 'sipBin')
      if (o) {
        o.userData.stoop = ((w.phase === 'strayUp' || w.phase === 'strayUp2') && w.t < STRAY_GRAB + STRAY_RISE)
          || (w.phase === 'sipTake' && w.sipTo?.[1] === 0 && w.t > 0.2 && w.t < OWN_OUT + 0.15)
          || (w.phase === 'strayStow' && !ownerServes && w.t > STRAY_STOW_OVER - 0.05 && w.t < STRAY_STOW_AT + 0.15) ? true : undefined
        o.userData.holdR = strayReach && ownerServes ? STRAY_HANDS[wi].right : sipReach && ownerServes ? OWN_HANDS[wi].right : undefined
        // (item 1300: his left to the top of a drink of his own as he opens it; item 1380: and drawn in before his belly with the empty in his
        // right, on his way to the bins and at them (sipPose's OWN_BIN_L))
        o.userData.holdL = sipReach && ownerServes && ((w.phase === 'sipOpen' && w.t < OWN_LEFT_OUT + 0.05) || w.phase === 'sipBinGo' || w.phase === 'sipBin')
          ? OWN_HANDS[wi].left
          // (item 1346: and his left out to another drink off the floor, with it, passing it over to his right)
          : strayReach && ownerServes && (w.phase === 'strayUp2' || !!w.stray2?.held) ? STRAY_HANDS[wi].left : undefined
      }
      const atKit = w.phase === 'kitTake' || w.phase === 'kitPut' || w.phase === 'kitDump', atHook = w.phase === 'clothHook' || w.phase === 'kitCloth' || w.phase === 'kitHang'
      if (o) o.userData.handsAt = w.phase === 'sakePour' && SAKE_HANDS_ON.v ? SAKE_HANDS
        : (w.phase === 'bowlRice' || w.phase === 'bowlSoup') && BOWL_HANDS_ON.v ? BOWL_HANDS
        // (item 1406: clearing a place, from their tray's coming up over the bar to its being held before them again)
        : w.put && clearHands() ? CLEAR_HANDS[wi]
        : w.phase === 'drop' && sinkHands() ? SINK_HANDS[wi]
          // (item 1381: at the bins by the sink with what they've cleared)
          : w.phase === 'toss' && tossHands() ? CLEAR_HANDS[wi]
          // (item 1349: at a place on the round for the pairs (chHands); the tray tipped into the sink with them)
          : w.phase === 'chTake' && chHands() ? CLEAR_HANDS[wi]
          : w.phase === 'chTip' && sinkHands() ? SINK_HANDS[wi]
          // (item 1392: the settings taken out of the cabinets onto the tray, and set at a place (setHands))
          // (and what's washed taken up out of the sink onto it, put away in the cabinets off it)
          : (w.phase === 'setPut' || loadT(w) !== null) && setHands() ? CLEAR_HANDS[wi]
          // (item 1133: ringing a customer up in the cashier's place: at the drawer as the money goes in and out of it)
          : w.phase === 'tillAt' && PAY_HANDS.on ? PAY_HANDS
          // (item 1304: at the sweeping things, a set taken up or put back, the pan emptied over the can)
          : atKit && kitHands() ? KIT_HANDS[wi]
          // (item 1407: at the cloths' hooks; on the way there with the one just washed (below))
          : atHook && hookHands() ? KIT_HANDS[wi]
          : carryWet ? CLEAR_HANDS[wi]
          // (item 1216: on their round along the bar, the cloth in the right hand and the papers on the left, where the round has them (below))
          : posed ? CLEAR_HANDS[wi]
          // (items 1299, 1303: a drink off the floor taken up, carried and put back)
          : strayReach && !ownerServes ? STRAY_HANDS[wi]
          // (item 1300: a drink of their own)
          : sipReach && !ownerServes ? OWN_HANDS[wi] : undefined
      // (items 1356 and 1382: and ringing a customer up by the change tray, the working hand going over past the other to the drawer's notes)
      // (item 1392: and with the places' pairs, rests and dishes, the right always the one with them and the left on the tray: a place's rest lies
      // to a server's left, past the tray, and as one was carried there the two changed over, the left a hand's length behind it all the way)
      if (o) o.userData.handsKeep = posed || atKit || atHook || carryWet || (strayReach && !ownerServes) || (sipReach && !ownerServes) || (w.phase === 'tillAt' && PAY_HANDS.on)
        || w.phase === 'chTake' || w.phase === 'setPut' || loadT(w) !== null || !!w.put || undefined
      // (item 1133: taking their plate up off the plating place, the right hand alone on it, leaning in to it as it's reached and up again
      // as it's lifted: the further along the plating place it lies, the further over (the far slots' plates lie beyond the near ones', and
      // there's no standing nearer them: the hand out 0.87 and the body upright, it was a hand off on its own))
      // (item 1133, its tenth batch: and their bowls taken up off the counter the same way, the right hand out to them as they come up to it (the
      // way's last BOWL_AHEAD) and on the nearer one's rim as it's lifted (they glided up onto the tray on their own))
      // (item 1381: at the bins by the sink, each hand kept to its own: the right working, at times past where the left holds the tray (to a
      // bottle on its far side), StaffFigure swapping them over when the right's place is further to their left than the left's (they crossed
      // over each other at a stroke, tests/e2e/_toss1381.mjs))
      if (o && w.phase === 'toss') o.userData.handsKeep = true
      let bowlLean = -1
      const fr = frame.current
      if (!pickHand && STAFF_PICK.on && fr && wi < PICK_HANDS.length) {
        const lifting = w.phase === 'bowlUp' || w.phase === 'bowlWith', setting = w.phase === 'bowlSet'
        // (item 1133, its eleventh batch: and as they come up to the customer's place with them, and set them down)
        const left = w.phase === 'toBowlPass' || w.phase === 'toBowlWith' || w.phase === 'bowlGo' ? w.len - rampedAlong(w.t, w.len) : Infinity
        const at = bowlHand.current.get(wi)
        if ((lifting || setting || left < BOWL_AHEAD) && at && (bowlHandTick.current.get(wi) ?? -9) >= headTick.current - 1) {
          let up = 1, down = 0
          for (const b of passQ.current) if (b.server === wi) { if (b.row >= 0 && b.up < up) up = b.up; if (b.down > down) down = b.down }
          PICK_TOWARD.copy(w.pos).sub(at).setY(0)
          if (PICK_TOWARD.lengthSq() < 1e-8) PICK_TOWARD.set(0, 0, 1); else PICK_TOWARD.normalize()
          fr.localToWorld(PICK_HANDS[wi].copy(at).addScaledVector(PICK_TOWARD, BOWL_RIM).setY(at.y + BOWL_GRIP_UP))
          pickHand = true
          bowlLean = setting ? BOWL_LEAN * Math.sin(Math.PI * down) : w.phase === 'bowlGo' ? 0
            : BOWL_LEAN * (lifting ? 1 - up * up * (3 - 2 * up) : Math.min(1, Math.max(0, 1 - left / BOWL_AHEAD)))
        }
      }
      // (item 1133, its twelfth batch: and the tokkuri the same: taken up off the sake station's counter (coming up to it: the way's last
      // BOWL_AHEAD) and set down before the customer (coming up to their place) in the right hand, on its belly)
      if (!pickHand && STAFF_PICK.on && fr && wi < PICK_HANDS.length) {
        const sh = sakeHand.current, jj = sakeJob.current
        const sLeft = w.phase === 'sakeGo' || w.phase === 'toSakePass' ? w.len - rampedAlong(w.t, w.len) : Infinity
        if ((w.phase === 'sakeUp' || w.phase === 'sakeSet' || sLeft < BOWL_AHEAD) && sh.server === wi && sh.tick >= headTick.current - 1) {
          PICK_TOWARD.copy(w.pos).sub(sh.at).setY(0)
          if (PICK_TOWARD.lengthSq() < 1e-8) PICK_TOWARD.set(0, 0, 1); else PICK_TOWARD.normalize()
          fr.localToWorld(PICK_HANDS[wi].copy(sh.at).addScaledVector(PICK_TOWARD, JUG_RIM).setY(sh.at.y + JUG_GRIP_UP))
          pickHand = true
          const up = jj?.up ?? 1, down = jj?.down ?? 0
          bowlLean = w.phase === 'sakeSet' ? BOWL_LEAN * Math.sin(Math.PI * down) : w.phase === 'sakeUp' ? BOWL_LEAN * (1 - up * up * (3 - 2 * up)) : 0
        }
      }
      // (item 1145: squeezing through a stretch of the first counter's aisle narrower than them (by the door cats' shelf beside seat 1): no
      // sway side to side (StaffFigure), eased in and out over the stretch's ramps; only walking along it, within AISLE_SQUEEZE_BAND of its line)
      if (o) {
        let sq = 0
        const c0 = counters[0], keep = wallKeep.current
        if (STAFF_TIGHT.on && c0 && stoolLine && keep.boxes.length) {
          const dx = w.pos.x - c0.at.x, dz = w.pos.z - c0.at.z
          const al = dx * c0.along.x + dz * c0.along.z, ly = dx * c0.lay.x + dz * c0.lay.z
          if (Math.abs(ly + aisleOf(c0)) < AISLE_SQUEEZE_BAND) sq = Math.min(1, aisleShort(keep.boxes, stoolLine.back, stoolLine.a0, stoolLine.a1, SERVER_HALF, 0, al) / TIGHT_FULL)
        }
        o.userData.squeeze = sq > 0.001 ? sq : undefined
      }
      if (o) {
        o.userData.reachR = pickHand ? PICK_HANDS[wi] : undefined
        const pt = w.pick ?? 0, far = w.pickFrom ? Math.hypot(w.pickFrom.x - w.pos.x, w.pickFrom.z - w.pos.z) : 0
        const most = PICK_LEAN + PICK_LEAN_FAR * Math.min(1, Math.max(0, (far - PICK_NEAR) / PICK_FAR))
        o.userData.lean = !pickHand ? clearLean || undefined : bowlLean >= 0 ? bowlLean : setLean >= 0 ? setLean : most * (pt < PICK_REACH ? Math.sin((Math.PI / 2) * (pt / PICK_REACH)) : 1 - pe)
      }
      if (sakeJob.current?.server === wi) { SAKE_TRAY.copy(trayAt()); SAKE_TRAY_YAW.v = w.look ?? w.yaw }
      if (passQ.current.some((b) => b.server === wi)) bowlTrays.current.set(wi, { at: trayAt(), yaw: w.look ?? w.yaw })
      else bowlTrays.current.delete(wi)
      // (the cloth on the floor over the drink, wiped round and round in front of them (item 116): where it is from them, in their own upright frame, for
      // their hand to be on it, and (item 1407) the floor's cloth under it)
      if (o && w.phase === 'wipeFloor' && frame.current && wi < WIPE_ATS.length) {
        const sp = SPILLS.list.find((x) => x.key === w.spill)
        if (sp) {
          const at = frame.current.worldToLocal(SPILL_AT.set(sp.at[0], sp.at[1], sp.at[2])), to = WIPE_ATS[wi]
          const a = Math.min(FLOOR_WIPE_S, Math.max(0, w.t - (w.kit !== undefined ? FLOOR_FETCH : 0))) * 7
          const x = at.x + Math.cos(a) * 0.07 - w.pos.x, z = at.z + Math.sin(a) * 0.07 - w.pos.z, c = Math.cos(w.yaw), s = Math.sin(w.yaw)
          to[0] = (x * c - z * s) / STAFF_SCALE
          to[1] = (at.y + 0.004) / STAFF_SCALE
          to[2] = (x * s + z * c) / STAFF_SCALE
          o.userData.wipeAt = to
        }
      }
      // (going home only once what's in hand is put down: a plate carried to the sink, a stack to the racks; the owner saw the plates of a
      // server who'd set off for the door float on without them along the way they'd have walked, in mid-air)
      // (item 1300: their night's work done, some nights a drink of their own from the fridge before they go: one of them a night, sipStart)
      // (item 1349: nor while the round for the pairs is theirs to go on; item 1407: nor with their cloth to put away)
      const ragToGo = !!given && !ownerServes && wi !== H && ragLeft(wi)
      if (o && SHOP.leaving && !ownerServes && wi !== H && !w.out && w.phase === 'idle' && !ragToGo && !(given && (closeNext(wi) >= 0 || chFor(wi)))) sipStart(true)
      // (item 1393: and one off today, what they were at done, the shop going on without them)
      if (o && !ownerServes && wi !== H && (SHOP.leaving || offToday(wi)) && (w.out || (w.phase === 'idle' && !ragToGo && !(SHOP.leaving && given && (closeNext(wi) >= 0 || chFor(wi)))))) {
        // (the shop's shut and empty: finishing up a moment where they are, then out through their gate, along the aisle (round the corner
        // from the side counter's) to the front door, a nod back in, and through it fading, as the customers go (commuteWalk))
        const id = servers[wi]?.id ?? `server${wi}`
        if (!w.out) {
          const h = homeOf(wi)
          // (from waiting by the takeaway stand (item 722): back in to their place round what's in the kitchen first)
          const from = w.waitAt && h.way.length > 1 ? kitchenRoute(w.pos, h.way[1]).slice(0, -1) : [w.pos.clone()]
          w.waitAt = undefined
          const way = [...from, ...h.way.slice(1).map((v) => v.clone()), ...(h.counter ? [aisleCorner(counters[h.counter])] : []), doorOf(counters)]
          way.push(...doorOutOf(counters))
          w.out = SHOP.leaving ? makeTrip(id, 'out', commuteWay(way), delayOf(id, SHOP.day), paceOf(id)) : offTrip(id, commuteWay(way))
          SHOP.walking.add(id)
        }
        walkCommute(o, w.out, w)
        // (item 1393: stood at their post yet, finishing up: aside for those on their way by them (roasting/hearthGuard))
        o.userData.standby = w.out.d === 0 && !w.out.done
        // (item 1244: one living in, their turn in the bath upstairs tonight booked as they're out)
        if (w.out.done) { SHOP.walking.delete(id); if (SHOP.leaving && LODGERS.has(id)) bathAfterWork(id) }
      } else if (o) {
        // (a trip out dropped, the shop not leaving any more: not still walking either (item 1040))
        if (w.out) { SHOP.walking.delete(servers[wi]?.id ?? `server${wi}`); walked(o) }
        w.out = undefined
        // (still finishing as the others go: the shop waits for them too)
        if (SHOP.leaving && !ownerServes && wi !== H) SHOP.walking.add(servers[wi]?.id ?? `server${wi}`)
        // (the owner's figure here only while he's out serving: at his place, Roasting draws him; out washing up, his washing figure (item 216:
        // this one was shown whenever he was out for anything, a second owner standing by the pass while he washed at the sink))
        o.visible = wi === H ? !!aide && (HELPER_OUT.id === aide.id || (w.handBack ?? 0) > 0) : !ownerServes || OWNER_OUT.by === 'serve'
        // (item 1393: nothing in hand, stood at their post inside the gate: aside for the others on their way by them)
        o.userData.standby = !ownerServes && wi !== H && w.phase === 'idle' && w.run === null
        if (wi === H && w.handBack) w.handBack--
        o.position.copy(w.pos)
        o.position.y += (standOf(o)?.y ?? 0) + (stoolLifts.current.get(o) ?? stoolLift(o, w.pos, tick(dt)))
        shadeUnder(o, staffStand(o))
        // (the facing shown eased to the way they're going, never more than a little a frame (turnSmooth, item 183): eased before what's on their
        // tray is put, item 1392)
        const look = w.look ?? w.yaw
        o.rotation.y = look
      }
      // (up on the kitchen's dais while they're over it: in how high they stand (guestbar/doorStand), up onto it and down off it as their round bottom has
      // them, item 1457; on their way home, walkCommute's the same)
      // (items 1299, 1303: a drink off the floor in hand, or the hand out to it: strayPose)
      if (o && strayReach && w.stray) strayPose(wi, w, o)
      else if (wi < STRAY_HELD.length) STRAY_HELD[wi].set = false
      // (item 1300: a drink of their own in hand, or the hand out to it: sipPose)
      if (o && sipReach) sipPose(wi, w, o)
      // (item 1407: their cloth just washed carried before them, the left hand under it; up over the sink's top, and further out, clear of their face as they
      // turn from it, over the first of the way)
      if (o && carryWet) {
        const up = lifted ? 0.24 : w.phase === 'clothGo' ? 0.24 * (1 - kitEase(rampedAlong(w.t, w.len) / 0.5)) : 0, at = CLEAR_HANDS[wi], { right: r, left: l } = CLOTH_CARRY
        o.updateWorldMatrix(true, false)
        o.localToWorld(at.right.set(r.x, r.y + up, r.z + up * 0.5))
        o.localToWorld(at.left.set(l.x, l.y + up, l.z + up * 0.5))
      }
      // (item 1216, the owner's 「這過程還是不太OK，擦桌子記得要有抹布」: on a round along the bar (as the shop shuts, or in the getting ready),
      // the cloth in the right hand and the papers stacked on the left, before them as they walk, up over the bar's top as they come up to
      // it; at a place, the right hand on its paper as it's lifted and folded onto the stack, on the cloth as the bar's wiped, on a new one off
      // the stack as it's carried over the place and laid (game/service/barPaper's beats): the paper in hand drawn here, its four quarters
      // turned about its folds (guestbar/paperFold), and the stack; the hands put where they are (StaffFigure's handsAt). After the figure's
      // put where it's drawn this frame, for them to go with it)
      {
        const f = frame.current, Q = paperQuarters.current, St = paperStacks.current, sh = paperShown.current
        let held = false, stacked = false
        if (posed && o && f && St && Q.length === 4 && Q.every(Boolean) && wi < St.count) {
          o.updateWorldMatrix(true, false)
          PR.inv.copy(f.matrixWorld).invert()
          const s = SHIKI_MID.s || 1, fs = f.matrixWorld.getMaxScaleOnAxis(), H = CLEAR_HANDS[wi], each = STACK_EACH * s
          // (the two hands' places in their own frame: down before them as they walk, up over the bar's top as they come up to it and go along it
          // (item 1406: barWipe's roundUp, by how far from it they are), before the stack's front is at its edge)
          const upK = roundUp(barBack(w.pos))
          // (items 1273, 1291: the left hand under the stack only with papers on it, or one being taken up onto it or off it at a place, else
          // at their side (the cloth alone in the right as the bar's wiped); the right before them with the cloth in it, and without at their
          // side as they go, up over the bar at a place)
          if ((w.papers ?? 0) > 0 || (seq && (takeUp || layNew))) o.localToWorld(H.left.lerpVectors(PAPER_HANDS.stack.walk, PAPER_HANDS.stack.bar, upK))
          else o.localToWorld(H.left.copy(HAND_DOWN.L))
          o.localToWorld(PR.ready.lerpVectors(HAND_DOWN.R, PAPER_HANDS.cloth.walk, ragK).lerp(PAPER_HANDS.cloth.bar, upK))
          o.localToWorld(PR.stackAt.lerpVectors(PAPER_HANDS.stack.walk, PAPER_HANDS.stack.bar, upK).add(STACK_ON))
          PR.ax.setFromMatrixColumn(o.matrixWorld, 0).normalize()
          PR.az.crossVectors(PR.ax, UP_Y).normalize()
          /** how many are on the left hand `tq` into the place */
          const nAt = (tq: number) => Math.max(0, (w.papers ?? 0) + (seq ? paperStackDelta(tq, takeUp, layNew, wipes) : 0))
          H.right.copy(PR.ready)
          const O0 = seq ? SHIKI_MID.at[w.seat] : undefined, X = seq ? SHIKI_MID.ax[w.seat] : undefined, Z = seq ? SHIKI_MID.az[w.seat] : undefined
          if (seq && O0 && X && Z) {
            // (item 1239: the paper in hand the print of the place it's off or for, as the places alternate)
            heldShikiSide(wi, w.seat)
            const st = seats[w.seat], right = barRight(w.seat), up = HAND_UP * fs
            o.getWorldPosition(PR.me)
            // (its half on their left over onto the one on their right, then its far half across the bar over onto the near: a quarter, nearest
            // them, under their right hand, its plain back up. Item 1406: they stand square behind it; from beside it, it was the half further
            // from them)
            const s1 = PR.ax.x * X.x + PR.ax.z * X.z >= 0 ? -1 : 1
            const s2 = (O0.x - PR.me.x) * Z.x + (O0.z - PR.me.z) * Z.z >= 0 ? 1 : -1
            PR.lifted.copy(O0).addScaledVector(UP_Y, PAPER_LIFT * s)
            quarterMid(PR.qm, X, Z, s, s1, s2)
            /** where a paper folded to a quarter lies on top of the stack `tq` into it (its middle, where its folds cross) */
            const onStack = (tq: number, out: THREE.Vector3) => out.copy(PR.stackAt).addScaledVector(UP_Y, nAt(tq) * each).sub(PR.qm)
            /** the middle of the paper in hand `tq` into it: lifted off its place; carried in an arc onto the stack; off it, carried over the
             * place; down onto it */
            const paperO = (tq: number, out: THREE.Vector3) => {
              const { step, k } = paperAt(tq, takeUp, layNew, wipes), e = foldEase(k)
              if (step === 'lift') return out.copy(O0).addScaledVector(UP_Y, PAPER_LIFT * s * e)
              if (step === 'stow') return out.lerpVectors(PR.lifted, onStack(tq, PR.b), e).addScaledVector(UP_Y, 0.03 * s * Math.sin(Math.PI * k))
              if (step === 'take') return onStack(tq, out)
              if (step === 'carry') return out.lerpVectors(onStack(tq, PR.b), PR.lifted, e).addScaledVector(UP_Y, 0.03 * s * Math.sin(Math.PI * k))
              if (step === 'lay') return out.copy(PR.lifted).addScaledVector(UP_Y, -PAPER_LIFT * s * e)
              return out.copy(O0)
            }
            /** the hand on the paper in hand, by its near edge */
            const grip = (tq: number, out: THREE.Vector3) => gripOf(out, paperO(tq, PR.o), X, Z, s, s1, s2).addScaledVector(UP_Y, up)
            /** the hand on the cloth as the bar's wiped (the stroke's `p`): from side to side over the place (barWipe's strokeAt), from their
             * right, where it's held */
            const ragHand = (p: number, out: THREE.Vector3) => {
              strokeAt(p, right, STROKE)
              return f.localToWorld(out.copy(st.mid).addScaledVector(st.along, STROKE.along).addScaledVector(st.lay, STROKE.across).setY(top + RAG_UP + CLOTH_UNDER))
            }
            const handAt = (tq: number, out: THREE.Vector3): THREE.Vector3 => {
              const { step, k } = paperAt(tq, takeUp, layNew, wipes), e = foldEase(k)
              const was = (s0: Parameters<typeof paperStart>[0]) => handAt(paperStart(s0, takeUp, layNew, wipes) - 1e-4, PR.a)
              if (step === 'in') return out.copy(PR.ready)
              if (step === 'reach') {
                gripOf(PR.g, O0, X, Z, s, s1, s2).addScaledVector(UP_Y, up)
                return out.lerpVectors(PR.ready, PR.g, e).addScaledVector(UP_Y, 0.06 * s * Math.sin(Math.PI * k))
              }
              if (step === 'wipe') {
                ragHand(k, out)
                // (from where the hand was (the cloth before them, or the stack on the left) out to the stroke's start over the first fifth of
                // it, a third of a second: over an eighth, from before them it was 1.5 m in a fifth of a second, more than a hand may go
                // (StaffFigure's HAND_SPEED), the cloth 17 cm ahead of it)
                return k < WIPE_IN ? out.lerpVectors(was('wipe'), out, foldEase(k / WIPE_IN)) : out
              }
              if (step === 'take') {
                was('take')
                gripOf(PR.g, onStack(tq, PR.c), X, Z, s, s1, s2).addScaledVector(UP_Y, up)
                return out.lerpVectors(PR.a, PR.g, e)
              }
              // (back off the place to before them before they go on)
              if (step === 'out') return out.lerpVectors(was('out'), PR.ready, e)
              return grip(tq, out)
            }
            handAt(w.t, H.right)
            // (bent at the waist toward it as the right hand goes out over the bar, the further the more (StaffFigure's lean): upright, the hand
            // out 1.1 to 1.65 of the world from them went to the paper and wiped on its own)
            const far = Math.hypot(H.right.x - PR.me.x, H.right.z - PR.me.z)
            o.userData.lean = PAPER_LEAN * foldEase((far - LEAN_FROM) / (LEAN_FULL - LEAN_FROM))
            if (seqWipe !== null) clothTurn = strokeAt(seqWipe, right, STROKE).turn
            // (the paper in hand: from its being lifted to its being put on the stack; from its being taken off it to its being laid, and
            // where it's been laid till they're done at the place)
            const where = paperWhere(w.t, takeUp, layNew, wipes)
            if (where.at === 'hand' || (layNew && w.t >= paperStart('lay', takeUp, layNew, wipes))) {
              paperFrame(PR.m, paperO(w.t, PR.o), X, Z, s).premultiply(PR.inv)
              for (let q = 0; q < 4; q++) Q[q]!.setMatrixAt(wi, PR.out.multiplyMatrices(PR.m, foldQuarter(PR.fq, q, where.fold, s1, s2)))
              held = true
            }
          }
          // (item 1406: going along the bar wiping it: the cloth out on it before them, to and fro as they go (barWipe's passStroke))
          if (w.phase === 'prepPass' && w.pass && w.seat >= 0) {
            const st = seats[w.seat], k = passHand(w.pass.t, w.pass.done), me = (w.pos.x - st.mid.x) * st.along.x + (w.pos.z - st.mid.z) * st.along.z
            passStroke(w.pass.t, w.pass.dir, STROKE)
            H.right.lerp(f.localToWorld(PR.g.copy(st.mid).addScaledVector(st.along, me + STROKE.along).addScaledVector(st.lay, STROKE.across).setY(top + RAG_UP + CLOTH_UNDER)), k)
            o.getWorldPosition(PR.me)
            o.userData.lean = PAPER_LEAN * foldEase((Math.hypot(H.right.x - PR.me.x, H.right.z - PR.me.z) - LEAN_FROM) / (LEAN_FULL - LEAN_FROM))
            clothTurn = STROKE.turn * k
          }
          // (the stack on the left hand, the hand under its left part; once the hands are out for it)
          const n = nAt(w.t)
          if (n > 0 && (w.roundT ?? 0) >= ROUND_SHOW) {
            PR.m.makeBasis(PR.ax, UP_Y, PR.az).scale(PR.sc.set((SHIKI_W / 2) * s, n * each, (SHIKI_D / 2) * s)).setPosition(PR.stackAt)
            St.setMatrixAt(wi, PR.out.multiplyMatrices(PR.inv, PR.m))
            stacked = true
          }
        }
        if (!held) {
          const l = heldLinger.current[wi] ?? 0
          if (l > 0) { heldLinger.current[wi] = l - 1; held = true }
          else if (sh.held[wi]) for (const q of Q) q?.setMatrixAt(wi, HIDE_M)
        }
        if (!stacked && sh.stack[wi]) St?.setMatrixAt(wi, HIDE_M)
        sh.held[wi] = held
        sh.stack[wi] = stacked
      }
      // (item 1406: how far their cloth's turned by its way as they wipe)
      if (ragHeld) ragHeld.turn = clothTurn
    })
    // (item 1216: the papers in hand and the stacks shown only while someone has one; their copies sent again as they move)
    {
      const sh = paperShown.current, anyHeld = sh.held.some(Boolean), anyStack = sh.stack.some(Boolean)
      if (anyHeld || sh.heldWas) for (const q of paperQuarters.current) if (q) { q.visible = anyHeld; q.instanceMatrix.needsUpdate = true }
      if (paperStacks.current && (anyStack || sh.stackWas)) { paperStacks.current.visible = anyStack; paperStacks.current.instanceMatrix.needsUpdate = true }
      sh.heldWas = anyHeld
      sh.stackWas = anyStack
    }
    // (item 1186: the balls not placed this frame put away)
    {
      const B = ballAt, I = balls.current
      if (I) {
        let changed = false
        for (let s = 0; s < B.shown.length; s++) {
          if (B.shown[s]) { changed = true; B.was[s] = true } else if (B.was[s]) { I.setMatrixAt(s, BALL_NONE); B.was[s] = false; changed = true }
        }
        if (changed) I.instanceMatrix.needsUpdate = true
      }
    }
    SERVICE.walkers = waiters.current.map((w) => w.pos)
    // (which seats have their plate down, for what's being served to them; and which have it out, down or on its way)
    PLATES_SET.clear()
    PLATES_OUT.clear()
    for (const r of runs.current) {
      if (r.phase === 'set' || r.phase === 'clear' && r.t < 0) PLATES_SET.add(r.seat)
      if (r.phase === 'set' || r.phase === 'carry') PLATES_OUT.add(r.seat)
    }
    // (the places with soy in their dish: one sat at it, or their plate still down after they've gone, till it's cleared (item 203: it came
    // as they sat and went as they stood, the plate still there)); drawn again only as that changes
    {
      let mask = 0
      for (const x of shown) if (x.seat >= 0 && x.phase !== 'enter' && x.phase !== 'leave') mask |= 1 << x.seat
      for (const n of PLATES_SET) if (n >= 0) mask |= 1 << n
      if (mask !== soyMask.current) { soyMask.current = mask; redraw() }
    }
    if (finished || homed) {
      // (those come to the sink by themselves (no one on the floor), each as dirty as it was left)
      let platesIn = 0
      // (and what was left on them into the bins by the sink, as a server clearing them throws it (item 1178: with nobody on the floor the
      // bins never filled))
      const cameIn = runs.current.filter((r) => r.t === Infinity && r.phase !== 'home')
      // (item 1381: the lids not lifting on their own, no hand at them)
      if (cameIn.length) binThrow(cameIn, false)
      for (const r of runs.current) if (r.t === Infinity && r.phase !== 'home') {
        if (!r.bare) { SINK.dirt.push(r.dirt ?? DIRT_BASE); SINK.kinds.push(r.kind ?? 'round'); platesIn++ }
        // (and what was left with it (item 600): into the sink with it, its place laid again from the cabinets, there being nobody to clear it)
        if (r.ware) {
          WARE.sink = addWares(WARE.sink, r.ware)
          if (r.ware.chops && r.seat >= 0) relay(r.seat)
          WARE.ver++
        }
      }
      runs.current = runs.current.filter((r) => r.t !== Infinity)
      dirty.current += platesIn
      redraw()
    }
    // (with nobody on the floor to wash them, the sink's plates wash themselves back onto the racks, a batch at a time)
    if (!nServers) {
      // (the bowls, the renge and the chopsticks likewise straight back into the cabinets, washed (item 600))
      if (wareCount(WARE.sink) + wareCount(WARE.washer) > 0) {
        WARE.cab = addWares(addWares(WARE.cab, WARE.sink), WARE.washer)
        WARE.sink = noWares()
        WARE.washer = noWares()
        WARE.ver++
      }
      if (wash.current === null && staffSink(dirty.current, PILE.n) > 0 && !runs.current.some((r) => r.phase === 'clear' && r.t >= 0)) wash.current = 0
      if (wash.current !== null) {
        wash.current += step
        if (wash.current >= WASH_EACH && staffSink(dirty.current, PILE.n) > 0) {
          wash.current = 0
          dirty.current -= 1
          soapPlate(); meterWater('dish')
          const going = runs.current.filter((r) => r.phase === 'home').length
          runs.current.push({ key: ++runSeq.current, seat: -1, guest: -1, phase: 'home', t: 0, from: dirtyAt(dirty.current), to: rackTop(rackNow(PLATE_RACK.n + going + 1)) })
          redraw()
        }
        if (staffSink(dirty.current, PILE.n) === 0) wash.current = null
      }
    }
    // the dryer drying (game/plates), its door down while someone's at it
    if (DRYER.left !== null && DRYER.left > 0) DRYER.left = dryerTick(DRYER, step).left
    // (the basket's plates draining dry)
    if (DRAIN.left !== null && DRAIN.left > 0) DRAIN.left = drainTick(DRAIN, step).left
    // (the player's put the sink's dirty plates in it, its door down (Sink): as many as there's room for, with a clink or two; the sink's count
    // told for its label)
    if (DRYER.ask) {
      DRYER.ask = 0
      const k = playerLoad(dirty.current, DRYER)
      if (k > 0) {
        dirty.current -= k
        DRYER.n += k
        const at = inBar('SinkDryerRack0', endOf(1))
        const f = frame.current
        if (f) { plateClink(f.localToWorld(SOUND_AT.copy(at))); window.setTimeout(() => plateClink(SOUND_AT), 140) }
        redraw()
      }
    }
    // (the player's washing up by hand is the owner's to do (item 166: a plate went clean at a click, nothing seen done): bossWashTick sends
    // him, or out serving himself he takes it as his next chore; the shop shutting meanwhile, asked no more. The basket's dry plates back to
    // the racks at a click, as before)
    if (HAND_WASH.ask === 'wash' && SHOP.leaving) HAND_WASH.ask = null
    if (HAND_WASH.ask === 'take') {
      HAND_WASH.ask = null
      const u = unbasket(DRAIN)
      if (u.take > 0) {
        DRAIN.n = u.drain.n
        DRAIN.left = u.drain.left
        PLATE_RACK.n = putBack(PLATE_RACK.n, u.take)
        const f = frame.current
        if (f) { plateClink(f.localToWorld(SOUND_AT.copy(inBar('SinkBasinFloor', endOf(1))))); window.setTimeout(() => plateClink(SOUND_AT), 140) }
        redraw()
      }
    }
    // (the owner gone to wash the stack the player left on the counter (item 103): from the third day; washed into the draining basket)
    bossWashTick(step)
    // (the sake station (item 177): the open bottle posed by the pour, in the pourer's hands; its stream and its level; the tokkuri and the cup
    // where they are: set out and poured into, waiting at the pass, lifted onto the server's tray, carried, set down at the customer's place)
    {
      SAKE.station = !!STATION_OBJ.group && !!given && waiters.current.length > 0
      const j0 = sakeJob.current
      // (poured and not yet taken, the customer gone meanwhile: not wanted)
      if (j0 && j0.server === undefined && j0.t >= POUR_TOTAL && !guestSits(j0.guest, j0.seat)) sakeJob.current = null
      const j = sakeJob.current
      if (j && j.t >= 0 && j.was === undefined) j.was = SAKE.open
      // (poured: a tokkuri's worth out of the open bottle; finished, a new one opened only with sake left (item 199: it stood full again
      // whether there was sake in stock or none))
      if (j && j.t >= POUR_TOTAL && !j.poured) {
        j.poured = true
        SAKE.unpoured.delete(j.guest)
        SAKE.open = stationGo(Math.round((j.was ?? SAKE.open) * STATION_GO) - 1, sakeLeft()) / STATION_GO
      }
      const pouring = !!j && j.t >= 0 && j.t < POUR_TOTAL
      // (and between pours, the open bottle as there's sake for: sold out, the bottle poured empty stands empty; sake bought, a new one's
      // opened; stock thrown out, never more in it than there is)
      if (!pouring) SAKE.open = stationGo(Math.round(SAKE.open * STATION_GO), sakeLeft()) / STATION_GO
      const beat = pouring ? pourBeat(j!.t) : null
      const P = STATION_POSE
      if (beat) stationPose(beat.beat, beat.k, P)
      else { P.foot.copy(STATION.bottle); P.q.copy(STATION_OBJ.q0) }
      if (STATION_OBJ.bottle) { STATION_OBJ.bottle.position.copy(P.foot); STATION_OBJ.bottle.quaternion.copy(P.q) }
      if (STATION_OBJ.liquid) STATION_OBJ.liquid.scale.y = Math.max(0.02, pouring ? (j!.was ?? SAKE.open) - pouredBy(j!.t) * (TOKKURI_ML / SAKE_BOTTLE_ML[0]) : SAKE.open)
      const sm = STATION_OBJ.stream
      if (sm) {
        // (not drawn at all between pours (item 533: drawn a hair long, a draw every frame of the evening); in the scene from the start, its
        // program's made at load all the same: scene/Prewarm compiles the hidden ones too)
        const on = pouring && streaming(j!.t)
        // (heard as the sake starts to run (item 633, the owner's 「倒酒的音效應統一，供酒的也是」): the one pour's sound, the shrine's, as
        // long as the stream runs in the world's time)
        if (on && !stationRan.current && STATION_OBJ.group) pourSakeAt((STREAM_TO - STREAM_FROM) / Math.max(0.25, GAME_SPEED.value), STATION_OBJ.group.localToWorld(STATION_POUR_AT.copy(P.mouth)), camera)
        stationRan.current = on
        sm.visible = on
        if (on) { const to = STATION_STREAM_TO(); sm.position.copy(P.mouth); sm.scale.set(1, Math.max(1e-4, P.mouth.y - to.y), 1) }
        else sm.scale.set(1, 1e-4, 1)
      }
      SAKE_HANDS_ON.v = !!beat && !!STATION_OBJ.group
      if (SAKE_HANDS_ON.v) { STATION_OBJ.group!.localToWorld(SAKE_HANDS.left.copy(P.left!)); STATION_OBJ.group!.localToWorld(SAKE_HANDS.right.copy(P.right!)) }
      const jo = sakeJugObj.current, co = sakeCupObj.current
      if (jo && co) {
        let jug: THREE.Vector3 | null = null, cup: THREE.Vector3 | null = null
        if (j && pouring) { jug = P.jug ? stationIn(P.jug) : null; cup = P.cup ? stationIn(P.cup) : null }
        else if (j && j.t >= POUR_TOTAL) {
          const e = (x: number) => x * x * (3 - 2 * x)
          // (on the tray side by side, the tokkuri toward their left hand)
          const side = new THREE.Vector3(Math.cos(SAKE_TRAY_YAW.v), 0, -Math.sin(SAKE_TRAY_YAW.v))
          const trayJug = SAKE_TRAY.clone().addScaledVector(side, -0.035).setY(SAKE_TRAY.y + 0.006)
          const trayCup = SAKE_TRAY.clone().addScaledVector(side, 0.045).setY(SAKE_TRAY.y + 0.006)
          if ((j.down ?? 0) > 0) {
            const k = e(j.down!), spot = sakeSpotOf(j.seat)
            jug = trayJug.lerp(spot.at, k)
            cup = trayCup.lerp(spot.at.clone().add(spot.cup), k)
            jug.y += Math.sin(Math.PI * k) * 0.03; cup.y += Math.sin(Math.PI * k) * 0.03
          } else {
            const k = e(j.up ?? 0)
            jug = stationIn(STATION.jug).lerp(trayJug, k)
            cup = stationIn(STATION.cup).lerp(trayCup, k)
            jug.y += Math.sin(Math.PI * k) * 0.04; cup.y += Math.sin(Math.PI * k) * 0.04
          }
        }
        jo.visible = !!jug
        if (jug) jo.position.copy(jug)
        // (item 1133, its twelfth batch: and noted, for the right hand of the server taking it up or setting it down, next frame)
        if (jug && j && j.t >= POUR_TOTAL && j.server !== undefined) { const sh = sakeHand.current; sh.at.copy(jug); sh.tick = headTick.current; sh.server = j.server }
        co.visible = !!cup
        if (cup) co.position.copy(cup)
      }
    }
    // (a customer's rice and soup (items 205, 206): in the hands of the one filling them, beat by beat (SideBowls' poses: the paddle and the
    // ladle with them, the cooker's lid lifted); carried to the counter in front of them; waiting there; lifted onto a server's tray, out on it
    // and set down at the place; the paddle hung on the cooker and the ladle in the pot meanwhile)
    {
      // (a customer's bowls left at the counter, or not yet carried out, they gone meanwhile: not to be taken out (it stayed there for them,
      // and every customer's after it waited behind it))
      dropBowls((b) => b.server !== undefined || guestSits(b.guest, b.seat))
      // (item 600: what's off the places laid out below, after the customers' bowls)
      const j = bowlJob.current, f = frame.current
      const now = performance.now()
      if (now - restsAt.current.at > 1000 && STATION_OBJ.group) {
        restsAt.current.at = now
        restsAt.current.ladle = ladleRest(soupFillAt())
      }
      let pose: FillPose | null = null
      if (j && j.W && (j.stage === 'rice' || j.stage === 'soup')) {
        const filling = j.by === 'plater' ? (platerRun.current.phase === 'riceBowl' || platerRun.current.phase === 'soupBowl')
          : (waiters.current[j.by]?.phase === 'bowlRice' || waiters.current[j.by]?.phase === 'bowlSoup')
        if (filling) pose = j.stage === 'rice' ? riceFillPose(j.W, j.t) : soupFillPose(j.W, j.t)
      }
      BOWL_HANDS_ON.v = !!pose && !!f
      BOWL_CARRY_ON.v = false
      if (pose && f) { f.localToWorld(BOWL_HANDS.left.copy(pose.left)); f.localToWorld(BOWL_HANDS.right.copy(pose.right)) }
      // (lifting the cooker's lid off and putting it back on: the right hand on its knob where it really is, as it lifts and tips back; on
      // its way there, where the pose has it (item 387: up and over the cooker's front, not through it))
      if (pose && f && j?.stage === 'rice' && pose.onKnob) {
        const lid = markOf('DenkiLid')
        if (lid) { const b = new THREE.Box3().setFromObject(lid); BOWL_HANDS.right.set((b.min.x + b.max.x) / 2, b.max.y + 0.01, (b.min.z + b.max.z) / 2) }
      }
      RICE.lid = pose && j?.stage === 'rice' ? pose.lid : 0
      // (where each bowl is, and how full)
      let riceAt: THREE.Vector3 | null = null, soupAt: THREE.Vector3 | null = null
      if (j) {
        if (pose && j.stage === 'rice') { j.riceFill = pose.fill; riceAt = pose.bowl }
        if (pose && j.stage === 'soup') { j.soupFill = pose.fill; soupAt = pose.bowl; if (j.rice) riceAt = null }
        // (in front of them, in their hands, as they go to the counter, or to the pot with the rice)
        const holder = j.by === 'plater' ? platerRun.current : waiters.current[j.by]
        const carrying = j.stage === 'toPass' || (j.stage === 'soup' && !pose)
        if (holder && carrying) {
          const fwd = new THREE.Vector3(Math.sin(holder.yaw), 0, Math.cos(holder.yaw)), rt = new THREE.Vector3(-fwd.z, 0, fwd.x)
          // (item 1035, the Tester window's 889: the third cook's in close before him as a bowl's held (BOWL_HOLD, the rice washed), not out
          // where a tray's middle is (HELD_AT): turning from the cooker with them there, his right hand went 9 cm through it)
          const hands = holder.pos.clone().addScaledVector(fwd, j.by === 'plater' ? BOWL_HOLD : OBON_AT[2] * STAFF_SCALE + 0.02).setY(holder.pos.y + HELD_AT[1] * STAFF_SCALE - 0.03)
          if (j.rice) riceAt = hands.clone().addScaledVector(rt, j.soup && j.stage === 'toPass' ? -0.065 : 0)
          if (j.soup && j.stage === 'toPass') soupAt = hands.clone().addScaledVector(rt, 0.065)
        }
        // (set down at the counter in their row, from their hands)
        if (j.by === 'plater' && platerRun.current.phase === 'bowlPut') {
          const k = Math.min(1, platerRun.current.t / BOWL_PUT_S), row = j.row ?? 0
          if (j.rice) riceAt = (riceAt ?? passAt(row, 'rice')).clone().lerp(passAt(row, 'rice'), k * k * (3 - 2 * k))
          if (j.soup) soupAt = (soupAt ?? passAt(row, 'soup')).clone().lerp(passAt(row, 'soup'), k * k * (3 - 2 * k))
        }
        // (item 1035: the third cook's hands under what he carries (StaffFigure's carry has them out at a tray's rim): one under each bowl, or
        // both under one, a little apart; with them as they're set down at the counter)
        const plPh = platerRun.current.phase
        if (j.by === 'plater' && f && (riceAt || soupAt) && (plPh === 'toBowlPass' || plPh === 'toSoupBowl' || plPh === 'bowlPut')) {
          const pr = platerRun.current, fwd = new THREE.Vector3(Math.sin(pr.yaw), 0, Math.cos(pr.yaw)), rt = new THREE.Vector3(-fwd.z, 0, fwd.x)
          const a = (riceAt ?? soupAt)!, b = (soupAt ?? riceAt)!, one = !(riceAt && soupAt)
          f.localToWorld(BOWL_CARRY.left.copy(a).addScaledVector(rt, one ? -BOWL_GRIP : 0).setY(a.y - 0.015))
          f.localToWorld(BOWL_CARRY.right.copy(b).addScaledVector(rt, one ? BOWL_GRIP : 0).setY(b.y - 0.015))
          BOWL_CARRY_ON.v = true
        }
      }
      // (customers' bowls at the counter, lifted onto a tray, out on it two sets side by side, and down at the place: rice on the customer's
      // left, soup on their right (item 207: drawn as the seats' are, instanced, as many as there are))
      const mv = movingBowls.current
      mv.rice.length = 0
      mv.soup.length = 0
      mv.renge.length = 0
      movingDishes.current.length = 0
      const ez = (x: number) => x * x * (3 - 2 * x)
      for (const b of passQ.current) {
        const tray = b.server !== undefined ? bowlTrays.current.get(b.server) : undefined
        // (item 1420: which of the server's sets this is, of how many (their meal's going out with a plate apart))
        let nth = 0, sets = 0
        if (b.server !== undefined) for (const x of passQ.current) { if (x.server !== b.server || x.with) continue; if (x === b) nth = sets; sets++ }
        const place = (kind: 'rice' | 'soup' | 'dish') => {
          const pass = b.row >= 0 ? passAt(b.row, kind === 'dish' ? 'rice' : kind) : null
          if (!tray) return pass
          const sideV = new THREE.Vector3(Math.cos(tray.yaw), 0, -Math.sin(tray.yaw)), fwdV = new THREE.Vector3(Math.sin(tray.yaw), 0, Math.cos(tray.yaw))
          // (item 1420: on the oblong tray (game/service/obon): with the food's plate, before it, the rice on the left and the soup on the right, a
          // dish beside it or before it; else one set across its middle, two a half of it each. On the round one, 16.5 across, the bowls were
          // 11 cm either side of its middle, wholly off it, and two sets 9 cm apart front and back over its rim)
          let spot: { s: number; fw: number }
          if (b.with && kind === 'dish') {
            const sv = waiters.current[b.server!], kindOf = runs.current.find((x) => x.key === sv?.run)?.kind ?? 'round'
            spot = withDish(kindOf, dishOnTray(b.dish ?? ''))?.dish ?? { s: 0, fw: -0.07 }
          } else if (b.with) spot = bowlWithPlate(kind === 'rice' ? 'rice' : 'soup')
          else spot = setSpot(kind, nth, sets)
          const onTray = tray.at.clone().addScaledVector(sideV, spot.s).addScaledVector(fwdV, spot.fw).setY(tray.at.y + 0.006)
          if (b.down > 0) {
            const k = ez(b.down), at = onTray.lerp(kind === 'rice' ? riceSpotOf(b.seat) : kind === 'soup' ? soupSpotOf(b.seat) : dishSpotOf(b.seat, (KITCHEN.seats.get(b.seat) ?? []).length, b.dish ?? undefined), k)
            at.y += Math.sin(Math.PI * k) * 0.03
            return at
          }
          if (pass && b.up < 1) {
            const k = ez(b.up), at = pass.clone().lerp(onTray, k)
            at.y += Math.sin(Math.PI * k) * 0.04
            return at
          }
          return onTray
        }
        if (b.rice) { const at = place('rice'); if (at) mv.rice.push({ key: `pass:rice:${b.guest}`, at, yaw: 0 }) }
        if (b.soup) { const at = place('soup'); if (at) mv.soup.push({ key: `pass:soup:${b.guest}`, at, yaw: 0 }) }
        if (b.dish) {
          const at = place('dish')
          if (at) {
            // (lying along the counter at the pass and at the place, along the tray on it; turned round between as it's lifted and set down)
            const seatYaw = dishYawOf(b.seat), onYaw = tray ? tray.yaw + (DISH_TRAY_TURN[b.dish] ?? 0) : 0
            const yaw = !tray ? seatYaw : b.down > 0 ? turnBy(onYaw, seatYaw, ez(b.down)) : b.row >= 0 && b.up < 1 ? turnBy(seatYaw, onYaw, ez(b.up)) : onYaw
            movingDishes.current.push({ key: `pass:dish:${b.guest}:${b.dish}`, id: b.dish, at, yaw })
          }
        }
        // (item 1133, its tenth batch: what a server's taking up off the counter (or coming up to) as it's drawn, the rice's bowl, else the soup's,
        // else the dish's, for their right hand next frame)
        if (b.server !== undefined && ((b.row >= 0 && b.up < 1) || (b.up >= 1 && b.down < 1))) {
          const last = b.rice ? mv.rice[mv.rice.length - 1]?.at : b.soup ? mv.soup[mv.soup.length - 1]?.at : b.dish ? movingDishes.current[movingDishes.current.length - 1]?.at : undefined
          if (last) {
            let h = bowlHand.current.get(b.server)
            if (!h) { h = new THREE.Vector3(); bowlHand.current.set(b.server, h) }
            h.copy(last)
            bowlHandTick.current.set(b.server, headTick.current)
          }
        }
      }
      layWare(mv)
      // (item 1392: the bar's own things off their places drawn now, the same frame as the trays they're on)
      drawCarried()
      side.chawan.visible = !!riceAt
      if (riceAt) { side.chawan.position.copy(riceAt); fillRice(side.rice, j!.riceFill) }
      side.wan.visible = !!soupAt
      if (soupAt) { side.wan.position.copy(soupAt); fillSoup(side.soup, j!.soupFill) }
      // (the paddle in the hand scooping; else it's the cooker's own, standing in the holder on its side (item 618: Decor's DenkiNabe draws it
      // there): taken from it and put back in it at the very place and turn it stands, the cooker's hidden the very frame this one's shown
      // and shown again the very frame it's put back, here, not each in its own frame's turn (never both of them, never neither); the ladle
      // in the hand, else in the pot)
      const paddle = pose && j?.stage === 'rice' && pose.tool.held ? pose.tool : null
      side.shamoji.visible = !!paddle
      const restPaddle = markOf('cooker-paddle')
      if (restPaddle && restPaddle.visible === !!paddle) restPaddle.visible = !paddle
      if (paddle) { side.shamoji.position.copy(paddle.grip); side.shamoji.quaternion.copy(paddle.q) }
      side.lump.visible = !!pose && j?.stage === 'rice' && pose.load > 0.02
      if (side.lump.visible) side.lump.scale.setScalar(Math.max(0.05, pose!.load))
      const ladle = pose && j?.stage === 'soup' ? pose.tool : restsAt.current.ladle
      side.otama.visible = !!ladle
      if (ladle) { side.otama.position.copy(ladle.grip); side.otama.quaternion.copy(ladle.q) }
      side.ladleSoup.visible = !!pose && j?.stage === 'soup' && pose.load > 0.02
      if (side.ladleSoup.visible) side.ladleSoup.scale.set(Math.max(0.1, pose!.load), 1, Math.max(0.1, pose!.load))
      const st = pose?.stream ?? null
      side.stream.visible = !!st
      if (st) { side.stream.position.copy(st[0]); side.stream.scale.set(1, Math.max(1e-3, st[0].y - st[1].y), 1) }
    }
    // (the serving counter (item 167): placed once the floor's measured; where its top and its front are, read again every second)
    if (given) placeServe()
    if (servePlace && performance.now() - serveRead.current > 1000) {
      serveRead.current = performance.now()
      const top = markOf('ServeCounterTop'), front = markOf('ServeCounterFront'), f = frame.current
      if (top && front && f) {
        SERVE_COUNTER.at = f.worldToLocal(top.getWorldPosition(SERVE_COUNTER.at ?? new THREE.Vector3()))
        SERVE_COUNTER.out = f.worldToLocal(front.getWorldPosition(SERVE_COUNTER.out ?? new THREE.Vector3())).setY(0)
      }
    }
    // (the paths' map, while it's shown in edit mode (item 168))
    // (the ways' crossings let go of with the paths' map put away (the Tester window's: 8 kept, not drawn))
    { const e = getEdit(); if (e.on && e.paths) mapPaths(performance.now()); else if (PATH_MAP.cross.length) PATH_MAP.cross = [] }
    SINK.dirty = dirty.current
    PILE.n = pileLeft(PILE.n, dirty.current)
    // (the counter's stack only ever the bottom of the dirty plates: those washed off the top come from the basin first, then from it)
    if (onCounter.current > dirty.current) onCounter.current = dirty.current
    // (the sink's plates put where the sink is now, once a second (item 113, the owner's, 2026-11-14: six dirty plates stood by the lantern on
    // the cook table before the shop had opened: drawn before the sink's model was in, its marks not found, they took the bar's end, and
    // nothing redrew them till the shop opened); moved in edit mode, they follow it too)
    {
      const now = performance.now()
      if (now - sinkPlaced.current > 1000) {
        sinkPlaced.current = now
        const n = Math.min(dirty.current, SINK_SHOWN)
        // (not drawn till the sink's in: put at the fallback meanwhile, the bar's end, they hung in the air over the cook table)
        const there = !!markOf('SinkTop') && !!markOf('SinkBasinFloor') && !!markOf('SinkBasket') && !!markOf('SinkFront')
        for (let i = 0; i < n; i++) { const q = sinkPlates.current[i]; if (q) { q.position.copy(dirtyAt(i)); q.visible = there } }
      }
    }
    // (the sink's plates, each as dirty as it came: as many as there are (any come by another way counted dirty as the first dish leaves one;
    // those washed off the top gone); under water each comes clean a little at a time, the top one under the running tap the faster, and
    // rinsed by it with no water standing (game/plates' soakStep); their smears faded with it)
    {
      const D = SINK.dirt, K = SINK.kinds
      while (D.length < dirty.current) D.push(DIRT_BASE)
      if (D.length > dirty.current) D.length = dirty.current
      while (K.length < dirty.current) K.push('round')
      if (K.length > dirty.current) K.length = dirty.current
      const standing = SINK.water > 0.12, running = SINK.tap || SINK.washing
      for (let i = 0; i < D.length; i++) {
        const top = i === D.length - 1
        // (those waiting on the counter (item 82) out of the water: they don't soak)
        if (i >= onCounter.current) D[i] = soakStep(D[i], step, standing || (top && running), top && running)
        for (const smear of smearsOf(sinkPlates.current[i])) { (smear.material as THREE.MeshBasicMaterial).opacity = smearOpacity(D[i]); smear.visible = D[i] > CLEAN_AT }
        showKind(sinkPlates.current[i], K[i])
      }
    }
    // (item 681: the sponge rubs the plate it's over, whichever)
    if (SINK.sponge && !bossWash.current && frame.current) pickRubbed()
    // (the plate the player's washing by hand (items 224, 234, 458): carried after the pointer a little over the counter; let go in the water,
    // under the running tap tipped to the stream or in the water at its top, it comes clean slowly by itself and quickly as it's rubbed (the
    // sponge in hand, else the bare hand; the liquid on the sponge or in the water a bonus on that); its smear fading, its suds as it's rubbed
    // soapy; heard and said of; clean, into the draining basket by itself)
    {
      const h = hand.current, o = handObj.current, f = frame.current
      const now = performance.now()
      if (h && o && f && h.phase === 'toBasket') {
        // (a little arc from where it was washed into the basket's next slot, stood up on its edge as it goes)
        h.t += step
        const k = Math.min(1, h.t / HAND_TO_BASKET_S), sm = k * k * (3 - 2 * k)
        o.position.lerpVectors(h.from, basketAt(DRAIN.n), sm)
        o.position.y += Math.sin(Math.PI * sm) * 0.06
        o.rotation.set(0.5 + sm * 1.0, 0, 0)
        if (k >= 1) {
          const r = handOne(1, DRAIN)
          DRAIN.n = r.drain.n
          DRAIN.left = r.drain.left
          setPattern(drainPlates.current?.children[DRAIN.n - 1], h.design)
          DRAIN_KINDS[DRAIN.n - 1] = h.kind
          plateClink(o.getWorldPosition(SOUND_AT))
          o.visible = false
          hand.current = null
          HAND_WASH.soaking = false
          // (the basin's pile's top up next (item 638))
          promote()
          if (!bossWash.current) HAND_WASH.stream = null
          // (one come up from under it (item 638): that one's to be rubbed next, not another dragged in (item 681))
          sayTip({ title: '盤子', hint: DRAIN.n >= DRAIN_CAP ? '洗好了｜瀝水籃滿了，先把乾的收回碗盤架' : hand.current ? '洗好了｜下一個在水裡，拿菜瓜布接著刷' : dirty.current > 0 ? `洗好了｜還有 ${dirty.current} 個髒盤，拖下一個到水裡` : '洗好了，都洗完了' })
          redraw()
        }
      } else if (h && o && f && h.phase === 'drag') {
        // (carried after the pointer, tipped a little, swaying: over the draining basket a little over its rim; over the counter a little over
        // its top, found by a ray down onto it where it'd be; over the basin's opening (the top's cut away there: the ray finds none), a little
        // over the water's level (item 642: at the water's height all the way, it went 8 cm into the counter's top beside the basin; the
        // basin's pointer group takes in the counter's top, so what it's over by that is no guide)
        const water = f.localToWorld(HAND_TOP.copy(inBar('SinkWaterTop', endOf(1)))).y + CARRY_UP
        let top = water
        if (plateOver.current === 'basket' && WASH_GUIDE.basket) top = Math.max(water, HAND_BOX.setFromObject(WASH_GUIDE.basket).max.y + CARRY_CLEAR)
        else {
          const counter = markOf('SinkTop'), at0 = counter && pointerAtY(h.px, h.py, water)
          if (counter && at0) {
            CARRY_RAY.set(CARRY_FROM.set(at0.x, at0.y + 1, at0.z), CARRY_DOWN)
            const hit = CARRY_RAY.intersectObject(counter, true)[0]
            if (hit) top = Math.max(water, hit.point.y + CARRY_CLEAR)
          }
        }
        const at = pointerAtY(h.px, h.py, top)
        if (at) HAND_TO.copy(f.worldToLocal(HAND_W.copy(at)))
        else HAND_TO.copy(o.position)
        o.position.lerp(HAND_TO, Math.min(1, step * 18))
        // (item 1331, the owner's 「我開水龍頭時，盤子不須直接過去」「可用拖曳的方式，盡可能靈活些」: held under the running tap, anywhere its
        // stream falls on it, it's rinsed as it's held there (as fast as lying under it), tipped a little more to the stream, the stream
        // stopped on its face, a splash as it comes under it; moved out from under it, it isn't. Let go, it lies where it was let go)
        const spout = inBar('SinkSpoutTip', endOf(1))
        const rinsing = (SINK.tap || SINK.washing) && plateOver.current === 'basin' && Math.hypot(o.position.x - spout.x, o.position.z - spout.z) < SINK_PLATE_R.v
        h.at = rinsing ? 'tap' : null
        if (rinsing) {
          h.dirt = handClean(h.dirt, step, 'tap', { sponge: false, soap: false, scrub: 0 })
          for (const sm of smearsOf(handIn.current)) { (sm.material as THREE.MeshBasicMaterial).opacity = smearOpacity(h.dirt); sm.visible = h.dirt > CLEAN_AT }
          if (h.dirt <= CLEAN_AT && !h.shone) { h.shone = true; plateClink(o.getWorldPosition(SOUND_AT)); h.said = 0 }
        }
        if (rinsing !== h.wet) { h.wet = rinsing; if (rinsing) washSplash(o.getWorldPosition(SOUND_AT)) }
        o.rotation.set(rinsing ? 0.32 : 0.15, 0, 0.06 * Math.sin(now / 260))
        o.visible = true
        if (!bossWash.current) HAND_WASH.stream = rinsing ? f.localToWorld(HAND_STREAM.copy(o.position)) : null
        if (now - h.said > 200) {
          h.said = now
          setTip({ title: '盤子', hint: handSays(h.at, h.dirt, { sponge: SINK.sponge, soap: false, basketFull: DRAIN.n >= DRAIN_CAP, held: true }) })
        }
      } else if (h && o && f) {
        const floor = inBar('SinkBasinFloor', endOf(1)), wtop = inBar('SinkWaterTop', endOf(1)), spout = inBar('SinkSpoutTip', endOf(1))
        const running = SINK.tap || SINK.washing
        const water = SINK.water > 0.12
        // (where it lies (item 680: let go anywhere in the basin it went over to the one place, on the last one); under the running tap only if
        // the stream comes down on it)
        const lx = h.lay ? h.lay.x : floor.x, lz = h.lay ? h.lay.z : floor.z
        h.at = running && Math.hypot(lx - spout.x, lz - spout.z) < SINK_PLATE_R.v ? 'tap' : water ? 'water' : null
        // (rubbed as the sponge in the player's hand is moved over it (item 606): held over the plate itself, within its rim; dry or wet
        // (item 638: in a dry basin it did nothing))
        // (item 681: the sponge on it anywhere over its face, the sponge's own half reaching past the rim (at the rim's edge, a hair off, it
        // wasn't rubbing: rubbed to and fro over it, a third of the moves went by it))
        h.rub = SINK.sponge && h.dirt > CLEAN_AT && spongeOnPlate(o, 1.5)
        // (where it lies, where it was let go: in the water at its top; with no water, just over the basin's floor. Item 1331, the owner's
        // 「我開水龍頭時，盤子不須直接過去」: one lying within its rim of the spout went up to it the moment the water was turned on, halfway
        // from the basin's floor, tipped to the stream; it stays where it lies now, the stream on it there if it falls on it, and it's held
        // under the tap by the player, carried (the drag, above))
        if (water) HAND_TO.set(lx, floor.y + (wtop.y - floor.y) * Math.min(1, Math.max(0, SINK.water)) - 0.004, lz)
        else HAND_TO.set(lx, floor.y + 0.05, lz)
        // (on those under it where it lies, if any (item 638); on the servers' stack, if it's over it (item 685))
        let below = 0
        for (const u of under.current) if (Math.hypot((u.lay ? u.lay.x : floor.x) - lx, (u.lay ? u.lay.z : floor.z) - lz) < SINK_PLATE_R.v) below++
        const base = basinBase(floor, lx, lz, h.kind), onStack = base > floor.y + 0.012
        if (below || onStack) HAND_TO.y = Math.max(HAND_TO.y, base + below * PILE_STEP + 0.006)
        // (clean: lifted a little in the water, bobbing, to be taken out (item 606))
        if (h.dirt <= CLEAN_AT) HAND_TO.y += 0.02 + 0.004 * Math.sin(now / 320)
        o.position.lerp(HAND_TO, Math.min(1, step * 12))
        o.rotation.set(0, 0, h.rub ? 0.1 * Math.sin(now / 110) * h.scrub : 0)
        o.visible = true
        // (coming clean: the water's own, and the rubbing while the press is held on it; the washing-up liquid on the sponge, or in the water it's
        // in, used once as a plate comes clean with it)
        const soap = SINK.soap > 0 && (SINK.sponge || h.at === 'water')
        const was = h.dirt
        h.dirt = handClean(h.dirt, step, h.at, { sponge: SINK.sponge, soap, scrub: h.rub ? h.scrub : 0 })
        if (soap && h.rub) h.soaped = true
        if (was > CLEAN_AT && h.dirt <= CLEAN_AT && h.soaped) SINK.soap = scrubbed(SINK.soap)
        h.scrub *= Math.max(0, 1 - step * 2.5)
        for (const sm of smearsOf(handIn.current)) { (sm.material as THREE.MeshBasicMaterial).opacity = smearOpacity(h.dirt); sm.visible = h.dirt > CLEAN_AT }
        // (item 681, the owner's 「如用洗碗精要冒泡」: the liquid on the sponge froths as it's rubbed, wet or dry (less with no water: it was none))
        const suds = h.rub && soap && h.dirt > CLEAN_AT
        const foamK = h.at ? 1 : 0.6
        handFoam.current?.children.forEach((c, i) => { const k = suds ? FOAM_AT[i][2] * (0.65 + 0.35 * h.scrub) * foamK : 0; c.scale.set(k, k * 0.6, k); c.visible = k > 0.03 })
        // (the tap's stream stopped on it, unless the owner's at the sink with his own)
        if (!bossWash.current) HAND_WASH.stream = h.at === 'tap' ? f.localToWorld(HAND_STREAM.copy(o.position)) : null
        // (heard: a splash as it goes into the water or under the stream, the sponge as it's rubbed)
        if (!!h.at !== h.wet) { h.wet = !!h.at; if (h.wet) washSplash(o.getWorldPosition(SOUND_AT)) }
        if (h.rub && h.scrub > 0.2 && now - h.heard > 650) { h.heard = now; scrubSound(nearCam(o.getWorldPosition(SOUND_AT))) }
        // (said of, a few times a second, as it's rubbed, pointed at, or just let go into the water)
        if ((h.rub || now < h.tipTill) && now - h.said > 200) {
          h.said = now
          setTip({ title: '盤子', hint: handSays(h.at, h.dirt, { sponge: SINK.sponge, soap, basketFull: DRAIN.n >= DRAIN_CAP }) })
        }
        // (clean: it waits in the water to be dragged into the basket (item 606, the owner's 「這邊都用拖曳的」: it went in by itself), a clink
        // and a word as it comes clean)
        if (h.dirt <= CLEAN_AT && !h.shone) {
          h.shone = true
          plateClink(o.getWorldPosition(SOUND_AT))
          h.tipTill = now + 3000
          h.said = 0
        }
      }
      // (item 638: the basin's pile under the top plate, each soaking on in the water (slowly, unrubbed), stacked on the basin's floor a
      // little turned one from the next, its smears fading as it comes clean)
      if (f && under.current.length + soakObjs.current.filter((x) => x?.visible).length) {
        const floor = inBar('SinkBasinFloor', endOf(1))
        // (soaking only in standing water: the tap's stream comes down on the one on top (item 681: under the running tap those under it came
        // clean unrubbed, and came up clean))
        const at: HandAt = SINK.water > 0.12 ? 'water' : null
        for (let k = 0; k < UNDER_MAX; k++) {
          const o = soakObjs.current[k], s = under.current[k]
          if (!o) continue
          if (!s) { if (o.visible) o.visible = false; continue }
          // (where it was let go (item 680), on those under it there)
          const lx = s.lay ? s.lay.x : floor.x, lz = s.lay ? s.lay.z : floor.z
          let below = 0
          for (let j = 0; j < k; j++) { const u = under.current[j]; if (u && Math.hypot((u.lay ? u.lay.x : floor.x) - lx, (u.lay ? u.lay.z : floor.z) - lz) < SINK_PLATE_R.v) below++ }
          PILE_AT.set(lx + (s.lay ? 0 : k % 2 ? 0.012 : -0.01), basinBase(floor, lx, lz, s.kind) + below * PILE_STEP, lz + (s.lay ? 0 : k % 2 ? -0.008 : 0.01))
          o.position.lerp(PILE_AT, Math.min(1, step * 10))
          o.rotation.set(0, k * 0.7, 0)
          o.visible = true
          s.dirt = handClean(s.dirt, step, at, { sponge: false, soap: false, scrub: 0 })
          for (const sm of smearsOf(soakIns.current[k])) { (sm.material as THREE.MeshBasicMaterial).opacity = smearOpacity(s.dirt); sm.visible = s.dirt > CLEAN_AT }
        }
      }
      // (the sponge in the player's hand (item 458): after the pointer over the water, on the plate as it's rubbed with it, squashed with the
      // rubbing; further out, back on its dish to look at (still the player's); its place told to the sink, the liquid squeezed onto it there)
      const back = !bossWash.current && !SINK.sponge && now < (HAND_WASH.spongeBack ?? 0)
      const w = !bossWash.current && (SINK.sponge || back) && f ? washSponge.current ?? spongeHome() : null
      if (w && f && back) {
        // (let go of (item 606): back onto its dish in a little arc, eased; its dish's own shown again as it lands (Sink hides it till then))
        const k = 1 - Math.max(0, HAND_WASH.spongeBack - now) / (SPONGE_BACK_S * 1000), sm = k * k * (3 - 2 * k)
        w.g.position.lerpVectors(spongeFrom.current, f.localToWorld(HAND_W.copy(w.home)), sm)
        w.g.position.y += Math.sin(Math.PI * sm) * 0.06
        w.g.quaternion.copy(w.q)
        w.g.scale.set(1, 1, 1)
        w.g.visible = true
        HAND_WASH.spongeAt = null
      } else if (w && f) {
        const wt = f.localToWorld(HAND_TOP.copy(inBar('SinkWaterTop', endOf(1))))
        const rubbing = !!h && h.phase === 'soak' && h.rub
        // (held (item 606): over the counter a little over its dish's height, over the basin just over the water, on the plate as it's rubbed)
        const homeY = f.localToWorld(HAND_W.copy(w.home)).y
        const lvl = rubbing && o ? o.getWorldPosition(HAND_W).y + 0.03 : spongeOver.current === 'basin' ? wt.y + 0.04 : Math.max(wt.y + 0.04, homeY + 0.06)
        // (brought under the liquid's spout as it's pressed, to catch it (item 459), else after the pointer)
        const to = HAND_WASH.spongeTo && now < HAND_WASH.spongeTo.until ? HAND_WASH.spongeTo.at : null
        const p = to ?? (pointerNow.current.x >= 0 ? pointerAtY(pointerNow.current.x, pointerNow.current.y, lvl) : null)
        const near = !!p
        w.g.visible = near
        if (p && near) {
          w.g.position.lerp(p, Math.min(1, step * 30))
          w.g.quaternion.copy(w.q)
          const sq = rubbing ? h!.scrub : 0
          w.g.rotateY(rubbing ? 0.25 * Math.sin(now / 90) * sq : 0)
          w.g.scale.set(1 + 0.12 * sq, 1 - 0.3 * sq, 1 + 0.12 * sq)
          HAND_WASH.spongeAt = w.g.position
        } else HAND_WASH.spongeAt = null
      } else if (!bossWash.current && !HAND_WASH.spongeHeld && washSponge.current?.g.visible) {
        washSponge.current.g.visible = false
        HAND_WASH.spongeAt = null
      }
    }
    DRYER.open = waiters.current.some((x) => x.phase === 'wash' || x.phase === 'unloadTake') ? 1 : 0
    SINK.washing = waiters.current.some((x) => x.phase === 'wash' || x.phase === 'handwash' || x.phase === 'skWash' || (x.phase === 'chWash' && washUpT(x) < 0)
      || (x.phase === 'clothWash' && x.t > 0.3 && x.t < CLOTH_WASH.rub)) || wash.current !== null || RICE.washing
    // (every plate told over: the racks', the sink's, the washer's, the basket's, and the rest out (at the plating place, on their way, at the
    // seats))
    PLATE_COUNT.rack = PLATE_RACK.n
    PLATE_COUNT.low = LOW_RACK.n
    PLATE_COUNT.sink = dirty.current
    PLATE_COUNT.washer = DRYER.n
    PLATE_COUNT.basket = DRAIN.n
    PLATE_COUNT.out = Math.max(0, PLATES_ALL - PLATE_RACK.n - LOW_RACK.n - dirty.current - DRYER.n - DRAIN.n)
    if (drainPlates.current) {
      // (nor the basket's till its marks are found (as the sink's own))
      if (DRAIN.n > 0 && markOf('SinkRackSlot0') && markOf('SinkRackSlot1')) {
        const along = inBar('SinkRackSlot1', endOf(1)).sub(inBar('SinkRackSlot0', endOf(1))).normalize()
        drainPlates.current.children.forEach((c, i) => {
          c.visible = i < DRAIN.n
          if (c.visible) { c.position.copy(basketAt(i)); c.quaternion.setFromUnitVectors(UP_Y, along); showKind(c, DRAIN_KINDS[i] ?? 'round') }
        })
      } else drainPlates.current.children.forEach((c) => { c.visible = false })
    }
    // (the plating place's stack of clean plates, the plates in the dryer, and the sticks in the bin: as many drawn as there are)
    plateStack.current?.children.forEach((c, i) => { c.visible = i < PLATING.stock })
    // (nor the dryer's till its marks are found (the owner, 2026-11-15: a row of plates stood in the air over the fire bed, at the bar's end))
    if (DRYER.n > 0 && dryerPlates.current && markOf('SinkDryerRack0') && markOf('SinkDryerRack1')) {
      const along = dryerAt(1).sub(dryerAt(0)).normalize()
      dryerPlates.current.children.forEach((c, i) => {
        c.visible = i < DRYER.n
        if (c.visible) { c.position.copy(dryerAt(i)); c.quaternion.setFromUnitVectors(UP_Y, along) }
      })
    } else dryerPlates.current?.children.forEach((c) => { c.visible = false })
    // (item 1407: the cloths on their hooks in the stock room: each gone while someone has it, as used and as wet as it is)
    drawRack(minutesNow())
    // (what each of the kitchen's people has in hand, laid out above: for the hearth's guard to move with them if it puts them out of the cook
    // table (bar's CARRIED; each one's list kept and refilled, nothing made a frame))
    const heldBy = (o: THREE.Object3D) => { let a = CARRIED.get(o); if (!a) { a = []; CARRIED.set(o, a) } a.length = 0; return a }
    const po = platerObj.current
    if (po) {
      const h = heldBy(po)
      if (platerStack.current) h.push(platerStack.current)
      if (platerCoal.current) h.push(platerCoal.current)
      if (platerDipper.current) h.push(platerDipper.current)
      if (platerBowl.current) h.push(platerBowl.current)
      if (platerBall.current) h.push(platerBall.current)
    }
    waiters.current.forEach((w, wi) => {
      const o = waiterObjs.current[wi]
      if (!o) return
      const h = heldBy(o)
      const so = stackObjs.current[wi], sb = serverSkewers.current
      if (so) h.push(so)
      if (sb && sb.userData.by === wi) h.push(sb)
      if (w.carry) for (const key of w.carry) { const r = runObjs.current.get(key); if (r) h.push(r) }
      const pr = runObjs.current.get(w.run ?? -1)
      if (pr) h.push(pr)
    })
  })

  // (the customers' shoes at the door and the soy at their places, for SeatBits: worked out again only when who's in, and where, changes)
  const seatSoys = useMemo(() => seats.map((_, n) => n).filter((n) => soyMask.current & (1 << n)).map((n) => {
      const st = seats[n], c = counters[st.counter]
      // (into the dish where it stands (it may have been moved in edit mode: Roasting's BarTableware notes it), else where it's laid)
      const dish = SOY_DISH_AT.get(n), f = frame.current
      if (dish && f) return f.worldToLocal(dish.clone()).setY(top + 0.013)
      const x = st.mid.clone().sub(c.at).dot(c.along)
      return st.mid.clone().addScaledVector(c.along, sauceSide(c, BAR_GATES[st.counter], x)).addScaledVector(c.lay, PLACE.sauce[1]).setY(top + 0.013)
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }), [soyMask.current, seats, counters, top])

  // (the bowls of miso soup set at their places (bar.ts's SOUP_SEATS: Roasting ladles them out): on the other side of their plate from the soy)
  const [soupVer, setSoupVer] = useState(SOUP.served)
  useFrame(() => { if (SOUP.served !== soupVer) setSoupVer(SOUP.served) })
  /** where a place's bowl of soup is set (the plate's other side from its soy), and its rice: in front of the plate toward the soy's side,
   * on the customer's left of it or right as there's room, clear of the plate and of whatever stands on the bar (item 205) */
  // (kept for the customers' hands: soupWorld above)
  soupSpot.current = (n: number) => soupSpotOf(n)
  function soupSpotOf(n: number) {
    const st = seats[n], c = counters[st.counter]
    const x = st.mid.clone().sub(c.at).dot(c.along)
    return st.mid.clone().addScaledVector(c.along, -sauceSide(c, BAR_GATES[st.counter], x) * 1.15).addScaledVector(c.lay, PLACE.sauce[1]).setY(top + 0.002)
  }
  const riceSpotOf = (n: number) => {
    const st = seats[n], c = counters[st.counter]
    const x = st.mid.clone().sub(c.at).dot(c.along), sd = sauceSide(c, BAR_GATES[st.counter], x)
    const boxes = thingsOnBar(), soupAt = soupSpotOf(n)
    // (clear of the plate as it is (item 228): the long one lies along the counter, its length and width; a round one its round)
    const kind = guestsNow.current.find((g) => g.seat === n && (g.state === 'waiting' || g.state === 'eating'))?.plate ?? 'round'
    const dims = PLATE_DIMS[kind]
    const offPlate = (p: THREE.Vector3) => {
      const d = p.clone().sub(st.plate).setY(0)
      return kind === 'long' ? Math.abs(d.dot(c.along)) > dims.l / 2 + 0.06 || Math.abs(d.dot(c.lay)) > dims.w / 2 + 0.06 : d.length() > dims.w / 2 + 0.07
    }
    const clear = (p: THREE.Vector3) => offPlate(p) && p.distanceTo(soupAt.clone().setY(p.y)) > 0.12
      && !boxes.some((b) => b.distanceToPoint(new THREE.Vector2(p.x, p.z)) < 0.058)
    // (beside the plate toward the soy's side as there's room; with the long plate along the counter, in front of it, nearer the customer)
    for (const [a, l] of [[sd * 0.13, -0.05], [sd * 0.17, -0.03], [-sd * 0.13, -0.05], [sd * 0.22, 0.0], [0, -0.07], [sd * 0.08, -0.12], [-sd * 0.08, -0.12], [sd * 0.26, -0.04]] as const) {
      const p = st.mid.clone().addScaledVector(c.along, a).addScaledVector(c.lay, l).setY(top + 0.002)
      if (clear(p)) return p
    }
    return st.mid.clone().addScaledVector(c.along, sd * 0.13).addScaledVector(c.lay, -0.05).setY(top + 0.002)
  }
  /** where a place's dishes from the stove and the fryer are set (items 461, 469): in the front row either side of the plate, clear of the
   * long plate's ends (the first on the side away from the soy dish, in front of the drink and the soup; the next on the soy's side, in
   * front of it; a third and a fourth further out), `nth`: how many are there already. (sauceSide is the soy dish's offset, ±0.21: only its
   * sign here; taken as ±1 the two were set 0.03 and 0.06 from the middle, on the plate and on each other) */
  function dishSpotOf(n: number, nth = 0, id?: string) {
    const st = seats[n], c = counters[st.counter]
    const x = st.mid.clone().sub(c.at).dot(c.along), sd = Math.sign(sauceSide(c, BAR_GATES[st.counter], x))
    // (item 1154: each side's laid out from where the first's near edge was, each by its own plate's half length (the omurice's oval
    // longer), the same gap between; `id`: the one being set down, past those there)
    const there = KITCHEN.seats.get(n) ?? []
    const ends = [DISH_ALONG - DISH_HALF_ROUND, DISH_ALONG - DISH_HALF_ROUND]
    let out = 0
    for (let k = 0; k <= nth; k++) {
      const h = DISH_HALF[(k === nth ? id : undefined) ?? there[k] ?? ''] ?? DISH_HALF_ROUND, side = k % 2
      if (k === nth) out = (side === 0 ? -sd : sd) * (ends[side] + h)
      ends[side] += 2 * h + DISH_STEP - 2 * DISH_HALF_ROUND
    }
    return st.mid.clone().addScaledVector(c.along, out).addScaledVector(c.lay, DISH_LAY).setY(top + 0.002)
  }
  /** which way a place's dishes lie: their long side along the counter */
  const dishYawOf = (n: number) => { const a = counters[seats[n].counter].along; return Math.atan2(-a.z, a.x) }
  const [kitchenVer, setKitchenVer] = useState(KITCHEN.ver)
  useFrame(() => { if (KITCHEN.ver !== kitchenVer) setKitchenVer(KITCHEN.ver) })
  const seatDishes = useMemo(() => [...KITCHEN.seats].flatMap(([n, ids]) => (seats[n] ? ids.map((id, i) => ({ key: `dish:${n}:${i}`, id, at: dishSpotOf(n, i), yaw: dishYawOf(n) })) : [])),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [kitchenVer, seats, counters, top])
  const [bowlVer, setBowlVer] = useState(BOWLS.ver)
  useFrame(() => { if (BOWLS.ver !== bowlVer) setBowlVer(BOWLS.ver) })
  const seatBowls = useMemo(() => ({
    rice: [...RICE_SEATS].filter((n) => seats[n]).map((n) => ({ key: `rice:${n}`, at: riceSpotOf(n), yaw: 0 })),
    soup: [...SOUP_SEATS].filter((n) => seats[n] && BOWLS.setAt.has(`soup:${n}`)).map((n) => ({ key: `soup:${n}`, at: soupSpotOf(n), yaw: 0 })),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [bowlVer, soupVer, seats, counters, top])
  if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __seatBowls: seatBowls })
  const seatSoups = useMemo(() => [...SOUP_SEATS].filter((n) => seats[n] && !BOWLS.setAt.has(`soup:${n}`)).map((n) => {
    const st = seats[n], c = counters[st.counter]
    const x = st.mid.clone().sub(c.at).dot(c.along)
    return st.mid.clone().addScaledVector(c.along, -sauceSide(c, BAR_GATES[st.counter], x) * 1.15).addScaledVector(c.lay, PLACE.sauce[1]).setY(top + 0.002)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [soupVer, bowlVer, seats, counters, top])
  // (the tokkuri of sake and its cup set at their places (bar.ts's SAKE_SEATS: Roasting pours them, item 89): past the soup, further out
  // along the bar from their plate)
  const [sakeVer, setSakeVer] = useState(SAKE.served)
  useFrame(() => { if (SAKE.served !== sakeVer) setSakeVer(SAKE.served) })
  const seatSakes = useMemo(() => {
    for (const n of [...sakeSpots.current.keys()]) if (!SAKE_SEATS.has(n) && sakeJob.current?.seat !== n) sakeSpots.current.delete(n)
    return [...SAKE_SEATS].filter((n) => seats[n]).map((n) => {
      const { at, cup } = sakeSpotOf(n)
      return { at, cup }
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sakeVer, seats, counters, top])

  // (item 374) what's here from the first and never changes with what goes on: the plating place's carrier dishes and its spare stack, the
  // dryer's and the draining basket's plates, the plate washed by hand and its suds; and what the kitchen carries (coal, the dipper, the
  // skewers, a rice ball, the rice bowl, a stack of plates): hidden or shown, moved and filled frame by frame through their refs. Made once:
  // made afresh each time the bar was drawn (several times a second while the shop's open), some two hundred elements went through React
  // again each time for nothing
  const sinkKit = useMemo(() => (<>
        {/* (a carrier dish under a later dish at the plating place, its seat's plate out already: never the bare table (the owner's); not one
            of the shop's plates, it goes with the food) */}
        {given && Array.from({ length: READY_SLOTS }, (_, k) => (
          <group key={`carrier${k}`} name={`plating-carrier-${k}`} ref={(o) => { carriers.current[k] = o }} position={platingPlace(readyAlong(k))} scale={ON_TABLE * 0.8} visible={false}
            {...shownOver('盤子', '裝盤處｜下一道菜放在這裡等')}><Plate design={k + 3} /></group>
        ))}
        {/* the plating place's stack of clean plates (the kitchen brings them from the racks; one's laid for a seat as its first food comes off the fire) */}
        {given && (
          <group ref={plateStack} name="plating-stack" position={platingPlace(PLATE_STACK_ALONG).addScaledVector(plating.across, PLATE_STACK_ACROSS)}
            {...shownOver('乾淨的盤子', '裝盤處的備用盤｜菜一烤好就拿一個來裝')}>
            {Array.from({ length: PASS_STACK_SHOWN }, (_, i) => (
              <group key={i} position={[0, i * NEST_GAP * ON_TABLE, 0]} rotation-y={i * 1.1} scale={ON_TABLE} visible={false}><Plate design={i + 5} /></group>
            ))}
          </group>
        )}
        {/* the washed plates standing in the dish dryer under the sink's counter (seen through its glass door), and the used sticks in the bin
            beside it (cleared off the customers' plates with them) */}
        {given && (
          <group ref={dryerPlates} {...shownOver('洗好的盤子', '在烘碗機裡烘乾｜乾了外場搬回碗盤架')}>
            {Array.from({ length: DRYER_CAP }, (_, i) => <group key={i} scale={IN_SINK} visible={false}><Plate design={i + 1} /></group>)}
          </group>
        )}
        {/* (and those washed by hand while the washer was busy, standing in the draining basket on the sink's counter) */}
        {given && (
          <group ref={drainPlates} name="drain-plates" {...shownOver('洗好的盤子', '手洗的，立在瀝水籃裡瀝乾')}>
            {/* (drawn shallower than they are, so thirty stood in their notches show a gap between each (the owner's, 2026-11-12): the shop's
                plates are deep, and at the notches' pitch they lay nested into one another) */}
            {Array.from({ length: DRAIN_CAP }, (_, i) => <group key={i} scale={IN_DRAIN} visible={false}><PlateKinds design={i + 2} /></group>)}
          </group>
        )}
        {/* (the owner washing up by hand (item 174): the plate in his hand, the suds on it; the drops off its edge) */}
        {given && (
          <group ref={washHeld} name="wash-plate" visible={false}>
            <group ref={washPlateIn} scale={IN_SINK}>
              <PlateKinds dirty design={0} />
              <group ref={washFoam}>
                {FOAM_AT.map(([x, z], i) => <mesh key={i} geometry={FOAM_GEO} material={FOAM_MAT} position={[x, 0.016, z]} visible={false} raycast={() => {}} />)}
              </group>
            </group>
          </group>
        )}
        {/* (the plate the player's washing by hand (item 224): at the pointer, under the tap or in the water; its suds) */}
        <group ref={handObj} name="hand-plate" visible={false} userData={{ reachPast: true }}
          // (in the water: a press on it takes it up out of the water to be carried (item 606: it rubbed it, item 458); pointed at, it says how
          // it's coming on)
          onPointerDown={(e) => { if (e.nativeEvent.button !== 0 || getEdit().on) return; if (liftRef.current(e.nativeEvent.clientX, e.nativeEvent.clientY)) e.stopPropagation() }}
          onPointerOver={(e) => { const h = hand.current; if (!h || h.phase !== 'soak' || HAND_WASH.held) return; e.stopPropagation(); h.tipTill = Infinity }}
          onPointerOut={() => { const h = hand.current; if (h && h.tipTill === Infinity) h.tipTill = performance.now() + 300 }}>
          <group ref={handIn} scale={IN_SINK}>
            <PlateKinds dirty design={0} />
            <group ref={handFoam} name="hand-foam">
              {FOAM_AT.map(([x, z], i) => <mesh key={i} geometry={FOAM_GEO} material={FOAM_MAT} position={[x, 0.016, z]} visible={false} raycast={() => {}} />)}
            </group>
          </group>
        </group>
        {/* (the basin's pile under it (item 638): in the scene from the start, hidden till a plate's put under; a press on one takes that one
            up (item 1331: it took up the top one, as a press on the basin does)) */}
        {Array.from({ length: UNDER_MAX }, (_, k) => (
          <group key={k} ref={(g) => { soakObjs.current[k] = g }} name={`soak-plate-${k}`} visible={false} userData={{ reachPast: true }}
            onPointerDown={(e) => {
              if (e.nativeEvent.button !== 0 || getEdit().on) return
              const x = e.nativeEvent.clientX, y = e.nativeEvent.clientY
              if (liftUnderRef.current(k, x, y) || HAND_WASH.take?.(x, y)) e.stopPropagation()
            }}>
            <group ref={(g) => { soakIns.current[k] = g }} scale={IN_SINK}><PlateKinds dirty design={0} /></group>
          </group>
        ))}
        {given && (
          <group ref={washDrips} name="wash-drips">
            {[0, 1, 2].map((i) => <mesh key={i} geometry={DRIP_GEO} material={DRIP_MAT} visible={false} raycast={() => {}} />)}
          </group>
        )}
  </>
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ), [given])
  const carryKit = useMemo(() => (<>
        {given && (
          <group ref={platerCoal} name="plater-coal" visible={false}>
            {/* (a handful of binchotan held across both hands) */}
            {Array.from({ length: 5 }, (_, i) => (
              <mesh key={i} position={[(i - 2) * 0.018, (i % 2) * 0.012, 0]} rotation={[Math.PI / 2, 0, (i - 2) * 0.12]} geometry={COAL_STICK_GEO} material={COAL_STICK_MAT} />
            ))}
          </group>
        )}
        {given && (
          <group ref={platerDipper} name="plater-dipper" visible={false}>
            {/* (a wooden dipper: its cup out front, its handle back to the hands) */}
            <mesh position={[0, 0, 0.12]} geometry={DIPPER_CUP_GEO} material={DIPPER_MAT} />
            <mesh name="dipper-water" position={[0, 0.022, 0.12]} rotation-x={-Math.PI / 2} geometry={DIPPER_WATER_GEO} material={DIPPER_WATER_MAT} />
            <mesh position={[0, 0.02, 0.04]} rotation-x={Math.PI / 2 - 0.25} geometry={DIPPER_HANDLE_GEO} material={DIPPER_MAT} />
          </group>
        )}
        {given && [platerSkewers, serverSkewers].map((ref, k) => (
          <group key={k} ref={ref} visible={false}>
            {/* (a bundle of iron skewers held across the hands) */}
            {Array.from({ length: 7 }, (_, i) => (
              <mesh key={i} position={[(i - 3) * 0.008, (i % 2) * 0.006, 0]} rotation={[Math.PI / 2, 0, (i - 3) * 0.03]}>
                <cylinderGeometry args={[0.0022, 0.0022, 0.17, 5]} /><meshStandardMaterial color="#c9ccd1" metalness={0.85} roughness={0.35} />
              </mesh>
            ))}
          </group>
        ))}
        {given && (
          <group ref={platerBall} visible={false}>
            {/* (a rice ball in the making, and its band of nori) */}
            <mesh geometry={BALL_GEO}><meshToonMaterial color="#f6f3ea" /></mesh>
            <mesh name="ball-nori" geometry={BALL_NORI_GEO} position={[0, -0.012, 0]}><meshToonMaterial color="#1d2a1e" /></mesh>
          </group>
        )}
        {given && (
          <group ref={platerBowl} name="plater-bowl" visible={false}>
            {/* (a wooden rice-washing bowl, the rice in it) */}
            <mesh geometry={RICE_BOWL_GEO}><meshToonMaterial color="#b98b56" side={THREE.DoubleSide} /></mesh>
            <mesh name="bowl-rice" geometry={RICE_IN_GEO} position={[0, 0.045, 0]}><meshToonMaterial color="#f6f2e8" /></mesh>
          </group>
        )}
        {given && (
          <group ref={platerStack} visible={false} {...shownOver('乾淨的盤子', '從碗盤櫃補到裝盤處')}>
            {Array.from({ length: 5 }, (_, i) => <group key={i} position={[0, i * NEST_GAP * IN_SINK, 0]} rotation-y={i * 1.1} scale={IN_SINK}><Plate design={i + 7} /></group>)}
          </group>
        )}
  </>
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ), [given])
  // (item 374) each customer's hit box given the same callbacks each time the bar's drawn: made once for each of them, reading them (and the
  // language) as they are when called; made afresh each time, every customer's hit box was drawn again with the bar, several times a second
  const langNow = useRef(lang)
  langNow.current = lang
  // (item 1350: their name only, as the staff's: no 「拖曳到空位換座位」, no open hand or glow over them, nothing taken up on a press)
  const hits = useRef(new Map<number, Hit>())
  const hitOf = (id: number) => {
    let h = hits.current.get(id)
    if (h) return h
    h = { title: () => guestLabel(id, langNow.current) }
    hits.current.set(id, h)
    return h
  }
  // (and the bench's and the genkan's waiting customers' fading and standing still read through callbacks made once for each of them)
  const benchFades = useRef(new Map<number, () => number>())
  const benchFadeOf = (id: number) => {
    let f = benchFades.current.get(id)
    if (!f) benchFades.current.set(id, (f = () => sitters.current.get(id)?.fade ?? 0))
    return f
  }
  // (item 1463: and their bow at the genkan's step)
  const benchStoops = useRef(new Map<number, () => number>())
  const benchStoopOf = (id: number) => {
    let f = benchStoops.current.get(id)
    if (!f) benchStoops.current.set(id, (f = () => sitters.current.get(id)?.stoop ?? 0))
    return f
  }
  const visitorCalls = useRef(new Map<number, VisitorCalls>())
  const visitorOf = (id: number) => {
    let c = visitorCalls.current.get(id)
    // (item 1134: stood still waiting (not stepping up to the first place), up at the till, and bowing their thanks: stood, their life on them
    // (FolkFigure); their hand out for the bag, their bow)
    // (item 1409: up at the till, their hand to the bag over the counter (`takeAt`), and a nod, the head alone: bowed, it went into the marble's edge)
    if (!c) visitorCalls.current.set(id, (c = {
      fade: () => visitors.current.get(id)?.fade ?? 0,
      still: () => { const v = visitors.current.get(id); return !!v && ((v.phase === 'wait' && !v.moving) || v.phase === 'atTill' || (v.phase === 'out' && v.t < v.thankS) || (v.phase === 'in' && !!v.outside)) },
      // (item 1403: and paying at the till, their hand where the payment has it (bar's PAY_REACH), as those sat in)
      reach: () => (PAY_REACH.id === id ? PAY_REACH.k : visitors.current.get(id)?.reach ?? 0),
      reachAt: () => (PAY_REACH.id === id ? PAY_REACH.at : visitors.current.get(id)?.takeAt ?? null),
      reachHand: (at) => { if (PAY_REACH.id === id) { PAY_REACH.hand.copy(at); PAY_REACH.handAt = performance.now(); PAY_REACH.follow?.(at) } },
      bow: () => { const v = visitors.current.get(id); return v && !v.takeAt ? v.bow : 0 },
      nod: () => { const v = visitors.current.get(id); return PAY_REACH.nodId === id ? PAY_REACH.nod : v?.takeAt ? v.bow : 0 },
    }))
    return c
  }
  // (those gone let go of)
  useEffect(() => { for (const id of [...hits.current.keys()]) if (!shown.some((x) => x.id === id)) hits.current.delete(id) }, [shown])
  useEffect(() => {
    for (const id of [...benchFades.current.keys()]) if (!sitterList.some((x) => x.id === id)) benchFades.current.delete(id)
    for (const id of [...benchStoops.current.keys()]) if (!sitterList.some((x) => x.id === id)) benchStoops.current.delete(id)
  }, [sitterList])
  useEffect(() => { for (const id of [...visitorCalls.current.keys()]) if (!visitorList.some((x) => x.id === id)) visitorCalls.current.delete(id) }, [visitorList])

  // (what mounts a stage later, made once for what it's made with: it was made again with every redraw of the bar, three times a second,
  // its stage's wrappers drawn again each time (item 374))
  const shopPropsLater = useMemo(() => <Later stage={2}><ShopProps counters={counters} /></Later>, [counters])
  const fridgesLater = useMemo(() => (fridges ? <Later stage={2}><Fridges fridges={fridges} /></Later> : null), [fridges])
  // (the serving counter, the takeaway stand and the benches, made once for what they're made with (item 374): drawn in the bar's own
  // render, they and all in them were drawn again with every redraw of the bar, 3.4 times a second (Movable 13.5 a second))
  const servePiece = useMemo(() => servePlace && (
    <Movable id="servecounter" label="備餐檯" ground={0} blocks>
      <group name="look-servecounter" position={servePlace.at.toArray()} rotation-y={servePlace.yaw}><ServeCounter /><SakeStation /></group>
    </Movable>
  ), [servePlace])
  const standPiece = useMemo(() => given && (
    <Movable id="takeoutstand" label="外帶桌">
      <group position={[STAND_AT.x, 0, STAND_AT.z]} rotation-y={STAND_AT.yaw}>
        <TakeoutStandModel />
        <group ref={standTop} name="takeout-stand-top" position-y={STAND_TOP} userData={{ marker: true }} />
        {STAND_SLOTS.map(([x, z, a], k) => (
          <group key={k} ref={(o) => { standBags.current[k] = o }} position={[x, STAND_TOP, z]} rotation-y={a} visible={false}><KraftBag /></group>
        ))}
        {/* (the old rice tub on its back half, as the warming tub (the owner's, 2026-11-11)) */}
        <group position={[0, STAND_TOP, WARM_TUB_Z]}><WarmTub /></group>
      </group>
    </Movable>
  ), [given])
  const benchPieces = useMemo(() => given && takeoutWay && (
    <>
      <Movable id="bench" label="候位長凳">
        <group position={[takeoutWay.bench.x, BENCH_PLACE.y, takeoutWay.bench.z]} rotation-y={takeoutWay.benchYaw}>
          {/* (drawn at the customers' size, as the stools are, the same every way (it was squashed along and across to fit, its
              proportions off: the owner's, 2026-11-11)) */}
          <group scale={PEOPLE_SCALE}><WaitingBench /></group>
        </group>
        {/* (its places, where those waiting sit: they go with it, moved by hand) */}
        {takeoutWay.benchSpots.slice(0, BENCH_EACH).map((p, k) => (
          <group key={k} name={`bench-place-${k}`} position={p} userData={{ marker: true }} ref={(o) => { if (o) BENCH_MARKS.set(k, o); else BENCH_MARKS.delete(k) }} />
        ))}
      </Movable>
      {/* (the second bench, along the wall toward the cat stand, under the shrine: the same bench, its own three places (the owner's, 2026-11-12)) */}
      <Movable id="bench2" label="候位長凳（二）">
        <group position={[takeoutWay.bench2.x, BENCH_PLACE.y, takeoutWay.bench2.z]} rotation-y={takeoutWay.benchYaw}>
          <group scale={PEOPLE_SCALE}><WaitingBench /></group>
        </group>
        {takeoutWay.benchSpots.slice(BENCH_EACH).map((p, j) => {
          const k = BENCH_EACH + j
          return <group key={k} name={`bench-place-${k}`} position={p} userData={{ marker: true }} ref={(o) => { if (o) BENCH_MARKS.set(k, o); else BENCH_MARKS.delete(k) }} />
        })}
      </Movable>
    </>
  ), [given, takeoutWay])
  // (item 767) the servers' stacks of dried plates and their cloths, the same for so many servers whatever else is drawn again: made once
  // for so many (made afresh with every redraw before, some 2.6 a second open with a crowd, their pointer's handlers new each time and set
  // again: the stacks 0.32% of a busy frame's work in development, the most of GuestBar3DImpl's lists after the customers')
  // (item 1216: as many as there may be servers (CLEAR_HANDS'), not as many as there are as this is drawn: the list's a ref, cut to one as the
  // shop shut and they went home, and grown again the next day with nothing drawn again, the second server's cloth, papers and stack of
  // plates weren't there to show (none in their hand all the getting ready, the papers laid by nobody's hand). Those not out are hidden)
  const waiterCount = Math.max(waiters.current.length, CLEAR_HANDS.length)
  const waiterKit = useMemo(() => (
    <>
      {/* (a server's stack of dried plates, on their tray on the way from the dryer back to the racks) */}
      {Array.from({ length: waiterCount }, (_, wi) => (
        <group key={`stack${wi}`} name={`server-stack-${wi}`} ref={(o) => { stackObjs.current[wi] = o }} visible={false} {...shownOver('洗好的盤子', '外場搬回碗盤架')}>
          {Array.from({ length: 5 }, (_, i) => <group key={i} position={[0, i * NEST_GAP * IN_SINK, 0]} rotation-y={i * 1.1} scale={IN_SINK} name={`stack-plate-${i}`}><Plate design={i + 3} /></group>)}
        </group>
      ))}
      {/* (item 1216: a paper in a floor server's hand as they take the bar's papers up or lay new ones, its four quarters to fold it by, one of
          each for each server; the stack of them on their left hand. Shown only then; the bar's papers' own program) */}
      {SHIKI_QUARTERS.map((g, q) => (
        <instancedMesh key={`held-paper-${q}`} name={`held-paper-${q}`} args={[g, SHIKI_MAT, waiterCount]} receiveShadow frustumCulled={false} visible={false}
          raycast={() => {}} ref={(m) => { paperQuarters.current[q] = m; if (m) hideAll(m) }} />
      ))}
      <instancedMesh name="held-paper-stacks" args={[SHIKI_STACK_GEO, SHIKI_MAT, waiterCount]} receiveShadow frustumCulled={false} visible={false}
        raycast={() => {}} ref={(m) => { paperStacks.current = m; if (m) hideAll(m) }} />
    </>
  ), [waiterCount])
  return (
    <group ref={frame} name="bar-frame" scale={scale} position={offset}>
      {/* (the walking paths' map, in edit mode when asked for (item 168)) */}
      <PathMap />
      {/* (what a press of the soap or a squeeze of the washing-up liquid gives out, seen (item 289): one small pool of them for the shop) */}
      <Drips />
      {/* (the keep-clear patches (item 168): put down by the serving counter, moved and sized by hand) */}
      <PathZones home={zoneHome} />
      <PathVias home={viaHome} />
      {/* (the serving counter, in the corridor between the cook table and the freezer (item 167)) */}
      {servePiece}
      {/* (one customer made with the page, never shown: their program linked while it loads) */}
      {people && <Suspense fallback={null}><FolkWarm /></Suspense>}
      {drawCounter && <group position={at}><Counter length={length} /></group>}
      {counters.map((c, i) => {
        // the first counter's floor runs on past its end to the door, and back to meet the others' aisles; each other
        // one's runs up to the first one's
        const c0 = counters[0]
        // (the walls' corner reckoned on unit directions, as the walls stand (on their yaw): the counters' along and lay are a shade over
        // unit length, and reckoned with them the two walls missed each other by a centimetre and more, a step across their tops at the
        // corner and a slot down its inside)
        const unit = (v: THREE.Vector3) => v.clone().normalize()
        if (i === 0) {
          const back = Math.min(-c.length / 2 - 0.35, ...counters.slice(1).map((o) =>
            o.at.clone().addScaledVector(o.lay, farOf(o)).sub(c.at).dot(c.along)))
          const wallBack = Math.min(-c.length / 2 - 0.35, ...counters.slice(1).map((o) =>
            o.at.clone().addScaledVector(unit(o.lay), farOf(o)).sub(c.at).dot(unit(c.along))))
          return (
            <group key={i}>
              <DiningFloor c={c} from={back} to={c.length / 2 + 1.45} bare={!!given} wall={!given} />
              {/* (and past the bar's end, a strip more behind the till for the cashier to stand on; a shop laid out
                  in full has one floor under all of it instead) */}
              {given && <RoomFloor counters={counters} drop={KITCHEN_DROP / scale} />}
              {given && shopPropsLater}
              {given && <DiningWall c={c} from={back} to={c.length / 2 + 1.45} far={FLOOR_FAR} lampId="barlamp" lampName="長吧台" top={top} altar={omiki ?? true} corner={wallBack}
                staffDoor={STAFF_DOOR_AT} genkanDrop={GENKAN.depth + GENKAN_SUNK} />}
            </group>
          )
        }
        const meet = c0.at.clone().addScaledVector(c0.lay, FLOOR_NEAR).sub(c.at).dot(c.along)
        // (where its wall's line reaches the first counter's wall)
        const corner = (FLOOR_FAR - c.at.clone().sub(c0.at).dot(unit(c0.lay))) / unit(c.along).dot(unit(c0.lay))
        return (
          <group key={i}>
            <DiningFloor c={c} from={-c.length / 2 - 0.35} to={meet} far={farOf(c)} bare={!!given} wall={!given} />
            {/* (its wall runs on into the corner, to meet the first counter's: the toilet's door in that stretch) */}
            {given && <DiningWall c={c} from={-c.length / 2 - 0.35} to={corner} far={farOf(c)} lampId="sidelamp" lampName="側吧台" top={top} door={wcs?.door ?? (meet + corner) / 2}
              clear={fridgeClear} hang={koiHang(fridgeClear ?? [], -c.length / 2 - 0.35, wcs?.door ?? (meet + corner) / 2, corner)} store={storeWall} />}
          </group>
        )
      })}
      {/* the way in, just past the end of the bar where the customers come and go */}
      <Entrance at={doorOf(counters)} mark={mark} />
      {/* the till, just inside the door on the bar's side of the way in (the shops that lay out their own counters) */}
      {given && (
        <Register lang={lang} top={top + TILL.rise} yaw={Math.atan2(-counters[0].along.z, counters[0].along.x)}
          at={counters[0].at.clone().addScaledVector(counters[0].along, counters[0].length / 2 + TILL.along).addScaledVector(counters[0].lay, TILL.lay)} />
      )}
      {/* (each stool its own Movable, so each can be moved, turned and made larger or smaller by hand when the shop's shut: only the stool's look; where its guest
          sits and the way to it stay as they are, so no one is put out of a seat) */}
      <Stools seats={seats} />
      {/* their shoes, left in pairs on the genkan's stone by the step, a pair for each of them inside (all of them one draw: SeatBits) */}
      {given && <SeatBits shoes={NO_SHOES} soys={seatSoys} soups={seatSoups} />}
      {/* (the rice and soup bowls at the places, eaten down; and the bowls, the paddle and the ladle of the one filling and serving them (items 205, 206)) */}
      {given && <SeatBowls rice={seatBowls.rice} soup={seatBowls.soup} />}
      {/* (the bowls at the counter and out on the trays (item 207): the same lists every frame, refilled) */}
      {given && <SeatBowls rice={movingBowls.current.rice} soup={movingBowls.current.soup} renge={movingBowls.current.renge} />}
      {given && <primitive object={side.soakPot} />}
      {/* (the dishes from the stove and the fryer, at the places and on their way (items 461, 469)) */}
      {given && <Suspense fallback={null}><KitchenDishes seat={seatDishes} moving={movingDishes} /></Suspense>}
      {given && <><primitive object={side.chawan} /><primitive object={side.wan} /><primitive object={side.shamoji} /><primitive object={side.otama} /><primitive object={side.stream} /></>}
      {given && seatSakes.map((k, i) => (
        <group key={i} position={k.at}><Tokkuri /><group position={k.cup}><SakeCup level={0.8} /></group></group>
      ))}
      {/* (a customer's tokkuri and its cup on their way: poured into at the sake station, waiting at the pass, on a server's tray (item 177)) */}
      {given && <group ref={sakeJugObj} name="sake-going-jug" visible={false}><Tokkuri /></group>}
      {given && <group ref={sakeCupObj} name="sake-going-cup" visible={false}><SakeCup level={0} /></group>}
      {/* (the fridges' own light, always on: it lights the drinks whatever the room's light, and the floor before them with the lamps out
          (item 1128, dining/fridge's FridgeGlow); one for the pair, and here from the first, not with the fridges as they come in later: a
          light added to the scene has every material in it made again, a stall) */}
      {fridgeGlowAt && QUALITY.tier === 'high' && <FridgeGlow at={fridgeGlowAt} />}
      {fridges && fridgesLater}
      {/* what each has fetched from the fridge, stood beside their plate, toward the cook (a sake's cup a little nearer them): drunk down sip by
          sip, off the bar in their hand while it's up at their mouth */}
      {given && shown.filter((s) => s.drink && s.phase !== 'leave' && !(s.phase.startsWith('wc') && s.wc?.who === 'drink')).map((s) => (
        <SeatDrink key={`drink${s.id}`} s={s} id={s.drink as DrinkId} at={drinkSpot(s.seat, false)} cupAt={cupped(s.drink!) ? drinkSpot(s.seat, true) : null}
          clock={clock} level={1 - (s.drunk ?? 0)} />
      ))}
      {/* (each seated customer's soy in the little dish at their place, a dab of grated daikon in it: drawn with the shoes, SeatBits) */}
      {/* the dirty plates waiting in the sink, and the plates out: on their way to a seat, at it, cleared away, washed and going back */}
      {Array.from({ length: Math.min(dirty.current, SINK_SHOWN) }, (_, i) => (
        <group key={`d${i}`} name={`sink-dirty-${i}`} ref={(o) => { sinkPlates.current[i] = o }} position={dirtyAt(i)} rotation-y={i * 0.9} scale={IN_SINK}
          // (the dirty plates taken up to wash one (the owner, 2026-11-15: "I can't wash up by hand": the stack did nothing))
          // (and the thing to click next for washing up by hand lit up while they're pointed at (item 215))
          onPointerOver={(e) => { if (getEdit().on || HAND_WASH.held) return; e.stopPropagation(); tipOver('髒盤子', basinHint()).onPointerOver(e); guideOn() }}
          onPointerOut={(e) => { if (getEdit().on || HAND_WASH.held) return; tipOver('髒盤子', '').onPointerOut(e); guideOff() }}
          // (a press takes the top one up in the player's own hand, to be washed under the tap or in the water (item 224))
          onPointerDown={takeUp}><PlateKinds dirty design={i} /></group>
      ))}
      {sinkKit}
      {/* (the kitchen's plater, off their place on the way to the racks and back with plates for the plating place; at their place, Roasting draws them;
          the plates in their hands) */}
      {given && !ownerServes && (
        <group ref={(o) => {
          const was = platerObj.current
          if (was && was !== o) { KITCHEN_FOLK.delete(was); FIGURES.delete(was) }
          platerObj.current = o
          // (out from his place and back to it: the third cook's is his bay, the second cook's his board; none, the owner)
          if (o) { KITCHEN_FOLK.add(o); FIGURES.set(o, !plater ? 'owner' : plater.role === 'sous' ? 'sous' : 'other') }
        }} name="plater-walker" scale={STAFF_SCALE} visible={false}>
          <BlobShadow r={0.17} />
          {plater ? <StaffFigure id={plater.id} role={plater.role} look={plater.look} /> : <OwnerWalker />}
        </group>
      )}
      {carryKit}
      {waiterKit}
      {/* (item 1186: the crumpled papers (guestbar/paperBall): the sheets' own print, put away till one's made) */}
      <instancedMesh args={[PAPER_BALL_GEO, SHIKI_MAT, BALL_TURN.length]} frustumCulled={false} name="paper-balls"
        ref={(o) => {
          balls.current = o
          if (o && !o.userData.cleared) { for (let s = 0; s < BALL_TURN.length; s++) o.setMatrixAt(s, BALL_NONE); o.instanceMatrix.needsUpdate = true; o.userData.cleared = true }
        }} />
      {runs.current.map((r) => (
        // (pointed at, it says whose it is and where it is in its round (item 279): read as the pointer comes onto it, the run as it is then)
        <group key={r.key} name={`plate-run-${r.key}`}
          {...shownOver(PLATE_NAME[r.kind ?? 'round'], () => plateSays({ phase: r.phase, seat: r.seat, bones: r.bones, sticks: r.sticks, tissue: !!r.tissue, drink: !!r.glass }))}
          ref={(o) => {
          if (!o) { const was = runObjs.current.get(r.key); if (was) PLATE_FACES.delete(was); return void runObjs.current.delete(r.key) }
          runObjs.current.set(r.key, o)
          // (a plate a piece can be rested on, its face found by a ray (Roasting, item 258))
          PLATE_FACES.add(o)
          if (!o.userData.placed) {
            o.userData.placed = true
            o.position.copy(r.from)
          }
        }}>
          {!r.bare && <Plate kind={r.kind ?? 'round'} dirty={r.phase === 'clear' || r.phase === 'dirty' || r.phase === 'taken'} dirt={r.dirt ?? 1} design={designOf(r.key)} sticks={r.sticks ?? 1} bones={r.bones ?? 0} glass={r.glass && (r.phase === 'taken' ? GLASS_ON : r.glass)} drink={r.drink} level={r.level}
            garnish={r.phase === 'home' ? undefined : r.phase === 'clear' || r.phase === 'dirty' || r.phase === 'taken' ? 'left' : 'full'}
            tissue={r.tissue && (r.phase === 'taken' ? TISSUE_ON : r.tissue)} />}
        </group>
      ))}
      <Later stage={3}>
      {given && fridges && stocker && <Stocker key={stocker.id} counters={counters} fridges={fridges} who={stocker} />}
      {/* (item 1181: the cockroaches and rats a messy shop draws) */}
      {given && <Pests counters={counters} />}
      {/* (item 696: his companion down with him while the shop's shut by day, sat at the bar by his fire with her tea) */}
      {given && <CompanionAtBar seats={seats} open={open} top={top} />}
      {/* (what the staff and the owner say as the day ends and begins, over their heads) */}
      {given && <StaffWords />}
      {/* (the worn out among the staff, while the shop's open: a debuff beside each (the owner's)) */}
      {given && open && <TiredBadges />}
      {/* (what's just been paid, rising green over the one who paid it, and gone) */}
      {payFloats.map((f) => <PayFloat key={f.key} text={f.text} follow={() => groups.current.get(f.id) ?? visitorObjs.current.get(f.id)} done={() => setPayFloats((all) => all.filter((x) => x.key !== f.key))} />)}
      {/* (the owner gone to wash the stack left on the sink's counter (item 103), or the player's washing up (item 166): only while he's at it;
          there with nobody hired too, as he's at the fire while the shop's shut and it's him who goes then) */}
      {(
        <group ref={(o) => {
          const was = bossObj.current
          if (was && was !== o) { KITCHEN_FOLK.delete(was); FIGURES.delete(was) }
          bossObj.current = o
          if (o) { KITCHEN_FOLK.add(o); FIGURES.set(o, 'owner') }
        }} name="owner-floor" scale={STAFF_SCALE} visible={false} userData={{ broom: false }}>
          <BlobShadow r={0.2} />
          <OwnerWalker />
        </group>
      )}
      {ownerServes && (
        <group ref={(o) => {
          const was = waiterObjs.current[0]
          if (was && was !== o) { KITCHEN_FOLK.delete(was); FIGURES.delete(was) }
          waiterObjs.current[0] = o
          if (o) { KITCHEN_FOLK.add(o); FIGURES.set(o, 'owner') }
        }} name="owner-floor" position={ownerAt()} rotation-y={OWNER_YAW} scale={STAFF_SCALE} visible={false}>
          <BlobShadow r={0.2} />
          <OwnerWalker />
        </group>
      )}
      {/* (item 1407: whose it is put on its userData as it's made, not given as a prop: a new one at each redraw, what the frame had them at was gone till the
          frame after (their cloth, their tray's height: a frame without, as they set off on a job just then)) */}
      {!ownerServes && servers.slice(0, homes.length).map((w, i) => w && (
        <group key={w.id} ref={(o) => {
          const was = waiterObjs.current[i]
          if (was && was !== o) { KITCHEN_FOLK.delete(was); FIGURES.delete(was) }
          waiterObjs.current[i] = o
          if (o) { KITCHEN_FOLK.add(o); FIGURES.set(o, 'other'); o.userData.staffId = w.id }
        }} position={homes[i].at} rotation-y={homes[i].yaw} scale={STAFF_SCALE}>
          <BlobShadow r={0.17} />
          <StaffFigure id={w.id} role="server" look={w.look} />
        </group>
      ))}
      {/* (item 845) the second cook out carrying for the floor (his own figure at the board, Roasting's, hidden meanwhile) */}
      {H >= 0 && aide && (
        <group key={`helper-${aide.id}`} ref={(o) => {
          const was = waiterObjs.current[H]
          if (was && was !== o) { KITCHEN_FOLK.delete(was); FIGURES.delete(was) }
          waiterObjs.current[H] = o
          if (o) { KITCHEN_FOLK.add(o); FIGURES.set(o, 'other'); o.userData.staffId = aide.id }
        }} scale={STAFF_SCALE} visible={false}>
          <BlobShadow r={0.17} />
          <StaffFigure id={aide.id} role="chef" look={aide.look} tray />
        </group>
      )}
      {/* (item 767: each one a component of its own (Customer), given what it shows, drawn again only as that changes) */}
      {people && shown.map((s) => {
        const g = guests.find((x) => x.id === s.id)
        const walking = s.phase !== 'sit'
        return (
          <Customer key={s.id} s={s} from={s.from ?? doorLead.start ?? wayIn} phase={s.wcSit ? 'wcSit' : s.phase === 'sit' && s.wipeAt ? 'wipe' : s.phase} drink={s.drink}
            eating={s.phase === 'sit' && FED.has(s.id)} talk={talkSide(s)} mood={g ? moodOf(g) : null} drunk={s.drunk}
            labelY={((walking ? 0 : FOLK_SEAT) + FOLK_HEIGHT * FOLK_FIT * folkSpec(s.id).size) * PEOPLE_SCALE + 0.08}
            dots={!!g && !walking && g.state === 'waiting' && g.rating === null} rating={g?.rating ?? null} angry={g?.state === 'angry'}
            partner={g?.partner !== undefined && !g?.family} name={guestLabel(s.id, lang)} lang={lang}
            clock={clock} plateOf={plateWorld} drinkOf={drinkWorld} soupOf={soupWorld} onEl={labelEl} hit={hitOf(s.id)} groups={groups} />
        )
      })}
      {/* the takeaway stand behind the cashier's chair (bar.ts's TAKEOUT_STAND): its bags on its top, set there by the servers */}
      {standPiece}
      {/* the waiting bench in the genkan, and those sat on it waiting for a stool */}
      {benchPieces}
      {/* (gone from the bench's list, faded out: drawn so until React takes them away, never back at full (it was ?? 1: a blink of them whole in the
          doorway as they went, the last frame)) */}
      {people && sitterList.map((v) => <BenchSitter key={`bench${v.id}`} id={v.id} sat={v.sat} clock={clock} fade={benchFadeOf(v.id)} stoop={benchStoopOf(v.id)} objs={sitterObjs} />)}
      {/* (the shoes of those waiting on the bench, left on the genkan's stone at the step, toes out (item 203)) */}
      {people && given && <BenchShoes sitters={sitters} />}
      {/* takeaway customers and riders waiting in the genkan, and the boxes the servers carry out to them */}
      {people && visitorList.map((v) => <TakeoutVisitor key={`takeout${v.id}`} id={v.id} rider={v.rider} has={v.has} clock={clock} calls={visitorOf(v.id)} objs={visitorObjs} />)}
      {/* (and one past the servers' for the second cook, out with a takeaway (item 1004): his place in the list is the one after theirs) */}
      {people && [...homes, null].map((_, i) => (
        <group key={`box${i}`} ref={(o) => { waiterBoxes.current[i] = o }} visible={false}><KraftBag /></group>
      ))}
      {/* the bag being handed over by the cashier, from the stand over the till */}
      {people && <group ref={handBag} name="takeout-hand-bag" visible={false}><KraftBag /></group>}
      </Later>
    </group>
  )
}
/**
 * (item 767) A customer at the bar (or on their way there, or out), the bench's and the genkan's waiting ones: each a component of its own,
 * drawn again only as what it shows changes. GuestBar3DImpl is drawn again some 2.6 times a second open with a crowd (its own `redraw` the
 * most, for the plates), and every one of them was made afresh each time, their group, shadow, figure, pointer's box and label, each group's
 * ref let go and taken again: the customers' list 0.48% of a busy frame's work in development, the bench's 0.27%, the most of its lists
 * (tests/e2e/_crowdprof767.mjs CALLEES, outside git); a takeaway's bag in hand a new element each time, their figure drawn again with it. What
 * they show is read off them as GuestBar3DImpl draws, as before (their `Shown` changed in place and `redraw` called), and given as props;
 * one whose props are as they were is left as it is. Their figures' own components were already memoized: what's left out is the making
 * and the going through
 */
type Hit = { title: () => string }
type Held = { current: Map<number, THREE.Group> }
const Customer = memo(function Customer({ s, from, phase, drink, eating, talk, mood, drunk, labelY, dots, rating, angry, partner, name, lang, clock, plateOf,
  drinkOf, soupOf, onEl, hit, groups }: { s: Shown; from: THREE.Vector3; phase: string; drink?: string; eating: boolean; talk: number; mood: ReturnType<typeof moodOf>
  drunk?: number; labelY: number; dots: boolean; rating: number | null; angry: boolean; partner: boolean; name: string; lang: Parameters<typeof guestLabel>[1]
  clock: { current: number }; plateOf: (seat: number) => THREE.Vector3 | null; drinkOf: (seat: number, cup: boolean) => THREE.Vector3 | null
  soupOf: (seat: number) => THREE.Vector3 | null; onEl: (id: number, el: HTMLElement | null) => void; hit: Hit; groups: Held }) {
  const id = s.id
  const ref = useCallback((o: THREE.Group | null) => { if (o) { groups.current.set(id, o); FIGURES.set(o, 'other') } else groups.current.delete(id) }, [groups, id])
  const userData = useMemo(() => ({ guest: id }), [id])
  return (
    <group position={from} userData={userData} ref={ref}>
      {/* (a soft shadow under them, sat or walking) */}
      <BlobShadow r={0.17 * PEOPLE_SCALE} />
      <group scale={PEOPLE_SCALE}>
        <PersonClock s={s} phase={phase} drink={drink} eating={eating} clock={clock} talk={talk} mood={mood} plateOf={plateOf} drinkOf={drinkOf} soupOf={soupOf} drunk={drunk} />
        {/* (named as the pointer's over them) */}
        <FigureHit {...hit} />
      </group>
      {/* (their label just over their head, sat up on the seat or standing) */}
      <GuestLabel id={id} y={labelY} dots={dots} rating={rating} angry={angry} partner={partner} name={name} onEl={onEl} lang={lang} />
    </group>
  )
})
/** (item 767) one waiting on the bench in the genkan for a stool */
const BenchSitter = memo(function BenchSitter({ id, sat, clock, fade, stoop, objs }: { id: number; sat: boolean; clock: { current: number }; fade: () => number
  stoop: () => number; objs: Held }) {
  const ref = useCallback((o: THREE.Group | null) => { if (o) { if (!placedOnce.has(o)) o.visible = false; objs.current.set(id, o); FIGURES.set(o, 'other') } else objs.current.delete(id) }, [objs, id])
  return (
    <group name={`bench-sitter-${id}`} ref={ref}>
      <BlobShadow r={0.17 * PEOPLE_SCALE} />
      <group scale={PEOPLE_SCALE}>
        <Suspense fallback={null}>
          <FolkFigure id={id} eating={false} walking={!sat} clock={clock} fade={fade} fit={FOLK_FIT} seat={BENCH_SEAT} stoop={stoop} />
        </Suspense>
      </group>
    </group>
  )
})
/** (item 767) a takeaway customer or a rider waiting in the genkan, the bag in hand once it's been given */
/** (item 1134) what a takeaway's figure reads frame by frame: how far they've faded in or out, whether they're stood still, their hand out for
 * the bag and their bow of thanks */
type VisitorCalls = { fade: () => number; still: () => boolean; reach: () => number; reachAt: () => THREE.Vector3 | null; reachHand: (at: THREE.Vector3) => void; bow: () => number; nod: () => number }
const TakeoutVisitor = memo(function TakeoutVisitor({ id, rider, has, clock, calls, objs }: { id: number; rider: boolean; has: boolean; clock: { current: number }
  calls: VisitorCalls; objs: Held }) {
  const ref = useCallback((o: THREE.Group | null) => { if (o) { objs.current.set(id, o); FIGURES.set(o, 'other') } else objs.current.delete(id) }, [objs, id])
  // (item 1134: the bag the cashier handed them in their hand, the same size in the world as it was in hers (their hand's group is the
  // figure's, STAFF_SCALE times their size, and its own 1.1); a rider's helmet and box worn on their head and back (they turn and breathe
  // with them), and their phone what they turn to most as they wait (the delivery app))
  const size = folkSpec(id).size
  const bag = useMemo(() => <HeldKraftBag scale={1 / (STAFF_SCALE * size * 1.1)} />, [size])
  const bagAt = useMemo(() => new THREE.Vector3(...carriedAt(folkSize(id))), [id])
  const hat = useMemo(() => (rider ? <RiderHelmet fade={calls.fade} /> : undefined), [rider, calls])
  const pack = useMemo(() => (rider ? <RiderPack id={id} fade={calls.fade} /> : undefined), [rider, calls, id])
  return (
    <group ref={ref}>
      <BlobShadow r={0.17 * PEOPLE_SCALE} />
      <group scale={PEOPLE_SCALE}>
        <Suspense fallback={null}>
          <FolkFigure id={id} eating={false} walking still={calls.still} clock={clock} fade={calls.fade} fit={FOLK_FIT} held={has ? bag : undefined} heldAt={bagAt}
            reach={calls.reach} reachAt={calls.reachAt} reachHand={calls.reachHand} bow={calls.bow} nod={calls.nod} phoneOften={rider} hat={hat} pack={pack} />
        </Suspense>
      </group>
    </group>
  )
})
/** (item 374) the bar drawn again only when what it's given has changed: the page draws it a few times a second while the shop's open (its
 * clock, its log), each time with its crew made afresh (the same people in new objects) and its place a new vector; drawn again with them,
 * all of the bar (some five hundred elements) went through React again for nothing. Its crew compared by who they are, a place by where */
type BarProps = Parameters<typeof GuestBar3DImpl>[0]
type BarWorker = { id: string; role?: string; look: unknown; off?: boolean } | null | undefined
const sameWorker = (a: BarWorker, b: BarWorker) => a === b || (!!a && !!b && a.id === b.id && a.role === b.role && a.look === b.look && !!a.off === !!b.off)
function sameBar(a: BarProps, b: BarProps) {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]) as Set<keyof BarProps>
  for (const k of keys) {
    const x = a[k] as unknown, y = b[k] as unknown
    if (Object.is(x, y)) continue
    if (k === 'servers') {
      const p = (x ?? []) as BarWorker[], q = (y ?? []) as BarWorker[]
      if (p.length === q.length && p.every((w, i) => sameWorker(w, q[i]))) continue
      return false
    }
    if (k === 'plater' || k === 'stocker' || k === 'helper') { if (sameWorker(x as BarWorker, y as BarWorker)) continue; return false }
    if (x instanceof THREE.Vector3 && y instanceof THREE.Vector3 && x.equals(y)) continue
    // (no one in yet, either time: a new empty list)
    if (Array.isArray(x) && Array.isArray(y) && !x.length && !y.length) continue
    return false
  }
  return true
}
export const GuestBar3D = memo(GuestBar3DImpl, sameBar)
/** (item 845) the second cook's facing at his board, from the world's into the servers' frame; his place there */
const HELPER_DIR = new THREE.Vector3(), HELPER_INV = new THREE.Matrix4(), HELPER_V = new THREE.Vector3()
/** (item 1134) the handed bag's: where and how it'll hang in a hand (the bar's frame), and the frame's own scale and turn; how long the cashier's
 * copy waits in a hand for theirs to be drawn (seconds of the game's) */
const HB_AT = new THREE.Vector3(), HB_Q = new THREE.Quaternion(), HP_S = new THREE.Vector3(), HP_Q = new THREE.Quaternion()
const HAND_OFF_S = 0.3
/** (item 1409) the bag on its way over the counter, this frame (game/guests/bagGive); and the order the stand's places are taken in, the one furthest from the
 * chair's back first */
const BAG_POSE = newBagPose(), STAND_FILL = [2, 1, 0]
/** (item 1409) a customer's own measure in the bar's units; their hand on its way to their side with their bag, this frame */
const folkSize = (id: number) => FOLK_FIT * folkSpec(id).size * PEOPLE_SCALE, BAG_HOME: [number, number, number] = [0, 0, 0]
/** (item 1133) a body's width for the staff (the bar's frame): one stood within it of where a server's way ends has the place */
const STAFF_R = 0.36
/** (item 1133) how long a server waits short of a place someone else is at before going on anyway (their pace's seconds: the floor's
 * server waiting by the takeaway stand stands where a bag's put down; never a bag left in hand for it) */
const QUEUE_MOST = 3
/** (item 1133, its third batch) one of the staff walking just ahead on another's line (within FOLLOW_SIDE of it, the bar's frame) and going
 * the same way (FOLLOW_SAME a second along it at least): the one behind slows from FOLLOW_AHEAD back to a stand at FOLLOW_STOP, a body's
 * length. Two servers sent to the one customer at once (their food, their rice and soup) went out the same way 0.16 apart, set down in each
 * other and came back the same (168 frames in 5,018, tests/e2e/_whostands1133); the plater's key in the staff's going (staffGoing) */
const FOLLOW_AHEAD = 0.62, FOLLOW_STOP = 0.36, FOLLOW_SIDE = 0.26, FOLLOW_SAME = 0.3, FOLLOW_TIE = 0.06, PLATER_KEY = -1
/** (item 1133, its third batch) how lately one stood waiting for a place (placeTaken's) to be in line for it still (ms); dev
 * `__staffFollow.on = false`: none of the third batch's keeping back (the before, for its probes) */
const IN_LINE_MS = 250
/** (item 1133) how long those calling the welcome look round at the one come in (ms), and where they are (the world); the same for those
 * saying their thanks to one paying to go */
const WELCOME_LOOK_MS = 1800, WELCOME_AT = new THREE.Vector3()
/** (item 1133, dev: `__staffThanksLook.on = false` for the before: those saying their thanks looking as they were) */
const STAFF_THANKS_LOOK = { on: true }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __staffThanksLook: STAFF_THANKS_LOOK })
const STAFF_FOLLOW = { on: true }
/** (item 1459) a hand's breadth more than a gate's doorway's half width counted in it (the bar's measure); the servers' names in the gates' turns
 * when they've none of their own (the owner serving) */
const GATE_HALF_MORE = 0.05
const WAITER_KEYS = Array.from({ length: 16 }, (_, i) => `waiter ${i}`)
const GL_P = new THREE.Vector3(), GL_D = new THREE.Vector3()
/** (item 1459) the bar's gates' lines (its frame's) put into GATE_LINES as they are in the world (`m` the frame's world matrix); nothing made */
function gateLinesToWorld(lines: readonly GateLine[], m: THREE.Matrix4) {
  const per = m.getMaxScaleOnAxis()
  for (let i = 0; i < lines.length; i++) {
    const L = lines[i], W = GATE_LINES[i] ?? (GATE_LINES[i] = { x: 0, z: 0, lx: 0, lz: 1, ax: 1, az: 0, half: 0 })
    GL_P.set(L.x, 0, L.z).applyMatrix4(m)
    W.x = GL_P.x; W.z = GL_P.z
    GL_D.set(L.lx, 0, L.lz).transformDirection(m)
    let n = Math.hypot(GL_D.x, GL_D.z) || 1
    W.lx = GL_D.x / n; W.lz = GL_D.z / n
    GL_D.set(L.ax, 0, L.az).transformDirection(m)
    n = Math.hypot(GL_D.x, GL_D.z) || 1
    W.ax = GL_D.x / n; W.az = GL_D.z / n
    W.half = L.half * per
  }
  GATE_LINES.length = lines.length
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __staffFollow: STAFF_FOLLOW })
/** (item 1133, its fifth batch) a server walking by one of the cooks stood at their work in the kitchen (moving under STAND_V a second):
 * within PAST_R across their way, from PAST_BACK behind to PAST_R ahead along it, they step aside away from them as far as what stands on
 * the kitchen's floor lets them (kitchenBlocks), eased at PAST_V a second; back onto their way within PAST_END of where it ends (where
 * they're going may be at the cook's elbow: the rice cooker by the stove). They walked through the third cook at the stove, the second at
 * his board (2.4 to 3.4% of a busy evening's frames, tests/e2e/_whostands1133). Dev `__staffPast.on = false`: as before */
const PAST_R = 0.34, PAST_BACK = 0.2, PAST_V = 1.6, PAST_END = 0.4, STAND_V = 0.1
const STAFF_PAST = { on: true }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __staffPast: STAFF_PAST })
const PAST_AT = new THREE.Vector3(), PAST_W = new THREE.Vector3(), PAST_NONE = { x: 0, z: 0 }
/** (item 1133, its seventh batch) two of the staff coming at each other on one line (within HEAD_R across, the other HEAD_AHEAD ahead at
 * most, going the other way), or one stood on the other's way (HEAD_STOOD_AHEAD ahead at most, moving under HEAD_STOOD_V a second): they
 * step aside from each other till they're HEAD_BACK by, a body's width between them, half of it each when both are walking and stepping
 * aside so, as far as there's room (HEAD_MOST outside the kitchen and the first counter's aisle); the crowd's body width (aisleRoom's).
 * Two servers met head on walked through each other, trays and all (1.0 to 1.3% of a busy evening's frames, tests/e2e/_whostands1133): one
 * on their way back (walked from its end, stepping aside for no one), or the other back on their way as soon as they were level, or the
 * plater, who stepped aside for no one. Dev `__staffPass.on = false`: as before; BACK_DIR the way back's going */
const HEAD_R = 0.36, HEAD_AHEAD = 1.1, HEAD_BACK = 0.3, HEAD_STOOD_AHEAD = 0.6, HEAD_STOOD_V = 0.3, HEAD_MOST = 0.24, CROWD_R = 0.38
/** where one of the staff on their way in or out is, the bar's frame (the crowd's) */
const CROWD_AT = new THREE.Vector3()
/** (item 1133, its seventh batch) a cook walking in the kitchen among those a walker steps aside for: keyed by their figure's id past this */
const COOK_KEY = 100000
/** (item 1393) how far to one side of one of the staff on their way in or out (the bar's) one has to be to go by on that side */
const TRIP_ACROSS = 0.05
/** (item 1133, its eighth batch, the owner's 「外場與內場交接」) a server taking their plate up off the plating place: the right hand out to it
 * (PICK_REACH, their pace's seconds: StaffFigure's reach takes 0.3), then lifted in an arc PICK_ARC high onto the tray on the left
 * (PICK_LIFT), leaning in to it PICK_LEAN at the most; it was on the tray in a frame, a size bigger. PICK_HANDS where each one's right hand
 * is on it (the world). Dev `__staffPick.on = false`: as before */
const PICK_REACH = 0.3, PICK_LIFT = 0.35, PICK_ARC = 0.05, PICK_LEAN = 0.1
/** (item 1133) the further along the plating place a plate lies (from where they stand, PICK_NEAR the nearest slot's, PICK_FAR more the
 * furthest's), up to PICK_LEAN_FAR more lean: reaching over the near slots for it */
const PICK_NEAR = 0.4, PICK_FAR = 0.55, PICK_LEAN_FAR = 0.25
/** (item 1133, its tenth batch) bowls taken up off the counter: the right hand out to them over the way's last BOWL_AHEAD (at a server's
 * pace, about the 0.3 s StaffFigure's reach takes), to the nearer bowl's rim (BOWL_RIM their side of its middle, BOWL_GRIP_UP over its
 * foot), leaning in BOWL_LEAN at the most */
const BOWL_AHEAD = 0.5, BOWL_RIM = 0.035, BOWL_GRIP_UP = 0.03, BOWL_LEAN = 0.08
/** (item 1145) a path's first leg as short as this or shorter, turning sharper than STEP_OUT_TURN into the next (stepping back out from beside
 * a customer to the aisle, 0.14 to 0.15), is walked facing the next leg's way: a pivot, as one steps back from a counter turning to go on.
 * Walked facing that short leg's own way, they turned right round on it and backed out to the aisle with their back to the wall, 0.25 of
 * them behind their middle (at their side 0.215): by the door cats' shelf, beside seat 1, their back 4 to 5 cm into its lower step */
const STEP_OUT = 0.3
/** (item 1145) how sharp a turn from the short first leg into the next is pivoted: the cosine between them at most this (60 degrees) */
const STEP_OUT_TURN = 0.5
/** (item 1145, dev: __staffPivot.on = false for the before) */
const STAFF_PIVOT = { on: true }
if (import.meta.env.DEV) (window as unknown as { __staffPivot: typeof STAFF_PIVOT }).__staffPivot = STAFF_PIVOT
const PIVOT_DIR = new THREE.Vector3()
/** (item 1145) the way to face `d` along a path's first leg, if that's a short one turning sharply into the next (STEP_OUT): the next leg's
 * way (written into `out`); null otherwise (the leg's own). `back`: walked from its end (the way back) */
// (item 1406: `most`, how long a first leg at most: from square behind a place, the step back to the aisle's longer, OFF_BAR)
function pivotDir(path: THREE.Vector3[], d: number, back: boolean, out: THREE.Vector3, most = STEP_OUT): THREE.Vector3 | null {
  const n = path.length
  if (n < 3) return null
  const a = back ? path[n - 1] : path[0], b = back ? path[n - 2] : path[1], c = back ? path[n - 3] : path[2]
  const l0 = Math.hypot(b.x - a.x, b.z - a.z), l1 = Math.hypot(c.x - b.x, c.z - b.z)
  if (l0 < 1e-4 || l0 > most || d > l0 || l1 < 1e-4) return null
  if (((b.x - a.x) * (c.x - b.x) + (b.z - a.z) * (c.z - b.z)) / (l0 * l1) > STEP_OUT_TURN) return null
  return out.set((c.x - b.x) / l1, 0, (c.z - b.z) / l1)
}
/** (item 1133, its eleventh batch) a plate set down before its customer: how far over they lean as it goes down (and up again) */
const SET_LEAN = 0.08
/** (item 1145) how far off the first counter's aisle's line a server's still taken to be walking it (squeezing through), and how much less room
 * than they are wide is all of it (the sway gone wholly); dev `__staffTight.on = false`: they sway through as before */
const AISLE_SQUEEZE_BAND = 0.16, TIGHT_FULL = 0.01
const STAFF_TIGHT = { on: true }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __staffTight: STAFF_TIGHT })
/** (item 1133, its twelfth batch) the tokkuri held by its belly: JUG_RIM their side of its middle, JUG_GRIP_UP over its foot */
const JUG_RIM = 0.03, JUG_GRIP_UP = 0.04
const PICK_AT = new THREE.Vector3(), PICK_TOWARD = new THREE.Vector3(), PICK_HANDS = [0, 1, 2, 3].map(() => new THREE.Vector3())
/** (item 1333) the way along a plate on a server's tray, as it's turned (scratch) */
const CARRY_ALONG = new THREE.Vector3()
const STAFF_PICK = { on: true }
/** (item 1133, its ninth batch) a server going by a cook stood at their work with SQUEEZE_SHORT less room than stepping aside wants, within
 * SQUEEZE_AHEAD ahead: squeezing past behind them; the cook leaned in out of the way SQUEEZE_LEAN more (eased at SQUEEZE_RATE a second)
 * while it lasts and SQUEEZE_HOLD_MS after; said once a pass (the same cook again within SQUEEZE_AGAIN_MS: the same pass). SQUEEZE_BY: each
 * cook's figure squeezed past till when (performance.now()'s). Dev `__staffSqueeze.on = false`: as before */
const SQUEEZE_SHORT = 0.08, SQUEEZE_AHEAD = 0.5, SQUEEZE_LEAN = 0.12, SQUEEZE_RATE = 6, SQUEEZE_HOLD_MS = 600, SQUEEZE_AGAIN_MS = 4000
const SQUEEZE_BY = new Map<THREE.Object3D, number>()
const STAFF_SQUEEZE = { on: true }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __staffSqueeze: STAFF_SQUEEZE })
/** the id of the one of the staff a figure (or what holds it) is, if it's known */
const staffIdOf = (o: THREE.Object3D) => {
  let id: unknown = o.userData?.staffId
  if (id === undefined) o.traverse((q) => { if (id === undefined && q.userData?.staffId !== undefined) id = q.userData.staffId })
  return typeof id === 'string' ? id : undefined
}
/** (item 1133) a carried piece moved on with its plate in the frame its place is worked out (carryTo); CARRY_D scratch. Dev
 * `__carrySync.on = false`: a frame behind its plate, as before */
const CARRY_D = new THREE.Vector3()
const CARRY_SYNC = { on: true }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __carrySync: CARRY_SYNC })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __staffPick: STAFF_PICK, __pickHands: PICK_HANDS })
/** (item 1386) scratch for bossYaw; how long the owner turns at his place to his own figure's way at most before he's let go to it (s) */
const BOSS_FACE = new THREE.Vector3(), BOSS_FACE0 = new THREE.Vector3(), HOME_TURN_MOST = 1.2
const BACK_DIR = new THREE.Vector3()
/** (item 1304) each floor server's hands at the sweeping things (the world's): on a set's grip and handle on the stand, the pan out over the
 * can's mouth */
const KIT_HANDS = [0, 1, 2, 3].map(() => ({ left: new THREE.Vector3(), right: new THREE.Vector3() }))
/** (item 1304) the stock room's lane: how far along the aisle's point is from before the doorway, toward the aisles' corner (the stock keeper's
 * own is 0.25 the other way); how far in from the shop's wall the lane's middle is (the room's 0.48 there between the wall and the crates at
 * their nearest) */
const LANE_ASIDE = 0.5, LANE_MID = 0.46
/** (item 1407) this near the end of their way to its doorway, the lane's as good as taken */
const LANE_NEAR = 0.7
/**
 * (item 1304) the sweeping things' beats (their pace's seconds): the set taken up off the stand once both hands are on it (their reach there,
 * StaffFigure's REACH_S, done), and off with it; the pan tipped over the can (the shards heard going in), held there, level again, done; the
 * set let go of on the stand, and off from it; how long at the most they stand before the doorway for the stock keeper to step aside (the
 * chore he's at finished first, a case carried out to a fridge and the walk back: no more than a safety)
 */
const KIT_GRAB = 0.45, KIT_TAKE_S = 1.05, KIT_TIP_AT = 0.5, KIT_TIP_HOLD = 0.95, KIT_DUMP_S = 1.4, KIT_SET = 0.62, KIT_PUT_S = 0.9, KIT_WAIT_MOST = 90
/** (item 1304) the phases of a trip to the sweeping things and back that hold the stock room's lane */
const KIT_LANE = new Set<string>(['kitGo', 'kitWait', 'kitIn', 'kitTake', 'kitDump', 'kitPut', 'strayStowWait', 'strayStowIn', 'strayStow',
  // (item 1407: to the cloths' hooks over them)
  'kitCloth', 'kitHang', 'clothGo', 'clothWait', 'clothIn', 'clothHook'])
/** (item 1407) whoever swept has the floor's cloth from its hook back to it; and what they're at the sink for, or on their way to it: one at a time */
const FLOOR_CLOTH: ReadonlySet<string> = new Set(['kitCloth', 'kitTake', 'sweepGo', 'sweepLook', 'sweep', 'wipeFloor', 'kitHold', 'kitGo', 'kitWait', 'kitIn', 'kitDump', 'kitPut', 'kitHang'])
const AT_SINK: ReadonlySet<string> = new Set(['washGo', 'wash', 'unloadGo', 'unloadTake', 'handGo', 'handwash', 'basketGo', 'basketTake', 'skSinkGo', 'skWash', 'chSinkGo', 'chTip', 'chWash',
  'clothSinkGo', 'clothWash'])
/**
 * (item 1407) a server's cloth (their pace's seconds): drawn out of their waist this far before where they begin to wipe, or to hang it up; how long they stand
 * before the stock room for its lane with customers in, with one of their own already, and with none (and, done for the day, for the sink or the lane); when the
 * water's wrung out of it, and where (across them); the floor's cloth off the back of the pan put down beside them, and laid over it again after
 */
const RAG_OUT = 0.8, CLOTH_WAIT = 6, RAG_WAIT = 20, FLOOR_FETCH = 0.5, FLOOR_LAY = 0.45
const WRUNG = [[CLOTH_WASH.rub + 0.3, -0.05], [CLOTH_WASH.rub + 0.5, 0.04], [CLOTH_WASH.rub + 0.7, 0]] as const
/** (item 1407) at the hooks: the hand before it goes out to them and as it's back from them (their own frame), how far up over a hook's tip it's lifted (the bar's
 * units); and one just washed carried before them, hung from the right hand, the left under it */
const HOOK_FROM = new THREE.Vector3(0.2, 0.42, 0.3), HOOK_BACK = new THREE.Vector3(0.2, 0.45, 0.3), HOOK_LIFT = 0.035
const CLOTH_CARRY = { right: new THREE.Vector3(0.07, 0.5, 0.38), left: new THREE.Vector3(0.07, 0.225, 0.38) }
/** (item 1407) scratch; where each one's hands let go of the sweeping things (the world's); where the floor's cloth is from each as they wipe (their own frame) */
const HOOK = newHookAt(), HOOK_V = new THREE.Vector3(), DROP_FROM = new THREE.Vector3(), DROP_TO = new THREE.Vector3()
const HOOK_HANDS = [0, 1, 2, 3].map(() => ({ left: new THREE.Vector3(), right: new THREE.Vector3() }))
const WIPE_ATS: [number, number, number][] = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]]
const kitEase = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k) }
/** (items 1299, 1303) a drink that's out of its fridge (FRIDGE_STOCK.out's), lying on the floor to be put back */
type StrayDrink = (typeof FRIDGE_STOCK.out)[number]
/**
 * (items 1299, 1303) a drink off the floor taken up and put back in its fridge, their pace's seconds: stooped to it, the right hand on it once
 * the reach there's done (StaffFigure's REACH_S, 0.3), straightened STRAY_RISE after, at their side with it by STRAY_UP_S; at its fridge, its
 * door let swing open a moment (FRIDGE's, open in 0.45 s), the hand up before its place by STRAY_FRONT, in to it by STRAY_IN and let go of
 */
const STRAY_GRAB = 0.55, STRAY_RISE = 0.3, STRAY_UP_S = 1.3, STRAY_DOOR = 0.35, STRAY_FRONT = 0.95, STRAY_IN = 1.35
/** (items 1299, 1303) where they stand to it: its middle this far before them (their own frame; the cloth on the floor's 0.62 out,
 * StaffFigure's floorWipePose), no nearer the fridges' glass and no further out toward the stools than these (the fridge's frame's z: its
 * glass at 0.375, the aisle's line 0.88, the stools 1.45) */
const STRAY_AHEAD = 0.58, STRAY_Z: [number, number] = [0.64, 1.12]
/** (items 1299, 1303) where they stand to put it in (the fridge's frame): out from its glass (a customer's 0.705), and no further across from
 * its middle than leaves them clear of its two doors swung open (at its sides, 0.43) */
const STRAY_PUT_Z = 0.66, STRAY_PUT_X = 0.17
/** (items 1299, 1303) how far up its body it's held (of its height); before its place, how far out (the fridge's frame: its shelf's front edge
 * at 0.305, its glass 0.375) and how far over the shelf it's held coming in, clear of its edge */
const STRAY_HOLD_AT = 0.5, STRAY_FRONT_Z = 0.42, STRAY_OVER = 0.015
/** (items 1299, 1303) where it's carried in the right hand: at their side, a little before them (their own frame; the owner's further out,
 * round his belly); the left on the knee stooped, hanging at rest stood (StaffFigure's floorWipePose and REST) */
const STRAY_CARRY = new THREE.Vector3(0.25, 0.36, 0.17), STRAY_CARRY_OWNER = new THREE.Vector3(0.3, 0.4, 0.24)
const STRAY_KNEE = new THREE.Vector3(-0.13, 0.3, 0.36), STRAY_REST_L = new THREE.Vector3(-0.31, 0.26, 0.05)
/** (item 1346) another taken up near the first, carried in the left hand at their left side as the first is at their right; passed over to
 * the right before the chest (a little to the right of its middle: item 1300's OWN_CHEST, where a drink's held between mouthfuls), the left
 * under it on it there, the right over it taking it (their own frame) */
const STRAY_CARRY_L = new THREE.Vector3(-0.25, 0.36, 0.17), STRAY_CARRY_OWNER_L = new THREE.Vector3(-0.3, 0.4, 0.24)
const STRAY_PASS = new THREE.Vector3(0.02, 0.44, 0.33), STRAY_PASS_OWNER = new THREE.Vector3(0.03, 0.44, 0.38)
const STRAY_PASS_L = new THREE.Vector3(-0.02, -0.035, 0), STRAY_PASS_R = new THREE.Vector3(0.02, 0.035, 0)
/** (item 1346) the pass, their pace's seconds: up before the chest in the left and the right out to it by STRAY_PASS_IN, taken over at
 * STRAY_PASS_OVER, at their right side by STRAY_PASS_S */
const STRAY_PASS_IN = 0.24, STRAY_PASS_OVER = 0.32, STRAY_PASS_S = 0.58
const STRAY_PR = new THREE.Vector3(), STRAY_PL = new THREE.Vector3(), STRAY_P3 = new THREE.Vector3()
/** (items 1299, 1303) carried turned half round to them: once they face its fridge, it's turned as it stands in its place; and its shelf's
 * slope */
const STRAY_TURN = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI)
const STRAY_TILT_Q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), SHELF_TILT)
/** (items 1299, 1303) each picker's two hands (the world's: StaffFigure's handsAt; the owner's right, ownerWalker's holdR), and what's in the
 * right: where it's asked to be and how the drink's turned in it (their own frame), this frame and the one before; where it was taken hold of
 * and how it lay */
const STRAY_HANDS = [0, 1, 2, 3].map(() => ({ left: new THREE.Vector3(), right: new THREE.Vector3() }))
const STRAY_HELD = [0, 1, 2, 3].map(() => ({ set: false, at: new THREE.Vector3(), q: new THREE.Quaternion(), was: new THREE.Vector3(),
  qWas: new THREE.Quaternion(), from: new THREE.Vector3(), qFrom: new THREE.Quaternion() }))
/** (item 1346) and what's in the left (another taken up near the first): as STRAY_HELD's; passing it over (`pass`), where the right hand came
 * out of the fridge from (`r0`) */
const STRAY_HELD2 = [0, 1, 2, 3].map(() => ({ set: false, at: new THREE.Vector3(), q: new THREE.Quaternion(), was: new THREE.Vector3(),
  qWas: new THREE.Quaternion(), from: new THREE.Vector3(), qFrom: new THREE.Quaternion(), pass: false, r0: new THREE.Vector3() }))
/** (items 1299, 1303) the drink put where the hand was asked to be the frame before (on), or this frame (off). Off: both the staff's figure
 * and the owner's put their hands where they're asked this same frame (measured, tests/e2e/_stray1299.mjs LAG=0: on, the drink trailed the
 * moving hand by 2 to 10 cm as it was lifted and put in; off, 0.6 cm at the most for the owner, 2.1 for the staff, whose hand's middle sits
 * 1.4 cm off the bottle's middle as it holds it) */
const STRAY_LAG = { on: false }
/** (item 1346) another lying near the first taken up on the same round in the other hand (`pair`), and drinks lying whole near broken glass
 * put back before the sweeping things are fetched (`spill`): both on; off only to measure how it was before (tests/e2e/_stray1346.mjs,
 * _break1346.mjs: `__strayRound`) */
const STRAY_ROUND = { pair: true, spill: true }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __strayLag: STRAY_LAG, __strayRound: STRAY_ROUND, __strayHands: STRAY_HANDS, __strayHeld: STRAY_HELD, __strayHeld2: STRAY_HELD2 })
const STRAY_V = new THREE.Vector3(), STRAY_W = new THREE.Vector3(), STRAY_P = new THREE.Vector3(), STRAY_P2 = new THREE.Vector3()
const STRAY_OQ = new THREE.Quaternion(), STRAY_GQ = new THREE.Quaternion(), STRAY_HQ = new THREE.Quaternion(), STRAY_WQ = new THREE.Quaternion()
const STRAY_SQ = new THREE.Quaternion()
/** (items 1299, 1303) the phases of a drink taken up off the floor and put back */
const STRAY_PHASES = new Set<string>(['strayGo', 'strayUp', 'strayCarry', 'strayPut', 'strayStowGo', 'strayStowWait', 'strayStowIn', 'strayStow',
  'strayGo2', 'strayUp2', 'strayPass'])
/** (item 1299) carried to the stock room to be put away there (in hand at their side as to a fridge) */
const STRAY_STOWING = new Set<string>(['strayStowGo', 'strayStowWait', 'strayStowIn'])
/** (item 1299) put away in the stock room: how far on from the lane's middle toward the stock they stand (the bar's units: the milk crate
 * before them there 0.35 on, its front wall 0.49 high, its front half empty, its floor 0.26 up: 0.12 on, the drink carried at their side came
 * into the crate under it, 3 cm into its front wall, as they got there); how far in past its front wall it's let down
 * and how far over the wall it's lifted to clear it; when it's over the wall, when it's let go of in the crate, and when they're done there,
 * their pace's seconds */
const STRAY_STOW_IN = 0.04, STRAY_STOW_INTO = 0.08, STRAY_STOW_CLEAR = 0.03
const STRAY_STOW_OVER = 0.6, STRAY_STOW_AT = 0.95, STRAY_STOW_S = 1.45
/** (item 1299) the crate before them at the stow spot (GuestBar3D's stowFit, the bar's units over the floor and on from where they stand):
 * as measured in the shop as laid out, till it's looked at */
const STOW_FIT = { rim: 0.49, front: 0.35, floor: 0.262, open: true }
const STOW_RAY = new THREE.Raycaster(), STOW_DOWN = new THREE.Vector3(0, -1, 0)
if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __stowFit: STOW_FIT })
/** (items 1299, 1303) what each fridge's places are kept for */
const STRAY_HOMES = FRIDGE_UNITS.map((u) => u.shelves.map((sh) => sh.ids))
/** (items 1299, 1303) customers at each fridge just now, or come right up to it (its door's own count): a picker waits a step short of it */
const FRIDGE_CUSTOMERS = [0, 0]
/** (items 1299, 1303) how many mutters have been said, for the next line (in turn, never the same twice running) */
const STRAY_SAID = { n: 0 }
/**
 * (item 1300) a drink of their own (game/service/selfDrink): each one's night (the owner's under 'owner', a server's under their id), the
 * game's minute the last was taken by anyone, who's at it now (a waiter's index: one at a time), and the night one of the staff last had one
 */
const OWN_SIP = { plans: new Map<string, SipPlan>(), last: -1e9, by: null as number | null, staffNight: -1e9 }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __ownSip: OWN_SIP })
/** (item 1300) taking it out, their pace's seconds: its door let swing open as they come up to it (FRIDGE's, open in 0.45 s), the right hand
 * up before its place by OWN_FRONT, on the front one at OWN_GRAB, drawn out over its shelf's edge by OWN_OUT, before their chest by OWN_TAKEN;
 * then OWN_STEP_S stepping back to OWN_DRINK_Z out from its glass (the fridge's frame: its doors swung open reach 0.78 out, hinged at its sides
 * 0.43 across; stood at STRAY_PUT_Z between them, a door swung shut would go through them; the stools at 1.45) */
const OWN_FRONT = 0.75, OWN_GRAB = 1.05, OWN_OUT = 1.45, OWN_TAKEN = 1.85, OWN_STEP_S = 0.7, OWN_DRINK_Z = 1.05
/** (item 1300) the highest over the floor they stand on a hand takes a drink from (the world's units: the stock keeper's reach, guestbar/
 * stockerLoad's 1.81; the fridges' top two shelves are over it, their drinks' middles 1.96 to 2.53 up, the second shelf's 1.53) */
const OWN_REACH = 1.81
/** (item 1300) opening it: the left hand at its top by OWN_LEFT_IN (OWN_ON_TOP over it, their own frame), the cap turned or the tab pulled
 * (heard) at OWN_CRACK, the hand back at their side by OWN_LEFT_OUT, opened by OWN_OPEN_S; a gulp heard every OWN_GULP of a mouthful held
 * tipped up (after its first 0.3) */
const OWN_LEFT_IN = 0.3, OWN_CRACK = 0.7, OWN_LEFT_OUT = 0.95, OWN_OPEN_S = 1.25, OWN_GULP = 0.43, OWN_ON_TOP = 0.02
/** (item 1300) their lips and before their chest (their own frame: the staff's figure, the owner's), where a drink's top is put to the lips
 * and where it's held between mouthfuls; how far it's tipped as it comes up to the lips. Their mouths are painted on the face's patch
 * (blender/boss.py: the head a ball 0.27 round about 0.80 up, the patch 8 mm off it from 0.17 under its middle to 0.13 over; scene/
 * faceSheet's MOUTH_EL, degrees under the eyes' line, 45 to the patch's half): the staff's 20.6 under, 0.709 up where the patch is 0.259
 * out, 1.5 cm under the nose's ball (0.726 to 0.792, out to 0.306): the top 9 mm off it, its rim tipped OWN_TIP0 as it comes up just meeting
 * the face (at 0.72, 0.305 it was held under the nose's tip, 4 cm before the lips); the owner's 29 under, 0.680 up, at the foot of his
 * moustache (a tube 0.019 round along 0.700 up, 0.268 out): the top under its front edge, the moustache over the top's rim as it hangs over
 * a bottle (at 0.695, 0.298 it was held a centimetre before the moustache's middle) */
const OWN_MOUTH = new THREE.Vector3(0, 0.71, 0.268), OWN_MOUTH_BOSS = new THREE.Vector3(0, 0.683, 0.272)
const OWN_CHEST = new THREE.Vector3(0.06, 0.46, 0.33), OWN_CHEST_BOSS = new THREE.Vector3(0.08, 0.46, 0.38)
const OWN_TIP0 = 0.4
/** (item 1300) the hands at rest at their sides (their own frame: STRAY_REST_L's, StaffFigure's REST) */
const OWN_REST_R = new THREE.Vector3(0.31, 0.26, 0.05), OWN_REST_L = STRAY_REST_L
/** (item 1380) the owner with his empty on his way back to the bins by the sink: both his hands drawn in before his belly, the empty in his right,
 * where his walks draw them in going by what stands close (game/staff/gateHands' IN: 0.37 up him, 0.36 rad round from straight before him,
 * 0.304 out from his middle; his own frame). At his sides (as the crew carry theirs), between the freezer and the root sacks his right hand
 * and the empty were 4.3 cm into the sacks, his left 3.7 into the freezer, and before the bins 10 into the sink beside them */
const OWN_BIN_R = new THREE.Vector3(0.107, 0.37, 0.285), OWN_BIN_L = new THREE.Vector3(-0.107, 0.37, 0.285)
/** (item 1380) how much wider the owner is at his belly (0.49 across) than with his hands drawn in at a counter's edge (staff/ownerWay's
 * GIRTH.body, 0.43), half of it with a centimetre over, the bar's units: what's lower than a counter and has no set-back side (the step stool
 * by the sink) kept off his way by it */
const OWNER_BELLY = 0.04
/** (item 1380) how much wider his head is (0.62 across) than he is with his hands drawn in (0.43), half of it with a centimetre over, the bar's
 * units: what's as high as his head kept off his way by it */
const OWNER_HEAD = 0.105
/** (item 1380) the owner's hand with his empty lifted this much over the bin's rim, at the most, on its way out over the bin's mouth from
 * before his belly (his own frame); how far short of the spot before the fridge (along his way, the bar's units) its doors start to swing open
 * for him (0.5 for the crew, from their place at it: they swing right out in 0.45 s), and how far open (FRIDGE_STATE's `swing`) before he steps
 * in between them; and no further to either side of its middle than OWN_PUT_X (its own frame) before it: between them his head (0.62 across)
 * went 1.7 cm into the one on that side 0.108 to the side, 3.3 cm 0.06 to the side (as it swayed stepping in) */
const OWN_BIN_ARC = 0.1, OWN_DOOR_LEAD = 0.3, OWN_WIDE = 0.98, OWN_PUT_X = 0
/** (item 1380) where the owner stands before his fridge, out past its doors' swing (its own frame, as OWN_DRINK_Z, the crew's): his hands out
 * before him there too as he opens his drink, its doors swinging shut (at OWN_DRINK_Z the left one went 2.4 cm into his right hand) */
const OWN_SIP_Z = 1.15
/** (item 1380) how much longer than the straight line to the bins with an empty the owner keeps to his own way in through the gate (sipToBin): on
 * the way he came in past the plate rack, off it where it turns away for his place */
const OWN_KEEP = 0.03
/** (item 1300) at the bins, their pace's seconds: the hand out over its bin's mouth by OWN_OVER, let go at OWN_DROP, falling OWN_FALL, done at
 * OWN_BIN_S; its lid up OWN_LID_MS from their coming up to it (real ms), the empty gone OWN_SHUT_MS after it's let down; held over the mouth
 * this far clear of its rim (the bar's units), turned over this far as it falls */
const OWN_OVER = 0.5, OWN_DROP = 0.62, OWN_FALL = 0.3, OWN_BIN_S = 1.3, OWN_LID_MS = 1500, OWN_SHUT_MS = 500, OWN_CLEAR = 0.04, OWN_TUMBLE = 1.1
/** (item 1300) where they stand to the bins (stocker's BIN_SHIFT, the sink's metres; BIN_APPROACH, the bar's units) */
const OWN_BIN_SHIFT = 0.08, OWN_BIN_APPROACH = 0.3
/** (item 1300) the last mouthful's rest (selfDrink's SIP_LAST_REST) */
const SIP_LAST_REST_S = 0.9
/** (item 1300) each one's two hands (the world's: StaffFigure's handsAt, the owner's holdR and holdL) and the drink in the right (their own
 * frame: where it's held, how it's turned) and where the left's asked to be; sounds made (the opening's, the last gulp's) */
const OWN_HANDS = [0, 1, 2, 3].map(() => ({ left: new THREE.Vector3(), right: new THREE.Vector3() }))
const OWN_HELD = [0, 1, 2, 3].map(() => ({ at: new THREE.Vector3(), q: new THREE.Quaternion(), left: new THREE.Vector3() }))
const OWN_TICK = [0, 1, 2, 3].map(() => ({ crack: false, gulp: -1 }))
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __ownHands: OWN_HANDS, __ownHeld: OWN_HELD })
const OWN_BEAT: SipBeat = { i: 0, beat: 'up', k: 0, last: false }, OWN_BEAT_T: SipBeat = { i: 0, beat: 'up', k: 0, last: false }
const OWN_BEAT_F: SipBeat = { i: 0, beat: 'up', k: 0, last: false }
/** (item 1300) empties in a bin by the sink, each gone once its lid's down over it (when, which bin, its mouth: the world's) */
const OWN_BINNED = new Map<StrayDrink, { at: number; kind: BinKind; mouth: THREE.Vector3 }>()
/** (item 1300) the phases of a drink of their own */
const OWN_PHASES = new Set<string>(['sipGo', 'sipIn', 'sipTake', 'sipStep', 'sipOpen', 'sipDrink', 'sipBinGo', 'sipBin'])
const OWN_SAID = { n: 0 }
const OWN_V = new THREE.Vector3(), OWN_V2 = new THREE.Vector3(), OWN_A = new THREE.Vector3(), OWN_B = new THREE.Vector3(), OWN_P = new THREE.Vector3()
const OWN_P2 = new THREE.Vector3(), OWN_AXIS = new THREE.Vector3(), OWN_X = new THREE.Vector3(1, 0, 0)
const OWN_Q = new THREE.Quaternion(), OWN_HQ = new THREE.Quaternion(), OWN_WQ = new THREE.Quaternion(), OWN_SQ = new THREE.Quaternion()
/** (item 1300) a place's drink's held point (`holdY` up it, as its shelf stands them) where it'd stand `z` out on its shelf and `lift` over
 * it (`host` its fridge's frame), in `o`'s frame, into `out` */
const shelfPoint = (o: THREE.Object3D, host: THREE.Object3D, x: number, y: number, z: number, lift: number, holdY: number, out: THREE.Vector3) =>
  o.worldToLocal(host.localToWorld(out.set(0, holdY, 0).applyQuaternion(STRAY_TILT_Q).add(OWN_P2.set(x, y + riseAt(z) + lift, z))))
const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
/** (item 1216) scratch for a round along the bar's hands, cloth and papers (none made anew each frame) */
const PR = { ready: new THREE.Vector3(), stackAt: new THREE.Vector3(), ax: new THREE.Vector3(), az: new THREE.Vector3(), me: new THREE.Vector3(),
  o: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), g: new THREE.Vector3(), lifted: new THREE.Vector3(),
  qm: new THREE.Vector3(), rag: new THREE.Vector3(), sc: new THREE.Vector3(), m: new THREE.Matrix4(), fq: new THREE.Matrix4(), inv: new THREE.Matrix4(),
  out: new THREE.Matrix4() }
const HIDE_M = new THREE.Matrix4().makeScale(0, 0, 0)
/** (item 1349) the round for the pairs and the baskets as the shop shuts: the hand out over a basket's mouth (CH_DIP, its fingers in by
 * closeUp's BALLS_UP); at the sink the tray tipped, CH_TIP_S (its tissues tossed into the rubbish bin over CH_TOSS_S, its pairs into the
 * soaking pot over CH_POUR_S); the floor's close-up waited for CH_HOLD_MS from the shut's start at most */
const CH_DIP = 0.35, CH_TIP_S = 0.55, CH_TOSS_S = 0.42, CH_POUR_S = 0.45, CH_HOLD_MS = 150000
/** how far they've got at a place (chGot's bits): the pair off its rest, on the tray; the tissues up out of the basket, on the tray */
const CH_GOT = { grab: 1, pair: 2, take: 4, balls: 8, restUp: 16, rest: 32, dishUp: 64, dish: 128 } as const
/** the round's pairs drawn on the tray at most (two across its front, in layers: CH_PAIR), and its tissues (item 1392: a heap of three at
 * its back right, chBallSpot; four were drawn off the tray) */
const CH_TRAY_SHOWN = 16, CH_BALLS_SHOWN = 3
const CH_PHASES = new Set<string>(['chGo', 'chTake', 'chSinkGo', 'chTip', 'chWash'])
/** (item 1392) the getting ready's round with the settings */
const SET_PHASES = new Set<string>(['setGo', 'setLoad', 'setTo', 'setPut'])
/** (item 1392) where their hands are placed (chHands, setHands) with the tray kept in the left */
const TRAY_HELD = new Set<string>(['chTake', 'setLoad', 'setPut'])
/** (item 1406) what they're at stood square behind a place (squareAt), and on their way up to one */
const AT_SQUARE: ReadonlySet<string> = new Set(['clearTake', 'closeTake', 'prepWipe', 'prepLay', 'prepPass'])
const INTO_SQUARE: ReadonlySet<string> = new Set(['clearGo', 'closeGo', 'prepGo'])
/** (item 1406) stepping back from there to the aisle (0.39 to 0.48), turned to their way on as they go (pivotDir's first leg, longer than from
 * beside a customer); with their tray coming up off the bar, still facing it over the first of it */
const OFF_BAR = 0.5, OFF_FACE = 0.12
/** (item 1406) sideways along the bar from one place to the next, facing it: no further than SIDE_MOST, no stool out and no one stood within
 * BAR_SIDE of their way along it. How near a place along the bar its edge is there to be gone by (the papers on their left hand up over it) */
const BAR_SIDE = 0.35, SIDE_MOST = 1.2, BAR_NEAR = 0.6
/** (item 1406) their tray down on the bar as they clear a place: how quickly it's lifted over the bar's top at most (a share of it a second:
 * come up to the place from close by, or on from the last one, it isn't up at once). (Item 1420: where it goes, putFor's) */
const PUT_RATE = 8
/** (item 1420) where each counter's top begins before a place's middle line (its near edge, the bar's units: tests/e2e/_edge1420.mjs, rays
 * straight down, to the millimetre: the long counter's, the side one's), and its places' papers (barTableware's SHIKI_HOMES): from the place's
 * middle along the counter, their two ends; their near edge */
const COUNTER_EDGE = [-0.298, -0.338]
/** (item 1421) where a place's soy dish is set down as its paper's changed (the bar's units, from the place's middle: along it, and back toward
 * the server, as PLACE has them), and how much lower than it stood (it stood 0.5 mm over the paper, the paper 0.5 mm over the bar: barTableware's).
 * Before the place's middle, past its pair's rest: 9 cm across, 3.8 cm clear of the pair, 2.3 cm in from the long counter's edge (COUNTER_EDGE),
 * 6 cm and more from the tray's end put down before the papers (obonDown), clear of both hands at the new paper's near corners */
const DISH_ASIDE = { along: 0, lay: -0.23, down: 0.0005 }
/** (item 1421) the hand on a soy dish as it's moved: on its rim on their side (out from its middle, the bar's units: 0.8 of its 4.5 cm), half a hand
 * over its foot as on a plate's rim (clearHands' low) */
const DISH_GRIP = { out: 0.036, up: HAND_UP }
const PAPER_SPAN = [SHIKI_ALONG - SHIKI_W / 2, SHIKI_ALONG + SHIKI_W / 2] as const, PAPER_NEAR = SHIKI_Z - SHIKI_D / 2
/** (item 1420) a pair lying on a tray's floor: over what's put on it (+0.006), its sticks' roots (their undersides) 1.5 mm over the floor as on a
 * place's rest; and turned this far from the tray, lying out along it (pairFlat lays them along its turn's x, the tray's across) */
const PAIR_UP = 0.0055 + 0.0015 - 0.006, PAIR_TURN = Math.PI / 2
/** (item 1420) the renge's middle from its foot, along it (blender/sidebowls.py: 12.4 cm from its handle's end to its bowl's tip, its foot 4.6 from
 * the tip) */
const RENGE_MID = 0.016
/** (item 1420) how far either side of a tray's middle a hand holding it by its short end is (the closing round's, laying the settings: the oblong
 * tray's 36 cm and a little; 9 cm it was, by the round one's rim, inside the oblong one's) */
const TRAY_HOLD_SIDE = OBON_OUT.w / 2 + 0.012
/** (item 1420) a turn the short way round (-pi..pi) */
const wrapPi = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
/** (item 1420, scratch) the cleared plates' stack on a tray, a served plate's spot on it, the tray's ways across and out */
const STACK_AT = new THREE.Vector3(), SPOT_AT = new THREE.Vector3(), TRAY_FW = new THREE.Vector3(), TRAY_SIDE = new THREE.Vector3()
/** (item 1420) how near a stool's middle the oblong tray's outline comes before it's held up over the seat: the seat's round and the air the
 * round tray kept (seats' STOOL_TRAY_NEAR less that tray's own 8.2 cm) */
const OBON_STOOL_NEAR = STOOL_TRAY_NEAR - 0.1 * STAFF_SCALE
/** (item 1406) how far round their side of the tray the hand goes between its far rim and the place, with something on it: clear of a bottle by its middle */
const TRAY_ROUND = 0.17
/** (item 1406) how far from a place they've come to clear their empty tray's out flat before them: before it's lifted over the bar's top */
const HUG_CLEAR = 1.7
/** (item 1406) a customer come to their place while it's still being cleared waits this far back along the aisle, this long at most (s) */
const SEAT_WAIT = 0.55, SEAT_WAIT_MOST = 15
/** (item 1406) those waited for at the bar by those with no room to go by behind them: how far out behind their middle they come (the sash's knot), how
 * much less than a body's width there has to be behind that, how near where they stand at a place they are on their way in or out; and how near the
 * aisle's line the one waiting is */
const BAR_BACK = 0.25, BAR_SHORT = 0.04, BAR_STEP = 0.3, BAR_LANE = 0.3
const STROKE = newClothAt(), WIPE_PASS: WipePass = { seat: -1, dir: 1 }
/** (item 1406) where each server's crumpled paper is this frame, for the hand on it; where their tray is from where it's held (the figure's
 * frame: StaffFigure's trayOff); and the scratch for their hands clearing a place */
const BALL_HANDS = [0, 1, 2, 3].map(() => new THREE.Vector3())
/** (item 1406) which way from a cleared plate's middle the bottle on it is (the bar's frame), for the paper balls put beside it */
const GLASS_BY = { x: 0, z: 0 }
const TRAY_OFFS: [number, number][] = [[0, 0], [0, 0], [0, 0], [0, 0]]
const CLEAR_V = { far: new THREE.Vector3(), near: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), w: new THREE.Vector3() }
/** (item 1392) the height trayAt gives in the figure's frame: what's set on the tray at its +0.006 (the bar's units, as everything put on it
 * is) stands on the tray's floor (StaffFigure's TRAY_FLOOR) with half a millimetre's air; and, in the bar's units, the top of its rim over
 * trayAt's point (a pair across the tray lies on it) */
const TRAY_SEAT = TRAY_FLOOR - 0.0055 / STAFF_SCALE
const TRAY_RIM_UP = 0.0055 + (TRAY_RIM - TRAY_FLOOR) * STAFF_SCALE
/** (item 1392) how many rests and dishes are on a server's tray */
const settingsOn = (w: { trayRests?: number[]; trayDishes?: number[] }) => (w.trayRests?.length ?? 0) + (w.trayDishes?.length ?? 0)
/** (item 1392) a place's rest or soy dish; its own part's place and turn (the world's), its frame's world scale and where its own part is in
 * that frame (BarTableware's piece: the rest's off its frame's middle along the place) */
type SetKind = 'rest' | 'dish'
type SetPose = { p: THREE.Vector3; q: THREE.Quaternion; s: THREE.Vector3; own: THREE.Vector3 }
const SET_KINDS: readonly SetKind[] = ['rest', 'dish']
const setPose = (): SetPose => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(1, 1, 1), own: new THREE.Vector3() })
const SET_V = { v: new THREE.Vector3(), w: new THREE.Vector3(), zero: new THREE.Vector3(), q: new THREE.Quaternion(),
  f: new THREE.Vector3(), o: new THREE.Vector3(), home: setPose(), a: setPose(), b: setPose(), c: setPose(), h0: setPose(), h1: setPose(), h2: setPose() }
/** (item 1392) the matrices the rests and dishes off their places are drawn by, one for each place's (SETTING_OFF's restAt, dishAt) */
const SET_M: Record<SetKind, THREE.Matrix4[]> = { rest: [], dish: [] }
const setEase = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k) }
/** (item 1392) how far over a rest's or a dish's own part the hand holding it is (the bar's units: on the rest's back, on the dish's rim) */
const SET_GRIP: Record<SetKind, number> = { rest: 0.012, dish: 0.02 }
/** (item 1392) the kinds of thing put on the tray at the cabinets, in the order they're taken out (the dishes first, a stack on its left part;
 * the rests a handful on its right; the pairs a bundle across its far part); what's of each on a server's tray */
const SET_LOAD_ORDER = ['dish', 'rest', 'pair'] as const
type SetLoad = (typeof SET_LOAD_ORDER)[number]
type SetTray = { trayRests?: number[]; trayDishes?: number[]; trayPairs?: number[]; chPairs?: number; chUnload?: boolean; ware?: Wares }
/** (the pairs taken up as the shop shuts are only counted: chPairs, and once they're washed the ware's) */
const trayN = (w: SetTray, kind: SetLoad) => (kind === 'rest' ? w.trayRests?.length ?? 0 : kind === 'dish' ? w.trayDishes?.length ?? 0
  : w.trayPairs?.length ?? (w.chUnload ? w.ware?.chops ?? 0 : w.chPairs ?? 0))
/** (item 1392) how many kinds are on it; which is the `i`th taken out (none, undefined); a kind's place among those taken out */
const loadKinds = (w: SetTray) => { let n = 0; for (const k of SET_LOAD_ORDER) if (trayN(w, k)) n++; return n }
const loadKind = (w: SetTray, i: number): SetLoad | undefined => {
  let n = 0
  for (const k of SET_LOAD_ORDER) if (trayN(w, k)) { if (n === i) return k; n++ }
  return undefined
}
const loadIndex = (w: SetTray, kind: SetLoad) => {
  let n = 0
  for (const k of SET_LOAD_ORDER) { if (k === kind) return n; if (trayN(w, k)) n++ }
  return n
}
/** (item 1392) how long into taking what they've washed up out of the sink onto the tray they are, the last of their washing it (under 0, still
 * washing it, or not at it) */
const washUpT = (w: SetTray & { phase: string; t: number }) => (w.phase === 'chWash' ? w.t - chopsWashS(w.chPairs ?? 0, settingsOn(w)) : -1)
/** (item 1392) how long into loading the tray a kind at a time (barSet's setLoaded, setReach) they are: out of the cabinets for the places; up out
 * of the sink, washed; and back into the cabinets, the same back to front. Null, at none of them */
const loadT = (w: SetTray & { phase: string; t: number }): number | null => {
  if (w.phase === 'setLoad') return w.t
  if (w.phase === 'unloadPut') return w.chUnload ? setAwayAt(w.t, loadKinds(w)) : null
  const up = washUpT(w)
  return up >= 0 ? up : null
}
/** (item 1392) whether a place is the last on a tray's list of one kind (the top one: the next to be set) */
const topIs = (l: number[] | undefined, s: number) => !!l && l.length > 0 && l[l.length - 1] === s
const NO_STEPS: readonly SetStep[] = []
/** (item 1392) no places (a place wanting only its pair doesn't want it while there's no clean one: setOff) */
const NO_PLACES: ReadonlySet<number> = new Set<number>()
/** (item 1392) how high a setting's carried over between the tray and its place, or out of the cabinet onto the tray (the bar's units) */
const SET_ARC = 0.05
/** (item 1392) how much higher than its arc a thing goes between the tray and the cabinets' front, 9 cm under the tray (the bar's units), `k` of
 * the way from the tray (0 on it, 1 in the cabinet): up off the tray first, over its rim, then down; along the arc alone the rests and the
 * dishes went 1 to 1.5 cm through the rim on their way in, the rests' ends 2 mm into it on their way out */
const overRim = (k: number) => 0.03 * setEase(k / 0.12) * (1 - setEase((k - 0.5) / 0.25))
/** (item 1392) what's washed taken up out of the sink, `k` of the way (setLoaded): up out of the basin first, then across onto the tray; how far
 * across it is (to be eased), and how much further up than across (both 0 at the start and the end). In a line from the basin's floor, 16 cm under
 * the tray, the dishes and the rests went through its rim, and the pairs through the pot's side */
const sinkOver = (k: number) => Math.max(0, (k - 0.25) / 0.75)
const sinkRise = (k: number) => setEase(k / 0.5) - setEase(sinkOver(k))
/** (item 1392) each soy dish of a stack turned this much from the one under it (a stack of copies turned alike read as one tall dish) */
const DISH_TURN = 0.9
/** (item 1392) where the `i`th rest lies on a tray (the bar's frame; the tray's middle and turn, its floor at +0.006): on its right part
 * behind the pairs, two a layer side by side, each lying out from the server as it lay at its place (4.5 cm long, 1.24 wide, 9.3 mm tall:
 * its piece), four layers up; and the `i`th soy dish, nested in a stack at its back left (a dish sits 9.8 mm up in the one under it:
 * blender/barsetting.py's profile, its foot on the other's well; 3.9 cm round where it passes the tray's rim, 4.5 at its lip, over the rim's
 * top), its lip clear of the rests' stack. (They were laid with their lengths along a row 1.3 cm apart, into each other, and with the
 * dishes' stack 1.6 mm into the rim, as the tray's point was a step under the tray none of it was seen: TRAY_SEAT) */
const CH_REST = { s: 0.0262, gap: 0.0135, fw: 0.0185, layer: 0.0096 }, CH_DISH = { s: -0.02, fw: -0.031, nest: 0.0098 }
const chRestSpot = (tn: { at: THREE.Vector3; yaw: number }, i: number, out: THREE.Vector3) => {
  const c = Math.cos(tn.yaw), s = Math.sin(tn.yaw), sd = CH_REST.s + (i % 2) * CH_REST.gap, fw = CH_REST.fw
  return out.set(tn.at.x + c * sd + s * fw, tn.at.y + 0.006 + Math.floor(i / 2) * CH_REST.layer, tn.at.z - s * sd + c * fw)
}
const chDishSpot = (tn: { at: THREE.Vector3; yaw: number }, i: number, out: THREE.Vector3) => {
  const c = Math.cos(tn.yaw), s = Math.sin(tn.yaw), sd = CH_DISH.s, fw = CH_DISH.fw
  return out.set(tn.at.x + c * sd + s * fw, tn.at.y + 0.006 + i * CH_DISH.nest, tn.at.z - s * sd + c * fw)
}
/** (item 1392) and in the sink's basin as they're washed (sinkWareAt's, its floor): the rests side by side along its back, each lying out
 * from it, four a layer; the dishes nested in a corner */
const SINK_REST = { gap: 0.0135, layer: 0.0096 }
const sinkRestSpot = (sw: { rest: THREE.Vector3; yaw: number }, i: number, out: THREE.Vector3) => {
  const c = Math.cos(sw.yaw), s = Math.sin(sw.yaw), sd = (i % 4) * SINK_REST.gap
  return out.set(sw.rest.x + c * sd, sw.rest.y + 0.0005 + Math.floor(i / 4) * SINK_REST.layer, sw.rest.z - s * sd)
}
const sinkDishSpot = (sw: { dish: THREE.Vector3 }, i: number, out: THREE.Vector3) => out.copy(sw.dish).setY(sw.dish.y + 0.0005 + i * CH_DISH.nest)
/** (item 1349) half a stick's length: a pair held by its middle (barTableware's SETTING chopL) */
const CHOP_MID = 0.11
/** (item 1381) a toss's hand's points (guestbar/binToss's TossAt), filled in each frame; the sink bins' lids' lips (their own frames), found
 * once each; a box for an empty in hand; how far up a bottle or a can it's held (its neck) */
const TOSS_AT: TossAt = { rest: new THREE.Vector3(), lip: new THREE.Vector3(), mouth: new THREE.Vector3(), hole: new THREE.Vector3(),
  holeIn: new THREE.Vector3(), pick: [], bottle: [], arc: 0 }
const LID_LIPS = new WeakMap<THREE.Object3D, THREE.Vector3>()
const TOSS_BOX = new THREE.Box3()
const TOSS_NECK = 0.72
const CH_V = { a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), rest: new THREE.Vector3(), s: new THREE.Vector3(),
  m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), ga: new THREE.Vector3(), gb: new THREE.Vector3(), gm: new THREE.Matrix4() }
/** (item 1349) where the round's `i`th pair lies on a tray (the bar's frame; the tray's middle and turn; the line its grips' ends start
 * from, its sticks along the tray's side): (item 1392) across the tray's front over its floor, on its rim either side (a stick's 22 cm, the
 * tray 16.5 across: a pair can't lie in it), its two sticks side by side (6.8 mm each: barTableware's stick), two pairs across, then a layer
 * up on them; in front of the rests' stack, its last stick inside the rim's inside so it lies on the rim both sides. (They were laid four
 * across from 5 cm out to 10, the farther past the tray's edge, at the floor's height: off the tray and floating, the point a step under the
 * tray hid it) */
const CH_PAIR = { fw: 0.0464, step: 0.0144, h: 0.0036, per: 2, layer: 0.007 }
const chPairSpot = (tn: { at: THREE.Vector3; yaw: number }, i: number, out: THREE.Vector3) => {
  const j = Math.min(i, CH_TRAY_SHOWN - 1), c = Math.cos(tn.yaw), s = Math.sin(tn.yaw)
  // (item 1420: on the oblong tray's floor, a pair's 22 cm well inside its 35 across; on the round one's rim either side, as below)
  const sd = -CHOP_MID, fw = CH_PAIR.fw + CH_PAIR.h + (j % CH_PAIR.per) * CH_PAIR.step, up = 0.006 + PAIR_UP + Math.floor(j / CH_PAIR.per) * CH_PAIR.layer
  return out.set(tn.at.x + c * sd + s * fw, tn.at.y + up, tn.at.z - s * sd + c * fw)
}
/** (item 1392) one stick (`sd` -1, 1) of the round's `i`th pair `m` of the way from lying on the tray (0) to stood in the soaking pot (1), the
 * pot's `k`th there (the bar's frame): its grip's end's place and its turn */
const POT_V = new THREE.Vector3(), POT_Q = new THREE.Quaternion(), POT_Z = new THREE.Vector3(0, 0, 1)
const potStick = (tn: { at: THREE.Vector3; yaw: number } | undefined, pot: THREE.Vector3, i: number, k: number, sd: number, m: number, p: THREE.Vector3, q: THREE.Quaternion) => {
  const a = k * 2.39996
  q.setFromAxisAngle(UP_Y, a + sd * 0.05).multiply(POT_Q.setFromAxisAngle(POT_Z, Math.PI / 2 - 0.1 - 0.03 * sd))
  p.set(pot.x + Math.cos(a) * 0.014 + sd * 0.004, pot.y + 0.006, pot.z - Math.sin(a) * 0.014)
  if (m >= 1 || !tn) return
  chPairSpot(tn, i, POT_V)
  POT_V.x += Math.sin(tn.yaw) * sd * CH_PAIR.h
  POT_V.z += Math.cos(tn.yaw) * sd * CH_PAIR.h
  p.lerp(POT_V, 1 - m)
  q.slerp(POT_Q.setFromAxisAngle(UP_Y, tn.yaw), 1 - m)
}
/** and its `j`th tissue (the bar's frame, on the tray's floor; 3.2 cm round, bins' TISSUE_R as a basket's are drawn): (item 1392) a heap of
 * three at its back right, two on its floor between the rests' stack, the dishes' lip and the rim, the third on them (they were drawn past
 * the tray's edge, the farthest 11 cm out from its middle) */
const CH_BALL = [[0.04, -0.045, 0], [0.058, -0.018, 0], [0.049, -0.0315, 0.025]] as const
const chBallSpot = (tn: { at: THREE.Vector3; yaw: number }, j: number, out: THREE.Vector3) => {
  const b = CH_BALL[Math.min(j, CH_BALL.length - 1)], c = Math.cos(tn.yaw), s = Math.sin(tn.yaw)
  return out.set(tn.at.x + c * b[0] + s * b[1], tn.at.y + 0.006 + b[2], tn.at.z - s * b[0] + c * b[1])
}
/** every copy of an instanced mesh put away (drawn as nothing) */
const hideAll = (m: THREE.InstancedMesh) => { for (let i = 0; i < m.count; i++) m.setMatrixAt(i, HIDE_M); m.instanceMatrix.needsUpdate = true }
const STAFF_PASS = { on: true }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __staffPass: STAFF_PASS })
/** (item 1133) how long a customer looks round at the server bringing their food (ms) */
const LOOK_UP_MS = 1800
/** (item 1134) how far from the till's place a takeaway's gone before it's free for the next (a body's width and a little) */
const TILL_CLEAR = 0.45
/** (item 1403) how far one let in out of turn keeps off whoever's waiting in the corner, on their way from the door up to the till and back (guestbar/service's
 * TAKEOUT_WAIT: in and out down the door's side): straight from the door to it they went by 0.40 from them, their heads (a good 0.3 round) in each other */
const CUT_CLEAR = 0.5
/** (item 1403) the way round the corner for one let in out of turn: where the straight way from the door to the till comes nearest the corner, put out from it
 * to CUT_CLEAR (none if it's that far off already) */
function cutBy(door: THREE.Vector3, to: THREE.Vector3, corner: THREE.Vector3) {
  const d = to.clone().sub(door).setY(0), len = d.length()
  if (len < 1e-6) return null
  d.divideScalar(len)
  const near = door.clone().addScaledVector(d, Math.max(0, Math.min(len, corner.clone().sub(door).setY(0).dot(d)))).setY(0)
  const off = near.clone().sub(corner).setY(0), gap = off.length()
  return gap >= CUT_CLEAR || gap < 1e-6 ? null : near.addScaledVector(off.divideScalar(gap), CUT_CLEAR - gap)
}
/** (item 1133) those in the till's line this frame (or on their way to it, the till busy), the line's order kept in tillLine */
const LINE_NOW = new Set<number>()
/** (item 1495) those first in the till's line who've set off down to the genkan's step for their shoes, the till soon free (game/guests/tillQueue's `going`) */
const LINE_GOING = new Set<number>()
/** (item 1495) those in the till's line still up in the room this frame, their shoes not on yet (waiting there for it, on their way to where it waits, or
 * down to the step), and how long till they're off down for their shoes, game seconds (Infinity: not to be told); ROOM_UP the frame before's: those done
 * after them sit on till everyone in it's about to (roomSoon), and each waits a body's length back from the step for each in it before them
 * (game/guests/tillQueue's upAhead) */
const ROOM_NOW = new Map<number, number>(), ROOM_UP = new Map<number, number>()
/** (item 1495) those held at the genkan's step in their shoes this frame, the till not free yet (the step theirs meanwhile): they don't step aside, those going
 * by go round them. Stepping aside for a takeaway on its way to the till, they went over against the shoe cupboard, its cubbies nearest the step 0.09 off,
 * their hands in it up to 0.10 (leavers' hand frames in it a thousand, twice as fast: 65 before the item, two runs; 112 stepping aside there, most of them one
 * stood 8 s through a takeaway's turn; 32 not) */
const STEP_WAIT = new Set<number>()
/** (item 1495) how long before the one up in the room goes down for their shoes those done get up off their seats, game seconds: about as long as getting
 * up and over to where they'd wait (2.2–4 from the bar's stools, measured), so they're at its front as it's left. Got up once they had gone down, the till
 * stood empty while they came over: from done to paying at it 12.4 → 16.5 s (page seconds, twice as fast, three runs each). Up this long ahead, by how many
 * were to pay before them: 0, 6.7 s; 1, 10.5; 2, 22.7 (before the item, five runs: 8.1, 11.4, 17.9; the till handed on in 1.8 s against 0.8, the next
 * waiting on those coming in at the step) */
const ROOM_UP_S = 4
/** (item 1495) everyone up in the room for the till about to go down for their shoes (within ROOM_UP_S): the frame before (ROOM_UP), and so far this frame */
function roomSoon() {
  for (const t of ROOM_UP.values()) if (t > ROOM_UP_S) return false
  for (const t of ROOM_NOW.values()) if (t > ROOM_UP_S) return false
  return true
}
/** (item 1495) the genkan's step as those at it go on this frame: who's on it and how long till they're off it, who's first in line for it and how long their
 * turn will be from where they stand (seconds; GuestBar3D's stepFree has the frame before's) */
const STEP_NOW = { by: -1, in: 0, front: -1, frontIn: 0 }
/** (item 1495) one walked this frame, `left` (seconds) from off the genkan's step: theirs, or they're first in line for it */
function stepLeft(id: number, left: number) {
  if (STEP_TURN.by === id) { STEP_NOW.by = id; STEP_NOW.in = Math.max(0, left) }
  else if (STEP_TURN.line[0] === id) { STEP_NOW.front = id; STEP_NOW.frontIn = Math.max(0, left) }
}
