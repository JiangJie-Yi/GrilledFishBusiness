import { KITCHEN_IDS } from '@/data/kitchenDishes'
import { OFF_BENCH, ON_BENCH, VERDICT } from '@/data/talkLines'
import { orderLine, sayNow } from './staff/talkNow'
import { ownerBows } from './staff/ownerBow'
import { cookSeconds, sideAllowed } from '@/game/kitchen/station'
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { SKEWER_POOL, skewerTotal, takeSkewer, usedSkewer, washAll } from '@/game/kitchen/skewers'
import { warmToEat } from '@/game/service/plates'
import { layPlate, putKinds } from '@/game/service/plateKinds'
import { BOWL_WIDE, bowlRest, TONG_S, TONG_TAKE_S, TRAY_WIDE, trayPlace } from '@/game/service/tray'
import { CALM_ASK, CAT_FEED, CAT_MEAL, KITCHEN, FIRE_FLARE, FUMING, KAKUBAT, SEEN, SELF_GRILL, PLATE_DISHES, seenLately } from './bar'
import { SHELLED, TEETH, biteOnly } from './roasting/foodLook'
import { clearLay, eatLaid, laidPositions, layState, planLay, stepLay } from './roasting/plateLay'
import { asModel, drawRod, fitRod, holdRod, rodClear, rodIn, toPierce, turnOnRod } from './roasting/rod'
import { atHolder, pushInTurn, readyByThemselves, toTheBoard } from './roasting/boardHands'
import { standAtFire, type Stand } from './roasting/standing'
import { dishTitle, type DishName } from '@/game/service/plateTip'
import { GRILL_MOST, grillDue, grillFish, grillHad, grillOffAt, grillPlanAt, type GrillPlan } from '@/game/kitchen/selfGrill'
import { CAT_OFF_AT, catFishOf } from '@/game/world/catMeal'
import { FISH_WORLD } from './guestbar/catFish'
import { tasteVerdict, type TasteVerdict } from '@/data/bossLines'
import { calmedIn, CALM_LEAST, EASED_MS, EASED_STEPS, easedFace, walksOut, type Eased } from '@/game/guests/calmServe'
import { calmKind } from './guestbar/calmRun'
import { servedSince } from '@/game/service/waterServe'
import { WATER_SERVE } from './decor/waterServeState'
import { HEARTH_LAMP } from './decor/hearthLamp'
import { musicBuffs } from '@/game/world/music'
import { feltWait } from '@/game/world/tvWatch'
import { careGot } from '@/game/staff/nerve'
import { AIR, sitInSmoke, smokeOf, smokeSatIn, smokySaysAt } from '@/game/world/air'
import { PROP_TALK } from '@/data/calmLines'
import { SkewerStore } from '@/shops/grill/kitchen/SkewerStore'
import { LedgeLids } from '@/shops/grill/kitchen/LedgeLids'
import { lidsTouch } from '@/shops/grill/kitchen/lidsStore'
import { handsNow, handsTick, handsToday, onHands } from '@/shops/grill/kitchen/hearthHands'
import { OrderRail } from '@/shops/grill/kitchen/orderRail'
import { Torch } from '@/shops/grill/kitchen/torch'
import { BossTongs, TONGS_AIM } from '@/shops/grill/staff/bossTongs'
import { TORCH, TORCH_KEY } from '@/shops/grill/kitchen/torchJob'
import { KINDLED } from '@/shops/grill/kitchen/kindled'
import { type Along, isRed, kindleStep, litOf, litShare, quench, quickOf, RED, SPLASH_R, touchesOf, type Touch } from '@/game/kitchen/kindle'
import { clinkSound, pierceSound } from '@/shops/grill/sounds/skewerSound'
import { sizzleBurst } from '@/shops/grill/sounds/restroomSound'
import { BONES_GEO, HEAD_GEO, BONE_MAT } from '@/shops/grill/kitchen/fishBones'
import { SMOKE_GRIPE, WAIT_GRIPE_AT, type Gripe } from '@/game/guests/reputation'
import { faceOf, nextWaitShare, type FaceIn } from '@/game/guests/guestFace'
import { BASE_MATERIAL } from '@/scene/render/baseMaterial'
import { SOFT_DOT } from '@/scene/effects/softDot'
import { useGLTF } from '@react-three/drei'
import { Html } from '@/scene/interact/Html'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { glowOnly } from '@/scene/interact/hoverGlow'
import { solidBefore, takesPress } from '@/scene/interact/pickable'
import { eatClick } from '@/scene/interact/eatClick'
import { VIEW_NOW } from '@/scene/kit/viewNow'
import { modeOf, showsProgress } from '@/game/kitchen/mode'
import { dishCap, FLOWS, hourGap, wantOf, type FlowKind } from '@/game/guests/flow'
import { REGULARS_DAY } from '@/game/guests/acquaint'
import { wakeFirst } from '@/game/guests/benchDoze'
import { businessDay, flowFor, rainAt, showerGap, stormTakeaway, typhoonPhone, weatherOf } from '@/game/world/weather'
import { CROWD_ALL, crowdCap, crowdMask, mayComeIn, type CrowdIn } from '@/game/guests/crowdCap'
import { cameIn, gapAfter, OPENS_WITH, openersOf, opensWith } from '@/game/guests/doorLine'
import { setCrowdNow } from '@/ui/kit/crowdStore'
import { stampBuffs } from '@/ui/kit/stampStore'
import { alongWay, burntOn, CHUNK_R, COAL_MAX, COAL_PER_ADD, crumble, glowingFor, keepBurning, type Lay, NET_AT, NET_TURN, pieceOf, roomFor, settlePieces, throwForce, wayOver } from '@/game/kitchen/coalPile'
import { bears, bedStick, lastsFor, nextPlace, settleBed, type Size } from '@/game/kitchen/coalTower'
import { BlobShadow } from '@/scene/effects/BlobShadow'
import { GAME_SPEED, tick } from '@/scene/kit/speed'
import { CHEFS } from '@/data/chefs'
import { LINES, leftLine } from '@/data/lines'
import { steady } from '@/scene/kit/steadyProps'
import { PLACE_BUSY } from '@/scene/people/crewActing'
import { StaffFigure, StaffWarm } from '@/scene/people/StaffFigure'
import { coalAwaited, coalPace, coalStep, coalTakesRound, FIRE_LOW, fireCall, ownersCoal, coalMarkOf, FIRE_COLD, KINDLED_BY, KINDLING, laidBy, lightStep, lightTo, LIT, LIGHT_AT, HOT_AT, keptRate, roastRate } from '@/game/kitchen/fireTend'
import { inSight, looksSoon, nextTrip, seenStep, TEND_AT, tendOf, UNSEEN } from '@/game/kitchen/chefFlow'
import { cookAgain, nothingLeft, without } from '@/game/kitchen/cookAgain'
import { netFree } from '@/game/kitchen/netSpots'
import { boardColumn, boardRoom, freeRingSlot } from '@/game/kitchen/fireSlots'
import { fetchSays, ordersForCook } from '@/game/kitchen/kitchenCrew'
import { isSpecialEntry, specialNames, specialPull } from '@/game/kitchen/daySpecial'
import { SPECIAL_FISH, type SpecialId } from '@/data/specialFish'
import { MARKET } from './stock/marketNow'
import { mealOn, SPECIAL } from './stock/specialNow'
import { MEAL } from './kitchen/mealNow'
import { entryPull, mainPull, pickOrders, takesAt, tooDear } from '@/game/kitchen/orderPick'
import { occasionOf, TREAT_IDS, treatIn, treatPull, TREATS, treatsOf } from '@/game/guests/purse'
import { sayRare, treatServed } from './guestbar/treatServed'
import { pullOf as foodPull } from '@/data/appeal'
import { CALLED_IN_MS, WALK_SEND_MS, type TicketKind, type TicketLine } from '@/game/kitchen/orderTickets'
import { addWares, leftBehind, noWares, wareCount } from '@/game/service/ware'
import { coalCharge, fairPrice, takesOf } from '@/game/money/economy'
import { getClock, minutesNow } from '@/ui/kit/clockStore'
import { crewAnswer, crewCharmed, crewEcho, crewPraised, crewRice } from '@/shops/grill/staff/crewTalk'
import { riceDoes, riceGone, riceWord } from '@/shops/grill/kitchen/riceServed'
import { riceNow } from '@/shops/grill/kitchen/riceStore'
import { RICE_STOCK, riceIn } from '@/game/kitchen/riceKinds'
import { charmOrders } from '@/data/charmLines'
import { charmMore, charmSold, dishesWith, hasMore, passesBy, PULL } from '@/game/staff/charm'
import { hasDish, isDish, sideChance } from '@/game/kitchen/sides'
import { foodLeftOf, okawariChance, thinksOfOkawari } from '@/game/guests/okawari'
import { leftOf as riceLeftOf } from './kitchen/SideBowls'
import { ateAll, atMeal, eatenAfter, gaveUpOnNext, holdsOn, overstayed, seenState, sideTill, stalls, theirsToEat, type Stall } from '@/game/guests/stay'
import { MEALS, endPiece, sidesLeft } from '@/game/guests/meal'
import { beginMeal, clearBones, dropMorsel, eatPiece, offPlate, putDown, sweepMorsels } from './roasting/morsel'
import { eatsUp, leftOf, quartersOf, saysLeft } from '@/game/guests/leftovers'
import { CHOP_HOLDS, chopsMoving } from '@/game/guests/chopHold'
import { RICE_SIDE, riceName } from '@/data/sides'
import { SOUP_SERVE_S, SOUP_SIDE, soupReady, takeBowl } from '@/game/kitchen/soup'
import { SAKE_SERVE_S, SAKE_SIDE, SAKE_WAIT_S } from '@/game/kitchen/sakeStand'
import { sideChance as sakeChance } from '@/game/kitchen/sakeTasting'
import { seasonSound, sprinkleTick } from '@/shops/grill/sounds/seasonSound'
import { tasteHeard } from '@/shops/grill/sounds/chewSound'
import { bitten, feelOf, munch, TASTE_S, tasteBites, tasteLift } from '@/game/guests/chew'
import { comesIn, patienceIn, roomMood } from '@/game/world/roomLights'
import { getLights } from '@/scene/render/lightsStore'
import { canRide, comesAlone, comesAt, drinksAlcohol, familyShare, isChild, isPupil, kindOf, LATE_MORE, pastHour, sexOf, TEETOTAL, WITH_CHILD } from '@/data/guests'
import { MATES_SHARE, mateOf } from '@/game/guests/dress'
import { appetite, likes, worthTo } from '@/game/guests/tastes'
import { OWN_SAT, ownPool, soberly } from '@/game/guests/ownTalk'
import { BENTO_BOX, boxMissing, takeawayUses } from '@/game/stock/consumables'
import { TAKEOUT_MAX, takeoutGap, takeoutSize, type OrderBy, type TakeoutOrder } from '@/game/guests/takeout'
import { dinersFirst, eachMin, EACH_OF, FED_LATE, gapOf, lateFate, SEATS_GAP, SEATS_TAKE, SEATS_TOLD, takesOrder, TURNED_MOST, wantedOf } from '@/game/guests/lastOrders'
import { allPacked, BOX_CELL, boxFor, boxSize, cedarPlan, packOf, SET_CROWD_LEAST, setCellOf, settleTiers, TAKEOUT_FOOD } from '@/game/guests/takeoutPack'
import { hasCome, orderBy, PREP_MIN, readyIn, SENT_S, stateAs, type Names } from '@/game/guests/phoneOrders'
import { platformOf } from '@/data/platforms'
import { phoneList, phoneMark, phonePaused, phoneRung } from '@/ui/kit/phoneStore'
import { ticketCross, ticketDown, ticketDraft, ticketIn, ticketKeep, ticketSend } from '@/ui/kit/ticketStore'
import { PHONE } from '@/shops/grill/till/phoneState'
import { tabTotal } from '@/game/money/till'
import { CLOSE_AT, onlyAway, OPEN_AT, takesAway } from '@/game/world/hours'
import { hhmm } from '@/game/world/clock'
import { DISHES, type Seasoning, PULL_LEAST } from '@/data/menu'
import { findItem, partName, type Seasoning as Dab } from '@/data/recipes'
import { tipIn } from '@/data/tipText'
import { bestStage, PAIRING, PAIRING_DEFAULT, stageOf as seasonStage, timingLoss } from '@/game/kitchen/taste'
import type { Step } from '@/game/types'
import { CRATE, DECOR, Decor, backToCrate, liftFromCrate, takeFromCrate, type Held } from '@/shops/grill/decor/Decor'
import { BENCH_COMING, BOARD, COAL_BRIDGE, COAL_ROUND, COAL_STICKS, IRONS, SAKE, SAKE_AT, SAKE_MIN, SAKE_SEATS, SAKE_TASTED, SOUP, SOUP_SEATS, SHRINE_FLOWERS, WC_GRUMBLE, TAKEOUT, TAKEOUT_NIGHT, RIDERS, GUEST_BILLS, TAKEOUT_SPOT, SERVE_COUNTER, barToFire, BENCH, BENCH_SEATS, BENCH_WAIT, PULLED } from './bar'
import { coalCatch, fireAmbience } from '@/shops/grill/sounds/fireAmbience'
import { panOf } from '@/scene/interact/sfx'
import { tl } from '@/data/i18n'
import { fireSound } from '@/game/kitchen/fireSound'
import { flowerBuffs } from '@/game/world/shrineFlowers'
import { BOSS_TASTE } from '@/shops/grill/staff/Boss'
import { MODEL_LEN, MODEL_R, useBinchotan } from '@/shops/grill/kitchen/binchotanModel'
import { coalLayer, lieOf, lieTo, rollOf, slipOff, slipOn, stickLook, TOWER, type Slip, type StickLook } from '@/shops/grill/kitchen/coalLayer'
import { offsetOf, positionOf, settleOffset, useEditSel } from './edit'
import { figureCursorOn, setTip } from '@/scene/interact/hoverTip'
import { EditBlock } from '@/shops/grill/editor/Movable'
import { crowdFor, fillsPlatter, plateFor, plateSpotFor, platterHolds, servedBoost, takenAway, type PlateSpot } from '@/game/service/plateSize'
import { CREW_LOAD, CREW_SPOTS, GAZE, ON_DUTY, paceOfStaff, SHOP, LATE, LAST_CALL, RATING_FLOW, STAFF_TALK, MUSIC, CROWD } from '@/game/world/shopState'
import { crewWord, echoAfter, guestBreath, guestPace } from '@/game/world/speechPace'
import { askMotion } from '@/game/guests/motion'
import { doesCue, nodsToEcho } from '@/game/guests/motionCues'
import { loadOf } from '@/game/staff/crewMood'
import { atHisFire, fireLeft, KITCHEN_SLID, DASHING, FED, SIDE_EATING, OWNER_DUE, CARRIED_NODES, OWNER_OUT, SEATS_SAT, type ReadyPlate, ON_ITS_WAY, IN_HAND, EAT_PHASE, EAT_FEEL, PLATE_FACES, SAY_SEATED, BOWLS, RICE_AGAIN, RICE_SEATS, SIDE_SALE, FIRE_TEND, SKEWERS, CHOPS_USED, CHOPS_OFF, SEAT_LEFT, SEATS_UNCLEARED, GRIPES, gripe, meterWater, SUPPLIES, SICK, PLATING, READY_SLOTS, PLATES_OUT, PLATER_OUT, HELPER_OUT, OWNER_GRILL, FETCHER, SEAT_STICKS, SEAT_BONES, SEAT_SCRAPS, GUEST_DRANK, WHOLE_FISH, ALONG, drinkFor, hintCursor, PLATES_SET, SEATS_TAKEN, SERVICE, PANTRY, GRILL_COUNTERS, GRILL_OFFSET, GRILL_SCALE, GRILL_SEATS, FIRE_SHIFT, KITCHEN_DROP, LAY, toGrillScene, COOK_NOTCH, SOUS_NOTCH, seatTurn, seatLabel, LOW_RACK, PLATE_RACK } from './bar'
import { freshFactor, sickChance, stalestOf } from '@/game/stock/freshness'
import { NO_POINTER, zr } from '@/scene/interact/htmlProps'
import { GAZE_AT, baseName, SIDE_LEAD, SIDE_MOST, TURN_AT, TURN_S, FIRE_SIDE, FIRE_INV, DONE_TINT, BURNT_TINT, CHAR_START, CHAR_FULL, FACE_CAMERA, SIPS, SOUP_TASTE, DISH_TASTE, RICE_WORD_MS, FAN_GAIN, FAN_MAX, FAN_FADE, FAN_RISE, FAN_BURN, FIRE_FANNED_MAX, FAN_OVER_BURN, SIDE_EAT_S, FLIGHT_SECONDS, PIERCE_MS, LAY_DIR, STACK_DIR, ON_BOARD, ONE, PLATE_R, SLOT_GAP, PER_LAYER, PER_PLATE, ASH_GAIN, ASH_TINT, PLATE_STEP, DISH_TOP, BASKET_TOP, CONTAINER_TIP, SHELL_TIP, BOWL_TOP, BOWL_R, FATTY, FLARES, underLamp, TRAY_REST, TRAY_SIDE, TRAY_OFF, TONG_LEN, TONG_REST_OUT, TONG_LIE, TONG_LIFT_S, TONG_BACK_S, TONG_WAIT_MS, type TongPhase, TONG_X, TONG_Y, TONG_Z, TONG_M, TONG_QR, TONG_QU, TONG_AT, TONG_REST_TIP, BONE_SCALE, BONES_TIP, BOWL_PUSH, BOWL_RIM, EDIT_PIECES, DRAG_PIECES, PLATE_TOP, EAT_SECONDS, GUEST_EAT_SECONDS, BITES_PER_PIECE, UP, ZERO, SIZZLE_AT, HAND_OFFSET, BUCKET_SCALE, BIN_R, ROD_WS, TRASH_R, TRASH_H, FLOOR_BUCKET, FLOOR_TRASH, BALL_OVER, IN_FRONT } from './roasting/tuning'
import { type Guest, MAX_SEATED, COUPLE_HIM, COUPLE_HER, PATIENCE } from './roasting/guests'
import { tvEased, tvRound } from './roasting/tvRound'
import { blessEasedOf, blessRound, wasBlessed } from './roasting/blessRound'
import { blessBuffs, blessDish, blessPull } from '@/game/play/blessing'
import { BAR_SEATS, BAR_AT_SCENE, BAR_FOOD_SCALE, PLATING_FRAME, SKEWER_SCALE, SKEWER_DROP, skewerHolderAt, skewerUsedAt, PLATING_DIR, readyFoodAt, TURN_Q, LOW_AT, REST_RAY, REST_STALE, TRAY_SPOT, TRAY_REST_MS, REST_SIDE, REST_ACROSS, REST_LONG, REST_ROLL, REST_BOX, drawnUp, seatFoodAt, HOVER_GLOW, PLATE_MIDDLE } from './roasting/barPlaces'
import { coalClink } from './roasting/sounds'
import { WhenHeld, type Piece, type TagState, stageOf, Plate, type RoastingProps } from './roasting/piece'
import { FoodWasteBin } from './roasting/bins'
import { TRAY_ROWS, TRAY_CAP, LOOSE_CAP, TRAY_COL, RAW_DISH_CAP, RAW_DISH_R, TRAY_W, TRAY_D, BOX_R, BOX_SPOT, LEDGE_L, FAN_PEG, FAN_DROP, FIXED, FIXED_ON_TOP, POP_FEED, WISP_FEED, STEAM_FROM, PopWords, Wisps } from './roasting/pops'
import { PIT_SCALE, PIT_TALL, EmberBed, UP_AXIS, COAL_LAST_S, COAL_HOLD_S, PIT_LIFT, BED_TURN, OLD_HEARTH, PIT_PARTS, SIDE_SAY_MS, RING_CLEAR, clearOfHearth, overSousBay } from './roasting/hearth'
import { HearthBed } from './roasting/hearthBed'
import { HearthTools } from './roasting/hearthTools'
import { bedReady, bedSeenTo, cookedOne, handfulDue, handfulThrown, HEARTH, hearthHis, hearthHours } from './kitchen/hearthStore'
import { STICKS_MOST, type Lying } from '@/game/kitchen/hearthPrep'
import { fireCleared } from '@/data/hearthText'
import type { Q4, V3 } from '@/game/staff/keyed'
import { SALT } from '@/game/kitchen/hearthBox'
import { Bar } from './roasting/bar'
import { BOARD_COOK_AT, COOK_TABLE, CHEF_AT, SOUS_STEP_AT, SOUS_STEP_YAW } from './roasting/kitchen'
import { CHEF_TRIP, CHEF_CARRY, toRingPlace, crewPlaces } from './roasting/crew'
import { ofTrial, takeForTrial, trialFetching, trialsPiece, trialTick, trialToFire } from './roasting/trialKitchen'
import { TRIAL, trialAt, trialOver } from './kitchen/trial'
import { dabsInTurn, TRIAL_OFF_AT } from '@/game/kitchen/trialRun'
import { hurry } from './roasting/rush'
import { alongOf, carryInTongs, dropIt, homeward, leaveOff, SEARING, searsNow, takeUp, teethNow } from './roasting/tongsCarry'
import { CHEF_TURN, glance, leaveTurn, lookIn, nextTurn, noneDue, turnDue, turning, turnLate, turnsFirst, turnWay } from './roasting/turnOver'
import { SALT_SNOW, SaltSnow } from './roasting/saltSnow'
import { SHOWN, DABBING, dabFrom, dabTop, handDabs, inHisHand, OVER_FIRE, putOn, type Spice } from './roasting/handDabs'
import { hearthSound } from './sounds/hearthSound'
import { askDab, dabOn, dabWaits, inAir, letUp, type DabLot } from '@/game/staff/dabs'
import { BOUT, busyOf, flankLead, offFirst, roundAt, saltFor } from '@/game/staff/fireActs'
import { comesOff, dueLong, isDue, leftPace, outOfHeat, takenFrom } from '@/game/staff/ownerDue'
import { CrewWalk } from './roasting/crewWalk'
import { doneIn, goesWith, nextTo, offWith, twoPlaces } from '@/game/kitchen/handful'
import { alsoTake, goOff, goOn, toBeLifted } from './roasting/handful'
import { TOP_AT } from './roasting/hearthGuard'
import { ASH_TIDY, IRONS_S, RAKED_AT, TIDY_GAIN, CookTable } from './roasting/cookTable'
import { bringArms, heldAt, heldDir, layDown, layFrom, layHands, type HeldBox } from './roasting/inArms'
import { settleIn } from './roasting/basketRest'
import { allDown, laidArc } from '@/game/kitchen/armful'
import { EditProxy } from './roasting/barTableware'
import { NotchStep } from './roasting/notchStep'
import { BossBedWays, BossFuton, BossSpot } from './roasting/bossBed'
import { Tray, PinchHand } from './roasting/tray'
import { DISH_R, DISH_STEP, BASKET_R, BASKET_SIZE, basketScale, BASKET_STEP, GRAINS, DAB_EVERY, DAB_FIRST, toolAction, RINGS, RING_LIFE, BOUNCE_TIME, BOUNCE, GRAIN_COLORS, DABS, DAB, TOOL_NAMES, LAYER_HEIGHT } from './roasting/tools'
import { SideDish } from './roasting/sideDish'
import { BOX_TIER, tierOf, TakeoutBox, TasteBowl } from './roasting/takeout'
import { SET_Z, SetBoxes } from './roasting/setBento'
import { TRAY_SWAP, KAKU, ServeTongs, Basket } from './roasting/serving'
import { type Looks, EYE_LOOKS, addCharring, MAX_BITES, newBites, biteOutline, warmCharring, ledgeCopy, inkOneLine, isFoil, PULL_MS, PULL_OUT, seeded, crumpleFoil } from './roasting/pieceLook'
import { SEAT_MARKS } from './guestbar/seats'
import { HOOD_DUTY } from '@/game/kitchen/hoodDuty'
import { STONE_CANDLE } from './guestbar/candleParts'
import { STOOLS_HELD } from './guestbar/stoolsHeld'
import { boardLook, boardPicks } from './guestbar/menuRead'



/**
 * Roasting over the fire: each skewer browns as it cooks (raw → half → done → slowly charring), shows a tag above
 * it, glows under the pointer, and a click on the tag or the food lifts it off the fire onto the plate.
 * Rendered as a sibling after <Dish>, so its per-frame transforms land after Dish's pop-in animation, and it picks
 * up the extra portions Dish clones in as they appear.
 */
/** the last number given a piece, its face kept on the plate under it (roasting/barPlaces' REST_STALE) */
let REST_HID = 0
/** (item 1148) when each plate at the plating place first had its server stood there for it (tongStep: the owner not come to lift its food
 * over TONG_WAIT_MS on, the tray's tongs lift it by themselves); and the item's dev switch (`__staffTongs.on = false`: the tongs for the
 * server waiting there, by themselves, as before) */
const TONG_WAITED = new WeakMap<ReadyPlate, number>()
const STAFF_TONGS = { on: true }
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __staffTongs?: typeof STAFF_TONGS }).__staffTongs = STAFF_TONGS
/** how many times the shop has opened since the page was loaded (each opening draws the next pattern of trade) */
const OPENINGS = { n: 0 }
/** a session of trade, on the shop's clock (runGuests counts 0.8 a beat): what the day's pattern is laid over */
const SESSION_LEN = 420
/** (item 1539) the tickets of those sat at the bar (the takeaways' are kept with their orders) */
const SEAT_TICKETS: readonly TicketKind[] = ['seat']
/** (item 1539) a takeaway order's ticket as last marked: how much of it was packed and set out with it (-1 taken down), so it's marked
 * again only as that changes, not every step */
const TICKET_MARK = new WeakMap<object, number>()

/** (item 374) drawn again only when what it's given has really changed: the page drew it about three times a second while the shop's open,
 * handing it its callbacks made afresh and its servings, crew and names as new objects of the same values, and everything under it that
 * isn't memoised with it (scene/steadyProps: each callback a steady one calling the latest, each value kept while it's alike) */
export const Roasting = steady(RoastingImpl)
/** (item 804, the Origin window's list of the garbage: the fire's frame, things made for it every frame) the fire's place, for its sound */
const FIRE_ROOT_AT = new THREE.Vector3()
/** (item 1118) a customer's seat as they complain of the wait, where the staff near it hear it */
const GRIPE_AT = new THREE.Vector3()
/** (item 1560) one customer's visit as it stands, for their face (game/guests/guestFace), filled in turn for each */
const FACE_IN: FaceIn = { walkedOut: false, taste: null, waited: 0, fuming: 0, nextWait: 0 }
/** (item 1333, the owner's 「食物比例真的太小了」, item 272 again) how big each piece is served against its size over the fire: that size (item 1831:
 * the plates are as big as the food needs, game/plateSize), or as much smaller as its plate needs (servedBoost for its length, width and
 * thickness), measured once for each piece from what's drawn of it (its food, not its stick) in its own frame (not as it's turned or sized as
 * it lies), times its model's own size on each axis (`home`: a menu item's, Dish's, its jitter in it: measured once for each kind, a kind's
 * first portion 0.78 of its model's size had all after it served 1.28 too long) */
const SERVED_FIT = new WeakMap<THREE.Object3D, number>()
/** (dev: each kind's last, for the console and the probes) */
const SERVED_FIT_BY_ID = new Map<string, number>()
/** (dev, item 1333: how each piece was placed on its plate as it was served (serveTo): the order planned from, how big it's served on it
 * (crowdFor), its food's middle off its origin and half its size (servedLie's LIE), and its origin's place (p.spot), for the probes) */
const SERVED_LIE_BY_KEY = new Map<string, { orders: string[]; k: number; crowd: number; lie: number[] | null; spot: PlateSpot; q: number[]; box: number[] | null; scale: number[] | null }>()
const FIT_INV = new THREE.Matrix4(), FIT_M = new THREE.Matrix4(), FIT_BOX = new THREE.Box3(), FIT_ONE = new THREE.Box3(), FIT_V = new THREE.Vector3()
const FIT_SIZE: [number, number, number] = [0, 0, 0]
/** (item 1333) what's drawn of its food in its own frame (a box, servedFit's) and how big that's served on each axis (the bar's metres to
 * its own units: its model's own size (`home`) times BAR_FOOD_SCALE and its boost), for how it lies on its plate (servedLie) */
const SERVED_BOX = new WeakMap<THREE.Object3D, { box: THREE.Box3; k: THREE.Vector3 }>()
/** (item 1333) servedLie's: its food's middle off its own origin across its plate and along it, and half its size each way (the bar's
 * metres, at its plate's full size) */
const LIE = [0, 0, 0, 0]
const LIE_V = new THREE.Vector3()
/** (flatQ's: the way across, straight down, and the frame laid in) */
const FLAT_Z = new THREE.Vector3(), FLAT_DOWN = new THREE.Vector3(0, -1, 0), FLAT_M = new THREE.Matrix4()
/** (item 1995) where the cat's fish is on the cat's plate: its piece's own origin, in the fire's frame (Roasting's containerAt 'cat') */
const CAT_SPOT = new THREE.Vector3()
const CAT_M = new THREE.Matrix4(), CAT_C = new THREE.Vector3(), CAT_FP = new THREE.Vector3(), CAT_FS = new THREE.Vector3(), CAT_PS = new THREE.Vector3(), CAT_FQ = new THREE.Quaternion(), CAT_NQ = new THREE.Quaternion()
/** (item 1995) how long its food is in the world as it's drawn at the fire's size (`home`, its model's own size) */
function foodLong(p: Piece, home: THREE.Vector3 | undefined) {
  const m = p.food[0], f = p.node.parent
  if (!m?.geometry || !f) return 0
  if (!m.geometry.boundingBox) m.geometry.computeBoundingBox()
  p.node.updateWorldMatrix(true, true)
  CAT_M.copy(p.node.matrixWorld).invert().multiply(m.matrixWorld).decompose(CAT_FP, CAT_FQ, CAT_FS)
  m.geometry.boundingBox!.getSize(CAT_C)
  return Math.max(CAT_C.x, CAT_C.y, CAT_C.z) * CAT_FS.x * (home?.x ?? 1) * f.getWorldScale(CAT_PS).x
}
/**
 * (item 1995) `p` lying on the cat's plate as the cat's copy of it will (guestbar/catFish, which it's swapped for there): its food's middle and turn CAT_MEAL.plate's; into CAT_SPOT its origin's place, `q` its
 * turn, in the fire's frame. The dish's fish lies along its rod head first to its own -x; catFish's frame has it to +x: half a turn about its height
 */
function layForCat(p: Piece, home: THREE.Vector3 | undefined, q: THREE.Quaternion, plate: { on: boolean; at: THREE.Vector3; q: THREE.Quaternion } = CAT_MEAL.plate) {
  const m = p.food[0], f = p.node.parent
  if (!m?.geometry || !f || !plate.on) return false
  if (!foodLong(p, home)) return false
  m.geometry.boundingBox!.getCenter(CAT_C).multiply(CAT_FS).applyQuaternion(CAT_FQ).add(CAT_FP)
  // (its node's turn in the world, then its origin off its food's middle by that)
  CAT_NQ.copy(plate.q).multiply(q.setFromAxisAngle(UP, Math.PI)).multiply(CAT_FQ.invert())
  CAT_C.multiplyScalar((home?.x ?? 1) * CAT_PS.x * (p.forCat ?? 1)).applyQuaternion(CAT_NQ)
  f.worldToLocal(CAT_SPOT.copy(plate.at).sub(CAT_C))
  q.copy(f.getWorldQuaternion(CAT_FQ).invert()).multiply(CAT_NQ)
  return true
}
function servedFit(p: Piece, home: THREE.Vector3 | undefined) {
  const known = SERVED_FIT.get(p.node)
  if (known !== undefined) return known
  p.node.updateWorldMatrix(true, true)
  FIT_INV.copy(p.node.matrixWorld).invert()
  FIT_BOX.makeEmpty()
  for (const m of p.food) {
    // (a potato's own size, not its foil's: shut in it it's thicker than it's ever served)
    if (!m.visible || !m.geometry || isFoil(m.material as THREE.Material)) continue
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox()
    FIT_BOX.union(FIT_ONE.copy(m.geometry.boundingBox!).applyMatrix4(FIT_M.multiplyMatrices(FIT_INV, m.matrixWorld)))
  }
  // (nothing of it drawn yet: measured the next frame)
  if (FIT_BOX.isEmpty()) return 1
  FIT_BOX.getSize(FIT_V)
  if (home) FIT_V.multiply(home)
  FIT_V.multiplyScalar(BAR_FOOD_SCALE / GRILL_SCALE)
  FIT_SIZE[0] = FIT_V.x; FIT_SIZE[1] = FIT_V.y; FIT_SIZE[2] = FIT_V.z
  FIT_SIZE.sort((a, b) => b - a)
  const fit = servedBoost(p.id, FIT_SIZE)
  SERVED_FIT.set(p.node, fit)
  SERVED_BOX.set(p.node, { box: FIT_BOX.clone(), k: (home ? home.clone() : new THREE.Vector3(1, 1, 1)).multiplyScalar((BAR_FOOD_SCALE / GRILL_SCALE) * fit) })
  if (import.meta.env.DEV) SERVED_FIT_BY_ID.set(p.id, fit)
  return fit
}
/** (item 1333) how a piece's food lies on its plate, turned `q` (flatQ's, as it's plated), in LIE: its middle off its own origin across the
 * plate and along it, and half its size each way (the bar's metres, at its plate's full size). A skewer's origin is at its stick's end, 6 cm
 * off the middle of its food, and a fillet lies a little askew: placed by its origin, an eggplant lay 6.5 cm toward its plate's end and a
 * squid 1.4 cm over it (tests/e2e/_plate1333.mjs). From its food's every vertex drawn, turned so (once, as it's served): its box's corners
 * turned stood out past it where it lies askew in its own frame (a pork belly skewer's meat at a slant to its stick's axes: 8.8 cm across
 * the plate for its 4.0, and kept that far in off the plate's edge it lay half over the eggplant beside it; tests/e2e/_lie1333b.mjs). False
 * till it's measured (servedFit) */
function servedLie(p: Piece, q: THREE.Quaternion): boolean {
  const it = SERVED_BOX.get(p.node)
  if (!it) return false
  let a0 = Infinity, a1 = -Infinity, l0 = Infinity, l1 = -Infinity
  p.node.updateWorldMatrix(true, true)
  FIT_INV.copy(p.node.matrixWorld).invert()
  for (const m of p.food) {
    const pos = m.visible && !isFoil(m.material as THREE.Material) ? (m.geometry?.attributes?.position as THREE.BufferAttribute | undefined) : undefined
    if (!pos) continue
    // (item 1669: laid out off its stick on its plate, where its chunks will lie (roasting/plateLay), not the stick's line)
    const laid = laidPositions(p, m)
    FIT_M.multiplyMatrices(FIT_INV, m.matrixWorld)
    for (let i = 0; i < pos.count; i++) {
      (laid ? LIE_V.fromArray(laid, 3 * i) : LIE_V.fromBufferAttribute(pos, i)).applyMatrix4(FIT_M).multiply(it.k).applyQuaternion(q)
      const a = LIE_V.dot(PLATING_FRAME.across), l = LIE_V.dot(PLATING_FRAME.dir)
      if (a < a0) a0 = a
      if (a > a1) a1 = a
      if (l < l0) l0 = l
      if (l > l1) l1 = l
    }
  }
  // (nothing of it drawn: its box)
  if (a0 === Infinity) for (let i = 0; i < 8; i++) {
    LIE_V.set(i & 1 ? it.box.max.x : it.box.min.x, i & 2 ? it.box.max.y : it.box.min.y, i & 4 ? it.box.max.z : it.box.min.z).multiply(it.k).applyQuaternion(q)
    const a = LIE_V.dot(PLATING_FRAME.across), l = LIE_V.dot(PLATING_FRAME.dir)
    a0 = Math.min(a0, a); a1 = Math.max(a1, a); l0 = Math.min(l0, l); l1 = Math.max(l1, l)
  }
  LIE[0] = (a0 + a1) / 2; LIE[1] = (l0 + l1) / 2; LIE[2] = (a1 - a0) / 2; LIE[3] = (l1 - l0) / 2
  return true
}
/** (item 1783) lieBox's: a piece's food as it lies in its box, about its own origin: along the box (-LAY), up and across it (ALONG),
 * each way its least and its most */
const SB = [0, 0, 0, 0, 0, 0]
const SB_S = new THREE.Vector3()
/** (item 1783) a rice ball on its side in its box: a face up already as it lies on its plate (item 1831: it stood there), turned a quarter on
 * the spot (its top to the bento's back, its seaweed toward its front) */
const SIDE_Q = new THREE.Quaternion().setFromAxisAngle(UP, Math.PI / 2)
/** (item 1783) how high over its cell's floor a piece's origin is put for its food's underside to come down on it: Roasting's resting has a
 * takeaway's lowest point 37 mm under where it's put (its face 4 cm under, 3 mm over that), and it comes down a millimetre over the floor */
const SET_REST = 0.038
/** (item 1783, dev) how each piece was laid in its takeaway box, for the probes: its place, how big, its origin off its place */
const SET_LAID = new Map<string, { id: string; cell: string; x: number; z: number; c: number; box: number[] | null }>()
/** (item 1783) every point of a piece's food, turned as it lies (lieOut): along the box, up, across it, one after another; kept, grown when
 * a kind has more of them */
let LIE_PTS = new Float32Array(6144)
/**
 * (item 1783) a piece's food as it lies in its takeaway box turned `q`, at its node's size `scale` times `k`, about its own origin: its
 * every vertex drawn into LIE_PTS, as servedLie takes them for a plate (its origin at its stick's end, up to 9 cm off its food's middle; its
 * iron skewer is drawn out once it's down, so isn't counted; nor a potato's foil opened out, nor (`bare`) the foil it's shut in); how many
 */
function lieOut(p: Piece, q: THREE.Quaternion, scale: THREE.Vector3, k: number, bare = false): number {
  let n = 0
  p.node.updateWorldMatrix(true, true)
  FIT_INV.copy(p.node.matrixWorld).invert()
  SB_S.copy(scale).multiplyScalar(k)
  for (const m of p.food) {
    const pos = m.visible ? (m.geometry?.attributes?.position as THREE.BufferAttribute | undefined) : undefined
    if (!pos) continue
    const show = p.mats.find((mt) => mt.mesh === m)?.show
    if (show && (bare || show === 'open' || p.unwrapped)) continue
    if (LIE_PTS.length < (n + pos.count) * 3) { const more = new Float32Array((n + pos.count) * 6); more.set(LIE_PTS); LIE_PTS = more }
    FIT_M.multiplyMatrices(FIT_INV, m.matrixWorld)
    for (let i = 0; i < pos.count; i++, n++) {
      LIE_V.fromBufferAttribute(pos, i).applyMatrix4(FIT_M).multiply(SB_S).applyQuaternion(q)
      LIE_PTS[n * 3] = -LIE_V.dot(LAY); LIE_PTS[n * 3 + 1] = LIE_V.y; LIE_PTS[n * 3 + 2] = LIE_V.dot(ALONG)
    }
  }
  return n
}
/** (item 1783) the box round lieOut's `n` points, into SB */
function lieBox(n: number) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity
  for (let i = 0; i < n * 3; i += 3) {
    const x = LIE_PTS[i], y = LIE_PTS[i + 1], z = LIE_PTS[i + 2]
    if (x < x0) x0 = x
    if (x > x1) x1 = x
    if (y < y0) y0 = y
    if (y > y1) y1 = y
    if (z < z0) z0 = z
    if (z > z1) z1 = z
  }
  SB[0] = x0; SB[1] = x1; SB[2] = y0; SB[3] = y1; SB[4] = z0; SB[5] = z1
}
/** (item 1831) each piece's place in the row on the open shop's tray, or in the tasting bowl: its food's middle across it (where it is and where
 * it's to be), how wide its food is there, and its middle off its origin across the row and along itself (the fire's metres); how fast one's
 * moved along for another (a second's); (item 2024) how high over the bowl's foot what's too long for it and on no stick lies, and at which place of its */
type RowAt = { x: number; to: number; w: number; across: number; along: number; up?: number; upAt?: number }
const IN_ROW = new WeakMap<Piece, RowAt>()
const ROW_Q = new THREE.Quaternion(), ROW_SLIDE = 0.6
const HELD_Q = new THREE.Quaternion(), HELD_AT = new THREE.Vector3()
/** (item 1831) what the owner's setting down and how high its origin will be as it lies there (Roasting's lieAt), worked out once as he brings
 * it over */
const SET_DOWN = { key: '', y: 0 }
/** (item 1831) each raw piece's place on the chopping board (its origin from the board's own place) and its turn there, the room it takes (along the
 * board, over it toward its front, its top), and what was on it when they were worked out (Roasting's layBoard); how high the wood's top is over
 * that (blender/cutboard.py) */
const ON_BOARD_AT = new WeakMap<Piece, { at: THREE.Vector3; q: THREE.Quaternion; along: [number, number]; over: [number, number]; top: number }>()
/** (item 1831) rice balls the second cook's brought: raw on the board with the rest, along its back by the rice cakes, within his reach (they slid
 * from his hands over the table to their little dish at its other end by themselves); tried out with the shop shut, on their dish */
const BROUGHT = new WeakSet<Piece>()
const BOARD_LAID: { sticks: Piece[]; loose: Piece[] } = { sticks: [], loose: [] }
const BOARD_UP = 0.047
/** (item 1824) how big a potato is as a ball in the basket: the middle of its two shorter ways across, half that (its model's own size, the
 * fire's metres; its node's scale was that till it was made its size) */
const TUBER_BOX = new THREE.Vector3()
const tuberR = (p: Piece, scale: THREE.Vector3) => {
  const g = p.food[0]?.geometry
  if (!g) return 0.09
  if (!g.boundingBox) g.computeBoundingBox()
  const s = g.boundingBox!.getSize(TUBER_BOX).multiply(scale).toArray().sort((a, b) => a - b)
  return ((s[0] + s[1]) / 4) * 1.05
}
/** how far out from its middle, along its own x, a long one's end balls are (settleIn): a sweet potato's a row of balls, a potato near enough one.
 * By its size as made, once for each */
const TUBER_LONG = new WeakMap<Piece, number>()
const tuberLong = (p: Piece) => {
  let l = TUBER_LONG.get(p)
  if (l !== undefined) return l
  const g = p.food[0]?.geometry, r = p.body!.r
  if (!g?.boundingBox) return 0
  l = (g.boundingBox.max.x - g.boundingBox.min.x) / 2 * ((p.node.userData.home?.s as THREE.Vector3 | undefined) ?? p.node.scale).x - r
  if (l < r * 0.25) l = 0
  TUBER_LONG.set(p, l)
  return l
}
/** the model's own heaps of charcoal, never shown (the bed is the sticks thrown on it) */
const HEAP_NAMES = ['Charcoal', 'BinchotanHeap']
/** a seasoned piece's bounce run on (bounces' forEach: deleted at its end, as the for-of did) by the frame's step, BOUNCE_DT */
const BOUNCE_DT = { v: 0 }
const bounceOn = (k: number, p: Piece, m: Map<Piece, number>) => {
  if (k + BOUNCE_DT.v / BOUNCE_TIME >= 1) m.delete(p)
  else m.set(p, k + BOUNCE_DT.v / BOUNCE_TIME)
}
/** the grill net's spots handed out: those that hold one, and the list of those on it, kept and refilled every frame */
const NET_TAKEN = new Set<number>()
const NET_LIST: Piece[] = []
const longestOnFirst = (a: Piece, b: Piece) => b.progress - a.progress
const firstOrderedFirst = (a: Piece, b: Piece) => a.copy - b.copy
/** (the seasonings' tools, every frame: one kept for each step's offset and turn, the way they tip about made once (it was made and normalised
 * afresh each time, the same numbers)) */
const TOOL_V = new THREE.Vector3(), TOOL_Q = new THREE.Quaternion(), TOOL_TIP = new THREE.Vector3(1, 0, -1).normalize()
/** whether the tool gone through is lit (pointed at, held or its piece's carrier): its meshes given their own material and lit or not (its
 * traverse's, made once: a function made for each tool every frame before) */
const TOOL_LIT = { v: false }
const toolGlow = (o: THREE.Object3D) => {
  if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshToonMaterial) {
    // (the spoons' and brushes' handles share one wood material: each gets its own, so only this one glows)
    if (!o.userData.ownMaterial) {
      o.material = o.material.clone()
      o.userData.ownMaterial = true
    }
    o.material.emissive.set(TOOL_LIT.v ? HOVER_GLOW : 0x000000)
  }
}
/** (the soup and the sake going down as they're drunk, every frame) what the traverse of the fire's model needs, set before it: the order's
 * drinks, how much is left in each, the frame's step */
const LIQ: { drinks: readonly string[] | undefined; sips: Map<string, { left: number; level: number }> | null; dt: number } = { drinks: undefined, sips: null, dt: 0 }
const LIQUID_NAME = /^(Miso|Sake)Liquid/
/** a soup bowl's or a sake cup's liquid: its first child so named */
function liquidOf(o: THREE.Object3D) {
  for (let i = 0; i < o.children.length; i++) if (LIQUID_NAME.test(o.children[i].name)) return o.children[i]
  return undefined
}
/** the liquid in a drink of the order sunk and narrowed to how much is left (soup going down as it's drunk; a bowl taken off the order comes
 * back full next time) (the traverse's, made once: made every frame before) */
const liquidStep = (o: THREE.Object3D) => {
  const id = o.userData.itemId as string | undefined
  if (!id || !LIQ.drinks?.includes(id)) return
  const liquid = liquidOf(o)
  if (!liquid) return
  if (!liquid.userData.full) liquid.userData.full = { y: liquid.position.y }
  const sips = LIQ.sips!
  if (!o.visible || o.scale.x < 0.01) {
    sips.delete(o.uuid)
    return
  }
  const s = sips.get(o.uuid)
  if (!s) {
    liquid.position.y = liquid.userData.full.y
    liquid.scale.set(1, 1, 1)
    liquid.visible = true
    return
  }
  s.level += (s.left / SIPS - s.level) * Math.min(1, LIQ.dt * 4)
  const gone = 1 - s.level
  // (the sake cup is much shallower than the soup bowl)
  const cup = liquid.name.startsWith('Sake')
  liquid.position.y = liquid.userData.full.y - gone * (cup ? 0.022 : 0.07)
  liquid.scale.set(1 - gone * (cup ? 0.5 : 0.42), 1, 1 - gone * (cup ? 0.5 : 0.42))
  liquid.visible = s.level > 0.03
}
/** a piece by its key, by index (a test made for it every frame before) */
function pieceByKey(all: readonly Piece[], key: string) {
  for (let i = 0; i < all.length; i++) if (all[i].key === key) return all[i]
  return undefined
}
/** (scratch, item 1829: where what he carries goes, where a grain's to land, where a lot of what he's putting on comes from); how fast the grains fall */
const SET_AT = new THREE.Vector3(), GRAIN_TO = new THREE.Vector3(), LOT_AT = new THREE.Vector3(), GRAIN_FALL = 4.5
/** (ms) how long he fans the coals half way through something salted (the game's time) */
const fanMs = () => (BOUT.s * 1000) / Math.max(1, GAME_SPEED.value)
/** (item 1084) what the crowd's cap is asked with, one kept and filled in each time (asked as often as the customers are run) */
const CROWD_IN: CrowdIn = { stars: null, streak: 0, blessed: false, music: false, crewFull: false, menu: 0, minute: 0, rain: false, flow: 'steady' }
/** (item 1775) what the crowd was last told with (RoastingImpl's tellCrowd): how many in and may be, and what the player brings on, looked
 * at each frame for a change (nothing made for it) */
const CROWD_TOLD = { n: 0, cap: 0, blessed: false, music: false, crew: false, menu: -1, day: -1 }
/** a customer's takeaway once it's ready, its lid on (a test made for each piece every frame before: TAKEOUT.orders.some) */
function readyOrder(guest: unknown) {
  for (let i = 0; i < TAKEOUT.orders.length; i++) { const o = TAKEOUT.orders[i]; if (o.id === guest && o.ready) return o }
  return undefined
}
/** (item 1079) the potatoes' foil, as drawn: a cool silver grey (the model's 0.82 to 0.86 was near white in the toon light) */
const FOIL_GREY = new THREE.Color(0.42, 0.45, 0.5)
/** (item 1655) rounds of the guests' (0.8 s each) after one's said how smoky it is before another may: some 5 s */
const SMOKY_QUIET = 6
/** (item 1835) how long a stick burnt to ash and being cleared takes to crumble out of the way of those it held (s) */
const CLEARED_S = 0.45
/** a fire cleared off the hearth by the owner: one stick after another coming down (s) */
const FALL_EACH_S = 0.07
/** (item 1945, ms) a beat after a customer's order's been said back to them, before they have one dish more */
const MORE_BEAT_MS = 500
/** (item 1832, s) how long between the times the chef says there's no charcoal left */
const NO_COAL_S = 20
const PIECE_AT = new THREE.Vector3()
/** (item 1943) where the torch's flame meets the bed this frame, for game/kitchen/kindle; and the clock gone on this far (the game's minutes) between two looks at it is hours gone by in
 * one go (on to the next day), a full bed's burnt out in this many */
const FLAME_AT = { x: 0, z: 0, k: 1 }
const HOURS_ON = 45, BURNS_OUT = 90
/** (item 1832) one on its way over the bed, as it is this moment */
const LAID: Lay = { x: 0, z: 0, yaw: 0, y: 0, slope: 0 }
/** (item 1604, in development) customers to ask for another bowl of rice at once (window.__okawari.ask.add(id)), whatever's before them */
const OKAWARI_DEV = { ask: new Set<number>() }
/** (item 1780, in development) the next takeaway, walked in for in a few seconds, of these dishes only (window.__takeoutNext.dishes =
 * ['Tamagoyaki']): for tests/e2e's probe of a clamshell packed and carried out; (item 1783) `sets`: only a set made of them (one the
 * notebook's 組套餐 put on the menu), not those dishes on their own: the probe's set bento; `cedar`: packed as before item 1783, all of it
 * in the cedar box (the probe's shot of before) */
const TAKEOUT_NEXT_DEV = { dishes: [] as string[], sets: false, cedar: false }
/** (item 2024, in development) what the next to order sat at the bar have, one after another (window.__seatedNext.push(['IseEbi'])) */
const SEATED_NEXT_DEV: string[][] = []
function RoastingImpl({ url, roast, itemIds, quantities, active, instant = false, fire, heat, onOffFire, onEat,
  onNotice, smoke, blackSmoke, ai = false, research = false, byHand = false, onOrder, onAddCharcoal, onSay, chef = CHEFS[1], onGuests, space = 'closed', crewIn = false,
  locked = false, notes = {}, crowd = 1, blessed = false, onDrink, onWalkOut, onVisit, lang = 'zh', names = {}, crew = [], bar = true,
  entries, onOrderEntry }: RoastingProps) {
  const L = () => LINES[lang]
  const nameOf = (id: string) => names[id] ?? roast.names[id] ?? id
  const { scene } = useGLTF(url)
  /** the whole room's scene (the boss is in it, not in the model) */
  const room = useThree((st) => st.scene)
  const menuIds = useMemo(() => new Set(itemIds), [itemIds])
  const root = scene.children[0]
  // (the water bucket's hoops are the model's own flat bands, blender/grilledfish.py's hoop_band. They used to be rebuilt here as round lathes,
  // found by the material 'BucketHoop'; it's been 'BucketBand' since the bucket was made again (7b573820), and nothing matched. Taken out, item 731)
  // the coals drawn bigger than they were modelled, the skewers still planted where they were, well inside the ring
  useMemo(() => {
    // (item 2025: the model's own hearth isn't drawn: roasting/hearthBed's is)
    for (const o of root.children.filter((c) => OLD_HEARTH.test(c.name))) o.removeFromParent()
    for (const o of root.children) {
      if (!PIT_PARTS.test(o.name) || o.userData.pitScaled) continue
      o.userData.pitScaled = true
      o.position.x *= PIT_SCALE
      o.position.z *= PIT_SCALE
      o.position.y += PIT_LIFT
      // (item 1090: across by PIT_SCALE, up by PIT_TALL: as wide as asked, as tall as it was)
      o.scale.multiply(new THREE.Vector3(PIT_SCALE, PIT_TALL, PIT_SCALE))
    }
    // (no lattice shadow of the net laid over the coals: it casts none)
    root.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      if (/^GrillNet/.test(o.name) || /^GrillNet/.test(o.parent?.name ?? '')) m.castShadow = false
    })
    // (item 2025, the owner's 「照他的擺法調整」: the net off to its corner, the middle the charcoal's (game/coalPile's NET_AT))
    const net = root.getObjectByName('GrillNet')
    if (net && !net.userData.moved) {
      net.userData.moved = true
      net.position.x += NET_AT.x; net.position.y += PIT_LIFT; net.position.z += NET_AT.z
      net.rotation.y += NET_TURN
    }
  }, [root])

  /** the places on the net, where that stands (item 2025: off in its corner) */
  const netSpots = useMemo(() => (roast.netSpots ?? []).map(([x, z]): [number, number] => [x + NET_AT.x, z + NET_AT.z]), [roast.netSpots])

  // pieces by node, found by scanning the model root; rescanned whenever Dish adds a cloned portion
  const pieces = useRef<Piece[]>([])
  /** the owner's last dish-up call and when (said once for a dish however many pieces of it come off together (item 324)) */
  const lastCall = useRef({ text: '', at: -1e9 })
  /** the fire's frame (its middle the origin, the table's top 0 up): what the owner's hands do over it is worked out in */
  const fireFrame = useRef<THREE.Group>(null)
  if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __pieces?: typeof pieces }).__pieces = pieces
  /** (on a phone) who's had their drink from the fridge */
  const drank = useRef(new Set<number>())
  const scannedCount = useRef(-1)
  // (the charring programs, made while the page loads: warmCharring)
  const charWarm = useRef(false)
  useFrame(() => { if (!charWarm.current) charWarm.current = warmCharring(root, (id) => id in roast.times, (id) => !!roast.drinks?.includes(id)) })
  const scan = () => {
    const known = new Set(pieces.current.map((p) => p.node))
    for (const obj of root.children) {
      const id = (obj.userData.itemId as string | undefined) ?? baseName(obj.name)
      if (!(id in roast.times) || known.has(obj)) continue
      const mats: Piece['mats'] = []
      // (its parts as the model has them first (item 1825): a further portion's a copy of the first as that is just now, its rod drawn out of
      // its food on its plate, or not yet in it (roasting/rod))
      asModel(obj)
      // (where it stands at the fire (roasting/standing): worked out once, from where Dish has it (the menu's: the model's place, or a
      // copy's); the scene's cached, so after a remount it's there already, and the node anywhere, on a plate)
      const home = obj.userData.home as { p: THREE.Vector3; q: THREE.Quaternion } | undefined, loose = roast.loose.includes(id)
      const at = (obj.userData.stand as Stand | undefined) ?? home
      if (at) { obj.position.copy(at.p); obj.quaternion.copy(at.q) }
      if (!obj.userData.stand) {
        // (what lies on the grill net isn't: it's as Dish has it, on the net's own spots)
        if (!loose) standAtFire(obj, 'skewer')
        else if (roast.basketItems?.includes(id)) standAtFire(obj, 'tuber')
        obj.userData.stand = { p: obj.position.clone(), q: obj.quaternion.clone() } satisfies Stand
      }
      const looks: Looks = { uChar: { value: 0 }, uSear: { value: 0 }, uSalt: { value: 0 }, uSoy: { value: 0 }, uMilk: { value: 0 },
        uPeanut: { value: 0 }, uMiso: { value: 0 }, uGreen: { value: 0 }, uRed: { value: 0 }, uLemon: { value: 0 },
        uCookA: { value: 0 }, uCookB: { value: 0 }, uOil: { value: 0 }, uSide: { value: new THREE.Vector3(1, 0, 0) } }
      pieces.current.push({
        key: obj.uuid, id, copy: (obj.userData.copy as number | undefined) ?? 0, loose: roast.loose.includes(id),
        node: obj, homeP: obj.position.clone(), homeQ: faceCamera(id, obj), homeQ0: obj.quaternion.clone(),
        progress: 0, lead: 0, turned: false, turnT: 0, sideSet: false, wasDone: false, collected: false,
        flight: 0, fromP: new THREE.Vector3(), fromQ: new THREE.Quaternion(), toP: new THREE.Vector3(),
        toQ: new THREE.Quaternion(), mats, looks, bites: newBites(), sticks: [], food: [], puffs: [], stickOnly: false,
        netSpot: null, awaitBoss: 0, container: null, local: new THREE.Vector3(), carried: false, trash: -1,
        dabs: { salt: 0, soy: 0, milk: 0, peanut: 0, miso: 0, wasabi: 0, shichimi: 0, yuzu: 0, lemon: 0, water: 0 }, steps: [], staged: false, stagedAt: 0, fresh: false, wasPresent: false, homeFlight: 1,
        unwrapped: false, unwrapT: 0, chefSeasoned: false,
        trashFrom: new THREE.Vector3(),
        landed: -1,
        body: null, slot: null, eat: 0, eaten: false, guest: -1, seat: -1, want: null,
      })
    }
    scannedCount.current = root.children.length
  }

  /**
   * A skewer whose food is flat (a pair of curled shrimp) turns on its stick to show its broad side to the
   * camera wherever it stands on the ring, the way a cook sets it facing the diners; others keep their turn.
   */
  function faceCamera(id: string, obj: THREE.Object3D) {
    const q = obj.quaternion.clone()
    if (!roast.faceCamera?.includes(id)) return q
    const stick = new THREE.Vector3(1, 0, 0).applyQuaternion(q)
    // (the food's broad face: Blender's local Y, which the glTF export turns into local Z)
    const side = new THREE.Vector3(0, 0, 1).applyQuaternion(q)
    const toCam = FACE_CAMERA.clone().sub(obj.position)
    toCam.addScaledVector(stick, -toCam.dot(stick)).normalize()
    side.addScaledVector(stick, -side.dot(stick)).normalize()
    const angle = Math.atan2(new THREE.Vector3().crossVectors(side, toCam).dot(stick), side.dot(toCam))
    return q.premultiply(new THREE.Quaternion().setFromAxisAngle(stick, angle))
  }

  /**
   * Each piece browns and chars on its own, so it gets its own copies of its materials. Dish swaps in the toon
   * materials in an effect that can land after our first frame, so keep trying until they're there.
   */
  const bindMaterials = (p: Piece) => {
    if (p.mats.length) return
    const meshes: THREE.Mesh[] = []
    // (not the one ink line round another portion's parts, copied with its node (inkOneLine makes this piece's own): it isn't toon, and a second
    // portion of a whole fish was never bound, its rod never made the standard one nor pulled, drawn as large as the fish (the owner's, a week))
    p.node.traverse((o) => {
      if (o instanceof THREE.Mesh && !o.name.endsWith('_outline') && !o.userData.oneInk) meshes.push(o)
    })
    if (!meshes.length || !meshes.every((m) => m.material instanceof THREE.MeshToonMaterial)) return
    const rand = seeded(p.key)
    // every piece its own shade: a touch lighter or darker, warmer or cooler, than the next
    const shade = { h: (rand() - 0.5) * 0.05, s: (rand() - 0.5) * 0.2, l: (rand() - 0.5) * 0.12 }
    for (const m of meshes) {
      const mat = (m.material as THREE.MeshToonMaterial).clone()
      // Potatoes roast shut in foil ("Foil…"); opened, the same sheet's folded back and left cupped round their foot ("Wrapper…"). Foil doesn't
      // brown or char, nor is it eaten
      const foil = isFoil(mat)
      const eye = /^Fish(Eye|Pupil)/.test(mat.name)
      const show = foil ? (mat.name.startsWith('Wrapper') ? 'open' : 'closed') : undefined
      if (!foil) {
        // bites come out of the food only: the bamboo stick is never eaten (it gets bites that stay empty)
        const stick = mat.name.startsWith('BambooSkewer')
        const bites = stick ? newBites() : p.bites
        addCharring(mat, eye ? EYE_LOOKS : p.looks, bites)
        for (const c of m.children) if (c instanceof THREE.Mesh && c.name.endsWith('_outline')) biteOutline(c, bites)
        if (!eye) mat.color.offsetHSL(shade.h, shade.s, shade.l)
      } else {
        // no two sheets of foil crumple alike: give this one its own folds, sheen and grey (item 1079, the owner's 「這甚麼?」: the toon
        // light keeps no metal, and the model's near-white foil read as white fish in the basket; a cool silver grey (FOIL_GREY), its folds
        // faceted (crumpleFoil), its crinkles flat facets too (blender/foodloose's), each throwing back its own scrap of the room: foil)
        crumpleFoil(m, rand)
        addCharring(mat, EYE_LOOKS, newBites())
        mat.normalScale.multiplyScalar(0.85 + rand() * 0.4)
        mat.color.copy(FOIL_GREY).multiplyScalar(0.92 + rand() * 0.14)
      }
      if (!BASE_MATERIAL.has(m)) BASE_MATERIAL.set(m, m.material)
      m.material = mat
      p.mats.push({ mat, mesh: m, base: mat.color.clone(), emissive: mat.emissive.clone(), foil, show, eye })
      if (mat.name.startsWith('BambooSkewer')) fitRod(p, m)
      else p.food.push(m)
      if (m.morphTargetInfluences?.length) p.puffs.push(m)
    }
    inkOneLine(p)
  }

  const present = (p: Piece) => !menuIds.has(p.id) || p.copy < (quantities[p.id] ?? 0)
  /** the fire's heat now (what's cooked by, heard, glowing, too hot): App's, rising as fresh charcoal catches; with none given, the bed's */
  const heatOf = () => (heat ?? fire)?.current ?? 0.55

  /**
   * 美味 (0..100): how good it is to eat right now. Doneness first — raw is poor, done is best (a touch past done
   * is better still), past that it dries out and burnt is bad — then each seasoning by how well it suits the
   * food, and a splash of water makes it soggy.
   */
  const tasteOf = (p: Piece) => {
    const r = p.progress / roast.times[p.id]
    let t = r < 0.5 ? 10 + r * 20
      : r < 1 ? 20 + (r - 0.5) * 70
      : r < 1.3 ? 55 + (r - 1) * 30
      : r < 2.2 ? 64 - (r - 1.3) * 26
      : 12
    for (const k of DABS) {
      const n = p.dabs[k]
      if (!n) continue
      const w = PAIRING[k][p.id] ?? PAIRING_DEFAULT[k]
      // one dab in full, a second a little more, then it's too much
      const amount = n === 1 ? 1 : n === 2 ? 1.4 : 1.4 - (n - 2) * 0.9
      t += w > 0 ? w * amount : w * n
      // and put on at the wrong time (soy early, so it burns; lemon cooked; salt sprinkled at the end) it loses some
      const first = p.steps.find((x) => x.k === k)
      if (first) t -= timingLoss(k, first.at)
    }
    t -= p.dabs.water * 6
    // (item 2021: and the rice a ball's shaped from)
    if (p.id === RICE_STOCK) t += riceDoes(p.id, p.key)
    return Math.round(THREE.MathUtils.clamp(t, 0, 100))
  }
  /** (item 2021) what a customer has to say of the rice in what they've just begun on, a few mouthfuls into it, if anything; asked which it is, one of those on the floor tells them */
  const wordOnRice = (dish: string, guest: number) => {
    const word = riceWord(dish, guest, lang)
    riceGone(dish, guest)
    if (word) window.setTimeout(() => {
      if (SAY_SEATED.away(guest) || SAY_SEATED.lines.has(guest) || !guests.current.some((g) => g.id === guest)) return
      onSay?.('guest', word.text, guest)
      if (word.asked) crewRice(lang, word.asked, echoAfter(word.text, guestPace(guest), guestBreath(guest)))
    }, RICE_WORD_MS)
  }

  /** how a piece lies on a plate, the board or the tray, along `dir`: loose ones on their bottom, skewers with their food's face up, just as their
   * models were made to lie (a skewer's own frame: along its rod, across it, and in from its face). (Item 1831: it was worked out back from how
   * the piece stands at the fire, leant its own way there and turned a little about its rod (Dish's jitter): what lay on its plate was up to 38
   * degrees over on its side, a split hokke's edge up in the air, and no two portions' chunks the same way up for plateLay to set down) */
  const flatQ = (p: Piece, out: THREE.Quaternion, dir = LAY_DIR) => {
    FLAT_Z.crossVectors(dir, UP)
    return out.setFromRotationMatrix(p.loose ? FLAT_M.makeBasis(dir, UP, FLAT_Z) : FLAT_M.makeBasis(dir, FLAT_Z, FLAT_DOWN))
  }

  /** (item 1783) how a piece lies in a takeaway's box at its node's size `scale` times `k`: as on a plate (flatQ), but a rice ball turned (SIDE_Q),
   * and a potato out of its foil (item 1824: in it, its twisted top half as high again as the box). Its turn in `out`, its food's extents so in
   * SB; false with nothing of it drawn */
  const setLie = (p: Piece, out: THREE.Quaternion, scale: THREE.Vector3, k: number): boolean => {
    flatQ(p, out, LAY)
    if (setCellOf(p.id) === 'rice') out.premultiply(SIDE_Q)
    const n = lieOut(p, out, scale, k, true)
    if (n) lieBox(n)
    return n > 0
  }
  /** the tray where ordered food waits raw: where it is, and the n-th spot on it */
  // (where each thing stands, kept off the hearth's frame as it's dragged and as it's first set out: the hearth grew, and things set out
  // round the old one would sit on its frame)
  const trayAt = () => { const v = new THREE.Vector3(...(roast.tray ?? [0, 0, 0])).add(nudge('tray')); clearOfHearth(v, 0.04, TRAY_W, TRAY_D); return v }
  /** (item 2024) whether it waits raw on the board in its columns, among the skewers: on one, or as big as a fish and on none (the split lobster: in the rice cakes' row along the board's back it hung 12 cm out over
   * the back of it, the fish before it lying half on it) */
  const inColumn = (p: Piece) => !p.loose || !!roast.netWhole?.includes(p.id)
  /**
   * What waits raw on the board (`sticks`, at most TRAY_CAP, along it in two columns, the left one filled first, each from its back to its front;
   * `loose`, rice cakes, in a row along its back), each one's place on it and its turn (ON_BOARD_AT): worked out as what's on it changes (item
   * 1831: by how wide and thick each is, its underside on the wood: fireSlots' boardColumn)
   */
  const layBoard = (sticks: Piece[], loose: Piece[]) => {
    const L = BOARD_LAID
    if (sticks.length === L.sticks.length && loose.length === L.loose.length && sticks.every((p, i) => p === L.sticks[i]) && loose.every((p, i) => p === L.loose[i])) return
    let measured = true
    const lay = (p: Piece, lean: number) => {
      const q = flatQ(p, new THREE.Quaternion(), p.loose ? STACK_DIR : ON_BOARD)
      if (lean) q.premultiply(ROW_Q.setFromAxisAngle(STACK_DIR, lean))
      const n = lieOut(p, q, (p.node.userData.home as { s?: THREE.Vector3 } | undefined)?.s ?? ONE, BAR_FOOD_SCALE)
      if (n) lieBox(n)
      else { measured = false; SB[0] = SB[4] = -0.12; SB[1] = SB[5] = 0.12; SB[2] = -0.05; SB[3] = 0.05 }
      return q
    }
    /** its food's middle put `along` the board and `over` it toward the front, its underside on the wood */
    const put = (p: Piece, q: THREE.Quaternion, along: number, over: number) => {
      const at = new THREE.Vector3().addScaledVector(STACK_DIR, along - (SB[4] + SB[5]) / 2).addScaledVector(LAY_DIR, over + (SB[0] + SB[1]) / 2).setY(BOARD_UP - SB[2])
      const a = (SB[5] - SB[4]) / 2, o = (SB[1] - SB[0]) / 2
      ON_BOARD_AT.set(p, { at, q, along: [along - a, along + a], over: [over - o, over + o], top: BOARD_UP + SB[3] - SB[2] })
    }
    // (the rice cakes' and the rice balls' row along its back, side by side; the skewers before it)
    const back = -TRAY_D / 2 + 0.03 + (loose.length ? 0.18 : 0), deep = TRAY_D / 2 - 0.03 - back
    const wide = loose.map((p) => { lay(p, 0); return SB[5] - SB[4] })
    const apart = Math.min(0.05, (TRAY_W - 0.08 - wide.reduce((s, w) => s + w, 0)) / Math.max(1, loose.length - 1))
    let x = -(wide.reduce((s, w) => s + w, 0) + apart * (loose.length - 1)) / 2
    loose.forEach((p, n) => { put(p, lay(p, 0), x + wide[n] / 2, -(TRAY_D / 2 - 0.12)); x += wide[n] + apart })
    for (let c = 0; c * TRAY_ROWS < sticks.length; c++) {
      const col = sticks.slice(c * TRAY_ROWS, (c + 1) * TRAY_ROWS)
      const { lean, at } = boardColumn(col.map((p) => { lay(p, 0); return { w: SB[1] - SB[0], t: SB[3] - SB[2] } }), deep)
      col.forEach((p, i) => put(p, lay(p, lean), (c - 0.5) * TRAY_COL, back + deep / 2 + at[i]))
    }
    if (measured) { L.sticks = [...sticks]; L.loose = [...loose] }
  }

  /** (item 1831) how high a piece's origin will be, lying turned `q` at `at` on its plate, the tray or in its box: as the frame below rests it once
   * it's down (its lowest point on the plate's face, or on what's on it there already) */
  const lieAt = (p: Piece, at: THREE.Vector3, q: THREE.Quaternion) => {
    const par = p.node.parent
    const size = (p.container === 'takeout' ? TAKEOUT_FOOD : servedFit(p, (p.node.userData.home as { s?: THREE.Vector3 } | undefined)?.s)) * (p.crowd ?? 1) * BAR_FOOD_SCALE
    const n = lieOut(p, q, (p.node.userData.home as { s?: THREE.Vector3 } | undefined)?.s ?? ONE, size)
    if (!n || !par) return at.y
    lieBox(n)
    let face: number | null = null
    if (p.container === 'bar' && p.trayAt === undefined) {
      const under: THREE.Object3D[] = [...PLATE_FACES]
      for (const o of pieces.current) if (o !== p && o.container === 'bar' && o.flight >= 1 && !o.eaten && o.node && !SERVICE.carried.has(o.key)) under.push(o.node)
      REST_RAY.ray.origin.copy(par.localToWorld(LOW_AT.copy(at).addScaledVector(LAY, -(SB[0] + SB[1]) / 2).addScaledVector(ALONG, (SB[4] + SB[5]) / 2).setY(at.y + 0.25)))
      const hit = REST_RAY.intersectObjects(under, true).find((h) => drawnUp(h.object))
      if (hit) face = par.worldToLocal(LOW_AT.copy(hit.point)).y
    }
    return (face ?? at.y - (p.container === 'takeout' ? 0.04 : 0.023)) + 0.003 - SB[2]
  }
  /** (item 1831) how a piece lies in the second cook's hands: along them, as it'll lie on the board (inArms); null when it's nothing drawn yet */
  const heldBox = (p: Piece): HeldBox | null => {
    const n = lieOut(p, flatQ(p, HELD_Q, ON_BOARD), (p.node.userData.home as { s?: THREE.Vector3 } | undefined)?.s ?? ONE, BAR_FOOD_SCALE)
    if (!n) return null
    lieBox(n)
    return { out: [SB[0], SB[1]], up: [SB[2], SB[3]], right: [SB[4], SB[5]] }
  }
  /** (item 1831) the top of the highest thing on the board where what he brings, `out` deep and `right` long, will be over it, held `further` in to be off his
   * face (0: nothing's there) */
  const lyingUnder = (out: number, right: number, further: number) => {
    let top = 0
    HELD_AT.copy(BOARD_COOK_AT).sub(trayAt())
    const a = HELD_AT.dot(STACK_DIR), o = HELD_AT.dot(LAY_DIR) - 0.48 - out / 2 - further
    for (const list of [BOARD_LAID.sticks, BOARD_LAID.loose]) for (const p of list) {
      const on = ON_BOARD_AT.get(p)
      if (on && p.staged && !p.carried && on.along[0] < a + right / 2 + 0.03 && on.along[1] > a - right / 2 - 0.03 && on.over[0] < o + out / 2 + 0.03 && on.over[1] > o - out / 2 - 0.03) top = Math.max(top, on.top)
    }
    return top
  }

  /**
   * Plate n of the run. They go around the fire at the first plate's distance: the 2nd to its front-right, the
   * rest round the back (so none sits between the camera and the fire); a full lap moves out a ring.
   */
  // plates, side dishes and the basket can be dragged about the table: how far each has been moved
  const moved = useRef(new Map<string, THREE.Vector3>())
  const [, setMoveTick] = useState(0)
  const nudge = (key: string) => moved.current.get(key) ?? ZERO
  // empty plates and dishes can be stacked, any on any: what each one sits on (its nudge then carries the lift too)
  const stackOn = useRef(new Map<string, string>())
  const STACKABLE = (k: string) => /^(plate|dish)-\d+$|^rawdish$/.test(k)
  const stackRoot = (k: string) => {
    let r = k
    for (let i = 0; i < 20 && stackOn.current.has(r); i++) r = stackOn.current.get(r)!
    return r
  }
  const sameStack = (a: string, b: string) => stackRoot(a) === stackRoot(b)
  /** the one on top of whatever stack this is in */
  const stackTop = (k: string) => {
    let t = k
    for (let i = 0; i < 20; i++) {
      const up = [...stackOn.current].find(([, under]) => under === t)?.[0]
      if (!up) break
      t = up
    }
    return t
  }
  /** how far above its own foot the next one stacked on this container rests */
  const stackStep = (k: string) => (k.startsWith('plate') ? 0.075 : 0.05)
  /** whether anything is lying on (or in) this container */
  const holds = (k: string) => pieces.current.some((q) => q.container === k && present(q) && !q.eaten)

  const plateAt = (n: number) => atHome(`plate-${n}`, clearSpot('plate', n, PLATE_R, (m) => {
    // (as many as are needed go round the fire on the table's top, the first where the others start)
    const [x, y, z] = PLATE_TOP
    const r0 = Math.hypot(x, z)
    const a0 = Math.atan2(z, x)
    const step = 2 * Math.asin(Math.min(1, (PLATE_STEP / 2) / r0))     // angle between neighbouring plates
    const order = [0, 1, -1, -2, -3, -4, -5]                             // in steps, from the first plate
    const lap = Math.floor(m / order.length)
    const a = a0 + order[m % order.length] * step + lap * step / 2
    const r = r0 + lap * PLATE_STEP
    const v = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)
    clearOfHearth(v, PLATE_R)
    return v
  }))
  /**
   * Where the n-th of a row of spots (`spot(m)`, the m-th of them) is that's clear of all that stands on the table and on it, not off its
   * edge: a plate or a dish set out goes there (the owner saw grilled food on a plate half under the bucket: the plates went round the fire
   * one after another whatever stood there). Worked out again only every half second (nothing on the table moves faster).
   */
  const spotCache = useRef(new Map<string, { t: number; v: THREE.Vector3 }>())
  const clearSpot = (kind: string, n: number, r: number, spot: (m: number) => THREE.Vector3) => {
    const key = `${kind}-${n}`, now = performance.now()
    const hit = spotCache.current.get(key)
    if (hit && now - hit.t < 500) return hit.v.clone()
    const things = standing()
    const a0 = COOK_TABLE.along[0] - FIRE_SHIFT.dot(ALONG) + r + 0.16, a1 = COOK_TABLE.along[1] - FIRE_SHIFT.dot(ALONG) - r - 0.16
    const l0 = COOK_TABLE.lay[0] - FIRE_SHIFT.dot(LAY) + r + 0.16, l1 = COOK_TABLE.lay[1] - FIRE_SHIFT.dot(LAY) - r - 0.16
    let free = -1, v = spot(n)
    for (let m = 0; m < 48; m++) {
      const c = spot(m)
      const a = c.dot(ALONG), l = c.dot(LAY)
      if (a < a0 || a > a1 || l < l0 || l > l1) continue
      if (overSousBay(a + FIRE_SHIFT.dot(ALONG), l + FIRE_SHIFT.dot(LAY), r)) continue
      if (things.some((t) => Math.hypot(t.p.x - c.x, t.p.z - c.z) < t.r + r * 0.85)) continue
      if (++free === n) { v = c; break }
    }
    spotCache.current.set(key, { t: now, v })
    return v.clone()
  }
  /** what stands on the table that a plate or a dish set out mustn't go under or into: the bucket, the bin, the tray, the lantern, the
   * baskets, the rice balls' dish, the tasting bowl, the crate (round footprints) */
  const standing = () => {
    const out: { p: THREE.Vector3; r: number }[] = []
    const keys = ['tray', 'lantern', 'bowl-0', ...(carriers.bin ? ['bin'] : []), ...(roast.trash ? ['trash'] : []), ...(roast.rawDish ? ['rawdish'] : []),
      ...(roast.basket ? Array.from({ length: basketCount }, (_, n) => `basket-${n}`) : [])]
    for (const k of keys) out.push(...circlesOf(k, containerAt(k)))
    out.push({ p: new THREE.Vector3(DECOR.crate.at[0], 0, DECOR.crate.at[1]), r: DECOR.crate.r })
    // (and the miso soup and the sake taken out to try, at the table's right end (menu.ts's layout.first))
    root.traverse((o) => {
      const id = o.userData.itemId as string | undefined
      if (id && roast.drinks?.includes(id) && o.visible && o.scale.x > 0.01) out.push({ p: o.position.clone(), r: id === 'Sake' ? 0.22 : 0.19 })
    })
    return out
  }
  const boxPlaced = useRef(false)
  const [plateCount, setPlateCount] = useState(1)
  const carriedOut = useRef(false)
  const shattered = useRef(new Set<string>())
  // charcoal added is thrown in: a few sticks leave the hand (or the crate), fly in an arc, land on the heap, bounce, tip and lie
  // where they land, a burst of sparks and ash where each strikes. Each stick starts black, and stays so (item 1943: it went red by itself in
  // twenty-two seconds) till the torch's flame is on it or it lies against one that's red: then it catches from there along its length
  // (game/kitchen/kindle), as binchotan does
  type Coal = { g: THREE.Object3D; look: StickLook; x: number; y: number; z: number; vx: number; vz: number; vy: number; rx: number; rz: number; ry: number
    sx: number; sz: number; settled: boolean; top: number; delay: number; heat: number; bounced: boolean
    /** how hard it was thrown (0 dropped gently .. 1 flung): how high it bounces; and a hop it's been jolted into by another landing hard by it */
    force?: number; hopY?: number; hopV?: number
    /** seconds since it landed, whether it's burnt out, and how long it's been going out when it's pushed out by the new */
    age: number; gone: boolean; dying: boolean; dyT: number
    /** one of those the fire's level keeps burning (game/coalPile's glowingFor, keepBurning): it doesn't go to ash while it is; and how long it
     * lasts against the others, by its place in the tower (game/coalTower's lastsFor) */
    held?: boolean; lasts?: number
    /** whether others stand on it (coalTower's bears): burnt through, it waits for them to go first */
    bears?: boolean
    /** where it lies in plan (its landing), the way it points, how steeply it tips, and the pose it settles to */
    tx: number; tz: number; yaw: number; slope: number; lx: number; lz: number; ly: number; qEnd: THREE.Quaternion
    /** which of the six sticks it is, its size against the model's, and how it's turned about its own length (coalLayer's lieTo; its pose is
     * `g`: the fire's drawn instanced) */
    shape: number; wide: number; long: number; roll: number
    /** its place in the tower (game/coalTower) */
    slot?: number
    /** (item 1835) on its way down to where it lies now, what held it burnt away */
    slip?: Slip
    /** (item 1832) on its way with the irons (guestbar/coalAct): its place in the bed kept, but it's stood in the crate yet, or `lifted` out of it
     * and in the irons; `laid`, let go of by them: from where they had it (turned `roll` about its length) to its place in `s` seconds (`t` of them gone), slower as it goes */
    tongs?: boolean; lifted?: boolean; laid?: { t: number; s: number; way: Lay[]; roll: number }
    /** (item 1832) whether it lies end for end (its top end where `yaw` points away from): as the irons had it, kept as it settles. (Its `roll`, till
     * it's let go of, is how the irons turn it: guestbar/coalAct) */
    back?: boolean
    /** (item 1832) how high the crate's rim is over its foot, as it stands in it */
    rim?: number
    /** which of its shape's instances it was drawn as (coalLayer) */
    inst?: number
    /** (item 1943) how far it's caught at its foot, its middle and its head (`heat`: all of it), half its length, how readily it catches; and whether it ever has: it
     * burns down only then */
    along: Along; half: number; quick: number; burnt?: boolean }
  const coals = useRef<Coal[]>([])
  /** those of them burning (each frame's: kept, not made anew); (item 1943) those of them down on the bed, and which lie against which (as the bed changes: restack) */
  const burningNow = useRef<Coal[]>([]), downNow = useRef<Coal[]>([])
  const touching = useRef<Touch<Coal>[]>([])
  /** (item 1943) the player's laid charcoal on a cold hearth: to be told once that it's to be lit (tellCold) */
  const coldAsk = useRef(false)
  /** (item 1943) a stick as it's laid on, how it catches: black (`lit` 0), or burning through */
  const caught = (look: StickLook, size: { half: number; r: number }, lit = 0) => ({ along: [lit, lit, lit] as Along, heat: lit, half: size.half, quick: quickOf(size.r, look.own), burnt: lit > 0 })
  /** whether the bed has been laid with its first sticks */
  const bedSeeded = useRef(false)
  /** when the fire was last raked over (performance.now()'s) */
  const raked = useRef(-Infinity)
  // (the same sticks as the crate's, from Blender (blender/binchotan.py): each thrown one its own of the six, its own length and thickness)
  const bin = useBinchotan()
  /** (item 2025) the way up it lies nearest to that: it's square, on one of its four sides */
  const flatUp = (roll: number) => Math.round(roll / (Math.PI / 2)) * (Math.PI / 2)
  /** a stick out of the stack as it's drawn, the size its place takes (game/coalTower's Size): which of the six it is, its length and thickness, any side of it up, none quite true */
  const stickSize = (s: Size) => ({ shape: s.shape, wide: s.r / MODEL_R, long: (2 * s.half) / MODEL_LEN, roll: flatUp(Math.random() * 6) + (Math.random() - 0.5) * 0.07 })
  /** a stick as it lies in the bed, for game/coalPile: where, its pose, its own size and its place */
  const layOf = (c: Coal): Lay => ({ x: c.tx, z: c.tz, yaw: c.yaw, y: c.top, slope: c.slope, half: (c.long * MODEL_LEN) / 2, r: c.wide * MODEL_R, slot: c.slot })
  // (the sticks on the fire and the crumbs they break into, all drawn by a few instanced meshes: their poses and looks written in each frame)
  const coalDraw = useMemo(() => coalLayer(bin), [bin])
  useEffect(() => () => coalDraw.dispose(), [coalDraw])
  /** the pieces of sticks that burnt through and broke: falling onto what's under them, or down the heap to its foot (`lay`: where each lies,
   * game/coalPile's settlePieces), still red where they broke, then lying there as grey ash a while, then gone */
  type Crumb = { shape: number; sy: number; look: StickLook; lay: Lay; roll: number; age: number; m: THREE.Object3D; qEnd: THREE.Quaternion; slip?: Slip }
  const crumbs = useRef<Crumb[]>([])
  /** how far spent a piece is as it breaks off: its inside, bared, still glows (its stick gone to ash outside); when it's ash itself and starts to
   * go, and when it's gone (s, the game's); the most lying in the bed at once (past it, the oldest go) */
  const CRUMB_SPENT = 0.66, CRUMB_FADES = 40, CRUMB_GONE = 43, CRUMB_MOST = 24
  /** how long since one last broke (s, the game's), and how long the next waits for it at the least: shut for the night, the whole of it is burnt through at once */
  const brokeAgo = useRef(0), BREAK_GAP = 1.1
  /** a stick burnt through gives way: it's gone from the tower and its pieces fall */
  const breakStick = (c: Coal) => {
    c.gone = true
    if (c.g) c.g.visible = false
    for (const p of crumble(layOf(c), [], Math.random, PIT_LIFT)) {
      // (from where along the stick it was: one that leant drops its upper pieces from up there)
      const y = c.top + c.slope * ((p.x - c.tx) * Math.cos(c.yaw) + (p.z - c.tz) * Math.sin(c.yaw)), m = new THREE.Object3D()
      m.position.set(p.x, y, p.z)
      m.quaternion.copy(c.g.quaternion)
      const shape = Math.floor(Math.random() * 6)
      crumbs.current.push({ shape, sy: Math.max(0.02, p.len) / bin.chunkShape(shape).len, look: stickLook(2, CRUMB_SPENT), lay: pieceOf(p.x, p.z, y, p.yaw, p.len),
        roll: Math.random() * 6, age: 0, m, qEnd: m.quaternion.clone() })
    }
    for (let i = crumbs.current.length - CRUMB_MOST - 1; i >= 0; i--) crumbs.current[i].age = Math.max(crumbs.current[i].age, CRUMB_FADES)
    burst(c.x, c.top, c.z)
    restack()
  }
  // sparks and ash flung up where the sticks land: two little point clouds, each particle with its own life
  const SPARKS = 80
  const sparkPts = useRef<{ x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; ash: boolean; s: number }[]>([])
  const sparkGeo = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SPARKS * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(SPARKS * 3), 3)); return g }, [])
  // (the ash's colours carry their alpha (item 242): it fades out into the air; with its colour only, it went to black, grey tiles over the fire)
  const ashGeo = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SPARKS * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(SPARKS * 4), 4)); return g }, [])
  const burst = (x: number, y: number, z: number) => {
    for (let i = 0; i < 9; i++) {
      const a = Math.random() * Math.PI * 2, v = 0.15 + Math.random() * 0.35
      // (sparks short-lived, thrown and falling; the ash lifted, lingering as it drifts down (item 242))
      const ash = i % 3 === 0
      sparkPts.current.push({ x, y, z, vx: Math.cos(a) * v, vy: 0.5 + Math.random() * 0.9, vz: Math.sin(a) * v, life: ash ? 1.3 + Math.random() * 0.9 : 0.5 + Math.random() * 0.7, ash, s: Math.random() * 6.28 })
    }
    if (sparkPts.current.length > SPARKS * 2) sparkPts.current.splice(0, sparkPts.current.length - SPARKS * 2)
  }
  /** (item 1943) charcoal catching spits: two or three sparks off where it's just gone red, a small crackle; no more than one stick's in a while (`spatAt`), however many catch at once */
  const spatAt = useRef(0)
  const spit = (x: number, y: number, z: number) => {
    if (SEEN.ms - spatAt.current < 140) return
    spatAt.current = SEEN.ms
    for (let i = 0; i < 3; i++) {
      const a = Math.random() * Math.PI * 2, v = 0.05 + Math.random() * 0.22
      sparkPts.current.push({ x, y, z, vx: Math.cos(a) * v, vy: 0.45 + Math.random() * 0.75, vz: Math.sin(a) * v, life: 0.35 + Math.random() * 0.45, ash: false, s: Math.random() * 6.28 })
    }
    if (active) coalCatch()
  }
  /** those lying by where another's landed hard, or the irons are poked in, jolted: each hops a little, more the nearer and the harder (`f` 0..1) */
  const jolt = (x: number, z: number, f: number, but?: Coal) => {
    for (const o of coals.current) {
      if (!o || o === but || !o.settled || o.gone) continue
      const d = Math.hypot(o.x - x, o.z - z)
      if (d < 0.25) o.hopV = (o.hopV ?? 0) + f * 1.4 * (1 - d / 0.25)
    }
  }
  /** the sticks lying in the bed, for game/coalPile (one still in the tongs counted where it's to lie: its place is taken; bedNow without) */
  const lyingNow = () => {
    const lying: Lay[] = []
    for (const c of coals.current) if (c && !c.gone && !c.dying) lying.push(layOf(c))
    return lying
  }
  /** the broken pieces as they come to rest among the sticks as they lie (`bed`) and on one another: when the heap's changed, and as some of them
   * have burnt away (what lay on those would be left in the air); each on its way there, those that lay already `wait` from now */
  const restBits = (bed: Lay[], wait = 0) => {
    const bits = settlePieces(crumbs.current.map((k) => k.lay), bed, PIT_LIFT, BED_TURN)
    crumbs.current.forEach((k, i) => {
      const l = bits[i], same = Math.hypot(l.x - k.lay.x, l.y - k.lay.y, l.z - k.lay.z) < 0.0005 && Math.abs(l.yaw - k.lay.yaw) < 0.002
      k.lay = l
      // (on its way there already: let it be)
      if (k.slip && same && k.age > 0) return
      const d = k.m.position.distanceTo(PIECE_AT.set(l.x, l.y - CHUNK_R * (1 - k.m.scale.x), l.z))
      lieTo(k.qEnd, l.yaw, l.slope, k.roll)
      k.slip = d < 0.0005 && k.m.quaternion.angleTo(k.qEnd) < 0.002 ? undefined : slipOff(k.m, 0.16 + 0.9 * Math.sqrt(d), k.age > 0 ? wait : 0)
    })
  }
  /** each stick's place and pose as it stands in the fire (game/coalTower's settleBed: each in its place, on those under it; one gone, those it held come down onto what's left), and
   * the broken pieces' among them. Only when the bed changes: a stick on it, or one gone. Those that move go together, in the time the furthest takes, once one being cleared has
   * crumbled out of their way: none jumps and none falls through another */
  const restack = () => {
    const live: Coal[] = []
    let wait = 0
    for (const c of coals.current) if (c && !c.gone && !c.tongs) { if (c.dying) wait = Math.max(wait, CLEARED_S - c.dyT); else live.push(c) }
    const bed = settleBed(live.map(layOf), PIT_LIFT, BED_TURN)
    let far = 0
    live.forEach((c, i) => { if (c.settled) far = Math.max(far, Math.hypot(bed[i].x - c.x, bed[i].y - c.y, bed[i].z - c.z)) })
    live.forEach((c, i) => {
      const l = bed[i]
      // (on its way there already: let it be)
      if (c.slip && l.x === c.tx && l.y === c.top && l.z === c.tz && l.yaw === c.yaw && l.slope === c.slope) return
      c.tx = l.x; c.tz = l.z; c.yaw = l.yaw; c.top = l.y; c.slope = l.slope
      c.lasts = lastsFor(l); c.bears = bears(l, bed)
      lieTo(c.qEnd, c.back ? c.yaw + Math.PI : c.yaw, c.back ? -c.slope : c.slope, c.roll)
      if (c.settled) slipTo(c, Math.min(0.75, 0.28 + 1.6 * far), wait)
    })
    restBits(bed, wait)
    touching.current = touchesOf(live, bed)
  }
  /** a stick lying on the bed sent on its way to where it lies now, in `s` seconds, `wait` from now (there already: left as it is) */
  const slipTo = (c: Coal, s: number, wait = 0) => {
    c.slip = Math.hypot(c.x - c.tx, c.y - c.top, c.z - c.tz) < 0.0005 && c.g.quaternion.angleTo(c.qEnd) < 0.002 ? undefined : slipOff(c.g, s, wait)
  }
  /** a stick that has burnt down to ash: the only kind that's cleared to make room (a burning one isn't pushed out by new charcoal) */
  const ashedOut = (c: Coal) => c.age / COAL_LAST_S > 0.72
  /** those burnt to ash, the uppermost of the tower first: as they're cleared, so what's under them still stands */
  const ashFrom = (list: Coal[]) => list.filter(ashedOut).sort((a, b) => (b.slot ?? 0) - (a.slot ?? 0))
  /** the sticks burnt through to ash lying in the bed */
  const ashCount = () => coals.current.filter((c) => c && !c.gone && !c.dying && ashedOut(c)).length
  /** the fire tidied with the irons (item 108): what's burnt to ash knocked off it (what nothing stands on yet), the rest a little up for it */
  const tidyFire = () => {
    for (const c of coals.current) if (c && !c.gone && !c.dying && ashedOut(c) && !c.bears) c.dying = true
    restack()
    raked.current = performance.now()
    if (fire && heatOf() > 0.02) fire.current = Math.min(1, fire.current + TIDY_GAIN)
  }
  // (for the irons clicked by the player, shut or open: they tidy it themselves once they've been worked over it)
  IRONS.tidy = tidyFire
  /** whether there's room on the bed for more: under the most sticks it holds, or some already ash to be cleared */
  const roomForCoal = () => {
    const alive = coals.current.filter((c) => c && !c.gone && !c.dying)
    return roomFor(alive.length, alive.filter(ashedOut).length, COAL_MAX)
  }
  /** whether one more stick can go on: the bed has room for it, and a place free, or one with only ash in it */
  const canPlaceCoal = () => roomForCoal() && (nextPlace(lyingNow()) !== null || coals.current.some((c) => c && !c.gone && !c.dying && ashedOut(c)))
  /** a handful of charcoal: six or seven sticks */
  const coalPortion = () => COAL_PER_ADD.min + Math.floor(Math.random() * (COAL_PER_ADD.max - COAL_PER_ADD.min + 1))
  /** the next stick's place among those in `lying`, and the size it takes (game/coalTower: the crib from the salt up, a few out under the net, then the long ones leant on it); with every place
   * taken, the uppermost that's burnt to ash is cleared for it (taken off `lying`); null when even that leaves none */
  const placeFor = (lying: Lay[]) => {
    let spot = bedStick(lying, Math.random, PIT_LIFT, BED_TURN)
    for (let tries = 0; !spot && tries < 3; tries++) {
      const spent = ashFrom(coals.current.filter((c) => c && !c.gone && !c.dying))[0]
      if (!spent) break
      spent.dying = true
      restack()
      lying.splice(0, lying.length, ...settleBed(lying.filter((l) => l.slot !== spent.slot), PIT_LIFT, BED_TURN))
      spot = bedStick(lying, Math.random, PIT_LIFT, BED_TURN)
    }
    return spot
  }
  /** charcoal onto the fire: a load (the chef, the button), or `count` sticks (one, dragged from the crate by hand); (item 1943) `lain`: lying there already, black (0) or burning
   * (1): laid in hours gone by in one go (hoursOn), or the fire a tab's taken up again with */
  const dropCoals = (from?: { x: number; y: number; z: number }, count?: number, force = 0, lain?: number) => {
    bedSeeded.current = true
    // (only as many as the bed has room for: the most it holds, less those still burning; ones burnt to ash are cleared to make room)
    const aliveNow = coals.current.filter((c) => c && !c.gone && !c.dying)
    const n = Math.min(count ?? COAL_PER_ADD.min + Math.floor(Math.random() * (COAL_PER_ADD.max - COAL_PER_ADD.min + 1)), COAL_MAX - aliveNow.length + aliveNow.filter(ashedOut).length)
    if (n <= 0) return 0
    const base = coals.current.length
    // (a bed only holds so many sticks: when the new ones would take it past the most, those burnt to ash go at once, shrinking away)
    const alive = coals.current.filter((c) => c && !c.gone && !c.dying)
    for (const c of ashFrom(alive).slice(0, Math.max(0, alive.length + n - COAL_MAX))) c.dying = true
    // (always out of the crate of binchotan, whether it's clicked or a stick let go over the fire: thrown from there across the table)
    const crateAt = positionOf('crate')
    const start = from ?? { x: DECOR.crate.at[0] + crateAt[0], y: 0.34 + crateAt[1], z: DECOR.crate.at[1] + crateAt[2] }
    // (some cleared: onto the heap as it comes down for it)
    if (alive.some((c) => c.dying)) restack()
    const lying = coals.current.filter((c) => c && !c.gone && !c.dying).map(layOf)
    let placed = 0
    for (let k = 0; k < n; k++) {
      // (each into its own place, one after another (placeFor); with none left, the rest stay in the crate)
      const spot = placeFor(lying)
      if (!spot) break
      const { lay } = spot
      lying.push(lay)
      // (the charcoal as it came from the crate, black; how it burns is the layer's, by how far it's caught and where it lies)
      const g = new THREE.Object3D(), look = stickLook()
      g.visible = false
      coals.current[base + k] = { g, look, ...caught(look, lay, lain), x: start.x + (Math.random() - 0.5) * 0.06, y: start.y, z: start.z + (Math.random() - 0.5) * 0.06, vx: 0, vz: 0, vy: 0,
        rx: Math.random() * 3, rz: Math.random() * 3, ry: Math.random() * 6, sx: (Math.random() - 0.5) * 14 * (1 + 1.5 * force), sz: (Math.random() - 0.5) * 14 * (1 + 1.5 * force), force,
        settled: false, top: lay.y, delay: k * 0.11 + Math.random() * 0.05, bounced: false, age: 0, gone: false, dying: false, dyT: 0,
        tx: lay.x, tz: lay.z, yaw: lay.yaw, slope: lay.slope, lx: lay.x, lz: lay.z, ly: lay.y, qEnd: new THREE.Quaternion(), ...stickSize({ half: lay.half, r: lay.r, shape: spot.shape }), slot: lay.slot }
      placed++
    }
    if (!placed) return 0
    restack()
    if (lain !== undefined) {
      for (let k = 0; k < placed; k++) {
        const c = coals.current[base + k]
        c.settled = c.bounced = true
        c.delay = 0; c.slip = undefined
        c.x = c.tx; c.y = c.top; c.z = c.tz
        c.g.position.set(c.x, c.y, c.z); c.g.quaternion.copy(c.qEnd)
        c.g.visible = true
      }
      return placed
    }
    // (the flight to each one's place: about two thirds of a second)
    for (let k = 0; k < placed; k++) {
      // (thrown harder, it gets there sooner, flatter and faster)
      // (and none before the one it's to lie on)
      const c = coals.current[base + k], T = (0.55 + Math.random() * 0.06) * (1 - 0.55 * force)
      c.vx = (c.lx - c.x) / T
      c.vz = (c.lz - c.z) / T
      c.vy = (c.ly - c.y + 0.5 * 9.8 * T * T) / T
    }
    return placed
  }
  // (the fire bar's button, in App: a portion out of the crate, as many as the bed takes; it pays for those)
  useEffect(() => {
    if (!active || !bar) return
    COAL_BRIDGE.place = () => { coldAsk.current = KINDLED.red === 0; return fire && fire.current >= 1 - 1e-6 ? 0 : dropCoals(undefined, Math.min(SUPPLIES.coal(), coalPortion())) }
    return () => { COAL_BRIDGE.place = null }
  })
  /** (item 1832) how high his fire's to be kept just now (runChef's: game/fireTend's fireLow) */
  const coalMark = useRef(FIRE_LOW)
  /** (item 1832) whoever's putting charcoal on told how many more sticks it wants to be up to that, and how pressing it is */
  const tellCoal = () => {
    const at = fire?.current ?? 1
    COAL_ROUND.short = Math.max(0, Math.ceil((coalMark.current - at) / coalCharge(1).boost - 1e-6))
    COAL_ROUND.pace = coalPace(space === 'open', at, coalMark.current)
  }
  /** (item 1832) places in the bed kept for a portion of the crate's sticks (or for `n`), to be brought to it with the irons one at a time: each made
   * as it stands in the crate now (the fire's layer draws it there: the crate leaves it out), the last of the crate's first */
  const keepCoals = (n = coalPortion()): Coal[] => {
    const stickAt = CRATE.stickAt, list: Coal[] = []
    if (!stickAt || CRATE.apart.left > 0) return list
    bedSeeded.current = true
    const alive = coals.current.filter((c) => c && !c.gone && !c.dying)
    const most = Math.min(n, CRATE.left, COAL_MAX - alive.length + alive.filter(ashedOut).length)
    for (const c of ashFrom(alive).slice(0, Math.max(0, alive.length + most - COAL_MAX))) c.dying = true
    if (alive.some((c) => c.dying)) restack()
    const lying = coals.current.filter((c) => c && !c.gone && !c.dying).map(layOf)
    coalDraw.group.updateWorldMatrix(true, false)
    const from = coalDraw.group.matrixWorld.clone().invert(), m = new THREE.Matrix4()
    for (let k = 0; k < most; k++) {
      const stick = stickAt(CRATE.left - 1 - k, m), spot = stick && placeFor(lying)
      if (!spot) break
      const { lay } = spot
      lying.push(lay)
      const g = new THREE.Object3D(), its = stickSize({ half: lay.half, r: lay.r, shape: stick.shape })
      m.premultiply(from).decompose(g.position, g.quaternion, g.scale)
      // (its size in the crate, against its size in the bed: the crate's drawn bigger)
      const wide = (stick.r * g.scale.x) / MODEL_R / its.wide, long = (stick.len * g.scale.y) / MODEL_LEN / its.long, rim = stick.rim * g.scale.y
      g.scale.set(wide, long, wide)
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(g.quaternion), own = new THREE.Quaternion().setFromUnitVectors(UP_AXIS, up).invert().multiply(g.quaternion)
      const look = stickLook()
      list.push({ g, look, ...caught(look, lay), x: g.position.x, y: g.position.y, z: g.position.z, vx: 0, vz: 0, vy: 0, rx: 0, rz: 0, ry: 0, sx: 0, sz: 0,
        settled: false, top: lay.y, delay: 0, bounced: false, age: 0, gone: false, dying: false, dyT: 0,
        tx: lay.x, tz: lay.z, yaw: lay.yaw, slope: lay.slope, lx: lay.x, lz: lay.z, ly: lay.y, qEnd: new THREE.Quaternion(), ...its, slot: lay.slot,
        tongs: true, roll: 2 * Math.atan2(own.y, own.w), rim })
    }
    coals.current.push(...list)
    CRATE.apart.left = list.length
    CRATE.apart.from = CRATE.left - list.length
    if (list.length) restack()
    return list
  }
  /** (item 1832) one let go of by the irons, `u` of its time on its way to its place: on over the bed, slower as it goes (coalPile's wayOver), one of its four sides coming to lie flat */
  const layOn = (c: Coal, u: number) => {
    const { way, roll } = c.laid!, k = u * (2 - u), l = alongWay(way, k, LAID)
    c.x = l.x; c.y = l.y; c.z = l.z
    c.g.position.set(c.x, c.y, c.z)
    lieTo(c.g.quaternion, l.yaw, l.slope, roll + (c.roll - roll) * k)
  }
  /** the sticks lying in the bed (not one still in the irons or the crate, nor one on its way) */
  const bedNow = () => { const out: Lay[] = []; for (const c of coals.current) if (c && !c.gone && !c.dying && !c.tongs) out.push(layOf(c)); return out }
  /** (item 1832) one let go of by the irons, over its place in the bed or short of it: there in `s` seconds, as it was held; the fire told of it */
  const layCoal = (c: Coal, s: number) => {
    if (!c.tongs || !coals.current.includes(c)) return
    const others = bedNow(), roll = rollOf(c.g.quaternion)
    c.tongs = false; c.lifted = false
    c.roll = flatUp(roll)
    restack()
    // (either end of it foremost: told the way it's held)
    const to = layOf(c)
    c.laid = { t: 0, s: Math.max(0.01, s), roll, way: wayOver(lieOf(c.g, to), c.back ? { ...to, yaw: to.yaw + Math.PI, slope: -to.slope } : to, others, PIT_LIFT) }
    layOn(c, 0)
    onAddCharcoal?.(1, false, true)
    tellCoal()
  }
  /** (item 1832) those not brought after all: back in the crate, their places given up (one in the irons too) */
  const leaveCoals = (list: Coal[]) => {
    let left = false
    for (const c of list) {
      if (!c.tongs) continue
      if (c.lifted) backToCrate()
      c.tongs = false; c.gone = true; c.g.visible = false
      left = true
    }
    CRATE.apart.left = 0
    if (left) restack()
  }
  /** (item 2025, the owner's 「然後最重要的是前置作業」) last night's charcoal still on the hearth as he comes to make it ready (kitchen/hearthStore): the `most` of it that lies uppermost his to take out one by one in
   * the irons, the rest, burnt through, crumbling where it lies; each told of in the hearth's own frame, and `own` how it was turned about its length as he took hold of it. (A whole fire of the
   * player's, left burning: what lies at the foot of it for the irons, the rest of it coming down from the top, one after another, as he sets them to it: hisFall) */
  const hisLot = useRef<{ c: Coal; own: THREE.Quaternion | null }[]>([])
  const hisFall = useRef<{ list: Coal[]; on: boolean; t: number }>({ list: [], on: false, t: 0 })
  /** charcoal cleared off the hearth: the crate's again if it never caught */
  const cleared = (c: Coal) => { if (!c.burnt) backToCrate() }
  const hisSticks = (most: number): Lying[] => {
    const F = HEARTH.frame, on = coals.current.filter((c) => c && !c.gone && !c.dying && !c.tongs).sort((a, b) => b.top - a.top), whole = !!F && on.length > STICKS_MOST
    const up = !F ? [] : whole ? on.slice(-most) : on.slice(0, most), rest = whole ? on.slice(0, -most) : on.slice(up.length)
    hisFall.current = { list: whole ? rest : [], on: false, t: 0 }
    if (!whole) {
      for (const c of rest) { c.dying = true; cleared(c) }
      if (rest.length) restack()
      if (fire) fire.current = Math.min(fire.current, up.length * coalCharge(1).boost)
    }
    hisLot.current = up.map((c) => ({ c, own: null }))
    if (!F) return []
    F.updateWorldMatrix(true, false); coalDraw.group.updateWorldMatrix(true, false)
    const to = F.matrixWorld.clone().invert().multiply(coalDraw.group.matrixWorld)
    return up.map((c) => {
      const p = new THREE.Vector3(c.tx, c.top, c.tz).applyMatrix4(to), way = new THREE.Vector3(Math.cos(c.yaw), c.slope, Math.sin(c.yaw)).multiplyScalar(c.back ? -1 : 1).transformDirection(to)
      return { p: [p.x, p.y, p.z], way: [way.x, way.y, way.z], long: c.long * MODEL_LEN, r: c.wide * MODEL_R, real: true }
    })
  }
  const hisStickAt = (i: number, p: Readonly<V3>, q: Readonly<Q4>) => {
    const h = hisLot.current[i], F = HEARTH.frame
    if (!h || !F || h.c.gone) return
    const c = h.c, back = coalDraw.group.matrixWorld.clone().invert().multiply(F.matrixWorld), held = new THREE.Quaternion().setFromRotationMatrix(back).multiply(new THREE.Quaternion(q[0], q[1], q[2], q[3]))
    if (!h.own) {
      h.own = held.clone().invert().multiply(c.g.quaternion)
      c.tongs = c.lifted = true
      c.slip = undefined
      restack()
    }
    c.g.position.set(p[0], p[1], p[2]).applyMatrix4(back)
    c.g.quaternion.copy(held.multiply(h.own))
    c.x = c.g.position.x; c.y = c.g.position.y; c.z = c.g.position.z
    coalDraw.moved(c)
  }
  const hisFire = (now: boolean) => {
    const F = hisFall.current
    if (!F.list.length) return
    if (now) { for (const c of F.list) if (!c.gone) { c.gone = true; c.g.visible = false; cleared(c) } F.list = []; restack(); return }
    F.on = true
    // (the player's: told what's become of it. His own, his fish done on it, he clears without a word)
    if (handsToday()) window.dispatchEvent(new CustomEvent('jgs-owner-says', { detail: fireCleared(lang) }))
  }
  /** (each frame) one more of them down every FALL_EACH_S, the fire with them */
  const fallStep = (dt: number) => {
    const F = hisFall.current
    if (!F.on) return
    for (F.t += dt; F.t >= FALL_EACH_S && F.list.length; F.t -= FALL_EACH_S) {
      const c = F.list.shift()!
      if (!c.gone && !c.dying) { c.dying = true; cleared(c) }
      if (fire) fire.current = Math.min(fire.current, (F.list.length + hisLot.current.length) * coalCharge(1).boost)
    }
    if (!F.list.length) { F.on = false; restack(); coalClink(0.4) }
  }
  const binHisStick = (i: number) => {
    const h = hisLot.current[i]
    if (!h || h.c.gone) return
    const lay = !h.c.tongs
    h.c.tongs = h.c.lifted = false
    h.c.gone = true; h.c.g.visible = false
    cleared(h.c)
    if (fire) fire.current = Math.min(fire.current, hisLot.current.filter((x) => !x.c.gone).length * coalCharge(1).boost)
    if (lay) restack()
  }
  useEffect(() => {
    HEARTH.sticks = { lie: hisSticks, move: hisStickAt, bin: binHisStick, fall: hisFire }
    return () => { HEARTH.sticks = null }
  })
  useEffect(() => {
    const S = COAL_STICKS
    S.frame = coalDraw.group
    S.keep = keepCoals
    S.gripped = (c) => { (c as Coal).lifted = true; CRATE.apart.left = Math.max(0, CRATE.apart.left - 1); liftFromCrate(); coalClink(0.12) }
    S.moved = (c) => { if (coals.current.includes(c as Coal)) coalDraw.moved(c as Coal) }
    S.drop = (c, s) => layCoal(c as Coal, s)
    S.leave = (list) => leaveCoals(list as Coal[])
    S.spark = (x, y, z) => { burst(x, y, z); jolt(x, z, 0.3); coalClink(0.3) }
    S.stands = (slot) => pieces.current.some((p) => p.ringSlot === slot)
    S.bed = bedNow
    return () => { S.frame = S.keep = S.gripped = S.moved = S.drop = S.leave = S.spark = S.stands = S.bed = null }
  })
  if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __dropCoals: dropCoals, __fire: fire, __coals: coals, __crumbs: crumbs, __pieces: pieces })
  const [shards, setShards] = useState<{ id: number; x: number; y: number; z: number; s: number; r: number; t: number }[]>([])
  /** the kitchen's floor, where a dish let go off the table lands (the scene's y) */
  const FLOOR_Y = GRILL_OFFSET.y - KITCHEN_DROP
  const LIFT = 0.25
  /** whether a place (the scene's x, z) is off the cook's table (past its edges, less the thing's own radius) */
  const outsideTable = (at: THREE.Vector3, r: number) => {
    const a = at.dot(ALONG) + FIRE_SHIFT.dot(ALONG), l = at.dot(LAY) + FIRE_SHIFT.dot(LAY)
    // (and over the notch cut into its front: nothing to stand on there)
    const inNotch = (a > COOK_NOTCH.along[0] + 0.05 && a < COOK_NOTCH.along[1] - 0.05 && l > COOK_NOTCH.lay[0] + 0.05)
      || (a > SOUS_NOTCH.along[0] + 0.05 && l > SOUS_NOTCH.lay[0] + 0.05 && l < SOUS_NOTCH.lay[1] - 0.05)
    return inNotch || a < COOK_TABLE.along[0] - 0.05 || a > COOK_TABLE.along[1] + 0.05 || l < COOK_TABLE.lay[0] - 0.05 || l > COOK_TABLE.lay[1] + 0.05 - 0 * r
  }
  /** a container at home, moved by its nudge (no spare plates or dishes stacked on the table any more: they're all in the dish cabinet, but
   * for the tasting bowl; a plate or a side dish is on the table only while something's on it) */
  function atHome(key: string, home: THREE.Vector3) {
    return home.clone().add(nudge(key))
  }
  const bowlAt = () => { const v = new THREE.Vector3(...BOWL_TOP).add(nudge('bowl-0')); clearOfHearth(v, BOWL_R); return v }
  const basketAt = (n: number) => {
    // (the first stands at the table's left end; more, as they're needed, stand on the table's top in a row, as far apart as they're big)
    const [x, y, z] = n === 0 ? roast.basket!.at : BASKET_TOP
    return new THREE.Vector3(x, y, z).addScaledVector(LAY_DIR, -Math.max(0, n - 1) * BASKET_STEP * basketScale()).add(nudge(`basket-${n}`))
  }
  /** how many one basket holds at its size (its floor's area: the menu's capacity at its size as made); more go in another set down beside it */
  const basketHolds = () => Math.max(4, Math.round((roast.basket?.capacity ?? 10) * basketScale() ** 2))
  /** where a container (plate-n, dish-n, basket-n, the seasoning box, the bin) is now */
  const containerAt = (key: string): THREE.Vector3 => {
    const [kind, n] = key.split('-')
    if (kind === 'cat') return CAT_SPOT.clone()
    if (kind === 'box' || kind === 'bin') return (carriers[kind]?.[0]?.home.clone() ?? new THREE.Vector3()).add(nudge(kind))
    if (kind === 'tray') return trayAt()
    if (kind === 'bar') return BAR_AT_SCENE.clone()
    if (kind === 'lantern') return new THREE.Vector3(DECOR.lantern.at[0], 0, DECOR.lantern.at[1]).add(nudge('lantern'))
    if (kind === 'trash') return new THREE.Vector3(...(roast.trash ?? [0, 0, 0])).add(nudge('trash'))
    if (kind === 'rawdish') return atHome('rawdish', new THREE.Vector3(...(roast.rawDish?.at ?? [0, 0, 0])))
    if (kind === 'bowl') return bowlAt()
    // (the plating place's frame is the room's: in the fire's own, FIRE_SHIFT back, as the plates there are (readyFoodAt); without it the box
    // stood off the table's corner, half over the floor, what was packed into it hanging out over the bin (the owner's "brown block"))
    // (on the serving counter once it's found (item 167): in a plate at the plating place's second slot, it was)
    if (kind === 'takeout') return SERVE_COUNTER.at ? barToFire(SERVE_COUNTER.at) : new THREE.Vector3().addScaledVector(ALONG, TAKEOUT_SPOT.along).addScaledVector(LAY, TAKEOUT_SPOT.lay).sub(FIRE_SHIFT)
    return kind === 'plate' ? plateAt(+n) : kind === 'dish' ? dishAt(+n) : basketAt(+n)
  }
  /** where the fan hangs: from its peg past the ledge's left end, its paper's middle below it (Decor turns it to face the cook) */
  const fanAt = () => containerAt('box').addScaledVector(ALONG, FAN_PEG.along).add(new THREE.Vector3(0, FAN_PEG.up - FAN_DROP, 0))
  const footprint = (key: string) => {
    const kind = key.split('-')[0]
    return { plate: PLATE_R, dish: DISH_R, basket: BASKET_R * basketScale(), box: BOX_R, bin: BIN_R, tray: 0.6, trash: TRASH_R, rawdish: DISH_R, bowl: BOWL_PUSH, lantern: DECOR.lantern.r }[kind] ?? 0.3
  }
  /** a container's footprint as circles: one for most, three in a row along the long tray */
  const circlesOf = (key: string, at: THREE.Vector3) => key === 'tray'
    ? [-1, 0, 1].map((k) => ({ p: at.clone().addScaledVector(STACK_DIR, k * (TRAY_W - TRAY_D) / 2), r: TRAY_D / 2 + 0.02 }))
    : [{ p: at.clone(), r: footprint(key) }]
  /** everything standing on the table that can be moved, for bumping into */
  const containerKeys = () => [
    ...Array.from({ length: plateCount }, (_, n) => `plate-${n}`),
    ...(roast.dish ? Array.from({ length: dishCount }, (_, n) => `dish-${n}`) : []),
    ...(roast.basket ? Array.from({ length: basketCount }, (_, n) => `basket-${n}`) : []),
    ...Object.keys(carriers),
    ...(roast.tray ? ['tray'] : []),
    ...(roast.trash ? ['trash'] : []),
    ...(roast.rawDish ? ['rawdish'] : []),
    'bowl-0',
    'lantern',
  ]
  /**
   * Keep a moved container from passing through things: out of the stone ring, and clear of every other
   * plate, dish, basket, the box and the bin (round footprints, pushed apart until they just touch).
   */
  const settle = (key: string, at: THREE.Vector3, stacking = false, byHand = true) => {
    // (the ledge is fixed to the hearth: nothing pushes it, and it pushes nothing (it's up off the table, over the cook's place))
    if (FIXED.has(key)) return at
    const r = footprint(key)
    // (what it's stacked with doesn't push it away; nor, while an empty one is carried, other empty ones it could go on)
    const others = containerKeys().filter((k) => k !== key && (!FIXED.has(k) || (byHand && FIXED_ON_TOP.has(k))) && !sameStack(k, key) && !(stacking && STACKABLE(k) && !holds(k)))
      .flatMap((k) => circlesOf(k, containerAt(k)))
    // the crate (the fan hangs on its hook, up off the table)
    for (const d of [DECOR.crate, DECOR.rice]) others.push({ p: new THREE.Vector3(d.at[0], 0, d.at[1]), r: d.r })
    // the bar behind the fire (shop open) is in the way too
    if (bar) for (const c of GRILL_COUNTERS) for (let k = -2; k <= 2; k++) others.push({ p: toGrillScene(c.at.clone().addScaledVector(c.along, k * c.length / 4.5)).sub(FIRE_SHIFT), r: 0.42 * GRILL_SCALE })
    // the soup bowls on the table are in the way too
    root.traverse((o) => {
      const id = o.userData.itemId as string | undefined
      if (id && roast.drinks?.includes(id) && o.visible && o.scale.x > 0.01) others.push({ p: o.position.clone(), r: id === 'Sake' ? 0.22 : 0.19 })
    })
    // (what's kept in the cubbies under the top isn't in the way of anything on it)
    for (let k = others.length - 1; k >= 0; k--) if (others[k].p.y < -0.1) others.splice(k, 1)
    for (let i = 0; i < 8; i++) {
      // (nothing on the table's drawn-in end hangs over the side counter's lip: kept a plank in from it)
      // (the seasoning box, with its pots, reaches further than its round footprint: held a little further in)
      const edge = COOK_TABLE.along[0] - FIRE_SHIFT.dot(ALONG) + r + 0.16 + (key === 'box' ? 0.1 : 0)
      const here = at.dot(ALONG)
      if (here < edge) at.addScaledVector(ALONG, edge - here)
      // (nor hanging over the table's right-hand end, its back or its front)
      const farEnd = COOK_TABLE.along[1] - FIRE_SHIFT.dot(ALONG) - r - 0.16
      if (here > farEnd) at.addScaledVector(ALONG, farEnd - here)
      const across = at.dot(LAY)
      const acrossMax = COOK_TABLE.lay[1] - FIRE_SHIFT.dot(LAY) - r - 0.16, acrossMin = COOK_TABLE.lay[0] - FIRE_SHIFT.dot(LAY) + r + 0.16
      if (across > acrossMax) at.addScaledVector(LAY, acrossMax - across)
      else if (across < acrossMin) at.addScaledVector(LAY, acrossMin - across)
      // (kept off the square hearth: a round thing by its reach, the tray (a long board, square to the table) by its whole length and width)
      // (the tasting bowl by its whole rim, as where it's drawn is worked out: else the two disagree and it creeps a little each time)
      if (key === 'tray') clearOfHearth(at, 0.04, TRAY_W, TRAY_D)
      else clearOfHearth(at, key === 'bowl-0' ? BOWL_R : r)
      // (the tray is long: each of its circles is pushed clear, carrying the whole tray)
      for (const own of circlesOf(key, at)) {
        for (const o of others) {
          const dx = own.p.x - o.p.x
          const dz = own.p.z - o.p.z
          const dd = Math.hypot(dx, dz) || 1e-6
          const min = own.r + o.r + 0.02
          if (dd < min) {
            at.x += (dx / dd) * (min - dd)
            at.z += (dz / dd) * (min - dd)
            own.p.x += (dx / dd) * (min - dd)
            own.p.z += (dz / dd) * (min - dd)
          }
        }
      }
    }
    // (and last of all, never off the table's top, whatever pushed it: the edges are hard)
    {
      const edge = COOK_TABLE.along[0] - FIRE_SHIFT.dot(ALONG) + 0.16
      const a1 = at.dot(ALONG), l1 = at.dot(LAY)
      const aMax = COOK_TABLE.along[1] - FIRE_SHIFT.dot(ALONG) - 0.16
      const lMin = COOK_TABLE.lay[0] - FIRE_SHIFT.dot(LAY) + 0.16, lMax = COOK_TABLE.lay[1] - FIRE_SHIFT.dot(LAY) - 0.16
      if (a1 < edge + r * 0.5) at.addScaledVector(ALONG, edge + r * 0.5 - a1)
      if (a1 > aMax - r * 0.5) at.addScaledVector(ALONG, aMax - r * 0.5 - a1)
      if (l1 < lMin + r * 0.5) at.addScaledVector(LAY, lMin + r * 0.5 - l1)
      if (l1 > lMax - r * 0.5) at.addScaledVector(LAY, lMax - r * 0.5 - l1)
    }
    // (and never left on the hearth: pushed apart from the rest after it was cleared of it, a thing could be shoved back onto it (the
    // owner saw the lantern standing in the fire with many plates out))
    if (key === 'tray') clearOfHearth(at, 0.04, TRAY_W, TRAY_D)
    else clearOfHearth(at, key === 'bowl-0' ? BOWL_R : r)
    return at
  }
  const [basketCount, setBasketCount] = useState(1)
  /** since when the fire's run past HOT_AT (seconds), for the third cook's water */
  const hotSince = useRef<number | null>(null)
  /** when the grill last asked the third cook for charcoal (seconds) */
  const coalAsked = useRef(0)
  /** (item 1832) when the chef last said there's no charcoal left (the same clock, s): the round goes on without any now, and said in each he'd say nothing else */
  const noCoalSaid = useRef(-NO_COAL_S)
  // (with the shop open nothing goes in the basket or on the side dishes: it's all served at the bar, unwrapped)
  /** while the shop's closed and the cook's at it by hand, everything that comes off the fire goes into the tasting bowl (item 2000: but what the owner's grilling for
   * himself: by hand from any view now, so not only while the player's at the hearth's) */
  /** a potato or a sweet potato in its foil: the basket's (roast.basketItems) */
  const isTuber = (p: Piece) => !!roast.basket && !!roast.basketItems?.includes(p.id)
  const inBowl = (p: Piece) => (p.collected ? !!p.container?.startsWith('bowl') : (space !== 'open' && byHandRef.current && p.key !== selfGrill.current.key) || (space === 'open' && !!p.keepWarm && !isTuber(p)))
  // (the shop open, a potato or a sweet potato cooked for nobody is kept warm in the bamboo basket by the fire, not on the tray, for the
  // next customer who orders one (item 553, the owner's 「並看它能有甚麼公用，加入進去」: open, it stood there with nothing to do))
  const inBasket = (p: Piece) => !inBowl(p) && isTuber(p) && (space !== 'open' || (p.collected ? !!p.container?.startsWith('basket') : !!p.keepWarm))
  // onigiri and mochi off the grill net go on little side dishes of their own
  const onDish = (p: Piece) => !inBowl(p) && space !== 'open' && !!roast.dish && !!roast.net?.includes(p.id)
  const dishAt = (n: number) => {
    // (as many as are needed in a row on the table's top, clear of what stands there)
    const [x, y, z] = DISH_TOP
    return atHome(`dish-${n}`, clearSpot('dish', n, DISH_R, (m) => new THREE.Vector3(x, y, z).addScaledVector(STACK_DIR, -Math.max(0, m - 1) * DISH_STEP)))
  }
  const [dishCount, setDishCount] = useState(1)
  // nothing on the table overlaps: every plate, dish, basket, box, bucket, bin and tray is pushed clear of the
  // fire and of each other where it stands — at the start, and whenever another plate or basket is put out
  useLayoutEffect(() => {
    // (the seasoning box starts beside the cook, in the table's corner by where they stand, not out against the counter's edge)
    // (the water bucket on the table's top by the third cook's bay, the trash bin on the floor by the cook's step, whatever was kept from
    // before (the bucket stood on the floor by his other foot, and before that on the table, drawn three times its size))
    const floorY = CHEF_AT.y
    if (carriers.bin) {
      const h = carriers.bin[0].home
      const want = new THREE.Vector3().addScaledVector(ALONG, FLOOR_BUCKET.along - FIRE_SHIFT.dot(ALONG)).addScaledVector(LAY, FLOOR_BUCKET.lay)
      moved.current.set('bin', new THREE.Vector3(want.x - h.x, floorY - h.y, want.z - h.z))
    }
    if (roast.trash) {
      const t = roast.trash
      const want = new THREE.Vector3().addScaledVector(ALONG, FLOOR_TRASH.along - FIRE_SHIFT.dot(ALONG)).addScaledVector(LAY, FLOOR_TRASH.lay)
      moved.current.set('trash', new THREE.Vector3(want.x - t[0], floorY - t[1], want.z - t[2]))
    }
    // (and back on its hearth if it was ever let fall off the table, as it could be before it was fixed in place)
    const ledge = moved.current.get('box')
    if (ledge && (Math.abs(ledge.y) > 1e-4 || outsideTable(containerAt('box'), footprint('box')))) { moved.current.delete('box'); boxPlaced.current = false }
    if (carriers.box && !boxPlaced.current && !moved.current.has('box')) {
      boxPlaced.current = true
      const want = new THREE.Vector3().addScaledVector(ALONG, BOX_SPOT.along).addScaledVector(LAY, BOX_SPOT.lay)
      moved.current.set('box', new THREE.Vector3(want.x - carriers.box[0].home.x, 0, want.z - carriers.box[0].home.z))
    }
    for (let pass = 0; pass < 3; pass++) {
      for (const key of containerKeys()) {
        // (a stack stays where it was put; what's kept in the cubby under the table stays there till it's taken out)
        // (nor the lantern: it's where it was set; what's set out keeps clear of it)
        if (stackOn.current.has(key) || FIXED.has(key) || key === 'tray' || key === 'lantern' || outsideTable(containerAt(key), footprint(key))) continue
        const at = containerAt(key)
        const ok = settle(key, at.clone(), false, false)
        const shift = ok.sub(at)
        shift.y = 0
        if (shift.lengthSq() > 1e-6) moved.current.set(key, nudge(key).clone().add(shift))
      }
    }
    // (and what settle moved is moved on the table: the box with its pots and utensils, the bucket with its dipper)
    for (const [key, nodes] of Object.entries(carriers)) {
      const next = nudge(key)
      for (const b of nodes) b.node.position.copy(b.home).add(next)
      for (const t of tools) {
        if (carrierOf(t.node.name) !== key) continue
        t.home.copy(t.home0).add(next)
        if (t.back >= 1) t.node.position.copy(t.home)
      }
    }
    setMoveTick((t) => t + 1)
    // (settle and friends read the current counts and nudges)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plateCount, dishCount, basketCount, root, space])
  // (with the shop open, everything cooked is served to the customers along the bar behind the fire)
  // (only what a customer ordered: cooked for no one, it stays with the cook, on a plate of their own, not sent off to some seat)
  // (item 836, the Tester window's: what they've already eaten of it counted too, and a piece of theirs eaten or being eaten not: once theirs
  // was eaten and its piece taken back for someone else, they were owed it again, the next of it off the fire was set before them, uneaten
  // (not owed), and with food before them (FED) they never gave up or went: four of them sat on 48 to 134 minutes in a day)
  const owedIt = (g: Guest, p: Piece) => (g.state === 'waiting' || g.state === 'eating') &&
    g.orders.filter((o) => o === p.id).length > g.ate.filter((a) => a === p.id).length
      + pieces.current.filter((q) => q !== p && q.guest === g.id && q.id === p.id && !q.eaten && !(q.eat > 0)).length
  // (item 1842: from last orders on, those sat in before anyone it's to be taken away for (game/guests/lastOrders' dinersFirst), each in the order they came)
  const ownerOf = (p: Piece) => (LAST_CALL.on || SHOP.closing ? guests.current.find((g) => !g.takeout && owedIt(g, p)) : undefined) ?? guests.current.find((g) => owedIt(g, p))
  /** (item 1837) when a skewer waiting for the fire was ordered, the game's minutes from day 0 (put down as it's brought out: `present`, below) */
  const askedAt = (p: Piece) => p.node.userData.asked as number | undefined
  /** (item 1837) how many of each food those still here are owed, over what's been cooked for them (item 1842: `dine`, those sat in alone); and how many of each are on
   * the fire, nobody's yet */
  const stillOwed = (dine = false) => {
    const owed: Record<string, number> = {}, here = new Set<number>()
    for (const g of guests.current) {
      if ((g.state !== 'waiting' && g.state !== 'eating') || (dine && g.takeout)) continue
      here.add(g.id)
      for (const id of g.orders) owed[id] = (owed[id] ?? 0) + 1
      for (const id of g.ate) owed[id] = (owed[id] ?? 0) - 1
    }
    for (const p of pieces.current) if (p.guest !== undefined && here.has(p.guest) && !p.eaten && !(p.eat > 0)) owed[p.id] = (owed[p.id] ?? 0) - 1
    return owed
  }
  const onFireNow = () => {
    const n: Record<string, number> = {}
    for (const p of pieces.current) if (present(p) && !p.staged && !p.fetching && !p.collected && !p.eaten && p.trash < 0) n[p.id] = (n[p.id] ?? 0) + 1
    return n
  }
  /** (item 1837) how many more of the game's minutes it takes to cook what `g`'s takeaway `o` is still owed: the furthest from done of what's on the fire for it, as
   * it burns now, and its dish at its station; Infinity with any of it not begun yet */
  const cookLeft = (g: Guest, o: TakeoutOrder) => {
    const owed = g.orders.filter((id) => id in roast.times), had = (id: string) => { const i = owed.indexOf(id); if (i >= 0) owed.splice(i, 1) }
    for (const p of pieces.current) if (p.guest === g.id && !p.eaten) had(p.id)
    const on = pieces.current.filter((p) => owed.includes(p.id) && present(p) && !p.staged && !p.fetching && !p.collected && !p.eaten && p.trash < 0).sort((a, b) => b.progress - a.progress)
    let left = 0
    for (const id of owed) {
      const i = on.findIndex((p) => p.id === id)
      if (i < 0) return Infinity
      left = Math.max(left, (roast.times[id] - on[i].progress) / roastRate(Math.max(FIRE_LOW, heatOf())))
      on.splice(i, 1)
    }
    if (!o.pulp || o.pulpIn) return left
    if (KITCHEN.want.some((x) => x.guest === o.id)) return Infinity
    const c = KITCHEN.left.find((x) => x.guest === o.id) ?? KITCHEN.cooking
    return Math.max(left, c ? c.of - c.t : 0)
  }
  const destination = (p: Piece) => (space === 'open' && (p.container === 'bar' || (!p.collected && ownerOf(p))) ? 'bar' : inBowl(p) ? 'bowl' : inBasket(p) ? 'basket' : onDish(p) ? 'dish' : 'plate')

  /** take this container out of its stack (or what's on it off it), set down clear of the rest */
  const unstack = (key: string) => {
    for (const k of [stackTop(key), key]) {
      if (!stackOn.current.has(k)) continue
      stackOn.current.delete(k)
      const n = nudge(k).clone()
      n.y = 0
      moved.current.set(k, n)
      const base = containerAt(k).sub(n)
      const ok = settle(k, containerAt(k)).sub(base)
      ok.y = 0
      moved.current.set(k, ok)
    }
    setMoveTick((t) => t + 1)
  }
  /**
   * A piece for the plating place put to a slot there: the seat's own, if one's set out for it; else a free one, a plate laid in it off the plating place's stack
   * if the seat's plate isn't out yet (else the piece goes loose, to be added to the plate at the seat). None to be had (no slot free, or no
   * plate stacked there yet: the kitchen's gone for some), false: it stays held where it is, and is asked for again
   */
  const plateReady = (p: Piece) => {
    let k = PLATING.slots.findIndex((sl) => sl?.seat === p.seat)
    const plated = PLATES_OUT.has(p.seat)
    const free = k < 0 ? PLATING.slots.findIndex((sl) => sl === null) : -1
    if (k < 0 && (free < 0 || (!plated && PLATING.stock <= 0))) return false
    // (item 317, the owner's: onto the tray by the fire first, where its skewer's drawn out, and the floor's server lifts it onto its plate
    // with the tongs when they come for it; a place free there, or it waits by the fire (the tray full of what waits for its plates, the
    // oldest kept warm eaten by the staff to make room for it). Once it's been lifted onto its plate it's that plate's, as it was)
    const viaTray = !p.tonged
    const there = viaTray && p.trayAt === undefined ? onTheTray(p) : null
    const eat = there ? rowFor(p, there) : []
    if (!eat) return false
    if (k < 0) {
      k = free
      // (item 1890: a plate of the kind their order's served on, off the stack)
      const order = plated ? undefined : guests.current.find((g) => !g.takeout && g.seat === p.seat && g.id === p.guest) ?? guests.current.find((g) => !g.takeout && g.seat === p.seat)
      const kind = order ? plateFor(order.orders) : 'round'
      PLATING.slots[k] = { seat: p.seat, plate: !plated, flying: 1, landed: 0, onTray: 0, tongs: false, kind }
      if (!plated) layPlate(PLATING.clean, kind, [LOW_RACK, PLATE_RACK])
    }
    for (const q of eat) { q.eaten = true; q.keepWarm = false; q.slot = null }
    p.readyAt = k
    if (viaTray) {
      // (where it lies on the tray; kept where it was if it's on it already (its customer gone and another's ordered it): no hop in place)
      const keep = !there
      if (there) for (p.trayAt = 0; there.some((q) => !q.eaten && (q.trayAt ?? q.slot) === p.trayAt);) p.trayAt++
      rowSpot(p, p.toP)
      if (keep && Math.hypot(p.node.position.x - p.toP.x, p.node.position.z - p.toP.z) < 0.02) p.flight = 1
    }
    // (a plate under it always: the seat's own, or for a later dish (the seat's plate gone out) a carrier dish (GuestBar3D's), never the bare
    // table (the owner saw a skewer lying on the wood))
    // (item 1333: at its place on the plate, as it'll lie before its customer)
    else p.toP.copy(readyFoodAt(k, p.spot ?? PLATE_MIDDLE, true))
    p.local.copy(p.toP).sub(containerAt('bar'))
    return true
  }
  /** (items 317 and 1831) what lies on the open shop's tray but `but`: what waits there for its plate, and (in the same row) what's kept warm on it */
  const onTheTray = (but?: Piece) => pieces.current.filter((q) => q !== but && !q.eaten && q.trash < 0 &&
    (q.trayAt !== undefined || (q.keepWarm && q.collected && q.slot !== null && !!q.container?.startsWith('bowl'))))
  /**
   * (item 1831) `p` given a place in the row on the tray (`there`: what's on it), or in the tasting bowl with the shop shut, by how wide its food
   * is as it lies there (game/service/tray's trayPlace), what's there moved along for it if need be: which of those kept warm are to be eaten
   * up for it, the oldest first; null, no room till some of what waits there goes
   */
  const rowFor = (p: Piece, there: Piece[]): Piece[] | null => {
    const home = p.node.userData.home as { s?: THREE.Vector3 } | undefined
    const n = lieOut(p, flatQ(p, ROW_Q), home?.s ?? ONE, BAR_FOOD_SCALE)
    if (n) lieBox(n)
    const w = n ? SB[5] - SB[4] : 0.2, warm = there.filter((q) => q.trayAt === undefined).sort((a, b) => (a.bowlAt ?? 0) - (b.bowlAt ?? 0))
    const r = trayPlace(there.map((q) => { const o = IN_ROW.get(q); return { x: o?.to ?? 0, w: o?.w ?? 0.2 } }), w, warm.map((q) => there.indexOf(q)), space === 'open' ? TRAY_WIDE : BOWL_WIDE)
    if (!r) return null
    there.forEach((q, i) => { const o = IN_ROW.get(q); if (o) o.to = r.there[i] })
    // (item 2024: what takes a platter to itself lies over the middle of the bowl, by itself in it)
    const x = space !== 'open' && !there.length && fillsPlatter(p.id) ? 0 : r.x
    IN_ROW.set(p, { x, to: x, w, across: n ? (SB[4] + SB[5]) / 2 : 0, along: n ? -(SB[0] + SB[1]) / 2 : 0 })
    return r.eat.map((i) => there[i])
  }
  /** and where its origin goes for its food's middle to be at that place: on the tray's rack, or in the bowl */
  const rowSpot = (p: Piece, out: THREE.Vector3) => {
    const b = bowlAt(), o = IN_ROW.get(p)
    out.copy(b)
    if (space === 'open') out.add(TRAY_OFF)
    if (o) out.addScaledVector(STACK_DIR, o.x - o.across).addScaledVector(LAY_DIR, -o.along)
    // (item 2024: the lobster's as long as the bowl's wide, and on no stick to lie across its rim by: none of it through the bowl's side (its tail was, at a rice cake's height))
    if (o && space !== 'open' && p.loose && fillsPlatter(p.id)) {
      if (o.upAt !== o.to) {
        const n = lieOut(p, flatQ(p, ROW_Q), (p.node.userData.home as { s?: THREE.Vector3 } | undefined)?.s ?? ONE, BAR_FOOD_SCALE)
        o.upAt = o.to; o.up = n ? bowlRest(LIE_PTS, n, o.along, o.to - o.across, BOWL_R) + 0.004 : BOWL_RIM
      }
      return out.setY(b.y + o.up!)
    }
    return out.setY(b.y + (space === 'open' ? TRAY_REST : p.loose ? 0.07 : BOWL_RIM + 0.02))
  }
  /**
   * The tongs by the tray (item 317), each frame: lying beside it, or in the floor's server's hand while they're at the plating place for a
   * plate: to a piece of that plate's on the tray (its skewer out of it), closed on it and lifting it in a low arc onto the plate, and on to
   * the next, or back down beside the tray (ServeTongs draws them; they're posed here, in the fire's frame)
   */
  const tongRef = useRef({ key: null as string | null, slot: -1, phase: 'rest' as TongPhase, t: 0, tip: new THREE.Vector3(), from: new THREE.Vector3(),
    first: true, open: 0, use: 0 })
  const tongStep = (dt: number) => {
    const T = tongRef.current
    const now = performance.now()
    T.t += dt
    // (where they lie: on the table beside the tray's end toward the plating place, along the way the food lies, their hinge on the server's
    // side (+LAY) and their grip toward the table's back)
    const b = bowlAt()
    const restTip = TONG_REST_TIP.copy(b).add(TRAY_OFF).addScaledVector(STACK_DIR, TRAY_SIDE * TONG_REST_OUT).addScaledVector(LAY_DIR, -TONG_LEN / 2)
    // (lying on their side, one arm on the table and the other over it)
    restTip.y = b.y + TONG_LIE
    // (the next piece to lift: one on the tray for a plate whose server's there, down on it, its skewer drawn out of it)
    // (item 1829: nor while he's putting something on it, or about to)
    const liftable = (k: number) => pieces.current.find((x) => x.readyAt === k && x.trayAt !== undefined && x.flight >= 1 && !x.eaten && x.trash < 0 &&
      !(x.skewerAt !== undefined && (x.pullAt === undefined || now - x.pullAt < PULL_MS)) && !dabWaits(DABBING, x))
    // (item 1148: the kitchen plates, the floor carries: what waits on the tray for its plate, lifted over by the owner at the fire, his hands
    // free, as he takes anything off it (CHEF_CARRY: reached for, taken in his tongs, carried round and set down on its plate), the plate whose
    // server's stood waiting first; the tray is where his tasting bowl stands
    // when the shop's shut, by him. The tongs went by themselves for the server: from where the floor's server stands they're 0.72 off, from
    // the nearest the third cook can stand 0.8, the hand off the arm (item 1133's fourteenth batch, this item's first try). Only a plate
    // whose server's waited TONG_WAIT_MS with him not come to it, or him away from the fire, has the tongs lift it, by themselves as before)
    const ownerHere = atHisFire()
    for (let k = 0; k < READY_SLOTS; k++) { const sl = PLATING.slots[k]; if (sl?.tongs && !TONG_WAITED.has(sl)) TONG_WAITED.set(sl, now) }
    // (item 1843: nor wanted elsewhere all this while (dueLong))
    // (item 1829: nor with one on the fire that can't wait)
    if (STAFF_TONGS.on && space === 'open' && ownerHere && CHEF_CARRY.key === null && !turnsFirst() && !OWNER_GRILL.late && !DABBING.now && T.phase === 'rest' && !dueLong(OWNER_DUE, SEEN.ms)) {
      let pick: { q: Piece; k: number } | null = null, pickWaited = false
      for (let k = 0; k < READY_SLOTS; k++) {
        const sl = PLATING.slots[k]
        if (!sl?.onTray) continue
        const q = liftable(k)
        if (q && (!pick || (sl.tongs && !pickWaited))) { pick = { q, k }; pickWaited = sl.tongs }
      }
      if (pick) {
        const { q: p, k } = pick
        // (onto its plate beside what's on it already, as the tongs set it: its place there now its own, the tray's left)
        // (item 1333: its place on the plate, planned from its customer's whole order)
        p.fromP.copy(p.node.position)
        p.fromQ.copy(p.node.quaternion)
        p.toP.copy(readyFoodAt(k, p.spot ?? PLATE_MIDDLE, true))
        p.local.copy(p.toP).sub(containerAt('bar'))
        p.trayAt = undefined
        p.tonged = true
        p.flight = 0
        takeUp(p, 'toPlate')
      }
    }
    const next = () => {
      if (space !== 'open') return null
      for (let k = 0; k < READY_SLOTS; k++) {
        const sl = PLATING.slots[k]
        if (!sl?.tongs || !sl.onTray) continue
        if (STAFF_TONGS.on && ownerHere && now - (TONG_WAITED.get(sl) ?? now) < TONG_WAIT_MS) continue
        const q = liftable(k)
        if (q) return { q, k }
      }
      return null
    }
    if (T.phase === 'rest' || T.phase === 'back') {
      const n = next()
      if (n) { T.key = n.q.key; T.slot = n.k; T.from.copy(T.tip); T.first = T.phase === 'rest' || T.t < TONG_BACK_S * 0.3; T.phase = 'reach'; T.t = 0 }
    }
    const p = T.key ? pieces.current.find((q) => q.key === T.key) : undefined
    // (its piece gone meanwhile (eaten, binned, its plate's customer gone): let go, back down)
    if ((T.phase === 'reach' || T.phase === 'lift') && (!p || p.eaten || p.trash >= 0 || (T.phase === 'reach' && p.trayAt === undefined))) {
      if (p) p.tong = false
      T.key = null; T.from.copy(T.tip); T.phase = 'back'; T.t = 0
    }
    if (T.phase === 'reach' && p) {
      // (from beside the tray, or from the plate it last set something on, to over the piece, opening as they come)
      const dur = T.first ? TONG_TAKE_S : TONG_S - TONG_LIFT_S
      const k = Math.min(1, T.t / dur), e = k * k * (3 - 2 * k)
      TONG_AT.copy(p.node.position).setY(p.node.position.y + 0.04)
      T.tip.lerpVectors(T.from, TONG_AT, e)
      T.tip.y += Math.sin(k * Math.PI) * 0.06
      T.open = THREE.MathUtils.lerp(T.open, 0.14, Math.min(1, dt * 14))
      T.use = T.first ? e : 1
      if (k >= 1) {
        // (closed on it: off the tray, onto its plate beside what's on it already, at its place on it (item 1333))
        p.fromP.copy(p.node.position)
        p.fromQ.copy(p.node.quaternion)
        p.toP.copy(readyFoodAt(T.slot, p.spot ?? PLATE_MIDDLE, true))
        p.local.copy(p.toP).sub(containerAt('bar'))
        p.trayAt = undefined
        p.tonged = true
        p.tong = true
        p.flight = 0
        T.phase = 'lift'; T.t = 0
      }
    } else if (T.phase === 'lift' && p) {
      // (holding it by its top as it goes over)
      T.tip.copy(p.node.position).setY(p.node.position.y + 0.035)
      T.open = THREE.MathUtils.lerp(T.open, -0.02, Math.min(1, dt * 20))
      T.use = 1
      if (p.flight >= 1) {
        p.tong = false
        T.key = null
        // (straight on to the next of this plate's, or another's whose server's there; none, back down beside the tray)
        const n = next()
        T.from.copy(T.tip)
        if (n) { T.key = n.q.key; T.slot = n.k; T.first = false; T.phase = 'reach' } else T.phase = 'back'
        T.t = 0
      }
    } else if (T.phase === 'back') {
      const k = Math.min(1, T.t / TONG_BACK_S), e = k * k * (3 - 2 * k)
      T.tip.lerpVectors(T.from, restTip, e)
      T.tip.y += Math.sin(k * Math.PI) * 0.05
      T.open = THREE.MathUtils.lerp(T.open, 0, Math.min(1, dt * 10))
      T.use = 1 - e
      if (k >= 1) { T.phase = 'rest'; T.t = 0 }
    } else {
      T.tip.copy(restTip)
      T.open = 0
      T.use = 0
    }
    // (their pose: lying on their side beside the tray, their grip toward the table's back (their arms one over the other: the way they
    // spread, up); in use tipped down to their grip from the server's hand, over it and toward them, their arms either side of what they hold)
    const K = KAKU.made
    if (!K) return
    TONG_X.copy(LAY_DIR).negate()
    TONG_Z.set(0, 1, 0)
    TONG_Y.crossVectors(TONG_Z, TONG_X).normalize()
    TONG_QR.setFromRotationMatrix(TONG_M.makeBasis(TONG_X, TONG_Y, TONG_Z))
    TONG_X.copy(LAY_DIR).multiplyScalar(-0.18).add(TONG_Y.set(0, -0.34, 0)).normalize()
    TONG_Z.crossVectors(TONG_X, TONG_Y.set(0, 1, 0)).normalize()
    TONG_Y.crossVectors(TONG_Z, TONG_X).normalize()
    TONG_QU.setFromRotationMatrix(TONG_M.makeBasis(TONG_X, TONG_Y, TONG_Z))
    const g = K.tongs
    g.quaternion.slerpQuaternions(TONG_QR, TONG_QU, THREE.MathUtils.clamp(T.use, 0, 1))
    // (the hinge from the grip back along them)
    g.position.copy(T.tip).addScaledVector(TONG_X.set(1, 0, 0).applyQuaternion(g.quaternion), -TONG_LEN)
    K.arms[0].rotation.y = -T.open
    K.arms[1].rotation.y = T.open
    // (with the tray: put away with it, shut)
    const s = T.phase === 'rest' ? TRAY_SWAP.tray : 1
    g.scale.setScalar(Math.max(1e-4, s))
    g.visible = s > 0.002
  }
  /**
   * The open shop: a cooked piece goes to the customer who's owed one of these, onto their plate at the bar (pieces already on it push the
   * new one along), or, with a server on the floor, out to the plating place, plated there for them to carry over (the owner's: the kitchen plates,
   * the floor only carries)
   */
  const serveTo = (p: Piece, owner: Guest) => {
    p.keepWarm = false
    // (a takeaway's: packed into the box at the plating place, side by side, the owner's hands taking it there)
    if (owner.takeout) {
      clearLay(p)
      p.guest = owner.id
      p.seat = -1
      const order = TAKEOUT.orders.find((o) => o.id === owner.id)
      p.container = 'takeout'
      p.body = null
      // (its box set out now, for it to land in)
      if (order) order.opened = true
      // (item 1783: where its order's plan has it (game/guests/takeoutPack's packOf): a set's in the compartment bento, its rice ball on its side
      // in the rice's cell, its fish or meat along the long one, its vegetables on the salad (one past the fish, theirs full); item 1824: anything
      // else's in the cedar box's main cell, by its size too (they were 57 mm apart whatever they were, a fish half in the next). For the first of
      // its kind in the order not laid there by another of theirs. Its food's middle put there, not its origin (a skewer's at its stick's end, 9
      // cm off it), its underside on the cell's floor, and as big as the room its place has, its own size (Dish's jitter) taken into it)
      const mine = order?.plan?.filter((pl) => pl.id === p.id) ?? []
      let k = 0
      for (let taken = true; taken && k < mine.length - 1; ) {
        taken = false
        for (const q of pieces.current) if (q !== p && q.guest === owner.id && q.container === 'takeout' && q.id === p.id && q.spotK === k && !q.eaten) { taken = true; k++; break }
      }
      const pl = mine[k] ?? cedarPlan([p.id])[0], cell = BOX_CELL[pl.cell]
      p.spotK = k
      const char = 1 - 0.08 * THREE.MathUtils.smoothstep(p.progress / (roast.times[p.id] ?? 1), 1.8, CHAR_FULL)
      const home = (p.node.userData.home?.s as THREE.Vector3 | undefined) ?? ONE, k1 = BAR_FOOD_SCALE * TAKEOUT_FOOD * char
      const lies = setLie(p, p.toQ, home, k1)
      const c = lies ? THREE.MathUtils.clamp(Math.min(pl.along / (SB[1] - SB[0]), pl.across / (SB[5] - SB[4]), cell.room / (SB[3] - SB[2])), Math.min(SET_CROWD_LEAST, pl.k), 1) : pl.k
      p.crowd = c
      const ox = pl.x - (lies ? (c * (SB[0] + SB[1])) / 2 : 0), oz = SET_Z + pl.z - (lies ? (c * (SB[4] + SB[5])) / 2 : 0)
      p.toP.copy(containerAt('takeout')).addScaledVector(LAY, -ox).addScaledVector(ALONG, oz)
      p.toP.y += tierOf(owner.id) * BOX_TIER + cell.floor + SET_REST
      p.local.copy(p.toP).sub(containerAt('takeout'))
      if (import.meta.env.DEV) SET_LAID.set(p.key, { id: p.id, cell: pl.cell, x: pl.x, z: pl.z, c, box: lies ? SB.map((v) => v * c) : null })
      return
    }
    const seat = owner.seat
    p.guest = owner.id
    p.seat = seat
    // (item 1333, the owner's 「食物比例真的太小了」: its place on their plate planned from all they've ordered (game/plateSize's plateSpotFor),
    // for the first of its kind in their order not taken by another of theirs still on it, kept on the plate for its own size as it's served;
    // brought to their served sizes, the places side by side 3.4 cm apart (item 557's) had them 2.9 cm off its edge and lying on one another)
    let k = 0
    for (let taken = true; taken; ) {
      taken = false
      for (const q of pieces.current) if (q !== p && q.guest === owner.id && q.id === p.id && q.spotK === k && !q.eaten && q.trash < 0) { taken = true; k++; break }
    }
    const home = menuIds.has(p.id) ? (p.node.userData.home as { s?: THREE.Vector3 } | undefined)?.s : undefined
    servedFit(p, home)
    // (on the plate at the plating place lying back across the table, side by side, in its middle: never over the table's end; on a
    // customer's plate as it lies before them, along their counter, a fish's head on their left (item 228: seatTurn), as it's turned to
    // once a server sets it down)
    flatQ(p, p.toQ, PLATING_DIR)
    // (the middle of its food where its place is, not its origin (a skewer's at its stick's end); a little smaller on a plate too full for all
    // of it at its size (game/plateSize's crowdFor), as the plan has it)
    p.crowd = crowdFor(owner.orders)
    // (item 1669, the owner's 「那下來還是有一串的感覺，應修正」: taken off its stick, its chunks laid on the plate as a cook lays them (roasting/
    // plateLay, game/service/offSkewer), the same way each time for this customer's this one; item 1831: in the room the plate's plan has for it,
    // round the rest of the order and its garnish)
    const place = plateSpotFor(owner.orders, p.id, k), fit = SERVED_FIT.get(p.node)
    const mid = place.room && fit ? planLay(p, p.toQ, home, PLATING_FRAME.dir, (BAR_FOOD_SCALE / GRILL_SCALE) * fit * p.crowd, `${owner.id}|${p.id}|${k}`, place.room) : null
    if (!mid) clearLay(p)
    const lies = servedLie(p, p.toQ)
    if (lies) for (let i = 0; i < 4; i++) LIE[i] *= p.crowd
    p.spotK = k
    p.spot = { across: place.across - (mid?.[1] ?? 0) - (lies ? LIE[0] : 0), along: place.along + (mid?.[0] ?? 0) - (lies ? LIE[1] : 0), layer: place.layer }
    if (import.meta.env.DEV) { const sb = SERVED_BOX.get(p.node); SERVED_LIE_BY_KEY.set(p.key, { orders: [...owner.orders], k, crowd: p.crowd, lie: lies ? [...LIE] : null, spot: { ...p.spot }, q: p.toQ.toArray(), box: sb ? [...sb.box.min.toArray(), ...sb.box.max.toArray()] : null, scale: sb ? sb.k.toArray() : null }) }
    seatFoodAt(seat, p.spot, p.toP)
    p.container = 'bar'
    p.body = null
    p.passQ = p.toQ.clone()
    if (!(SERVICE.servers && bar)) p.toQ.premultiply(TURN_Q.setFromAxisAngle(UP_AXIS, seatTurn(seat)))
    p.local.copy(p.toP).sub(containerAt('bar'))
    if (SERVICE.servers && bar) {
      p.via = 'plated'
      p.readyAt = undefined
      // (and on the server's tray (GuestBar3D's), item 1333)
      SERVICE.spot.set(p.key, p.spot)
      plateReady(p)
    }
  }
  /** the chef says something, now and then (not more often than every two and a half seconds) */
  const chefSay = (text: string) => {
    if (performance.now() - chefSaid.current <= 2500) return false
    chefSaid.current = performance.now()
    onSay?.('chef', text)
    return true
  }
  const collect = (p: Piece) => {
    if (p.collected || !present(p)) return
    // (the shop open and cooked for nobody (its customer gone): into the big bowl to keep, for the next customer who orders one (the owner's:
    // food's never thrown out but burnt; the bin is for the sticks and the burnt))
    if (space === 'open' && !ownerOf(p)) p.keepWarm = true
    const bowl = inBowl(p)
    const basket = inBasket(p)
    const dish = onDish(p)
    if (bowl && outsideTable(bowlAt(), BOWL_R)) { onNotice?.('offTable'); return }
    // (the bowl kept to its one row: with no room left in it, what went in first is eaten up, its place the new one's (the owner's: a mountain
    // piled up in it, the twenty-first laid on the first; then still two layers of five). Open, the bowl's the tray (item 317), its row shared
    // with what waits on it for its plate: full of that, there's nowhere to keep this one warm, and the staff have it. Off the fire with it (item 1832): not
    // said to be, it was counted as on it till its order was cleared away (37 s of it once, with nothing there), and he can't go for the charcoal till it's clear)
    if (bowl) {
      const eat = rowFor(p, space === 'open' ? onTheTray(p) : pieces.current.filter((q) => q !== p && q.collected && !q.eaten && q.slot !== null && q.container?.startsWith('bowl')))
      if (!eat) { p.collected = true; p.eaten = true; p.keepWarm = false; p.slot = null; return }
      for (const q of eat) { q.eaten = true; q.keepWarm = false; q.slot = null }
      p.bowlAt = performance.now()
    }
    // take the first free spot where it's going (basket, dishes or plates); eaten food frees its spot
    const taken = new Set(pieces.current.filter((q) => q.slot !== null && !q.eaten && present(q) &&
      destination(q) === destination(p)).map((q) => q.slot))
    if (bowl && space === 'open') for (const q of onTheTray(p)) taken.add(q.trayAt ?? q.slot)
    let slot = 0
    while (taken.has(slot)) slot++
    // (food comes off the fire onto a plate only if that plate is on the cook's table: a plate carried off it, or fallen to the floor, takes nothing)
    if (space !== 'open' && !bowl && !basket && !dish) {
      const pl = plateAt(Math.floor(slot / PER_PLATE))
      if (outsideTable(pl, PLATE_R)) { onNotice?.('offTable'); return }
    }
    p.slot = slot
    p.collected = true
    cookedOne()
    // (its place on the grill net goes to the next one waiting only once it's off the net (the release below): done, and waiting there for a
    // place at the plating place, it still lies on it, and the next one put on in its place lay in it (item 332, the owner's 「我又重現這個經典
    // 場面」: in a rush, the net's three places heaped with what had been done and what had gone on since))
    // tells Dish to stop driving this node's position (its pop-in would pull it back up to skewer height)
    p.node.userData.onPlate = true
    p.flight = instant ? 1 : 0
    p.fromP.copy(p.node.position)
    p.fromQ.copy(p.node.quaternion)
    const owner = space === 'open' ? ownerOf(p) : undefined
    if (space === 'open' && owner) {
      serveTo(p, owner)
      return
    }
    if (bowl) {
      // laid side by side across the bowl, the skewers' sticks resting across its rim; open, on the tray's rack (item 317), as what waits there
      // for its plate lies
      rowSpot(p, p.toP)
      p.container = 'bowl-0'
    } else if (basket) {
      // tossed in from just above the basket; from there the physics drops it in and lets it settle
      const a = Math.random() * Math.PI * 2
      const r = Math.random() * 0.1 * basketScale()
      p.toP.copy(basketAt(0)).add(new THREE.Vector3(Math.cos(a) * r, 0.42, Math.sin(a) * r))
      p.body = null
      // lying on its side, broken-open top up, turned any which way
      const yaw = Math.random() * Math.PI * 2
      const along = new THREE.Vector3(Math.cos(yaw), 0, Math.sin(yaw))
      p.toQ.setFromRotationMatrix(new THREE.Matrix4().makeBasis(along, UP, new THREE.Vector3().crossVectors(along, UP)))
    } else if (dish) {
      // a side dish holds a few in a ring; a full one gets another set down beside it
      const cap = roast.dish!.capacity
      const n = Math.floor(slot / cap)
      const a = ((slot % cap) / cap) * Math.PI * 2 + 0.4
      const r = cap > 1 ? DISH_R * 0.48 : 0
      p.toP.copy(dishAt(n)).add(new THREE.Vector3(Math.cos(a) * r, 0.05, Math.sin(a) * r))
      if (n + 1 > dishCount) setDishCount(n + 1)
      p.container = `dish-${n}`
      // lying flat, just as it sat on the net, turned any which way
      p.toQ.copy(p.homeQ).premultiply(new THREE.Quaternion().setFromAxisAngle(UP, Math.random() * Math.PI * 2))
    } else {
      // side by side across the plate, centred; a full row starts a new layer on top; a full plate, a new plate
      const plate = Math.floor(slot / PER_PLATE)
      const within = slot % PER_PLATE
      const col = within % PER_LAYER
      const layer = Math.floor(within / PER_LAYER)
      const across = (col - (PER_LAYER - 1) / 2) * SLOT_GAP + (layer % 2) * (SLOT_GAP / 2)
      p.toP.copy(plateAt(plate)).addScaledVector(STACK_DIR, across)
      if (plate + 1 > plateCount) setPlateCount(plate + 1)
      p.container = `plate-${plate}`
      // skewers are longer than the plate is wide, so the stick rests across the rim (top ≈ 0.08) instead of
      // cutting through it
      p.toP.y += (p.loose ? 0.075 : 0.105) + layer * LAYER_HEIGHT
    }
    if (basket && !bowl) p.container = 'basket-0'
    // (onto a plate that's under another, or one stacked up: it's set down on its own first)
    if (p.container && STACKABLE(p.container) && (stackOn.current.has(p.container) || stackTop(p.container) !== p.container)) {
      const offset = p.toP.clone().sub(containerAt(p.container))
      unstack(p.container)
      p.toP.copy(containerAt(p.container)).add(offset)
    }
    // where it sits relative to its plate, dish or basket, so it goes along when that's dragged somewhere else
    p.local.copy(p.toP).sub(containerAt(p.container!))
    // everything points the same way along LAY_DIR
    // A skewer's local axes depend on how its parts were joined in Blender, so flatQ works from the stick itself
    // (it runs from its foot on the outer ring up and in to its tip, the food's broad side facing out) and turns
    // it to lie along LAY_DIR, broad side up; loose pieces just lie on their bottom
    if (!basket && !dish) flatQ(p, p.toQ)
  }

  /** (item 1995) the cat's fish off the fire onto the cat's plate on his table, in his tongs as onto any other; (item 2032) a rare one's for a meal onto the platter there (`plate`) */
  const collectCat = (p: Piece, plate = CAT_MEAL.plate) => {
    if (p.collected || !layForCat(p, (p.node.userData.home as { s?: THREE.Vector3 } | undefined)?.s, p.toQ, plate)) return
    p.slot = 0; p.collected = true; p.container = 'cat'
    cookedOne()
    p.node.userData.onPlate = true
    p.flight = instant ? 1 : 0
    p.fromP.copy(p.node.position); p.fromQ.copy(p.node.quaternion)
    p.toP.copy(CAT_SPOT); p.local.set(0, 0, 0)
  }

  /**
   * Eat a piece that's sitting on the plate (or in the basket): a few chewing bites and the food is gone. A skewer
   * leaves its bare stick behind; clicking that clears it away.
   */
  /** carry a piece from the tray onto the fire (skewers only while there's room among the coals) */
  const putOnFire = (p: Piece, place?: number) => {
    if (!p.staged) return false
    // (researching: not on the fire till it's been skewered by hand)
    if (space !== 'open' && p.sticks.length && p.skewerAt === undefined) {
      onNotice?.('needSkewer')
      p.node.userData.onPlate = true
      return false
    }
    // (a skewer into a place of its own round the fire (game/fireSlots), the first free one, it turned round to it; with none free it waits
    // on the board, the second cook waiting with what he's brought (the owner's, 2026-11-10: in a rush they stood all round it, crowded))
    if (!p.loose) {
      const taken = new Set(pieces.current.filter((q) => q !== p && q.ringSlot !== undefined).map((q) => q.ringSlot!))
      // (item 1965: or the one given, beside the other's he has with it)
      const k = place !== undefined ? (taken.has(place) ? null : place) : p.ringSlot !== undefined && !taken.has(p.ringSlot) ? p.ringSlot : freeRingSlot(taken)
      if (k === null) {
        // (told only to the player putting it on by hand: with the shop open the kitchen does, and waits on its own; the notice, "take the done
        // ones off first", came up for the player, who can't (the owner's item 35, found on a whole day's audit))
        if (space !== 'open') onNotice?.('fireFull')
        p.node.userData.onPlate = true
        return false
      }
      if (k !== p.ringSlot) toRingPlace(p, k)
      p.ringSlot = k
    }
    p.staged = false
    // (out of the basket it waited in, if it's a potato (item 583): the basket's settling lets go of it)
    p.body = null
    p.homeFlight = instant ? 1 : 0
    p.fromP.copy(p.node.position)
    p.fromQ.copy(p.node.quaternion)
    p.node.userData.onPlate = true
    // it lights up as it goes on, so you see it took
    flashUntil.current.set(p.key, performance.now() + 900)
    return true
  }
  /** (item 1965) one that stands on its rod round the fire: his tongs have two of those at once */
  const onItsRod = (p: Piece) => !p.loose && p.sticks.length > 0 && !roast.net?.includes(p.id)
  /** (item 1965) two waiting on the board taken over to the fire on the one trip (roasting/handful): the nearer him as they lie first, its rod up beside the other's as he closes on that; that one,
   * set down first, with the first one beside it still, and their places next to one another; null: no such two */
  const twoUp = (a: Piece, b: Piece | undefined) => {
    const at = b && twoPlaces(new Set(pieces.current.filter((q) => q.ringSlot !== undefined).map((q) => q.ringSlot!)))
    if (!at) return null
    const near = (p: Piece) => ON_BOARD_AT.get(p)?.at.dot(LAY_DIR) ?? 0, [x, y] = near(a) >= near(b) ? [a, b] : [b, a]
    return goOn(y) ? { first: x, then: y, at } : goOn(x) ? { first: y, then: x, at } : null
  }
  /** (item 1965) one in his tongs beside the one he has, as big as it's drawn this frame (Dish has the menu's in its own) */
  const sized = (p: Piece) => {
    const made = menuIds.has(p.id) ? (p.node.userData.home as { s?: THREE.Vector3 } | undefined)?.s : undefined
    if (made) p.node.scale.copy(made).multiplyScalar((p.node.userData.shrink as number | undefined) ?? 1)
  }
  /** (item 1965) its place on the tray as it is now: moved along for another while it was still in his tongs */
  const rowAgain = (p: Piece) => {
    const o = p.trayAt !== undefined || p.container?.startsWith('bowl') ? IN_ROW.get(p) : undefined
    if (!o) return
    o.x = o.to
    p.local.copy(rowSpot(p, p.toP)).sub(containerAt(p.container!))
  }

  const eat = (p: Piece) => {
    if (!p.collected || p.flight < 1 || p.eaten || !present(p) || p.via) return
    // potatoes in the basket are unwrapped first, with a click of their own
    if (inBasket(p) && !p.unwrapped) {
      p.unwrapped = true
      return
    }
    if (p.stickOnly) {
      p.eaten = true
      p.slot = null
      // (item 2024: a shell into the bin, as the bones are)
      if (SHELLED.has(p.id)) { trashedRef.current += 1; setTrashed(trashedRef.current); clinkSound() }
      return
    }
    if (p.eat > 0) return
    // only food that's properly done: not raw or half-cooked, and not burnt
    const stage = stageOf(p.progress / roast.times[p.id]).key
    if (stage === 'raw' || stage === 'half') {
      onNotice?.('notCooked')
      return
    }
    if (stage === 'burnt') {
      onNotice?.('burnt')
      return
    }
    // (tasting by hand: the boss goes over to it and eats it there, one at a time; at the bar the customers eat for themselves)
    if (space !== 'open') {
      if (BOSS_TASTE.at || pieces.current.some((q) => q.awaitBoss)) return
      p.awaitBoss = performance.now()
      BOSS_TASTE.at = p.node.getWorldPosition(new THREE.Vector3())
      BOSS_TASTE.arrived = false
      return
    }
    p.eat = 0.0001
  }

  if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __eat: eat, __collect: collect, __times: roast.times })
  /**
   * Take the next bite out of a piece: working in from the far end of the food along its longest side, each bite
   * a ball as wide as reaches both its edges, off-centre to alternate sides, so what's left looks gnawed. A heap or a bundle off its stick
   * is eaten chunk by chunk, the top ones first (plateLay's eatLaid).
   * Once bitten into, its inside faces are drawn too, so the bite shows the inside instead of a hollow.
   */
  const takeBite = (p: Piece) => {
    const k = p.bites.uBiteCount.value
    if (k >= MAX_BITES) return
    if (!eatLaid(p, (k + 1) / BITES_PER_PIECE, p.bites)) biteAt(p, k, p.bites.uBites.value[k])
    p.bites.uBiteCount.value = k + 1
    if (k === 0) {
      for (const { mat, foil } of p.mats) if (!foil) {
        mat.side = THREE.DoubleSide
        mat.needsUpdate = true
      }
    }
  }
  /** (takeBite's) the `k`th bite of a piece in one: its ball, into `ball` */
  const biteAt = (p: Piece, k: number, ball: THREE.Vector4) => {
    const box = new THREE.Box3()
    for (const { mesh: m, foil } of p.mats) {
      if (foil || p.sticks.includes(m)) continue
      m.geometry.computeBoundingBox()
      box.union(m.geometry.boundingBox!)
    }
    const size = box.getSize(new THREE.Vector3())
    const mid = box.getCenter(new THREE.Vector3())
    const axes = [0, 1, 2].sort((a, b) => size.getComponent(b) - size.getComponent(a))
    const [long, wide] = axes
    const len = size.getComponent(long)
    const c = mid.clone()
    c.setComponent(long, box.max.getComponent(long) - len * (0.05 + k * 0.95 / BITES_PER_PIECE))
    c.setComponent(wide, mid.getComponent(wide) + (k % 2 ? 1 : -1) * size.getComponent(wide) * 0.22)
    // (the teeth take up to a seventh off its reach (foodLook's BITE_FRAGMENT): the far edge is .72 of its width off)
    ball.set(c.x, c.y, c.z, Math.max(len / BITES_PER_PIECE * 0.85, size.getComponent(wide) * 0.84))
    // (item 1947: the teeth in from its far end, the upper row's above)
    p.bites.uBiteTo.value[k].set(0, 0, 0, TEETH).setComponent(long, -1)
    p.bites.uBiteUp.value[k].set(0, 0, 0, 0).setComponent(axes[2], 1)
    // (item 2024: a lobster's meat out of its shell (foodGeometry's), none of the shell; the last of them all that's left of it)
    if (SHELLED.has(p.id)) { biteOnly(p.bites, box); p.bites.uBiteUp.value[k].w = k === BITES_PER_PIECE - 1 ? 1 : 0 }
  }

  // pointer: hovering food on the fire or the plate makes it glow and turns the cursor into a hand; a click (not
  // a drag that orbits the camera) takes it off the fire, or eats it once it's on the plate
  const { gl, camera, raycaster, scene: world, internal } = useThree()
  const shift = useRef<{ key: string; start: THREE.Vector3; from: THREE.Vector3 } | null>(null)
  /** soup bowls: sips left, and how full it looks (eased toward what's left) */
  const sips = useRef(new Map<string, { left: number; level: number }>())
  /** a stick of charcoal or the fan in hand (see Decor), and the heat the fanning has added */
  const held = useRef<Held>(null)
  const fanned = useRef({ extra: 0, last: 0, pending: 0 })
  const [decorTip, setDecorTip] = useState<'charcoal' | 'fan' | 'skewer' | null>(null)
  // how many things have gone in the bin (it starts empty), and the fire glowing as raw food is carried over it
  const trashedRef = useRef(0)
  const flashUntil = useRef(new Map<string, number>())
  const [, setTrashed] = useState(0)
  /** a whole fish's bones left in the tasting bowl once the owner's eaten it (the owner's, 2026-11-10), till they're clicked into the bin or the
   * shop opens: where in the bowl, which way they lie */
  const [bones, setBones] = useState<{ key: number; at: [number, number, number]; yaw: number }[]>([])
  const bonesSeq = useRef(0)
  const [fireHint, setFireHint] = useState(0)
  const lockedRef = useRef(locked)
  lockedRef.current = locked
  // (with the shop open nothing is cooked or seasoned by hand: the cooks do it; shut, it's from any view the hearth's seen from (item 2000): game/kitchen/mode's
  // canCookByHand, asked by app/domains/panels)
  const byHandRef = useRef(byHand)
  byHandRef.current = byHand
  /** (item 2000) the player at the hearth just now, from whatever view */
  const hands = useSyncExternalStore(onHands, handsNow)

  // ---- two tables: the player's tasting (shop closed) and the shop's own (open). Switching puts one table's
  // food away exactly as it was and brings the other's back, each piece where it was and as cooked as it was.
  type Snap = { pieces: Map<string, Record<string, unknown>>; counts: [number, number, number];
    moved: Map<string, THREE.Vector3>; sips: Map<string, { left: number; level: number }>; trashed: number
    stacks: Map<string, string> }
  const snaps = useRef(new Map<string, Snap>())
  const lastSpace = useRef(space)
  // (its skewer too (skewerAt, pullAt): put away without them, what was on the fire came back off its skewer, standing in the air over the
  // coals (the owner's, 2026-11-10), and what had been skewered by hand on the board had to be skewered again)
  const SCALARS = ['progress', 'collected', 'flight', 'stickOnly', 'netSpot', 'container', 'staged', 'stagedAt', 'wasPresent',
    'homeFlight', 'unwrapped', 'unwrapT', 'chefSeasoned', 'trash', 'landed', 'slot', 'eat', 'eaten', 'guest', 'seat', 'skewerAt', 'pullAt', 'trayAt', 'tonged',
    'tong', 'lead', 'turned', 'turnT', 'sideSet', 'wasDone', 'outOfHeat', 'stopAt', 'leftWhy', 'quit'] as const
  const VECS = ['fromP', 'fromQ', 'toP', 'toQ', 'local', 'trashFrom'] as const
  const save = (): Snap => {
    const out = new Map<string, Record<string, unknown>>()
    for (const p of pieces.current) {
      const r: Record<string, unknown> = {}
      for (const k of SCALARS) r[k] = p[k]
      for (const k of VECS) r[k] = p[k].clone()
      r.body = p.body ? { v: p.body.v.clone(), r: p.body.r, live: p.body.live } : null
      r.dabs = { ...p.dabs }
      r.steps = [...p.steps]
      // (its numbers; which way its first side looks (item 473) kept apart, a copy)
      r.looks = Object.fromEntries(Object.entries(p.looks).filter(([, u]) => typeof u.value === 'number').map(([k, u]) => [k, u.value]))
      r.side = p.looks.uSide.value.clone()
      r.want = p.want
      r.bites = { n: p.bites.uBiteCount.value, v: p.bites.uBites.value.map((b) => b.clone()), into: p.bites.uBiteIn.value.clone() }
      r.pos = p.node.position.clone()
      r.quat = p.node.quaternion.clone()
      r.ud = { onPlate: p.node.userData.onPlate, shrink: p.node.userData.shrink, byGuest: p.node.userData.byGuest }
      r.food = p.food.map((m) => m.visible)
      r.puffs = p.puffs.map((m) => [...(m.morphTargetInfluences ?? [])])
      out.set(p.key, r)
    }
    return { pieces: out, counts: [plateCount, dishCount, basketCount], moved: new Map([...moved.current].map(([k, v]) => [k, v.clone()])),
      sips: new Map([...sips.current].map(([k, v]) => [k, { ...v }])), trashed: trashedRef.current,
      stacks: new Map(stackOn.current) }
  }
  const fresh = (p: Piece) => {
    // (nor the owner's own any longer, or the cat's at its size: the same piece is the first customer's once the doors open)
    p.selfGrill = undefined
    p.forCat = undefined
    p.skewerAt = undefined
    p.pullAt = undefined
    p.trayAt = undefined
    p.tonged = false
    p.tong = false
    p.wasPresent = false
    p.staged = false
    p.homeFlight = 1
    p.unwrapped = false
    p.unwrapT = 0
    p.chefSeasoned = false
    for (const k of Object.keys(p.dabs) as Seasoning[]) p.dabs[k] = 0
    p.steps = []
    p.progress = 0
    p.lead = 0; p.turned = false; p.turnT = 0; p.sideSet = false; p.wasDone = p.outOfHeat = false
    p.netSpot = null
    p.ringSlot = undefined
    p.container = null
    p.carried = false
    p.trash = -1
    p.body = null
    for (const u of Object.values(p.looks)) { if (typeof u.value === 'number') u.value = 0; else u.value.set(1, 0, 0) }
    p.stickOnly = false
    for (const m of p.food) if (m !== p.node) m.visible = true
    p.bites.uBiteCount.value = 0
    p.landed = -1
    p.collected = false
    p.flight = 0
    p.slot = null
    p.eat = 0
    p.eaten = false
    p.stopAt = undefined
    p.leftWhy = undefined
    p.quit = false
    p.guest = -1
    p.seat = -1
    p.want = null
    p.node.userData.onPlate = false
    p.node.userData.shrink = 1
    p.node.userData.byGuest = false
    p.node.userData.follow = undefined
    p.node.quaternion.copy(p.homeQ)
    p.node.position.copy(p.homeP)
  }
  /** a portion of `id` the open shop's kitchen can make a new order from: put out before, eaten (or binned) and cleared away, and out of
   * everyone's hands (not `taken` already for this order) */
  const recyclable = (id: string, taken: Set<Piece>) => pieces.current.find((q) => q.id === id && menuIds.has(q.id) && present(q) && q.eaten &&
    q.trash < 0 && !q.carried && !q.via && !taken.has(q) && !SERVICE.waiting.has(q.key) && !SERVICE.carried.has(q.key) && !SERVICE.claimed.has(q.key))
  /** one kept warm in the bowl, cooked for someone who'd gone and nobody's yet (not `taken` already for this order): a new order of it has
   * that one, not one more cooked (the owner's: the bowl never emptied, every order cooking one more for it) */
  const warmFor = (id: string, taken: Set<Piece>) => pieces.current.find((q) => q.id === id && q.keepWarm && (q.container?.startsWith('bowl') || q.container?.startsWith('basket')) &&
    q.guest < 0 && present(q) && !q.eaten && q.trash < 0 && !taken.has(q) && !SERVICE.claimed.has(q.key) && !SERVICE.carried.has(q.key))
  /** made again: back as it was before it was ever cooked, to be brought out raw on the tray as the order's (next frame: present, not yet seen) */
  const revive = (p: Piece) => {
    fresh(p)
    p.via = undefined
    p.readyAt = undefined
    p.small = false
    SERVICE.delivered.delete(p.key)
    for (const { mat, foil } of p.mats) {
      if (foil || mat.side === THREE.FrontSide) continue
      mat.side = THREE.FrontSide
      mat.needsUpdate = true
    }
  }
  /** (item 1837) burnt and in the bin, and someone here still waiting for it: another made (game/kitchen/cookAgain), the same dish, in its old
   * place in line (`redo`, below, as it's put out). 「丟掉重烤」 was only ever said: they waited for one that never came, a takeaway's order never
   * done, the staff gone home on it. Nothing left to make it of: it's off what they ordered, what they paid for it given back (one to take
   * away with nothing else in it given up in the round below, as one sat in with nothing else) */
  const makeAgain = (p: Piece) => {
    const coming: Record<string, number> = {}
    for (const q of pieces.current) if (q !== p && q.id === p.id && present(q) && !q.eaten && q.trash < 0 && !q.stickOnly && (!q.collected || q.keepWarm)) coming[q.id] = (coming[q.id] ?? 0) + 1
    if (!cookAgain(p.id, stillOwed(), coming)) return
    const redo = { want: p.want, at: p.stagedAt }, name = nameOfP(p)
    if (SUPPLIES.again(p.id, p.want?.dabs ?? [])) {
      revive(p)
      p.node.userData.redo = redo
      return
    }
    const g = ownerOf(p)
    if (!g) return
    onWalkOut?.([p.id], g.id, 'burnt')
    g.orders = without(g.orders, p.id)
    const o = g.takeout && TAKEOUT.orders.find((x) => x.id === g.id)
    if (o) o.items = Math.max(0, o.items - 1)
    else if (g.ate.length && g.ate.length >= g.orders.length) g.state = 'done'
    onSay?.('chef', L().burntNone(name))
    report()
  }
  const load = (snap: Snap | undefined) => {
    for (const p of pieces.current) {
      const r = snap?.pieces.get(p.key)
      if (!r) {
        fresh(p)
      } else {
        const w = p as unknown as Record<string, unknown>
        for (const k of SCALARS) w[k] = r[k]
        for (const k of VECS) (p[k] as THREE.Vector3 & THREE.Quaternion).copy(r[k] as THREE.Vector3 & THREE.Quaternion)
        const b = r.body as { v: THREE.Vector3; r: number; live: boolean } | null
        p.body = b ? { v: b.v.clone(), r: b.r, live: b.live } : null
        Object.assign(p.dabs, r.dabs)
        p.steps = [...((r.steps as Step[] | undefined) ?? [])]
        p.want = (r.want as Piece['want']) ?? null
        for (const [k, v] of Object.entries(r.looks as Record<string, number>)) (p.looks as unknown as Record<string, { value: number }>)[k].value = v
        if (r.side) p.looks.uSide.value.copy(r.side as THREE.Vector3)
        const bites = r.bites as { n: number; v: THREE.Vector4[]; into: THREE.Matrix4 }
        p.bites.uBiteCount.value = bites.n
        bites.v.forEach((v, i) => p.bites.uBites.value[i].copy(v))
        p.bites.uBiteIn.value.copy(bites.into)
        p.node.position.copy(r.pos as THREE.Vector3)
        p.node.quaternion.copy(r.quat as THREE.Quaternion)
        Object.assign(p.node.userData, r.ud)
        ;(r.food as boolean[]).forEach((v, i) => { if (p.food[i]) p.food[i].visible = v })
        ;(r.puffs as number[][]).forEach((v, i) => { const m = p.puffs[i]?.morphTargetInfluences; if (m) v.forEach((x, j) => (m[j] = x)) })
        p.carried = false
      }
      // a bitten piece shows its inside (its foil is left as it is, seen from both its sides: an opened sheet's inside wasn't drawn once the
      // shop had opened, the ink's black shell behind it seen instead, a thick black band all round a sweet potato)
      for (const { mat, foil } of p.mats) {
        if (foil) continue
        const side = p.bites.uBiteCount.value ? THREE.DoubleSide : THREE.FrontSide
        if (mat.side !== side) {
          mat.side = side
          mat.needsUpdate = true
        }
      }
    }
    setPlateCount(snap?.counts[0] ?? 1)
    setDishCount(snap?.counts[1] ?? 1)
    setBasketCount(snap?.counts[2] ?? 1)
    moved.current = new Map(snap?.moved ?? [])
    stackOn.current = new Map(snap?.stacks ?? [])
    sips.current = new Map(snap?.sips ?? [])
    trashedRef.current = snap?.trashed ?? 0
    setTrashed(trashedRef.current)
    setMoveTick((t) => t + 1)
  }
  useLayoutEffect(() => {
    if (lastSpace.current === space) return
    // (the doors opened with a fish of the owner's own, or the cat's, still at the fire: cleared away now. Kept with the shut shop's table it was back on the fire at closing, nobody's, and while
    // it lay there he'd neither grill another nor go for the cat's)
    if (lastSpace.current === 'closed') for (const p of pieces.current) if (p.selfGrill && !p.eaten) { p.eaten = true; p.slot = null }
    snaps.current.set(lastSpace.current, save())
    // (each opening a clean kitchen: the last day's leftovers (raw skewers set out, half-cooked ones, a plate nobody came for) aren't
    // brought back onto the table (the owner saw skewers there that nobody had ordered); the shut shop's table comes back as it was left.
    // What stands on the table stays where it stood, though: the seasoning ledge, the board, the bucket, the bin, the basket and the bowl
    // keep their places (and what edit mode did to them), only the plates and dishes put out going; cleared with the rest, the ledge went
    // back to the model's own place at every opening (placed once, by boxPlaced) and the edit's moves were lost (the owner saw it shift))
    const stands = [...moved.current].filter(([k]) => !STACKABLE(k)).map(([k, v]) => [k, v.clone()] as const)
    load(space === 'open' ? undefined : snaps.current.get(space))
    if (space === 'open') for (const [k, v] of stands) moved.current.set(k, v)
    lastSpace.current = space
    // (the bones in the bowl gone with the table's clearing)
    if (space === 'open') setBones([])
    // (shut: the customers are gone, and what they'd ordered with them)
    if (space === 'closed') {
      // (item 1837: nor kept what a takeaway came to that was never made, the shop shut on it (made, they've had it: GuestBar3D))
      for (const g of guests.current) {
        if (!g.takeout || g.state !== 'waiting') continue
        const o = TAKEOUT.orders.find((x) => x.id === g.id)
        if (o && !o.ready && !o.taken && !o.handed) { onWalkOut?.([...g.orders], g.id, 'takeout'); phoneMark(g.id, { state: 'late' }) }
      }
      SHOP.owed = 0
      guests.current = []
      wants.current = []
      onGuests?.([])
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [space])
  const scrap = useRef<{ p: Piece; x: number; y: number; started: boolean } | null>(null)
  const stageSeq = useRef(0)
  const aiClock = useRef(0)
  const guestClock = useRef(0)
  const guestTime = useRef(0)
  // (the day's pattern of trade, drawn as the shop opens (game/flow), and when it opened on the shop's clock; the chef says what kind of day it is)
  const flow = useRef<FlowKind>('steady')
  const openedAt = useRef(0)
  const openers = useRef(openersOf(0))
  useEffect(() => {
    if (!ai || !bar) return
    // (by the day's weather (item 623, game/weather): a rain day's trade the rainy one, a dry day's never)
    const c = getClock()
    flow.current = flowFor(OPENINGS.n++, weatherOf(businessDay(c.day, c.minute)).sky)
    // (item 1540: a day of regulars, more of those waiting on the bench know each other)
    REGULARS_DAY.on = flow.current === 'regulars'
    openedAt.current = guestTime.current
    // (item 2022, the owner's 「排隊的人潮」: the first few of the evening stood in line at the door as it opens (game/guests/doorLine))
    openers.current = openersOf(flow.current === 'typhoon' ? 0 : opensWith(c.day, c.minute, flow.current === 'rainy'))
    if (openers.current.left) guestClock.current = OPENS_WITH.gap
    const t = window.setTimeout(() => onSay?.('chef', FLOWS[flow.current].say[lang]), 1500)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ai])
  const chefClock = useRef(0)
  /** (item 1965) whether he'd something in his hands the frame before (looksSoon) */
  const chefFull = useRef(false)
  const guests = useRef<Guest[]>([])
  /** the shop's seconds since the last takeaway order (game/takeout) */
  const takeoutClock = useRef(0)
  if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __roastGuests: guests, __okawari: OKAWARI_DEV, __takeoutNext: TAKEOUT_NEXT_DEV, __seatedNext: SEATED_NEXT_DEV })
  SAY_SEATED.say = (id, text) => {
    // (item 2024: what one who's come for the lobster or the kinki has to say as they order it (data/treatLines' TREAT_ORDER), before the shop's other talk)
    if (TREATS.by.has(id) && SAY_SEATED.echo.has(id)) sayRare(id, text)
    else onSay?.('guest', text, id)
    // (item 1526: their order said back once they've said it all, a beat after (game/world/speechPace's echoAfter); their verdict, answered)
    const after = echoAfter(text, guestPace(id), guestBreath(id)), said = SAY_SEATED.echo.get(id), stars = SAY_SEATED.praise.get(id), more = SAY_SEATED.more.get(id)
    if (said !== undefined) {
      SAY_SEATED.echo.delete(id)
      const echo = crewEcho(lang, said, undefined, after)
      // (item 1945: a dish more to come: asked for a beat after the rest's been said back to them (runGuests), the ticket rung in with all of it on once they have)
      const rest = more ? Math.max(after, echo?.out ?? 0) + MORE_BEAT_MS : 0
      if (more) more.at = performance.now() + rest
      // (item 1539: and so into the kitchen: its ticket printed as it's said back, rung in just after its first words, by whoever says it)
      ticketSend(id, (more ? rest + echoAfter(more.text, guestPace(id), guestBreath(id)) : after) + CALLED_IN_MS, echo?.by)
      // (item 1529: a hand up for the staff as they give it, and a nod to it as it's said back, those who do (game/guests/motionCues))
      const nowMs = performance.now()
      if (doesCue(id, 'raise', isChild(id))) askMotion(id, 'raise', nowMs, 500)
      if (echo && nodsToEcho(id)) askMotion(id, 'nod', nowMs + echo.out, 1500)
    }
    if (stars !== undefined) { SAY_SEATED.praise.delete(id); crewPraised(lang, stars, after) }
  }
  SAY_SEATED.sent = (id) => {
    const n = SAY_SEATED.echo.get(id)?.length ?? 0
    SAY_SEATED.echo.delete(id)
    SAY_SEATED.lines.delete(id)
    ticketSend(id)
    return n
  }
  /** the customers who've said how dark it is (once each) */
  const darkSaid = useRef(new Set<number>())
  /** (item 1655) and how smoky (once each), and how many rounds (0.8 s each) till another may say it: now and then, not the whole room
   * at once as it thickens */
  const smokySaid = useRef(new Set<number>())
  const smokyQuiet = useRef(0)
  /** what's been ordered off the menu and not yet brought out: each food, as which dish */
  const wants = useRef<{ id: string; dabs: string[]; name: string }[]>([])
  // (said in the page's language: the menu's own Japanese name for it, its English made the menu's way; the bare food's name in it otherwise
  // (the kitchen's log in Japanese named the dishes in Chinese))
  const nameOfP = (p: Piece) => {
    const w = p.want
    if (!w) return nameOf(p.id)
    if (lang === 'ja') return w.ja ?? w.name
    if (lang === 'en') return partName({ name: w.name, en: nameOf(p.id) }, nameOf(p.id), p.id, w.dabs as Dab[], 'en')
    return w.name
  }
  // (item 1669, the owner's 「我hover過去應該要標示出是甚麼料理」: a plate pointed at (GuestBar3D's) titled by the dishes still on it, as the menu
  // names them in the page's language; the food alone where that's too long for the tag's one line)
  useEffect(() => {
    const shortOf = (id: string) => { const it = findItem(DISHES[0], id); return (lang === 'ja' ? it?.ja : lang === 'en' ? it?.en : it?.name) ?? it?.name ?? nameOf(id) }
    PLATE_DISHES.title = (guest, slot) => {
      const on: DishName[] = []
      for (const q of pieces.current) {
        if (q.container !== 'bar' || !q.collected || q.flight < 1 || q.eaten || q.trash >= 0 || q.stickOnly) continue
        if (slot !== undefined ? q.via !== 'plated' || q.readyAt !== slot : guest === null || q.guest !== guest) continue
        on.push({ full: nameOfP(q), short: shortOf(q.id) })
      }
      return dishTitle(on, lang)
    }
    return () => { PLATE_DISHES.title = () => null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, names])
  const guestSeq = useRef(0)
  /** when each customer's tokkuri was asked for (the shop's clock): poured at the sake station and carried out to them (GuestBar3D), or with no
   * station set at their place after SAKE_WAIT_S */
  const sakeAsked = useRef(new Map<number, number>())
  /** (item 1005's own, the Tester window's 877) each customer held for what's on its way, from when they'd have gone (the bar's clock) */
  const heldFrom = useRef(new Map<number, number>())
  /** (item 2037) how much of what's begun on before each customer's gone, and since when (game/guests/stay's stalls); and the portions to be taken as had */
  const stalled = useRef(new Map<number, Stall>()), hadAtOnce = useRef(new Set<Piece>())
  /** when the kitchen last said a bowl of rice or soup couldn't be had for want of it in stock (item 229) */
  const sideSaid = useRef<Partial<Record<'rice' | 'soup', number>>>({})
  // (item 1454: one with all they ordered before them told of as eating till it's eaten (`leftAt`), and told of again then)
  const report = () => {
    keepTickets()
    return onGuests?.(guests.current.filter((g) => !g.takeout).map((g) => ({ id: g.id, state: seenState(g.state, g.leftAt !== undefined), items: g.orders.length, ate: [...g.ate],
      rating: g.eaten.length ? g.eaten.reduce((a, b) => a + b, 0) / g.eaten.length : null, seat: g.seat, partner: g.partner, family: g.family, mates: g.mates, plate: plateFor(g.orders), dishes: g.orders, face: g.face ?? null })))
  }
  /** how long one sat at the bar waits for their first dish as things are: the shrine's flowers, the music, the room's light, how the shop's rated */
  const patienceNow = () => PATIENCE * flowerBuffs(SHRINE_FLOWERS).patience * musicBuffs(MUSIC.on).patience * RATING_FLOW.patience
    * patienceIn(roomMood(getLights().on, typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark'))
  /** (item 2023) those just seen to (game/guests/calmServe's easedFace): how they look meanwhile, and till when (performance.now()'s) */
  const eased = useRef(new Map<number, Eased>())
  /** (item 2023) those with a dish on the house before them, not finished: not up and off before they have (calmServe's walksOut) */
  const treated = useRef(new Set<number>())
  /** (item 2023, the owner's 「這邊給個回饋感不夠」) one kept waiting seen to (guestbar/calmRun): so much of their patience back this very moment, not at the
   * next beat, their face with it, and what they've to say to it; a dish on the house before them, theirs to eat. How much of it there was to give back
   * (nothing, with the first of their food had) */
  const giveBack = useRef<NonNullable<typeof CALM_ASK.give>>(() => 0)
  giveBack.current = (id, share, kind, said, dish) => {
    const g = guests.current.find((x) => x.id === id && !x.takeout && (x.state === 'waiting' || x.state === 'eating'))
    if (!g) return 0
    if (said) onSay?.('guest', said[lang][Math.floor(Math.random() * said[lang].length)], id)
    if (share <= 0) return 0
    const now = guestTime.current, limit = patienceNow(), waits = g.lastAte === undefined
    if (waits) {
      const felt = (since: number) => feltWait(now - since, tvEased(id) + blessEasedOf(since, now))
      // (a dish only promised yet, no more than its half: they stay for it (calmServe's CALM_HOLD))
      g.since = calmedIn(g.since, now, limit, share, kind === 'side' && !dish ? 0 : CALM_LEAST[kind], felt)
      FUMING.set(id, Math.min(1, felt(g.since) / limit))
    }
    if (dish) { g.sideAt = now; g.sideUntil = Math.max(g.sideUntil ?? 0, now + SIDE_EAT_S); treated.current.add(id) }
    const face = easedFace(g.face ?? null, EASED_STEPS[kind])
    eased.current.set(id, { face, until: performance.now() + EASED_MS })
    g.face = face
    report()
    return waits ? share : 0
  }
  useEffect(() => {
    CALM_ASK.give = (...a) => giveBack.current(...a)
    return () => { CALM_ASK.give = null }
  }, [])
  /** (item 1539) the bar's tickets kept with those sat at it: each one's lines crossed off as it's set before them; taken down once all's
   * out (a moment after: orderTickets' OUT_HOLD_MS), or once they're up to go, off without it, or out of the shop */
  const keepTickets = () => {
    const here = new Set<number>()
    for (const g of guests.current) {
      if (g.takeout || g.state === 'angry' || g.leftAt !== undefined) continue
      here.add(g.id)
      ticketCross(g.id, g.ate)
    }
    ticketKeep(SEAT_TICKETS, here)
  }
  const chefSaid = useRef(0)
  /** when the chef last said there's no clean skewer */
  const noSkewerSaid = useRef(-1e9)
  // (the shop shut: every used skewer washed and back in the holder (the staff wash them as they close))
  useEffect(() => { if (space !== 'open') SKEWERS.s = washAll(SKEWERS.s) }, [space])
  // (the shop shut: what's left kept warm in the big bowl, cooked for customers who went before it reached them (they were refunded:
  // App's refund), eaten up by the staff as their supper, not left there into the night (the owner's, 2026-11-12))
  useEffect(() => {
    if (space === 'open') return
    const left = pieces.current.filter((p) => p.keepWarm && !p.eaten && (p.container?.startsWith('bowl') || p.container?.startsWith('basket')))
    // (item 784: and what's still at the fire or on the grill net as the shop shuts, its customer gone with the rest: the staff's too, not
    // left on the net through the night (a miso eggplant lay there till morning, the whole-night ×2 check's last shot from above); its place
    // given up)
    const atFire = pieces.current.filter((p) => !p.eaten && !p.collected && !p.staged && p.trash < 0 && (p.ringSlot !== undefined || p.netSpot !== null))
    for (const p of atFire) { p.eaten = true; p.ringSlot = undefined; p.netSpot = null; p.keepWarm = false; p.slot = null }
    if (!left.length && !atFire.length) return
    for (const p of left) { p.eaten = true; p.keepWarm = false; p.slot = null }
    onSay?.('chef', L().staffMeal(left.length + atFire.length))
  }, [space])

  /** the best seasoning for a food by the PAIRING table (null if nothing suits it) */
  const bestSeasoning = (id: string) => {
    let best: Exclude<Seasoning, 'water'> | null = null
    let score = 5
    for (const k of DABS) {
      const w = PAIRING[k][id] ?? PAIRING_DEFAULT[k]
      if (w > score) {
        score = w
        best = k
      }
    }
    return best
  }

  /**
   * The AI chef, a step at a time: keeps the fire up, puts what's waiting on the tray onto the fire, seasons each
   * piece as it comes good (once, with what suits it best), takes it off when it's done, unwraps the potatoes,
   * and clears burnt food and bare sticks into the bucket.
   */
  // ---- (item 1360, the owner's 「老闆偶爾也會自己烤魚試吃」) Some afternoons, the shop shut, the owner grills himself a fish to try, as a cook
  // does before service (game/kitchen/selfGrill has when and which): out of the stock onto the board as the player's are (the shop's own use,
  // at its cost), his rod pushed through it (staff/Boss's pierce), over the fire in his hands (a handful of charcoal on it first if it's out),
  // salted as it goes on, the coals under it fanned half way, taken off a little past done (now and then his phone has him, and it's left on),
  // and eaten as a taste is, he come over to it with his bowl and chopsticks; binned if it's burnt. SELF_GRILL tells staff/Boss: he's at his
  // fire meanwhile, his hands on it as through business, nothing else asked of him
  const selfGrill = useRef<{ plan?: GrillPlan; key: string | null; id: string; step: 'ask' | 'skewer' | 'on' | 'salt' | 'cook' | 'eat'; at: number
    began: number; offAt: number; fanned: boolean; coalAt: number; r: number; cat?: boolean; meal?: boolean; trial?: { n: number; dabs: ReturnType<typeof dabsInTurn> } | null }>({ key: null, id: '', step: 'ask', at: 0, began: 0, offAt: 1.2, fanned: false, coalAt: 0, r: 0 })
  const selfClock = useRef(0)
  /** done with it: how it came out (for whether he'll have another), or, left off (taken away by the player, the shop opened), none more today:
   * each one's a fish out of the stock */
  const endSelfGrill = (verdict?: TasteVerdict) => {
    const G = selfGrill.current
    SELF_GRILL.on = false; SELF_GRILL.phone = false
    // (item 2032: a rare one's for a meal: on with it, the fish on its platter or as good as)
    if (G.meal) { G.meal = G.cat = false; mealOn('grill', 'carry', minutesNow()) }
    // (item 1995: the cat's, not one of his own: no more of it, unless it's on its plate)
    else if (G.cat) { G.cat = false; if (CAT_MEAL.step === 'grill') { CAT_MEAL.step = 'no'; CAT_FEED.coming = false } }
    // (item 2028: nor the second cook's, tried out: over with it, however it went)
    else if (G.trial) { if (TRIAL.now?.n === G.trial.n) trialOver('made'); G.trial = null }
    else if (G.plan && G.key !== null) G.plan = verdict ? grillHad(G.plan, minutesNow(), verdict) : { ...G.plan, had: GRILL_MOST }
    G.key = null; G.step = 'ask'
    // (item 1832: nor any charcoal wanted for it: on his way for some, he turns back)
    COAL_ROUND.ask = 0
  }
  /** (item 1832) whether there's anyone who can go to the irons for charcoal with nobody keeping the fire: the owner himself (GuestBar3D's bossCoal), or
   * the third cook in before the doors open; and it asked of them: they set off once they're free to. False when neither could just now */
  const ownerCanCoal = () => seenLately(COAL_ROUND.ableAt, 3000)
  const askOwnerCoal = () => {
    if (!ownerCanCoal()) { COAL_ROUND.ask = 0; return false }
    if (!COAL_ROUND.ask) COAL_ROUND.ask = Math.max(1, SEEN.ms)
    return true
  }
  /** (item 1943) the charcoal lying black on a cold hearth lit with the torch, for his own fish: a handful of it there, or all there is (kitchen/torch has him take it up while
   * `light`'s set; he's at his fire already). False with too little on it yet, or some of it burning */
  const lightIt = () => {
    if (KINDLED.red > 0 || !(KINDLED.laid >= COAL_PER_ADD.min || (KINDLED.laid > 0 && SUPPLIES.coal() + CRATE.left < 1))) return false
    TORCH.light = COAL_ROUND.by === null
    return true
  }
  /** a handful of charcoal on his fire out of the crate, as the open kitchen's owner throws one on himself (runChef's drop-coal); whether it went on */
  const selfCoal = () => {
    const G = selfGrill.current, now = performance.now()
    if (!fire || now - G.coalAt < 8000 || !roomForCoal() || SUPPLIES.coal() + CRATE.left < 1) return false
    // (item 1832: with the irons, a stick at a time: on its way in, or he's off to it (up to a fire that'll cook, no higher))
    coalMark.current = FIRE_LOW
    tellCoal()
    if (COAL_ROUND.by !== null || askOwnerCoal()) return true
    G.coalAt = now
    takeFromCrate()
    const placed = dropCoals(undefined, Math.min(CRATE.left, coalPortion()))
    if (!placed) return false
    CRATE.left = Math.max(0, CRATE.left - placed)
    onAddCharcoal?.(placed, false, true)
    return true
  }
  /** (item 1858) the evening's fire laid by the owner before the doors open (game/kitchen/fireTend's lightTo), once a day; whether he's at it (no fish of his own put on meanwhile) */
  const litDay = useRef(-1)
  /** (item 1943) the clock as it was last looked at (the game's minutes); and hours of it just gone by in one go, the looks left to lay what he'd have by now (the evening's people are
   * told of a moment after the clock is) */
  const clockSeen = useRef<number | null>(null), hoursGone = useRef(0)
  /** (item 1943) the clock gone on by hours in one go, the shop shut (on to the next day): what was burning on the hearth has burnt away in them and it's cold; what never caught lies there
   * still. The evening's fire: as many sticks as he'd have laid since LIGHT_AT are there (fireTend's laidBy), black, out of the crate and the sack as ever; lighting them's still to come */
  const hoursOn = () => {
    const mins = minutesNow(), was = clockSeen.current, minute = mins % 1440
    clockSeen.current = mins
    if (!fire || was === null) return
    if (mins - was > HOURS_ON && space !== 'open') {
      hoursGone.current = 6
      if (mins - was >= BURNS_OUT) {
        let left = 0
        for (const c of coals.current) if (c && !c.gone) { if (c.tongs || c.burnt || c.dying) { if (!c.tongs) { c.gone = true; c.g.visible = false } } else left++ }
        crumbs.current = []
        fire.current = Math.min(fire.current, left * coalCharge(1).boost)
        restack()
      }
    }
    // (charcoal just then on its way to it in somebody's irons: once it's down)
    if (hoursGone.current <= 0 || (COAL_ROUND.by !== null && space !== 'open')) return
    hoursGone.current = space === 'open' ? 0 : hoursGone.current - 1
    // (item 2025: its bed first, as he'd have it by now)
    if (space !== 'open') hearthHours(minute)
    if (!crew.length || minute < LIGHT_AT || minute >= OPEN_AT || space === 'open') return
    hoursGone.current = 0
    let want = laidBy(minute) - coalsThere(), laid = 0
    while (want > 0) {
      // (the crate filled again from the sack each time it's emptied)
      takeFromCrate()
      const placed = CRATE.left > 0 ? dropCoals(undefined, Math.min(want, CRATE.left), 0, 0) : 0
      if (!placed) break
      CRATE.left = Math.max(0, CRATE.left - placed)
      want -= placed; laid += placed
    }
    if (laid) onAddCharcoal?.(laid, false, true)
  }
  /** (item 1943) the sticks on the bed, those on their way to it with them (in the air, in the irons, kept a place) */
  const coalsThere = () => { let n = 0; for (const c of coals.current) if (c && !c.gone && !c.dying) n++; return n }
  const lightUp = () => {
    // (item 1943: at it with the torch, he's let finish)
    TORCH.light = TORCH.who === 'owner' && TORCH.kindling
    if (space === 'open' || ai || !fire || HEARTH.on) return false
    if (TORCH.light) return true
    const mins = minutesNow(), day = Math.floor(mins / 1440), minute = mins % 1440, crewed = crew.length > 0, made = bedSeenTo()
    const to = lightTo({ minute, crew: crewed, fire: fire.current, done: litDay.current === day, made }), step = lightStep({ minute, crew: crewed, to, laid: KINDLED.laid, red: KINDLED.red,
      more: roomForCoal() && SUPPLIES.coal() + CRATE.left > 0, bed: bedReady(), made })
    if (step === 'none') {
      // (item 2025: of an evening's, not the night's before, still burning high as the doors shut at half past two: that counted for the day it had become, and nothing was laid on it that afternoon)
      if (minute >= LIGHT_AT && fire.current >= LIT && KINDLED.red > 0 && litDay.current !== day) { litDay.current = day; if (COAL_ROUND.by === null) COAL_ROUND.ask = 0 }
      return false
    }
    // (not among what the player's trying out on it, nor his own fish)
    if (SELF_GRILL.on || pieces.current.some((p) => present(p) && !p.eaten && p.trash < 0 && !p.collected)) return false
    // (item 1943: enough of it laid, and black: he takes the torch to it, once whoever's putting charcoal on is done)
    if (step === 'torch') {
      if (COAL_ROUND.by === null) COAL_ROUND.ask = 0
      TORCH.light = COAL_ROUND.by === null
      return true
    }
    // (laid up to what's to be lit first, those on their way counted: no portion more than that; and once it's burning, up to the evening's)
    const there = coalsThere()
    coalMark.current = KINDLED.red > 0 ? to : Math.min(to, fire.current + (there >= KINDLED_BY ? 0 : KINDLING - there) * coalCharge(1).boost)
    tellCoal()
    COAL_ROUND.pace = 'busy'
    return COAL_ROUND.by !== null || askOwnerCoal()
  }
  /** the last handful's throws on their way into the fire (s) */
  const saltIn = useRef<{ in: number; first: boolean }[]>([])
  /** (item 2025) the last of making the hearth ready, as the cook in the owner's video ends it: the evening's fire caught, a handful of salt thrown over it from up high (roasting/handDabs'
   * OVER_FIRE), the fire crackling and jumping at it. He's called to his place for it; the doors opened first, it's let be. Whether he's at that */
  const lastHandful = () => {
    const due = !ai && !!fire && !SELF_GRILL.on && TORCH.who === null && handfulDue(pieces.current.some((p) => present(p) && !p.eaten && p.trash < 0 && !p.collected))
    if (!due) return (HEARTH.last &&= dabOn(DABBING) && DABBING.now!.on === OVER_FIRE)
    if (!HEARTH.last) {
      if (!SUPPLIES.dab('salt')) { handfulThrown(); return false }
      HEARTH.last = true
      if (!dabWaits(DABBING, OVER_FIRE)) askDab(DABBING, OVER_FIRE, 'salt', 'pinch', 0, 1e9)
    }
    return true
  }
  /** (item 1943) charcoal the player's laid on a cold hearth, lying there black and nobody at it with the torch: told once that it's to be lit */
  const tellCold = () => {
    if (!coldAsk.current) return
    if (KINDLED.red > 0) { coldAsk.current = false; return }
    if (TORCH.light || TORCH.who !== null || TORCH.player.held || TORCH.player.lit || COAL_ROUND.by !== null || KINDLED.laid < 1 || KINDLED.coldFor < 4) return
    coldAsk.current = false
    onNotice?.('coldCoal')
  }
  /** his own fish into the bin, the rod pulled out of it first */
  const binHis = (p: Piece, now: number) => {
    if (p.skewerAt !== undefined && p.pullAt === undefined) { p.pullAt = now; SKEWERS.s = usedSkewer(SKEWERS.s) }
    p.trashFrom.copy(p.node.position)
    p.trash = 0
    p.node.userData.onPlate = true
  }
  /** (item 2032) the tasting bowl put by for a rare fish's platter, his tongs coming to its place and no further: the sticks and bones left in it into the bin first; not with food in it
   * still. After closing the square tray, what's left on it with it: nobody's now, the crew's */
  useEffect(() => {
    MEAL.bowlBy = () => {
      const left = pieces.current.filter((p) => present(p) && p.container === 'bowl-0' && p.collected && !p.eaten && p.trash < 0), food = left.filter((p) => !p.stickOnly)
      if (food.length && space !== 'open') return false
      for (const p of food) { p.eaten = true; p.keepWarm = false; p.slot = null }
      for (const p of left) if (!p.eaten) { p.trashFrom.copy(p.node.position); p.trash = 0 }
      setBones((all) => (all.length ? [] : all))
      return true
    }
    return () => { MEAL.bowlBy = null }
  })
  /** (item 2032) the rare fish on for a meal: his alone, nothing the open shop's cooks see to */
  const mealFish = (id: string) => !!selfGrill.current.meal && selfGrill.current.id === id
  const runSelfGrill = () => {
    const G = selfGrill.current, S = SELF_GRILL, now = performance.now(), mins = minutesNow()
    // (item 2032: a rare fish for a meal of his own or the crew's, off its ice just now: as his own are, by day or with the night's last customer gone. Moved on without him, it's done with)
    const feast = SPECIAL.meal?.step === 'grill' ? SPECIAL.meal : null
    if (S.on && G.meal && !feast) { const q = G.key !== null ? pieceByKey(pieces.current, G.key) : undefined; if (q) { q.eaten = true; q.slot = null } endSelfGrill(); return }
    // (the shop open meanwhile: whatever's left of it is the kitchen's now)
    if ((space === 'open' || ai) && !(feast && (G.meal || !S.on))) { if (S.on) endSelfGrill(); return }
    // (item 1832: off at the crate for the charcoal it wants: it waits for him, the time not counted; item 1843: or off washing up, or at the stone lantern: it
    // was taken off the fire by nobody)
    if (S.on && fireLeft()) { G.began = mins; return }
    if (!S.on && feast) {
      const id = feast.fish.id as SpecialId
      // (one of it out of the stock onto the board, as soon as it's in it (specialNow's `cooks`); not to be had, on without)
      if (!onOrder?.(id)) { if (mins - feast.since > 12) mealOn('grill', 'carry', mins); return }
      S.fish = { ...SPECIAL_FISH[id].name }
      S.on = true; S.phone = false
      G.key = null; G.id = id; G.step = 'ask'; G.at = now; G.began = mins; G.offAt = 1.1; G.fanned = false; G.cat = G.meal = true
      return
    }
    if (!S.on && (space === 'open' || ai)) return
    // (item 1995, the owner's 「然後老闆會現烤一隻給牠。(會真從冷凍庫拿)」: a cat calling at the door: what there is for grilling it a fish told him (staff/Boss); and the one he's come back from the
    // freezer with (guestbar/fishRun) out of the stock onto the board, over the fire as his own are: no salt on it, off just done, the rod out of it on the cat's plate)
    const M = CAT_MEAL
    if (!S.on && CAT_FEED.call && M.step === 'no') {
      M.kit.fire = !!fire && (Math.max(fire.current, heatOf()) >= 0.16 || SUPPLIES.coal() + CRATE.left >= 1)
      M.kit.rod = !!takeSkewer(SKEWERS.s)
      M.kit.clear = !pieces.current.some((p) => present(p) && !p.eaten && p.trash < 0 && !p.collected)
      M.kit.fish = catFishOf(SUPPLIES.has)
    }
    if (!S.on && M.step === 'got') {
      if (!onOrder?.(M.id)) { M.step = 'no'; CAT_FEED.coming = false; return }
      const it = findItem(DISHES[0], M.id)
      S.fish = { zh: it?.name ?? nameOf(M.id), ja: it?.ja ?? it?.name ?? nameOf(M.id), en: it?.en ?? it?.name ?? nameOf(M.id) }
      S.on = true; S.phone = false
      G.key = null; G.id = M.id; G.step = 'ask'; G.at = now; G.began = mins; G.offAt = CAT_OFF_AT; G.fanned = false; G.cat = true
      M.step = 'grill'
      return
    }
    // (it's gone off meanwhile: his own now, eaten as those are)
    if (G.cat && !G.meal && M.step !== 'grill' && M.step !== 'ready') G.cat = false
    // (item 2028, a dish the second cook's trying out, got ready at the board: over the fire as his own are, once nobody else is at it (the player's hands, or something of theirs on it); its
    // seasonings each when it does best, off just done, onto a plate, and tasted)
    if (!S.on && TRIAL.now) {
      const x = TRIAL.now, q = x.how === 'fire' && x.step === 'fire' && TRIAL.key ? pieceByKey(pieces.current, TRIAL.key) : undefined
      if (!q) return
      if (!present(q) || q.trash >= 0 || q.eaten || q.collected) { trialOver('made'); return }
      if (!trialToFire(!!handsNow() || !!BOSS_TASTE.at || pieces.current.some((p) => p !== q && present(p) && !p.staged && !p.eaten && p.trash < 0 && !p.collected))) return
      const it = findItem(DISHES[0], x.id)
      S.fish = { zh: it?.name ?? nameOf(x.id), ja: it?.ja ?? it?.name ?? nameOf(x.id), en: it?.en ?? it?.name ?? nameOf(x.id) }
      S.on = true; S.phone = false
      G.key = q.key; G.id = q.id; G.step = 'on'; G.at = now; G.began = mins; G.offAt = TRIAL_OFF_AT; G.fanned = false; G.trial = { n: x.n, dabs: dabsInTurn(x.dabs) }
      return
    }
    if (!S.on) {
      // (item 2025: nor on a hearth he's making ready; nor of a morning he's off to the market, before he's been)
      if (HEARTH.on || MARKET.due) return
      G.plan = grillPlanAt(G.plan, mins, Math.random(), Math.random())
      if (!grillDue(G.plan, mins)) return
      // (he's free at his place (staff/Boss's CAT_FEED.free: not abed, at the till, at a drink, out to a cat, the player not at the grill's
      // view), nobody's taste waiting, nothing of the player's on the fire or the board: he'd not grill among what someone's trying), a clean
      // skewer to push through it, and his fire lit or charcoal to light it with
      if (!CAT_FEED.free || CAT_FEED.call || BOSS_TASTE.at || !fire) return
      if (pieces.current.some((p) => present(p) && !p.eaten && p.trash < 0 && !p.collected)) return
      if (!takeSkewer(SKEWERS.s) || (Math.max(fire.current, heatOf()) < 0.16 && SUPPLIES.coal() + CRATE.left < 1)) return
      // (the fish there's most of in the stock; none in, not today)
      const have: Record<string, number> = {}
      for (const id of itemIds) { const n = SUPPLIES.has(id); if (n > 0) have[id] = n }
      const id = grillFish(have, Math.random())
      if (!id || !onOrder?.(id)) { G.plan = { ...G.plan, had: GRILL_MOST }; return }
      const it = findItem(DISHES[0], id)
      S.fish = { zh: it?.name ?? nameOf(id), ja: it?.ja ?? it?.name ?? nameOf(id), en: it?.en ?? it?.name ?? nameOf(id) }
      S.say = G.plan.had ? 'again' : 'go'
      S.on = true; S.phone = false
      G.key = null; G.id = id; G.step = 'ask'; G.at = now; G.began = mins; G.offAt = grillOffAt(Math.random()); G.fanned = false
      return
    }
    // (never left at it: two of the game's hours on, whatever it's come to, he's done; what there is of it into the bin (on to the next day with it over the fire, it lay there raw, nobody's, and
    // he'd neither grill another nor go for the cat's). Item 2032: a rare fish for a meal has its own (specialNow's MEAL_MOST), and never the bin)
    if (!G.meal && mins - G.began > 120) {
      const q = G.key !== null ? pieceByKey(pieces.current, G.key) : undefined
      if (q && present(q) && !q.eaten && q.trash < 0 && !q.collected) binHis(q, now)
      endSelfGrill()
      return
    }
    // (its piece: the newest of that fish out on the board, once it's there)
    if (G.step === 'ask') {
      let got: Piece | undefined
      for (const q of pieces.current) if (q.id === G.id && present(q) && q.staged && !q.eaten && q.trash < 0 && !q.selfGrill && (!got || q.stagedAt > got.stagedAt)) got = q
      if (!got) { if (now - G.at > 3000) { endSelfGrill(); if (G.plan) G.plan = { ...G.plan, had: GRILL_MOST } } return }
      got.selfGrill = true
      if (G.cat && !G.meal) got.forCat = FISH_WORLD / (foodLong(got, (got.node.userData.home as { s?: THREE.Vector3 } | undefined)?.s) || FISH_WORLD)
      G.key = got.key; G.step = got.sticks.length ? 'skewer' : 'on'; G.at = now
      return
    }
    const p = G.key !== null ? pieceByKey(pieces.current, G.key) : undefined
    // (gone meanwhile: binned or put back by the player, or eaten before it was his to eat)
    if (!p || !present(p) || p.trash >= 0 || (p.eaten && G.step !== 'eat')) { endSelfGrill(); return }
    const r = G.r = p.progress / roast.times[p.id]
    if (G.meal) MEAL.r = r
    if (G.step === 'skewer') {
      // (item 2032: at the board already, the open kitchen's)
      if (p.skewerAt !== undefined) { G.step = 'on'; G.at = now; return }
      // (a breath to look it over first, then his rod through it, turned to it (staff/Boss's pierce, as with the player's by hand))
      if (now - G.at < 1200) return
      let t = takeSkewer(SKEWERS.s)
      // (item 2032: none clean for it all this while: he washes them up himself)
      if (!t && G.meal && now - G.at > 5000) { SKEWERS.s = washAll(SKEWERS.s); t = takeSkewer(SKEWERS.s) }
      if (!t) return
      SKEWERS.s = t
      p.skewerAt = now
      pierceSound()
      OWNER_GRILL.pierceUntil = now + PIERCE_MS
      new THREE.Box3().setFromObject(p.food[0] ?? p.node).getCenter(OWNER_GRILL.pierceAt)
      G.step = 'on'; G.at = now
      return
    }
    if (G.step === 'on') {
      // (item 2028: not back at his fire yet, from the till or a cat at the door, or called off again before it was on: it went onto the fire and salted itself; the time not counted)
      if (G.trial && !trialToFire(false, !atHisFire())) { G.began = mins; return }
      if (now < OWNER_GRILL.pierceUntil + 300 || CHEF_CARRY.key !== null) return
      // (his fire out: lit first, a handful of charcoal on it, the torch to that (item 1943), and a moment for it to catch)
      if (fire && heatOf() < 0.16) { if ((space !== 'open' || now - G.at > 9000) && !lightIt() && fire.current < 0.25) selfCoal(); return }
      if (!p.staged) { G.step = 'salt'; return }
      // (a place of its own round the fire, else it waits on the board (putOnFire would tell the player the fire's full))
      if (!p.loose) {
        const taken = new Set<number>()
        for (const q of pieces.current) if (q !== p && q.ringSlot !== undefined) taken.add(q.ringSlot)
        if ((p.ringSlot === undefined || taken.has(p.ringSlot)) && freeRingSlot(taken) === null) return
      }
      if (!putOnFire(p)) return
      if (atHisFire()) takeUp(p, 'toFire')
      G.step = 'salt'; G.at = now
      return
    }
    if (G.step === 'salt') {
      // (in its place, out of his hands: a pinch of salt rubbed off his fingers over it, as a fish is salted going on (none in stock: plain))
      if (p.homeFlight < 1 || CHEF_CARRY.key !== null) return
      if (G.trial) { trialAt('cook'); G.step = 'cook'; G.at = now; return }
      // (item 2032: a rare one's as it's best had)
      const what = G.meal ? SPECIAL_FISH[p.id as SpecialId].dabs[0] ?? 'salt' : 'salt', taste = (!G.cat || G.meal) && !p.collected && !p.staged ? season(p, what, true) : null
      if (taste !== null) putOn(p, what, taste)
      G.step = 'cook'; G.at = now
      return
    }
    if (G.step === 'cook') {
      // (taken off by someone else meanwhile: on to the eating, if it's fit to)
      if (p.collected) { S.phone = false; G.step = 'eat'; return }
      if (p.staged) { S.phone = false; G.step = 'on'; return }
      // (item 2028: what the dish is to have on it, each as its time comes, one after another off his hand)
      const dab = G.trial?.dabs[0]
      if (dab && r >= dab.at) {
        if (dabWaits(DABBING, p) || CHEF_CARRY.key !== null) return
        G.trial!.dabs.shift()
        const taste = season(p, dab.k, true, dab.off)
        if (taste !== null) putOn(p, dab.k, taste)
        return
      }
      // (half way, the coals under it fanned a moment, a little heat banked for the fire)
      // (item 1829: once he's turned it over, if it's come to that)
      if (!G.fanned && r >= 0.5 && fire && heatOf() > 0.02 && CHEF_CARRY.key === null && CHEF_TURN.key === null && !CHEF_TURN.due && !dabWaits(DABBING, p)) {
        G.fanned = true
        OWNER_GRILL.fanUntil = now + fanMs()
        fanned.current.pending = Math.min(FAN_MAX - fanned.current.extra, fanned.current.pending + FAN_MAX * 0.25)
        fanned.current.last = now
        return
      }
      // (the fire died down under it: another handful; gone out: lit again)
      if (fire && fire.current < 0.1) selfCoal()
      else if (KINDLED.red === 0) lightIt()
      // (his phone's had him: from just done till he finds it's been left on)
      S.phone = G.offAt > 1.6 && r >= 1 && r < G.offAt
      if (r < G.offAt || CHEF_CARRY.key !== null) return
      if (G.trial && r < 1.45 && dabWaits(DABBING, p)) return
      S.phone = false
      // (burnt: the rod pulled, into the bin, with a word; counted as one that came out badly)
      if (stageOf(r).key === 'burnt') {
        binHis(p, now)
        S.say = 'burnt'
        endSelfGrill('bad')
        return
      }
      // (item 1995: the cat's onto its plate; that not out on his table (its model not in yet), onto his own: not left on the fire to burn)
      // (item 2032: a rare one's onto the platter put out on his table for it; none there, nobody's to see it carried)
      if (G.meal && !MEAL.lie.on) { if (r >= 1.35) { p.eaten = true; p.slot = null; endSelfGrill() } return }
      if (G.meal) collectCat(p, MEAL.lie); else if (G.cat && (M.plate.on || r < 1.35)) collectCat(p); else collect(p)
      if (!p.collected) return
      if (G.offAt > 1.6) S.say = 'slip'
      if (G.trial) trialAt('plate')
      if (atHisFire() && !inBasket(p) && !!p.container) takeUp(p, 'toPlate')
      G.step = 'eat'; G.at = now
      return
    }
    if (G.step === 'eat' && p.container === 'cat') {
      // (item 1995: on the cat's plate, the rod pulled out of it: the cat's now, its own copy of it there from here on (staff/Boss, this frame: this one's gone the next))
      if (M.step === 'ready') { p.eaten = true; p.slot = null; endSelfGrill(); return }
      if (p.flight < 1 || CHEF_CARRY.key === p.key || (p.skewerAt !== undefined && (p.pullAt === undefined || now - p.pullAt < PULL_MS + 150))) return
      // (item 2032: on the platter: guestbar/BarMeal's from here on)
      if (G.meal) { MEAL.fish = p.id as SpecialId; MEAL.had = 0; p.eaten = true; p.slot = null; endSelfGrill(); return }
      if (M.step === 'grill') { M.done = r; M.step = 'ready' } else { p.eaten = true; p.slot = null; endSelfGrill() }
      return
    }
    if (G.step === 'eat') {
      // (on its plate: a taste as the player's is, he come over to it; one that's not done (taken off raw by someone) is left)
      if (!p.eat && !p.awaitBoss && !p.stickOnly) {
        const stage = stageOf(r).key
        if (stage === 'raw' || stage === 'half') { endSelfGrill(); return }
        if (p.flight < 1 || p.via || CHEF_CARRY.key === p.key) return
        if (G.trial) trialAt('taste')
        eat(p)
        return
      }
      // (eaten: how it came out, for whether he'll have another)
      if (p.eat >= 1 || p.stickOnly || p.eaten) endSelfGrill(tasteVerdict(tasteOf(p)))
    }
  }
  if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __selfGrill: selfGrill.current, __selfGrillState: SELF_GRILL })

  /** the second cook's next trip, first come first fetched, while he's at his place: with something on the fire he goes meanwhile; `called` (item
   * 1844): on his own with the plating and the rest, that it's the orders' turn (GuestBar3D) */
  const sendCook = (called: boolean) => {
    const T = CHEF_TRIP
    // (not while he's off plating or at the charcoal, or out carrying for the floor: the orders wait till he's back at the board; item 1844:
    // and that they do is told (FETCHER.due), so that he comes back for them)
    // (item 1393: nor one off today, finishing up to go home, nor one not in at the board yet: they wait for him; item 1975: nor the third cook, the second in again: back to his own work)
    // (item 1562: nor while he's at the torch, over at the owner's place at the fire or on his way there or back)
    // (item 1965: out for the floor he's told of them as well, not only at the plating's jobs: the only cook in, she looks at what's to be done the moment she's back)
    const out = PLATER_OUT.id === FETCHER.id || HELPER_OUT.id === FETCHER.id, on = T.phase !== 'idle'
    FETCHER.due = null
    if (!(seenLately(T.seenAt) || out) || TORCH.who === 'second' || !ON_DUTY.in.has(FETCHER.id ?? '') || crew.some((m) => m.id === FETCHER.id && (m.off || m.turns))) return
    // (no more than the board has room for (game/fireSlots): its raw skewers waiting there counted; full, he waits by it. Item 1844: whether
    // it's run down goes by all that's raw on it, the rice balls and the mochi lying loose along its back too: as much there to be put on)
    let onBoard = 0, raw = 0
    for (const p of pieces.current) if (p.staged && !p.fetching && present(p) && !p.eaten && !roast.rawDish?.items.includes(p.id)) { raw++; if (inColumn(p)) onBoard++ }
    const mine = (p: Piece) => on && T.keys.includes(p.key)
    const inStores = pieces.current.filter((p) => p.fetching && present(p) && !mine(p))
    FETCHER.waiting = inStores.length
    const trip = nextTrip(inStores.map((p) => ({ key: p.key, id: p.id, at: p.stagedAt })),
      boardRoom(onBoard, on ? pieces.current.filter((p) => p.fetching && present(p) && mine(p)).length : 0))
    const says = fetchSays({ trip: !!trip, out, on, lone: seenLately(FETCHER.lone), called, onBoard: raw })
    if (says !== 'go') { FETCHER.due = says; return }
    // (busy from now: not sent off for plates in this same frame (GuestBar3D))
    T.store = trip!.store; T.keys = trip!.keys; T.t = 0; T.phase = 'toStore'; FETCHER.busy = FETCHER.sent = true; FETCHER.trips++
    T.ids = T.keys.map((k) => pieces.current.find((p) => p.key === k)?.id ?? '')
  }
  const runChef = () => {
    const say = chefSay
    // (the second cook walking the orders to the board (sendCook), the owner at the fire carrying them on and off it, each at his own; the owner one
    // thing at a time in his hands (with nobody walking (shut, a phone) pieces go across by themselves, as they did))
    const handLive = atHisFire()
    // (item 1843: his fire left for him to come back to, or a job waiting for him to be off on it: nothing new goes on; what's done is taken off first, he not kept
    // by it for good, and waits on the fire for him while he's out. (With him out washing up or at the charcoal the one went onto the fire off the board and the
    // other off it by themselves, through the air))
    const gone = space === 'open' && fireLeft(), called = isDue(OWNER_DUE, SEEN.ms), calledLong = dueLong(OWNER_DUE, SEEN.ms)
    // (asked each time: a piece taken up just now makes him busy for what comes after in the same step; item 1829: as one to be turned over first does)
    // (item 1866: nor in the middle of seasoning one, but for what can't wait; the brush on its way back to its pot's no matter)
    // (item 2023: nor bowing to a customer kept waiting: up from it first)
    const busy = () => handLive && (CHEF_CARRY.key !== null || turnsFirst() || ownerBows() || (dabOn(DABBING) && !OWNER_GRILL.late))
    // (item 845: how many of the orders wait in their stores for him; item 1525: the floor's helper is the third cook now, so it's only the
    // torch's (item 1562) to call him with none)
    // (item 1975: and how many of those he could go for, the board with room for them, counted as sendCook does)
    let queued = 0, onBoard = 0
    for (const p of pieces.current) {
      if (!present(p)) continue
      if (p.fetching) queued++
      else if (p.staged && !p.eaten && inColumn(p) && !roast.rawDish?.items.includes(p.id)) onBoard++
    }
    HELPER_OUT.queued = queued
    HELPER_OUT.due = ordersForCook(queued, boardRoom(onBoard, CHEF_TRIP.phase === 'idle' ? 0 : CHEF_TRIP.keys.length))
    sendCook(false)
    // the owner is the head chef and works the grill by hand; a hired chef cooks alongside (takes things off when
    // done, seasons them), the sous chef does the rest (keeps the fire up, puts what's waiting on, clears away)
    // (with the shop open the kitchen cooks by itself: the owner's own cook does all of it, a hired chef or sous chef working alongside)
    const hasChef = true, hasSous = true
    // (the fire kept by the third cook when there's one walking (bar.ts's FIRE_TEND): the grill asks, he fetches, and only when he's at
    // the hearth do the sticks go in or the water on; with no one, it's done at once, as it always was)
    const tend = space === 'open' && FIRE_TEND.tender
    if (FIRE_TEND.done === 'coal') {
      // (his portion's on: a stick at a time out of the crate at his right hand, with the irons (item 1832: layCoal, each paid for as the crate was
      // filled from the sack))
      FIRE_TEND.done = null; FIRE_TEND.want = null
      say(L().addCharcoal)
      return
    }
    // (raked over by the third cook (item 108), once each time he's at it: the ash goes and the coals are pushed in while his irons are still at
    // work (item 1835: when he'd done, they moved with nobody at them), or when he's done if that wasn't seen)
    const now = performance.now(), left = (IRONS.until - now) / 1000
    if (now - raked.current > IRONS_S * 1000 && (FIRE_TEND.done === 'tidy' || (FIRE_TEND.want === 'tidy' && !IRONS.ask && left > 0 && left < RAKED_AT))) tidyFire()
    if (FIRE_TEND.done === 'tidy') {
      FIRE_TEND.done = null; FIRE_TEND.want = null
      return
    }
    if (FIRE_TEND.done === 'water') {
      FIRE_TEND.done = null; FIRE_TEND.want = null
      if (fire) { fire.current = Math.max(0, fire.current - 0.3); quench(downNow.current, 0, 0, SPLASH_R, 0.75) }
      meterWater('dipper')
      WISP_FEED.to?.({ key: 'douse', at: [0, 0.15, 0] })
      return
    }
    if (!tend && FIRE_TEND.want) FIRE_TEND.want = null
    // (ash gathering in the bed, the shop open: the third cook asked to rake it over; with no one to, it's done at once (item 108))
    if (space === 'open' && fire && heatOf() > 0.02 && !FIRE_TEND.want && ashCount() >= ASH_TIDY) {
      if (tend) FIRE_TEND.want = 'tidy'
      else tidyFire()
    }
    // (what to do about the fire: game/fireTend's call; how long it's run too hot, how long since it asked for charcoal)
    // (by the game's own time (bar.ts's SEEN), as the cooks walk and the fire burns: not while it's stopped, in edit mode or behind another tab, and at twice
    // the speed as soon again)
    const nowS = SEEN.ms / 1000
    if (fire && heatOf() > HOT_AT) { if (hotSince.current === null) hotSince.current = nowS }
    else hotSince.current = null
    // (a rake asked for is no bar to charcoal or water: they're the more pressing, and take its place)
    // (kept up higher with the kitchen busy (game/fireTend's fireLow, item 207): the skewers on the fire or waiting for it)
    // (the skewers ordered and not yet off it: on it, on the board, or still to be fetched (a piece's customer is only put to it as it's
    // served: counting by that, the kitchen was never busy))
    const load = space === 'open' ? pieces.current.filter((p) => present(p) && !p.loose && !p.eaten && p.trash < 0 && !p.collected).length : 0
    // (item 1832: with someone hired to keep it they come, whatever they're at first, and whoever's at it already is let get on with it)
    // (item 1858: the evening's fire, begun before the doors opened (lightUp), laid on up to its own mark while nothing's been ordered: he's only free for it from four.
    // With no third cook in, the owner's own to lay while there's nothing for him at the fire (game/kitchen/fireTend's ownersCoal): the one second cook is at the orders)
    const lone = tend && seenLately(FETCHER.lone), lighting = COAL_ROUND.by === 'owner' && !load && litDay.current !== Math.floor(minutesNow() / 1440)
    const own = !!fire && fire.current < coalMarkOf({ lighting, lone, own: true, load }) && ownersCoal({ lone, out: OWNER_OUT.by === 'coal', able: ownerCanCoal(),
      food: OWNER_GRILL.over + OWNER_GRILL.onBoard, taken: COAL_ROUND.by !== null || COAL_ROUND.sent, low: fire.current < FIRE_LOW }), kept = tend && !own
    coalMark.current = coalMarkOf({ lighting, lone, own, load })
    tellCoal()
    if (own && FIRE_TEND.want === 'coal') FIRE_TEND.want = null
    const coalFor = FIRE_TEND.want === 'coal' ? nowS - coalAsked.current : 0
    const call = fire ? fireCall({ fire: fire.current, tender: kept, want: FIRE_TEND.want === 'tidy' ? null : FIRE_TEND.want, hotFor: hotSince.current === null ? 0 : nowS - hotSince.current,
      askedFor: coalFor, low: coalMark.current, coming: COAL_ROUND.by !== null || COAL_ROUND.sent || (kept && coalAwaited(fire.current, coalFor)) }) : 'none'
    // (item 1832: looked at: at the doors' opening the plater waits for it before he begins on the rest)
    FIRE_TEND.at = performance.now()
    // (item 1832: not wanted of the owner himself any more: the fire up again, or somebody's there to see to it; off for it already, only the first turns him back)
    if (call !== 'drop-coal' && COAL_ROUND.by === null && space === 'open' && !(OWNER_OUT.by === 'coal' && fire && fire.current < coalMark.current)) COAL_ROUND.ask = 0
    if (call === 'ask-water') {
      hotSince.current = null
      FIRE_TEND.want = 'water'
      say(L().tooHot)
      return
    }
    // (item 1832) his fire let clear for him to go for the charcoal himself: nothing new put on it this round (nor till he's back: COAL_ROUND.hold)
    // (item 1943: nor on a cold hearth: it waits on the board till the charcoal's caught)
    let letClear = COAL_ROUND.hold || gone || called || heatOf() < FIRE_COLD
    if (call === 'ask-coal' || call === 'drop-coal') {
      // (a handful out of the crate, as many as the bed takes; paid for only those, and none at all when it's full; no more than the sack and the crate
      // have between them (both take from the crate, the crate filled from the sack). Item 1832: whatever comes of it (game/kitchen/fireTend's coalStep),
      // what's on the fire is seen to in the same round, but for a handful thrown in)
      const step = coalStep(call, { room: roomForCoal(), left: SUPPLIES.coal() + CRATE.left, able: ownerCanCoal(), there: space !== 'open' || atHisFire(),
        fire: fire?.current ?? 1, waited: COAL_ROUND.ask ? (SEEN.ms - COAL_ROUND.ask) / 1000 : 0 })
      if (step === 'cook') {
        // (asked once; the grill gets on with the food while the third cook fetches it)
        FIRE_TEND.want = 'coal'
        coalAsked.current = nowS
      } else if (step === 'owner') {
        // (no one to send: the owner goes round to the crate himself (item 1832, GuestBar3D's bossCoal), as soon as he can leave his fire)
        askOwnerCoal()
        letClear = true
      } else COAL_ROUND.ask = 0
      // (none left: the chef says so now and then)
      if (step === 'out' && nowS - noCoalSaid.current > NO_COAL_S && say(L().noCharcoal)) noCoalSaid.current = nowS
      if (coalTakesRound(step)) {
        // (nobody drawn who could walk there, or his fire not clear in all this while: he tosses a handful in from where he stands at it (item 203: they flew
        // in from the crate by themselves); away from it, it waits for him)
        // (out of the crate, as it's thrown from it (item 199: thrown from the crate, the sticks came off the sack's count and the crate never
        // emptied): the crate filled from the sack first if it's empty, paid for then, not again now)
        takeFromCrate()
        // (from his hands, a little in from where he stands toward the fire, as the third cook's are from his)
        const tip = space === 'open' ? CHEF_AT.clone().multiplyScalar(0.85) : null
        const placed = dropCoals(tip ? { x: tip.x, y: 0.45, z: tip.z } : undefined, Math.min(CRATE.left, coalPortion()))
        if (placed) {
          CRATE.left = Math.max(0, CRATE.left - placed)
          // (whoever it was asked of not wanted for it now)
          if (FIRE_TEND.want === 'coal') FIRE_TEND.want = null
          if (onAddCharcoal?.(placed, false, true) !== false) say(L().addCharcoal)
          return
        }
      }
    }
    const live = pieces.current.filter((p) => present(p) && !p.eaten && p.trash < 0 && !p.carried && !mealFish(p.id))
    const stageOfP = (p: Piece) => stageOf(p.progress / roast.times[p.id]).key
    const scrapIt = live.find((p) => p.stickOnly || (!p.collected && !p.staged && stageOfP(p) === 'burnt'))
    if (scrapIt && roast.trash && (hasSous || !hasChef)) {
      if (scrapIt.skewerAt !== undefined && scrapIt.pullAt === undefined) { scrapIt.pullAt = performance.now(); SKEWERS.s = usedSkewer(SKEWERS.s) }
      scrapIt.trashFrom.copy(scrapIt.node.position)
      scrapIt.trash = 0
      scrapIt.node.userData.onPlate = true
      say(!scrapIt.stickOnly ? L().burntAway : SHELLED.has(scrapIt.id) ? L().shellAway : L().stickAway)
      return
    }
    // (cooked for someone who's since gone: left on the cook's table with no one to go to, or out on the plating place for a customer who's left;
    // the next customer owed one of these has it at once, and if nobody is, after a while it's cold and it's binned)
    if (space === 'open') {
      // (the bowl keeps no more than BOWL_WARM_MAX warm: the oldest over it the staff eat up (the owner's: a mountain of fish piled in it))
      const warmKept = live.filter((p) => p.keepWarm && !p.eaten && p.container?.startsWith('bowl'))
      for (const p of warmKept.slice(0, warmToEat(warmKept.length))) { p.eaten = true; p.keepWarm = false; p.slot = null }
      // (...and the basket no more than it holds (item 553): the oldest over it the staff eat up)
      const warmBasket = live.filter((p) => p.keepWarm && !p.eaten && p.container?.startsWith('basket'))
      for (const p of warmBasket.slice(0, Math.max(0, warmBasket.length - basketHolds()))) { p.eaten = true; p.keepWarm = false; p.slot = null }
      const here = (id: number) => guests.current.some((g) => g.id === id && (g.state === 'waiting' || g.state === 'eating'))
      const stray = live.find((p) => p.collected && (p.flight >= 1 || (p.via === 'plated' && p.readyAt === undefined)) && !p.stickOnly &&
        !SERVICE.claimed.has(p.key) && !SERVICE.carried.has(p.key) && p.container !== 'takeout' && (p.container !== 'bar' || (p.via === 'plated' && !here(p.guest))) &&
        // (one kept warm in the bowl waits there till someone orders it: it's not to be picked up again and again ahead of the rest)
        !(p.keepWarm && (p.container?.startsWith('bowl') || p.container?.startsWith('basket')) && !ownerOf(p)))
      if (stray) {
        const was = stray.guest
        stray.guest = -1
        const owner = ownerOf(stray)
        if (owner) {
          // (kept warm on the open shop's tray (item 317): it keeps its place there for its new customer's plate)
          if (space === 'open' && stray.trayAt === undefined && stray.container?.startsWith('bowl') && stray.slot !== null) stray.trayAt = stray.slot
          SERVICE.waiting.delete(stray.key)
          stray.via = undefined
          stray.readyAt = undefined
          stray.slot = null
          stray.flight = 0
          stray.fromP.copy(stray.node.position)
          stray.fromQ.copy(stray.node.quaternion)
          serveTo(stray, owner)
          say(L().orphanAgain(nameOfP(stray)))
          return
        }
        stray.guest = was
        // (the shop shut for the day: there's no next customer to keep it for (the owner's item 41: past closing the chef put it in the bowl
        // "for the next customer"); the staff have it, and say so)
        if (SHOP.closing && !stray.container?.startsWith('bowl')) {
          SERVICE.waiting.delete(stray.key)
          stray.via = undefined
          stray.readyAt = undefined
          stray.keepWarm = false
          stray.slot = null
          stray.trayAt = undefined
          stray.eaten = true
          say(L().orphanMeal(nameOfP(stray)))
          return
        }
        // (nobody's: kept warm in the big bowl (out of the plating place, which the next seat needs), never binned; a potato, in the basket)
        if (!stray.container?.startsWith('bowl') && !stray.container?.startsWith('basket')) {
          SERVICE.waiting.delete(stray.key)
          stray.via = undefined
          stray.readyAt = undefined
          stray.collected = false
          stray.slot = null
          stray.trayAt = undefined
          stray.keepWarm = true
          collect(stray)
          say(L().orphanAway)
          return
        }
        // (already in the bowl, held for someone who went before it reached them: nobody's again, kept warm, not picked up over and over)
        stray.guest = -1
        stray.keepWarm = true
      }
    }
    // the chef cooks to the notes when they choose to (a better hand follows them more often), else by eye
    const follows = (p: Piece) => {
      const n = notes[p.id]
      if (!n) return null
      if (p.node.userData.follow === undefined) p.node.userData.follow = Math.random() < chef.seasonChance * 0.85
      return p.node.userData.follow ? n : null
    }
    const pullOf = (p: Piece) => {
      const n = follows(p)
      // (never short of done (item 841): a note's 0.95 was half cooked, and nobody ate it)
      return n?.doneness !== undefined ? Math.min(1.45, Math.max(PULL_LEAST, n.doneness)) : chef.pullAt
    }
    // what the chef means to put on a piece: what it was ordered with, else what the notes say worked best, else
    // what suits it (a less practised hand now and then forgets: decided once per piece)
    const planOf = (p: Piece): Exclude<Seasoning, 'water'>[] => {
      if (p.want) return p.want.dabs as Exclude<Seasoning, 'water'>[]
      if (p.node.userData.seasonOk === undefined) p.node.userData.seasonOk = Math.random() < chef.seasonChance
      if (!p.node.userData.seasonOk) return []
      const noted = follows(p)?.dabs
      const k = noted ? (Object.entries(noted).filter(([x, n]) => n > 0 && x !== 'water').sort((m, n) => n[1] - m[1])[0]?.[0] as
        Exclude<Seasoning, 'water'> | undefined) ?? null : bestSeasoning(p.id)
      return k ? [k] : []
    }
    // each seasoning at its own time, as a cook does: salt as it goes on, glazes just before it's done, wasabi,
    // shichimi, yuzu kosho and lemon as it comes off. (Item 1866: these the moment it's done, over the fire, with him at it: once it was off, it was
    // over at the plating place, two metres from his pots, and they went on by themselves with nobody near)
    // (`lead`: how much further on it is by the time he's been to the pot for it)
    const dueOnFire = (k: string, r: number, pull: number, lead: number) => {
      const at = bestStage(k)
      return at === 'before' || at === 'early' ? r < 0.6 : at === 'late' ? r >= 0.85 : handLive && r >= Math.min(pull, 1.05) - lead
    }
    const dab = (p: Piece, k: Spice, quiet = false) => {
      // (none left in stock: it goes without, and the cook says so)
      const taste = season(p, k, true, bestStage(k) === 'after')
      if (taste === null) { say(L().outOf(k)); return false }
      // (his hand over it as it goes on, the way it goes on (the owner's: it went on with nobody doing it): salt rubbed off his fingers, a glaze
      // brushed, a powder tapped off a spoon. Item 1829: as soon as his hands are free, and each time (it was only when they happened to be))
      putOn(p, k, taste)
      if (!quiet) say(L().seasoned(nameOfP(p), k))
      return true
    }
    // (item 1866: whatever's due to go on any of them asked for at once, before anything's taken off: his hands come to each in turn (roasting/handDabs). One a
    // time round, after all that was done had been taken off, a glaze was asked for when its piece was already in his tongs)
    // (those due together on one, put on together and said in one breath (item 46): one by one only the first was heard, the chef's words coming
    // no more than one each 2.5 s, and a miso dish glazed with soy too read as 味噌烤鰤魚 刷上甘醇醬油, the miso never said)
    if (hasChef) for (const p of live) {
      if (p.collected || p.staged || p.homeFlight < 1) continue
      const r = p.progress / roast.times[p.id], pull = pullOf(p)
      const went = planOf(p).filter((k) => !p.dabs[k] && dueOnFire(k, r, pull, 1.2 / roast.times[p.id])).filter((k) => dab(p, k, true))
      if (went.length) say(L().seasoned(nameOfP(p), went))
    }
    // (of those done, the one nearest burning first (item 207: the fire kept higher, done ones go over sooner, and in a rush the first found
    // was taken while one further on burnt waiting its turn))
    let ready: Piece | undefined
    if (hasChef) for (const p of live) {
      if (p.collected || p.staged || p.homeFlight < 1) continue
      const r = p.progress / roast.times[p.id]
      // (item 1866: what's to go on it seen to first, him at his fire and it not past waiting)
      if (handLive && !offFirst(r) && dabWaits(DABBING, p)) continue
      if (r >= takenFrom(pullOf(p), !!p.outOfHeat) && comesOff(r, gone, calledLong) && (!ready || r > ready.progress / roast.times[ready.id])) ready = p
    }
    OWNER_GRILL.done = !!ready && handLive
    OWNER_GRILL.late = !!ready && handLive && offFirst(ready.progress / roast.times[ready.id])
    const takeOff = (ready: Piece, up: boolean) => {
      collect(ready)
      // (off the fire in his hands to the plating place, or kept warm in the bowl; one waiting by the fire for a place there is taken over when one's free (above))
      const his = handLive && ready.collected && !inBasket(ready) && (ready.via === 'plated' ? ready.readyAt !== undefined : !!ready.container)
      if (his && up) takeUp(ready, 'toPlate')
      say(L().done(nameOfP(ready)))
      // (and called out over his head, as a real kitchen calls a dish ready (item 180, the owner's: "the owner's words don't sound natural"))
      // (once for a dish however many of its pieces come off together: the same called three times running in two seconds (item 324));
      // and none within 2.5 s of the last, whatever it was, one on the floor answering it (item 372: the owner's voice was over everything)
      {
        const text = L().callDone(nameOfP(ready)), now = performance.now(), gap = now - lastCall.current.at
        if (gap > 3500 || (text !== lastCall.current.text && gap > 2500)) {
          STAFF_TALK.push(crewWord(now, 'owner', text, 2400, now))
          lastCall.current = { text, at: now }
          crewAnswer(lang)
        }
      }
      for (const k of planOf(ready)) if (!ready.dabs[k] && bestStage(k) === 'after') dab(ready, k)
      return his
    }
    // (item 1965: and with the first in his tongs, another beside it that's done too, or all but, comes off with it, each to its own plate: roasting/handful; item 2025: one that's to be held over
    // the flames on its way goes by itself)
    const farOf = (q: Piece) => q.progress / roast.times[q.id], offAt = (q: Piece) => takenFrom(pullOf(q), !!q.outOfHeat)
    const alsoOff = (first: Piece) => {
      const rate = roastRate(heatOf()), taken = new Set<number>(), there: Piece[] = []
      for (const q of pieces.current) {
        if (q === first || q.ringSlot === undefined) continue
        taken.add(q.ringSlot)
        // (what's still to go on it is seen to first, as with any; none of his own, nor the cat's)
        if (present(q) && !q.eaten && q.trash < 0 && !q.carried && !mealFish(q.id) && !q.collected && !q.staged && q.homeFlight >= 1 && (offFirst(farOf(q)) || !(dabWaits(DABBING, q) || planOf(q).some((k) => !q.dabs[k])))) there.push(q)
      }
      return offWith(there.filter((q) => first.ringSlot !== undefined && nextTo(first.ringSlot, q.ringSlot!, taken) && goOff(first, q) && !searsNow(q)), (q) => doneIn(farOf(q), offAt(q), roast.times[q.id] / Math.max(0.05, rate)), farOf) ?? null
    }
    if (ready && !busy()) {
      const first = ready
      if (takeOff(first, true) && onItsRod(first)) alsoTake(first, {
        which: () => alsoOff(first), now: (q) => farOf(q) >= offAt(q), sized,
        take: (q) => { const his = takeOff(q, false); rowAgain(first); return his },
      })
      return
    }
    // (half way through, the chef tends what's on: the salted ones' coals fanned a moment (a little heat banked for the fire), a glaze
    // brushed on at its own time below; item 1829: once those due to be turned over have been, the same half way through, and not as he puts
    // something on one)
    // (item 1843: nor with him out, or about to be: once he's back)
    const toTend = CHEF_TURN.key === null && !CHEF_TURN.due && !DABBING.now && !gone && !called
      ? live.find((p) => !p.collected && !p.staged && p.homeFlight >= 1 && !p.tended && p.progress / roast.times[p.id] >= TEND_AT) : undefined
    if (toTend) {
      toTend.tended = true
      if (tendOf(planOf(toTend)) === 'fan' && CHEF_CARRY.key === null && fire && heatOf() > 0.02) {
        OWNER_GRILL.fanUntil = performance.now() + fanMs()
        fanned.current.pending = Math.min(FAN_MAX - fanned.current.extra, fanned.current.pending + FAN_MAX * 0.25)
        fanned.current.last = performance.now()
        say(L().fanned(nameOfP(toTend)))
        return
      }
    }
    const wrapped = live.find((p) => p.collected && inBasket(p) && !p.unwrapped && p.flight >= 1)
    if (wrapped) {
      wrapped.unwrapped = true
      return
    }
    // (item 1836: nothing put on the fire till he's switched the hood over it on, as the shop opens (staff/Boss, game/kitchen/hoodDuty))
    if (HOOD_DUTY.wait) return
    // (the sous chef puts things on; with no sous chef, the second chef does it too)
    const board = hasSous || hasChef ? live.filter((p) => p.staged && !p.fetching).sort((a, b) => a.stagedAt - b.stagedAt) : []
    // (item 1837: closing up, only what someone's still waiting for (game/guests/lastOrders' wantedOf): what those who've gone had ordered kept the fire till
    // after the staff had set off for home, and the takeaway's lay on the board behind it)
    // (item 1842: and from last orders on, what those sat in are owed before the takeaways' (dinersFirst): the last dish of a busy night set down at 05:16)
    const still = space === 'open' && SHOP.closing ? wantedOf(board, stillOwed(), onFireNow()) : board
    const wanted = space === 'open' && still.length > 1 && (LAST_CALL.on || SHOP.closing) ? dinersFirst(still, stillOwed(true), onFireNow()) : still
    const isUp = (p: Piece) => !((p.prepUntil ?? 0) > performance.now()) && (!p.sticks.length || rodIn(p, performance.now()))
    const next = wanted.find(isUp)
    // (item 1383: nothing more put on while his fire's held for his round out to the stone lantern: let clear for him to go, and with him
    // out there (guestbar/lanternRound.tsx): what's on the board waits till he's back)
    // (item 1832: nor while he's off at the charcoal, or waiting for his fire to be clear to go to it)
    const goes = !!next && !busy() && !STONE_CANDLE.holdFire && !letClear
    const two = goes && handLive && onItsRod(next) ? twoUp(next, goesWith(next, wanted.filter((p) => p !== next && onItsRod(p) && isUp(p)), (p) => roast.times[p.id])) : null, first = two?.first ?? next
    if (goes && first && putOnFire(first, two?.at[0])) {
      const isOn = (p: Piece) => {
        // (item 1837: how long it took to get to it: the kitchen's pace tonight, what a takeaway asked for is reckoned by)
        const on = minutesNow()
        TAKEOUT_NIGHT.gaps = [...TAKEOUT_NIGHT.gaps.slice(1 - EACH_OF), gapOf(on, TAKEOUT_NIGHT.on, askedAt(p) ?? on)]
        TAKEOUT_NIGHT.on = on
        say(L().onFire(nameOfP(p)))
      }
      // (in his hands from the board to its place in the fire; item 1965: the other with it, but with one on the fire that can't wait)
      if (handLive) takeUp(first, 'toFire')
      isOn(first)
      if (two) alsoTake(first, {
        which: () => (two.then.staged && !two.then.fetching && present(two.then) && !OWNER_GRILL.late ? two.then : null), now: () => true, sized,
        take: (q) => { const on = putOnFire(q, two.at[1]); if (on) isOn(q); return on },
      })
      return
    }
    // (item 1837: and what's over cleared off the board, one a round, its skewer with the used ones: the staff's supper, as what's been cooked for
    // nobody at closing is, said once it's all cleared)
    const over = wanted.length < board.length ? board.filter((p) => !wanted.includes(p)) : []
    if (over.length) {
      const [p] = over
      if (p.skewerAt !== undefined && p.pullAt === undefined) { p.pullAt = performance.now(); SKEWERS.s = usedSkewer(SKEWERS.s) }
      p.staged = false
      p.slot = null
      p.eaten = true
      if (over.length === 1) say(L().orphanMeal(nameOfP(p)))
    }
  }

  /**
   * (item 1084) What the crowd's buffs come to (game/guests/crowdCap), told as they stand: how many are in and may be (the HUD's chip,
   * ui/kit/crowdStore), kept in CROWD_TOLD for the round of customers that asked. Item 1775: and the cards stamped for those come on (ui/kit/
   * stampStore: the shop's own buffs, not the checks' all-on); asked each round of customers (runGuests) and, between rounds, the frame one
   * the player brings on changes (the frame's loop, below: the sake offered, the music put on, the crew or the menu made full, the day opened)
   */
  const tellCrowd = () => {
    const crowdMinute = getClock().minute, crowdSky = weatherOf(businessDay(getClock().day, crowdMinute))
    CROWD_IN.stars = CROWD.stars; CROWD_IN.streak = CROWD.streak; CROWD_IN.blessed = blessed; CROWD_IN.music = MUSIC.on; CROWD_IN.crewFull = CROWD.crewFull
    CROWD_IN.menu = CROWD.menu; CROWD_IN.minute = crowdMinute; CROWD_IN.rain = crowdSky.sky === 'rain' || rainAt(crowdSky, crowdMinute) > 0; CROWD_IN.flow = flow.current
    let crowdSat = 0
    for (const g of guests.current) if (!g.takeout && (g.state === 'waiting' || g.state === 'eating')) crowdSat++
    const own = crowdMask(CROWD_IN), crowdOn = CROWD.all ? CROWD_ALL : own
    const t = CROWD_TOLD
    t.n = crowdSat + (bar ? BENCH.ids.length : 0)
    t.cap = crowdCap(MAX_SEATED, bar ? BENCH_SEATS : 0, crowdOn)
    setCrowdNow(t.n, t.cap, crowdOn, MAX_SEATED, PULL)
    stampBuffs(own, SHOP.day, SHOP.counted, flow.current)
    t.blessed = blessed; t.music = MUSIC.on; t.crew = CROWD.crewFull; t.menu = CROWD.menu; t.day = SHOP.day
  }
  /**
   * AI customers, each one followed from the door to the bill: now and then one comes in (while there's a seat),
   * orders one to three things off the menu, eats only what they ordered as it comes off the grill (one piece at
   * a time), and when they've had it all leaves with their rating, the average of how good each was. Kept
   * waiting too long with nothing to eat, they walk out.
   */
  const runGuests = () => {
    // (patience is counted on the shop's own clock: it stops while the shop's closed or not on screen)
    guestTime.current += 0.8
    const now = guestTime.current
    guestClock.current += 0.8
    const seated = guests.current.filter((g) => !g.takeout && (g.state === 'waiting' || g.state === 'eating'))
    // (item 1800: who of them looks up at the TV over the way in, and how much of their wait goes by unnoticed meanwhile (tvEased, below))
    tvRound(now, 0.8, seated, lang, (id, text) => onSay?.('guest', text, id))
    // (item 2027: and Ebisu's blessing on the shop, how glad they are of it (blessRound); what of their waits goes by unfelt with it, blessEasedOf, below)
    blessRound(now, seated, lang, room, (id, text) => onSay?.('guest', text, id))
    // (no room drawn, on a phone: nobody walks to the fridge, but they still help themselves to a drink, once each)
    if (!bar && onDrink) for (const g of seated) {
      if (g.state !== 'waiting' || drank.current.has(g.id) || Math.random() > 0.8 / 70) continue
      drank.current.add(g.id)
      onDrink(g.id, drinkFor(kindOf(g.id).kind, g.id))
    }
    // (how far into the session it is, a session being some minutes of the shop's clock, and so how busy the day's pattern runs just now)
    const dayK = (now - openedAt.current) / SESSION_LEN
    const fl = FLOWS[flow.current]
    // (the room's light: nobody comes into a dark shop, those in it say so once, and wait less long in a dim one, much less in the dark)
    const mood = roomMood(getLights().on, typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark')
    if (mood !== 'lit') {
      for (const g of seated) {
        if (darkSaid.current.has(g.id)) continue
        darkSaid.current.add(g.id)
        onSay?.('guest', L().dark(g.id), g.id)
        break
      }
    }
    // (item 1655: the room's smoke each one sits in, counted for their visit (game/world/air's SMOKED; the hood's off and the room shut, it
    // thickens); and one sat in it thick enough for them says so, once each, one a round)
    if (smokyQuiet.current > 0) smokyQuiet.current--
    for (const g of seated) {
      sitInSmoke(g.id, AIR.smoke)
      if (smokyQuiet.current > 0 || AIR.smoke < smokySaysAt(g.id) || smokySaid.current.has(g.id)) continue
      smokySaid.current.add(g.id)
      smokyQuiet.current = SMOKY_QUIET
      onSay?.('guest', L().smoky(g.id, AIR.hood), g.id)
    }
    /** what someone (number `id`) orders, `want` dishes at most: off the menu as listed (each charged and its stock taken), a portion kept
     * warm in the bowl or one cleared away made again where there is (the dine-in's and the takeaway's alike) */
    /** a bowl of rice or miso soup a customer would have had, and none in stock (item 229, the owner's 「明明有白飯 卻沒人點，味僧湯也是」: there was
     * none to be had, and nothing said why): said in the kitchen's log, once in a while, for it to be ordered in */
    const missedSide = (kind: 'rice' | 'soup') => {
      const now = performance.now()
      if (now - (sideSaid.current[kind] ?? -1e9) < SIDE_SAY_MS) return
      sideSaid.current[kind] = now
      onSay?.('chef', L().noSide(kind))
    }
    /** (item 329: a takeaway's) each of a dish's parts' time on the fire as it burns now (item 1837: or, let down a moment, as it's kept: fireTend's keptRate), in the
     * game's minutes (the soup's ladled) */
    const cookMin = (parts: readonly { id: string }[]) => {
      const rate = keptRate(heatOf())
      return parts.map((pt) => (pt.id === 'MisoSoup' ? 0 : KITCHEN_IDS.has(pt.id) ? cookSeconds(pt.id) : (roast.times[pt.id] ?? 0) / rate))
    }
    /** how long there is till closing for an order to take away to be done in (item 2008: none at all from the last half hour on, whichever way it's asked for) */
    const toClosing = () => { const m = getClock().minute; return takesAway(m) ? (CLOSE_AT - m + 1440) % 1440 : -Infinity }
    /** (item 1403) how many skewers are waiting their turn for the fire, anyone's */
    const queued = () => pieces.current.reduce((n, p) => (p.staged && present(p) && !p.eaten ? n + 1 : n), 0)
    // (item 1837: the night's takeaways, afresh each night)
    if (TAKEOUT_NIGHT.day !== SHOP.day) { TAKEOUT_NIGHT.day = SHOP.day; TAKEOUT_NIGHT.gaps = []; TAKEOUT_NIGHT.turned = 0; TAKEOUT_NIGHT.seats = 0; TAKEOUT_NIGHT.ask = null }
    /** (item 1837, game/guests/lastOrders) how long each skewer waiting takes to get on the fire as the kitchen goes tonight, the one ordered first of them waited for so far */
    const eachNow = () => {
      let first = Infinity
      for (const p of pieces.current) if (p.staged && present(p) && !p.eaten) first = Math.min(first, askedAt(p) ?? Infinity)
      return eachMin(TAKEOUT_NIGHT.gaps, first < Infinity ? minutesNow() - Math.max(TAKEOUT_NIGHT.on, first + PREP_MIN) : 0)
    }
    /** whether any of a dish's parts goes on the fire: only those wait behind what's lying before it (the stove's, the fryer's and the board's don't, nor the soup) */
    const onTheFire = (parts: readonly { id: string }[]) => parts.some((pt) => pt.id in roast.times)
    /** (item 1403) a thing on the menu by its name in each language, for the phone's list */
    const named = (id: string): Names => { const it = findItem(DISHES[0], id); return { zh: it?.name ?? nameOf(id), ja: it?.ja ?? it?.name ?? nameOf(id), en: it?.en ?? it?.name ?? nameOf(id) } }
    /** `by` (item 1403): to take away, how it came: only what can be made in time (item 1837); all but a rider's is paid at the till as it's fetched */
    /** `charmer` (item 1945): the one of the staff they have a dish more for: over and above what they'd have had, said apart from the rest */
    const placeOrders = (id: number, want: number, by: OrderBy | null = null, charmer: string | null = null) => {
      const seated = !by, pays = by !== 'app'
      /** (item 1973) whether there's what these go out in to take away: a box (a clamshell, a cup) and a bag; said, now and then, what's missing */
      const boxed = (ids: readonly string[]) => ids.every((x) => { const box = boxFor(x), no = box && boxMissing(box, SUPPLIES.has); if (no) SUPPLIES.lacks(no); return !no })
      const orders: string[] = []
      const said: string[] = []
      // (item 1539: and its ticket's lines, a dish (or a set) a line as it's ordered, in each language, with the foods it's made of)
      const called: Names[] = [], lines: TicketLine[] = [], mins: number[] = [], ahead = by ? queued() : 0, each = by ? eachNow() : 0
      let fire = false
      // (passed over for its price (game/orderPick's takesAt, item 210): if that's all they passed over, it was the prices that sent them off;
      // item 1837: and as not to be done in time)
      let dear = 0, late = 0
      // (each dish they want picked among what can still be had (game/orderPick, item 203: two picks at random, two sold out, and they went
      // out with "nothing to be had", one star, the menu still with dishes to be had): one that can't be had now tried once, another picked)
      // (item 1594: each drawn by its pull (data/appeal): the fish the most, the sweet potato and the potato more than an ordinary dish)
      // (in development, a probe's takeaway of the dishes it names: only the entries made of them (TAKEOUT_NEXT_DEV))
      const devNext = !import.meta.env.DEV ? null : by === 'walk' && TAKEOUT_NEXT_DEV.dishes.length ? TAKEOUT_NEXT_DEV.dishes : seated ? SEATED_NEXT_DEV.shift() ?? null : null
      const pool = devNext && entries ? entries.filter((e) => e.parts.every((pt) => devNext.includes(pt.id)) && (!TAKEOUT_NEXT_DEV.sets || e.parts.length > 1)) : entries
      // (item 1946: and by what their kind goes for, how they look at a price, how much they eat (game/guests/tastes))
      const kind = kindOf(id).kind, cap = dishCap(false, seated)
      // (item 1965: and sat at the bar, their fish first)
      const main = (parts: readonly { id: string }[]) => (seated ? mainPull(orders, parts) : 1)
      // (item 2024: the dearest dishes had by those with an occasion for them and the money, one or two of a night, and nobody else (game/guests/purse))
      const treats = treatsOf(SHOP.day), treatFor = () => treatPull({ id, day: SHOP.day, stars: CROWD.stars, seated, treated: treats.has(id), had: treats.size })
      // (item 2032: the day's special off the wall: theirs, sat at the bar, or not at all)
      const theirs = (e: { key: string; parts: readonly { id: string }[]; price: number }) => isSpecialEntry(e) ? (seated ? specialPull(id, kind, SHOP.day, orders.includes(e.parts[0].id), e.price, !!occasionOf(id, SHOP.day, CROWD.stars)) : 0) : treatIn(e.parts) ? treatFor() : entryPull(e) * likes(kind, e.parts, e.price) * main(e.parts), food = (x: string) => foodPull(x) * likes(kind, [{ id: x }]) * main([{ id: x }])
      // (item 1945: what they'd have had anyway, and on top of it the one more they're drawn to)
      // (item 2027: and with Ebisu's blessing on the shop another, for those sat in who'll eat it up)
      const own = seated ? appetite(id, want, cap) : Math.min(want, cap), usual = own + blessDish(blessed, Math.random(), seated, eatsUp(kind, own + (charmer ? 2 : 1)))
      // (item 2027: and with Ebisu's blessing on the shop, the dearer the more they'd have it; one marked up past what it's worth, no more tempting for that)
      const drawn = (e: NonNullable<typeof entries>[number]) => theirs(e) * blessPull(blessed, Math.min(e.price, fairPrice(e)), seated)
      let lastPrice = 0
      if (pool) pickOrders(pool, dishesWith(usual, charmer), (e) => {
        // a dish (or a set) off the menu, made the way it's listed
        // (in development, a probe's takeaway: each dish it names once and none else, whatever the draw)
        if (devNext && e.parts.some((pt) => !devNext.includes(pt.id) || orders.includes(pt.id))) return false
        // (the miso soup too, ladled from the pot (the owner's, 2026-11-11): it was left off, not grilled, and every set with it never ordered)
        if (!e.parts.every((pt) => pt.id in roast.times || pt.id === 'MisoSoup' || KITCHEN_IDS.has(pt.id))) return false
        // (item 1595: the miso soup on the menu on its own only after a dish, as the rice and the soup alongside are)
        if (e.parts.every((pt) => pt.id === 'MisoSoup') && !hasDish(orders)) return false
        // (a dish off the stove, the fryer or the board: one a customer (game/station's sideAllowed, item 461's evening: with one or two each,
        // those who'd ordered them sat hours); to take away (item 1780) in a pulp clamshell of its own, the egg-drop soup not at all (a
        // takeaway with one was never ready before, 'cooking' 228 shop minutes: its box was packed only with what's grilled))
        if (!sideAllowed(orders, e.parts.map((pt) => pt.id), seated)) return false
        const treat = treatIn(e.parts)
        // (and what fills the great platter by itself has nothing else on it, and no box to go out in (game/plateSize))
        const ids = e.parts.map((pt) => pt.id)
        if ((treat && !devNext && !treatFor()) || !(seated ? platterHolds(orders, ids) : takenAway(ids))) return false
        // (item 1973: to take away, only what there's a box and a bag for)
        if (by && !boxed(e.parts.map((pt) => pt.id))) return false
        // (to take away, only what can be grilled and packed in time, with all they've asked for so far (game/guests/lastOrders' takesOrder; item
        // 329: in the last half hour; item 1837: whenever it's asked for and however, by what's waiting for the fire and how fast it's got
        // through tonight: taken at 02:15, one was packed at 04:19)), each part's time on the fire as it burns now; the soup's ladled)
        if (by && !takesOrder([...mins, ...cookMin(e.parts)], toClosing(), fire || onTheFire(e.parts) ? ahead : 0, each)) { late++; return false }
        // (a probe's never passed over for its price)
        // (item 2032: nor is the day's special, by who's had their mind set on it)
        const own = specialNames(e.key)
        if (!devNext && !own && Math.random() > takesAt(e.price, worthTo(id, fairPrice(e, riceNow())))) { dear++; return tooDear(orders.length, Math.random()) }
        wants.current.push(...e.parts)
        // (its parts: one kept warm in the bowl, where there is; else made from portions already used and cleared, where there are any)
        const again: Piece[] = [], warm: Piece[] = []
        for (const pt of e.parts) {
          const w = warmFor(pt.id, new Set(warm))
          if (w) { warm.push(w); continue }
          const q = recyclable(pt.id, new Set(again))
          if (q) again.push(q)
        }
        const reuse: Record<string, number> = {}
        for (const q of [...again, ...warm]) reuse[q.id] = (reuse[q.id] ?? 0) + 1
        // (those kept warm are cooked and paid for already: none taken from stock or costed again (item 203); the ones made again from a
        // piece cleared away are new portions, as ever)
        const kept: Record<string, number> = {}
        for (const q of warm) kept[q.id] = (kept[q.id] ?? 0) + 1
        if (onOrderEntry?.(e.key, id, reuse, pays, kept)) {
          if (treat) treats.set(id, occasionOf(id, SHOP.day, CROWD.stars) ?? 'celebrate')
          // (its prep: rice washed and cooked, the soup, what's rinsed)
          meterWater('cooking', e.parts.length)
          for (const q of again) revive(q)
          // (the bowl's held for them: carried over to them from there (the stray's way, next))
          for (const q of warm) { q.guest = id; q.keepWarm = false }
          orders.push(...e.parts.map((pt) => pt.id))
          said.push(own ? own[lang] : lang === 'ja' ? e.ja ?? e.name : lang === 'en' ? e.parts.map((pt) => partName({ name: pt.name, en: nameOf(pt.id) }, nameOf(pt.id), pt.id, pt.dabs as Dab[], 'en')).join(' & ') : e.name)
          const name = own ?? { zh: e.name, ja: e.ja ?? e.name, en: e.parts.map((pt) => { const en = named(pt.id).en; return partName({ name: pt.name, en }, en, pt.id, pt.dabs as Dab[], 'en') }).join(' & ') }
          lines.push({ ...name, ids: e.parts.map((pt) => pt.id) })
          lastPrice = e.price
          if (by) {
            called.push(name)
            mins.push(...cookMin(e.parts))
            fire ||= onTheFire(e.parts)
          }
          return true
        }
        wants.current.splice(wants.current.length - e.parts.length, e.parts.length)
        return false
      // (item 1781: one sat in who read the menu board at the door on their way in, likelier to have what caught their eye there first)
      }, Math.random, seated ? boardPicks<NonNullable<typeof entries>[number]>(id, orders, drawn, (e, d) => e.name === d.name) : drawn)
      else pickOrders(itemIds.filter((x) => x in roast.times || x === 'MisoSoup' || (KITCHEN_IDS.has(x) && (seated || boxFor(x) === 'pulp'))), want, (pick) => {
        if (!sideAllowed(orders, [pick], seated) || (by && !boxed([pick]))) return false
        if (pick === 'MisoSoup' && !hasDish(orders)) return false
        const warm = warmFor(pick, new Set())
        const again = !warm ? recyclable(pick, new Set()) : undefined
        if (!onOrder?.(pick, id, !!(again || warm))) return false
        if (again) revive(again)
        if (warm) { warm.guest = id; warm.keepWarm = false }
        orders.push(pick)
        said.push(nameOf(pick))
        lines.push({ ...named(pick), ids: [pick] })
        if (by) { called.push(named(pick)); mins.push(...cookMin([{ id: pick }])); fire ||= onTheFire([{ id: pick }]) }
        return true
      }, Math.random, seated ? boardPicks(id, orders, food, (x, d) => x === d.id) : food)
      // (item 1945: the last of them, past what they'd have had, is for the sake of whoever's looking after them: not said with the rest)
      const more = charmer && pool && said.length > usual ? said.pop() : undefined
      if (more && charmer) {
        const words = charmOrders(sexOf(id) === 'f' ? 'her' : 'him', lang, TEETOTAL.has(kind))
        SAY_SEATED.more.set(id, { text: words[Math.floor(Math.random() * words.length)].replace('{d}', more), by: charmer, at: Infinity })
        charmSold(SHOP.day, charmer, lastPrice)
      }
      // (a bowl of miso soup alongside, as many have (the owner's, 2026-11-11: the soup ordered): charged and taken from the stock as any
      // order is, ladled from the pot; sat at the bar, most of those having fish (item 205: one in three, whatever they had, and it was
      // never seen ladled or carried, so the owner never saw it ordered))
      const fishy = seated && bar
      // (item 1595: and only with a dish to have it with, as the rice)
      if (hasDish(orders) && !orders.includes('MisoSoup') && Math.random() < (fishy ? sideChance('soup', orders) : SOUP_SIDE) && (!by || boxed(['MisoSoup']))) {
        if (onOrder?.('MisoSoup', id, false)) {
          orders.push('MisoSoup')
          said.push(nameOf('MisoSoup'))
          lines.push({ ...named('MisoSoup'), ids: ['MisoSoup'] })
          if (by) called.push({ ...named('MisoSoup'), side: true })
        } else if (SUPPLIES.has('MisoSoup') === 0) missedSide('soup')
      }
      // (and a bowl of rice, sat at the bar (item 205: there was none to be had): scooped from the cooker and carried out as the soup is)
      // (item 1595, the owner's 「我發現有人單點白飯」: never with no dish to have it with: one in a hundred had one with only a hand roll, an
      // egg-drop soup or an omurice)
      if (fishy && hasDish(orders) && Math.random() < sideChance('rice', orders)) {
        if (SIDE_SALE.sell(RICE_SIDE.id, id)) {
          orders.push(RICE_SIDE.id)
          said.push(riceName(lang))
          lines.push({ zh: riceName('zh'), ja: riceName('ja'), en: riceName('en'), ids: [RICE_SIDE.id] })
        } else if (SUPPLIES.has(RICE_SIDE.stock) >= 0 && SUPPLIES.has(RICE_SIDE.stock) < riceIn(RICE_SIDE.id)) missedSide('rice')
      }
      // (and some a tokkuri of sake, sat at the bar (item 89, the owner's: "it's on the menu, the customers order it"; they never did): charged
      // and taken from the stock as any order is, poured from the stand)
      // (never to one under age (item 203: a pupil was poured one like anyone), nor to a taxi driver on his break (item 377))
      // (more of them for each make the owner's tasted at the stand: the floor staff speak for it (item 363, game/sakeTasting))
      if (seated && orders.length && drinksAlcohol(id) && Math.random() < sakeChance(SAKE_SIDE, SAKE_TASTED.list) * blessBuffs(blessed).sake && onOrder?.('Sake', id, false)) {
        orders.push('Sake')
        said.push(nameOf('Sake'))
        lines.push({ ...named('Sake'), ids: ['Sake'] })
        // (theirs till it's poured: out of the stock, still in the bottle (item 199))
        SAKE.unpoured.add(id)
      }
      return { orders, said, called, lines, told: readyIn(mins, fire ? ahead : 0, each), dear: !orders.length && dear > 0, late: !orders.length && late > 0 }
    }
    // the bench in the genkan (bar.ts's BENCH, the owner's): the first sat waiting called to a stool that's come free (ordering then, as anyone
    // coming in does); one who's waited too long there, or with the shop closing or past its last call, off out of the door again
    if (BENCH.ids.length) {
      const used = new Set(guests.current.filter((g) => g.state === 'waiting' || g.state === 'eating' || !g.cleared).map((g) => g.seat))
      // (item 1469: not one whose customer's up and off on their way out: it's the next one's as soon as it's cleared (guestbar/stoolsHeld))
      for (const n of SEATS_TAKEN) if (STOOLS_HELD.has(n)) used.add(n)
      // (nor one not yet cleared and laid again since its last customer (item 600))
      for (const n of SEATS_UNCLEARED) used.add(n)
      const seat = Array.from({ length: BAR_SEATS }, (_, n) => n).find((n) => !used.has(n))
      for (const id of [...BENCH.ids]) {
        // (item 1807: a cup of water the owner's brought them drunk: their wait counted from that much later)
        const cup = WATER_SERVE.credit.get(id)
        if (cup !== undefined) { WATER_SERVE.credit.delete(id); BENCH.since.set(id, servedSince(BENCH.since.get(id) ?? now, now, BENCH_WAIT, cup)) }
        // (or past their hour while they waited (data/guests' pastHour, item 377): a child, a high schooler, the old folk gone home, not sat down)
        const waited = now - (BENCH.since.get(id) ?? now), waitedOut = feltWait(waited, tvEased(id) + blessEasedOf(now - waited, now)) > BENCH_WAIT, home = pastHour(id, getClock().minute)
        if (SHOP.closing || LAST_CALL.on || !onOrder || waitedOut || home) {
          BENCH.ids = BENCH.ids.filter((x) => x !== id)
          BENCH.since.delete(id)
          BENCH.gone.add(id)
          onSay?.('guest', sayNow(OFF_BENCH[lang]), id)
          // (item 839, the Tester window's, measured in the reviews kept (jgs-reputation-1): only one who waited out the bench's whole time
          // puts down a visit, a wait they'll grumble of, as long as they did wait; one gone home at their hour (a child at 19:30, the old
          // folk and the housewives at 21:30, the high schoolers at 22:00) was put down as having waited the whole 90 and gone, a star for
          // the wait, a review a third of the time, after 24 to 70 of them; one sent off by the shop's hours, none)
          if (waitedOut) onVisit?.({ id, taste: null, waited: Math.round(waited), walkedOut: true, gripes: ['wait'] })
        }
      }
      // (item 1550: the first in line asleep there woken first (guestbar/benchLife), and called once they're up, a round or two on)
      // (item 2026: nor till they're in at the door)
      if (seat !== undefined && BENCH.ids.length && onOrder && !SHOP.closing && !LAST_CALL.on && !BENCH_COMING.has(BENCH.ids[0]) && !wakeFirst(BENCH.ids[0], performance.now())) {
        const id = BENCH.ids.shift()!
        BENCH.since.delete(id)
        const want = Math.max(1, wantOf(flow.current, Math.random(), Math.random())) + (LATE.on && Math.random() < LATE_MORE ? 1 : 0)
        const { orders, said, lines, dear } = placeOrders(id, want, null, bar ? hasMore(id, PULL, Math.random()) : null)
        if (orders.length) {
          BENCH.up.add(id)
          guests.current.push({ id, orders, ate: [], eaten: [], since: now, state: 'waiting', seat })
          // (said back by the owner (crewTalk, item 324); item 1526: once they've sat and said it (SAY_SEATED), not as it's placed, as they walk in)
          // (item 1539: its ticket made ready for the kitchen's printer, sent as their order's said back to them (SAY_SEATED.say))
          ticketDraft(id, 'seat', seatLabel(seat), lines, getClock().minute)
          if (bar) { SAY_SEATED.lines.set(id, orderLine(lang, said, id)); SAY_SEATED.echo.set(id, said) }
          else { onSay?.('guest', orderLine(lang, said, id), id); crewEcho(lang, said); ticketSend(id) }
        } else {
          BENCH.gone.add(id)
          onSay?.('guest', dear ? L().dear(id) : L().nothing(id), id)
          onVisit?.({ id, taste: null, waited: 0, walkedOut: true, gripes: [dear ? 'dear' : 'nothing'] })
        }
        report()
      }
    }
    // (item 1084, the owner's 「客人如要爆滿需要各種增益Buff條件達成才會有可能」: how many may be in at once, from what's going for the shop just
    // now (game/guests/crowdCap): six tenths of the stools with nothing, more for each buff, the bar full only with five or six of them; those
    // in already (sat, waiting on the bench) never sent away, takeaways (below) not counted. What it comes to handed to the HUD's chip)
    // (those sat counted now, not from `seated`: that was made before the bench was looked at, and one called up from it this moment was
    // neither on it nor counted as sat, one more let in at the door than the cap has room for; item 1775, told by tellCrowd, above)
    tellCrowd()
    const crowdIn = CROWD_TOLD.n, crowdMost = CROWD_TOLD.cap
    // (no one more sat down from the last orders on (game/hours' lastCall): takeaways only then, below)
    // (every stool taken, still one comes in if there's room on the bench to wait)
    const crowdArrive = onOrder && !SHOP.closing && !LAST_CALL.on && comesIn(mood) && (seated.length < MAX_SEATED || (bar && BENCH.ids.length < BENCH_SEATS)) && guestClock.current > (openers.current.left > 0 && now - openedAt.current < OPENS_WITH.within ? OPENS_WITH.gap : (7 + Math.random() * 6) * gapAfter(openers.current) * crowd * fl.gap(dayK) * hourGap(getClock().minute) * showerGap(weatherOf(businessDay(getClock().day, getClock().minute)), getClock().minute) / (RATING_FLOW.more * charmMore(PULL)))
    // (one at the door: in if the crowd's cap lets them, a roll of their own for the place it may reach (crowdCap's mayComeIn); else they
    // look in and go on, the next one's gap counted from now)
    if (crowdArrive && !mayComeIn(crowdIn, crowdMost, Math.random())) guestClock.current = 0
    else if (crowdArrive) {
      guestClock.current = 0
      // (someone still getting up counts as there: the stool's not free till they're off it and their plate's cleared)
      const used = new Set(guests.current.filter((g) => g.state === 'waiting' || g.state === 'eating' || !g.cleared).map((g) => g.seat))
      // (nor one the room still has somebody at: getting up, or away at the toilet (item 1469: not once they're up and off on their way out,
      // guestbar/stoolsHeld); nor one not yet cleared and laid again since its last customer (item 600: the next sat down to their used chopsticks))
      for (const n of SEATS_TAKEN) if (STOOLS_HELD.has(n)) used.add(n)
      for (const n of SEATS_UNCLEARED) used.add(n)
      const free = (n: number) => n < BAR_SEATS && !used.has(n)
      // now and then a couple comes in together, if two stools side by side on one counter are free: a young man and
      // a young woman (the next ids that are), sat next to each other
      // (each part of the night its own crowd: the next number that would come in then (data/guests' comesAt, item 377: no child after eight,
      // no high schooler after ten, the taxis and the fish market's hands at dawn))
      const minute = getClock().minute
      const crowdOk = (i: number) => comesAt(i, minute)
      // (item 1685, the owner's 「通常小學生不會自己來，都是長輩帶(爺孫or爸媽帶)」: the next who'd come being a pupil, they come brought, a
      // grown-up of theirs and them, if two stools side by side are free; one on their own never a pupil (data/guests' comesAlone))
      let next = guestSeq.current + 1
      while (!crowdOk(next) && next < guestSeq.current + 400) next++
      const brought = isChild(next)
      // (item 1946, the owner's 「高中生但有不同學校」: a pupil mostly with another of their school, game/guests/dress)
      const withMate = isPupil(next) && Math.random() < MATES_SHARE
      const pairAt = brought || withMate || Math.random() < Math.min(0.9, fl.pairs * flowerBuffs(SHRINE_FLOWERS).pairs)
        ? Array.from({ length: BAR_SEATS - 1 }, (_, n) => n).find((n) => free(n) && free(n + 1) && GRILL_SEATS[n].counter === GRILL_SEATS[n + 1].counter)
        : undefined
      let first = next
      // (item 1945: nor, with someone winning on the floor or at the till, some of those the less drawn to them: a man's, more of the women who come; a woman's, of the men)
      while ((!comesAlone(first, minute) || passesBy(first, PULL)) && first < guestSeq.current + 400) first++
      let ids = [first]
      // (a pair: in the early evening and at dinner as often as not a grown-up and their child (data/guests' familyShare), else a couple;
      // the pupil who was next always with theirs)
      const withChild = pairAt !== undefined && !withMate && (brought || Math.random() < familyShare(minute))
      const mate = pairAt !== undefined && withMate ? mateOf(first, crowdOk) : null
      if (mate !== null) ids = [first, mate]
      else if (pairAt !== undefined && !withMate) {
        const pairOk = (i: number) => (withChild ? WITH_CHILD.has(kindOf(i).kind) && isChild(i + 1)
          : COUPLE_HIM.has(kindOf(i).kind) && COUPLE_HER.has(kindOf(i + 1).kind)) && crowdOk(i) && crowdOk(i + 1)
        let i = guestSeq.current + 1
        while (!pairOk(i) && i < guestSeq.current + 600) i++
        if (i < guestSeq.current + 600) ids = [i, i + 1]
      }
      cameIn(openers.current, ids.length)
      const couple = ids.length === 2
      const family = couple && isChild(ids[1])
      for (const [k, id] of ids.entries()) {
        // (a stool for them, before they order: with every one taken, or someone still at it, or others already waiting on the bench, one on
        // their own sits down on the bench to wait their turn if there's room on it (a couple doesn't); else they don't come in)
        const seatFor = couple ? pairAt! + k : BENCH.ids.length ? undefined : Array.from({ length: BAR_SEATS }, (_, n) => n).find((n) => !used.has(n))
        if (!couple && seatFor === undefined && bar && BENCH.ids.length < BENCH_SEATS) {
          guestSeq.current = Math.max(guestSeq.current, id)
          BENCH.ids.push(id)
          BENCH.since.set(id, now)
          onSay?.('guest', sayNow(ON_BENCH[lang]), id)
          // (item 1781: maybe reading the menu board at the door as they come in past it: what catches their eye there they're likelier to
          // have first, called off the bench)
          boardLook(id)
          continue
        }
        if (seatFor === undefined || used.has(seatFor)) continue
        // (item 1781: and those coming in to a stool)
        boardLook(id)
        // (the deep night's crowd orders more (the owner's: a different class of customer then))
        const want = Math.max(1, wantOf(flow.current, Math.random(), Math.random())) + (LATE.on && Math.random() < LATE_MORE ? 1 : 0)
        // (item 1945: and one on their own, drawn by whoever's looking after them, maybe a dish more)
        const { orders, said, lines, dear } = placeOrders(id, want, null, bar && !couple ? hasMore(id, PULL, Math.random()) : null)
        guestSeq.current = Math.max(guestSeq.current, id)
        if (orders.length) {
          const seat = seatFor
          used.add(seat)
          guests.current.push({ id, orders, ate: [], eaten: [], since: now, state: 'waiting', seat, partner: couple ? ids[1 - k] : undefined, family: family || undefined, mates: mate !== null || undefined })
          // (said back by the owner (crewTalk, item 324); item 1526: once they've sat and said it (SAY_SEATED), not as it's placed, as they walk in)
          // (item 1539: its ticket made ready for the kitchen's printer, sent as their order's said back to them (SAY_SEATED.say))
          ticketDraft(id, 'seat', seatLabel(seat), lines, getClock().minute)
          if (bar) { SAY_SEATED.lines.set(id, orderLine(lang, said, id)); SAY_SEATED.echo.set(id, said) }
          else { onSay?.('guest', orderLine(lang, said, id), id); crewEcho(lang, said); ticketSend(id) }
        } else {
          onSay?.('guest', dear ? L().dear(id) : L().nothing(id), id)
          // (came in and found nothing they could have: a visit of its own, and not a happy one)
          onVisit?.({ id, taste: null, waited: 0, walkedOut: true, gripes: [dear ? 'dear' : 'nothing'] })
        }
      }
      // (a couple only if both of them stayed: one who found nothing to order went, and the other sits alone)
      if (couple) {
        const both = ids.every((x) => guests.current.some((g) => g.id === x))
        if (!both) for (const g of guests.current) if (ids.includes(g.id)) g.partner = undefined
      }
      // (only those still here and the last few gone are kept: the list doesn't grow all day)
      // (item 1134: and a takeaway's kept while their order is (till they're out of the door with it, or gone without): let go as a busy
      // evening's dozen came after them, their order went with them, the rider still at the till or walking out: a third came in behind the
      // two (game/takeout's TAKEOUT_MAX counts the orders) and stood in the second's place, and one still waiting went without their bag)
      guests.current = guests.current.filter((g, i, all) => g.state === 'waiting' || g.state === 'eating' || !g.cleared ||
        i >= all.length - 12 || (g.takeout && TAKEOUT.orders.some((o) => o.id === g.id && !o.gone)))
      report()
    }
    // takeaways and deliveries (game/takeout, the owner's): now and then one at the till, more often in the last half hour; not on a phone (no
    // room to walk them in), nor while closing up
    takeoutClock.current += 0.8
    /** one taken on: waited for, its box to be packed */
    const toTake = (id: number, orders: string[], more: { rider: boolean; by: OrderBy; told?: number; due: number }, cedar = false) => {
      guests.current.push({ id, orders, ate: [], eaten: [], since: now, state: 'waiting', seat: -1, takeout: true })
      // (its soup in a cup of its own, not in the box: only what's grilled is packed there; item 1780: its dish from the stove, the fryer or
      // the board in a pulp clamshell of its own, made by the third cook and packed at the serving counter (GuestBar3D); item 1783: what's
      // grilled of a set (its rice ball and its fish or meat) in the compartment bento, not the cedar box)
      // (item 1973: its boxes, its bag, its chopsticks and napkins out of stock as its packing begins; no compartment bento left, it goes in the cedar box)
      const pk = packOf(orders), oldBox = cedar || (pk.set && SUPPLIES.has(BENTO_BOX) === 0)
      for (const [k, n] of Object.entries(takeawayUses(orders, { grilled: pk.grilled, set: pk.set && !oldBox, pulp: pk.pulp }))) SUPPLIES.use(k, n)
      TAKEOUT.orders.push({ id, ...more, r: Math.random(), items: pk.grilled, ...(pk.set && !oldBox ? { set: true } : {}), plan: oldBox ? cedarPlan(orders) : pk.plan, ...(pk.pulp ? { pulp: pk.pulp } : {}), packed: 0, ready: false, taken: false, handed: false, gone: false })
    }
    // (item 2008, the owner's 「營業結束前1H會禁止內用，如果還有客人進來，櫃台會提醒」: one come in for a stool in the last hour, told at the till it's over for tonight (GuestBar3D's toldNo), who'll
    // have theirs to take with them instead: ordered now, theirs a takeaway like any other from here on; nothing to be done in time after all, off they go)
    const late1 = TAKEOUT_NIGHT.ask
    if (late1?.asked && !late1.gone && onOrder) {
      const { orders, said, lines, told } = placeOrders(late1.id, 1, 'walk')
      if (orders.length) {
        toTake(late1.id, orders, { rider: false, by: 'walk', due: minutesNow() + told })
        ticketDraft(late1.id, 'walk', 0, lines, getClock().minute, performance.now() + WALK_SEND_MS)
        onSay?.('chef', L().takeoutOrder(said))
        TAKEOUT_NIGHT.ask = null
      } else late1.gone = true
    }
    if (onOrder && bar && LAST_CALL.on && !SHOP.closing && !TAKEOUT_NIGHT.ask && TAKEOUT_NIGHT.seats < SEATS_TOLD && comesIn(mood)
      && TAKEOUT.orders.filter((o) => !o.gone).length + (PHONE.ring || PHONE.take ? 1 : 0) < TAKEOUT_MAX && guestClock.current > SEATS_GAP * crowd * (0.6 + Math.random() * 0.8)) {
      guestClock.current = 0
      const minute = getClock().minute, ahead = queued(), each = eachNow()
      let id = guestSeq.current + 1
      while (!comesAlone(id, minute) && id < guestSeq.current + 400) id++
      guestSeq.current = id
      TAKEOUT_NIGHT.seats++
      TAKEOUT_NIGHT.ask = { id, rider: false, by: 'walk', items: 0, packed: 0, ready: false, taken: false, handed: false, gone: false, over: true, seat: true,
        wants: Math.random() < SEATS_TAKE && (!entries || entries.some((e) => takesOrder(cookMin(e.parts), toClosing(), onTheFire(e.parts) ? ahead : 0, each))) }
    }
    // (item 1403, the owner's 「新增手機，用來接外送訂單+外帶」「收銀員還有任務就是接電話外帶及外送平台的訂單。」: one taken on the phone (till/phoneState) put through here,
    // the kitchen at it at once; whoever fetches it comes about when they were told, or once it's packed (game/guests/phoneOrders))
    if (PHONE.take && onOrder) {
      const { id, by, want } = PHONE.take, rider = by === 'app'
      PHONE.take = null
      // (a rider's order is the platform's: it keeps its cut (bar's RIDERS, item 210))
      if (rider) RIDERS.add(id)
      const { orders, said, called, lines, told: mins, late } = placeOrders(id, want, by), told = orders.length ? minutesNow() + mins : 0
      PHONE.got = { id, by, dishes: called, told, at: performance.now(), late }
      if (orders.length) {
        toTake(id, orders, { rider, by, told, due: told })
        // (item 1539: into the kitchen as it's said back on the phone (game/guests/phoneOrders' CALL: heard, then read back), an app's as it's
        // accepted)
        ticketIn(id, by, 0, lines, getClock().minute, by === 'call' ? SENT_S * 1000 : 400)
        const bill = GUEST_BILLS.of(id)
        phoneMark(id, { state: 'cooking', dishes: called, total: bill ? tabTotal(bill) : 0, told })
        onSay?.('chef', L().phoneOrder(said, rider ? platformOf(id).name : '', hhmm(told)))
      } else {
        RIDERS.delete(id)
        // (item 1837: nothing left, or, by the time it's taken, nothing that can be made in time)
        phoneMark(id, { state: late ? 'late' : 'soldOut' })
        onSay?.('chef', (late ? L().phoneTooLate : L().phoneNone)(rider ? platformOf(id).name : ''))
      }
    }
    // (item 1837: one come in too late for one, told so at the till, counted till they're out again: no more than two stood in the genkan)
    if (onOrder && bar && !SHOP.closing && comesIn(mood) && TAKEOUT.orders.filter((o) => !o.gone).length + (PHONE.ring || PHONE.take ? 1 : 0) + (TAKEOUT_NIGHT.ask ? 1 : 0) < TAKEOUT_MAX &&
      // (item 1707: more of them while a thunderstorm's on, those kept in by it ringing or on the apps)
      (takeoutClock.current > takeoutGap(onlyAway(getClock().minute), crowd) * stormTakeaway(weatherOf(businessDay(getClock().day, getClock().minute)), getClock().minute) * (0.6 + Math.random() * 0.8)
        || (import.meta.env.DEV && TAKEOUT_NEXT_DEV.dishes.length > 0 && takeoutClock.current > 3))) {
      takeoutClock.current = 0
      // (through an app, rung in or walked in for; nothing on the menu to be made in time any more, they walk in)
      // (nor with the phone's orders paused on its list (ui/panels/PhoneOrders))
      // (item 1686: on a typhoon's day none through the apps, their riders kept off the road: rung in instead)
      const ahead = queued(), each = eachNow(), dev = import.meta.env.DEV && TAKEOUT_NEXT_DEV.dishes.length > 0
      const by = !dev && !phonePaused() && (!entries || entries.some((e) => takesOrder(cookMin(e.parts), toClosing(), onTheFire(e.parts) ? ahead : 0, each))) ? typhoonPhone(weatherOf(businessDay(getClock().day, getClock().minute)).sky, orderBy(Math.random())) : 'walk', rider = by === 'app'
      // (a rider the next number that'd take the work (data/guests' canRide): a yukata lady came for a delivery, helmet and box on her back)
      let id = guestSeq.current + 1
      // (one who comes for it themselves, one who'd be about then (item 377: no child at the till at three in the morning))
      const minute = getClock().minute
      // (item 1685: nor a pupil come for a takeaway, or ringing one in, on their own (comesAlone))
      while ((rider ? !canRide(id) : !comesAlone(id, minute)) && id < guestSeq.current + 400) id++
      guestSeq.current = id
      const want = dev ? TAKEOUT_NEXT_DEV.dishes.length : takeoutSize(rider, Math.random())
      if (by !== 'walk') {
        PHONE.ring = { id, by, want, t: 0 }
        phoneRung(id, by, minutesNow())
      } else {
        const { orders, said, lines, told, late } = placeOrders(id, want, by)
        // (item 1837: come too late for anything to be done in time: in all the same, told so at the till and off again (GuestBar3D), the first
        // ones of the night, with nobody waiting there; after them word's got round)
        if (late && !TAKEOUT.orders.length && !TAKEOUT_NIGHT.ask && TAKEOUT_NIGHT.turned < TURNED_MOST) {
          TAKEOUT_NIGHT.turned++
          TAKEOUT_NIGHT.ask = { id, rider: false, by, items: 0, packed: 0, ready: false, taken: false, handed: false, gone: false, over: true }
        }
        if (orders.length) {
          const oldBox = dev && TAKEOUT_NEXT_DEV.cedar
          if (dev) Object.assign(TAKEOUT_NEXT_DEV, { dishes: [], sets: false, cedar: false })
          toTake(id, orders, { rider, by, due: minutesNow() + told }, oldBox)
          // (item 1539: its ticket made ready, sent to the kitchen's printer as the one at the till answers them (GuestBar3D); they held
          // at the door, a while on all the same)
          ticketDraft(id, 'walk', 0, lines, getClock().minute, performance.now() + WALK_SEND_MS)
          onSay?.('chef', L().takeoutOrder(said))
        }
      }
    }
    // (each one's food packed as it's done (its pieces in the box: Roasting's collect, serveTo); taken out by a server, those pieces done
    // with; gone out of the door, the order let go)
    for (const o of TAKEOUT.orders) {
      const g = guests.current.find((x) => x.id === o.id)
      if (!g) {
        o.gone = true; RIDERS.delete(o.id)
        if (TICKET_MARK.get(o) !== -1) { TICKET_MARK.set(o, -1); ticketDown(o.id) }
        // (item 1780: its clamshell's dish not to be begun now; one being made is put by when it's done (GuestBar3D))
        if (o.pulp && KITCHEN.want.some((x) => x.guest === o.id)) KITCHEN.want = KITCHEN.want.filter((x) => x.guest !== o.id)
        continue
      }
      const mine = pieces.current.filter((p) => p.guest === o.id && p.container === 'takeout' && !p.eaten)
      o.packed = mine.filter((p) => p.flight >= 1 && !p.carried).length
      // (item 1780: its dish from the stove, the fryer or the board asked of the third cook once (bar.ts's KITCHEN, `takeout`: GuestBar3D
      // makes it and packs it into its clamshell at the serving counter, then marks it in); only in a shop with its kitchen drawn, else had
      // as made once its time's gone by, as a seated customer's is with no room drawn)
      if (o.pulp && !o.pulpIn) {
        if (space !== 'open' || !bar) { if (now - g.since > cookSeconds(o.pulp) + 6) o.pulpIn = true }
        else if (!o.pulpAsked) { o.pulpAsked = true; KITCHEN.want.push({ guest: o.id, id: o.pulp, at: performance.now(), takeout: true }) }
      }
      // (item 1539: its ticket's lines crossed off as they're packed (the soup's as it's ladled); taken down once it's out to them, or gone)
      const mark = o.taken || o.handed || o.gone ? -1 : o.packed * 64 + g.ate.length + (o.pulpIn ? 4096 : 0)
      if (TICKET_MARK.get(o) !== mark) {
        TICKET_MARK.set(o, mark)
        if (mark < 0) ticketDown(o.id)
        else ticketCross(o.id, [...mine.filter((p) => p.flight >= 1 && !p.carried).map((p) => p.id), ...g.ate, ...(o.pulpIn && o.pulp ? [o.pulp] : [])])
      }
      // (item 1780: and its clamshell shut over its dish, if it has one: a clamshell-only order isn't ready from the start)
      o.ready = allPacked(o)
      // (item 1004: when it was all packed, by the game's clock: how long it's waited for someone to take it out)
      if (o.ready && o.readyMin === undefined) o.readyMin = minutesNow()
      // (item 1403: nobody there for it yet: their wait's from when they come)
      if (!hasCome(o, minutesNow())) g.since = now
      if (o.taken && g.state === 'waiting') {
        for (const p of mine) { p.eaten = true; p.slot = null }
        g.state = 'done'
        g.cleared = true
      }
    }
    for (const o of TAKEOUT.orders) if (o.gone) RIDERS.delete(o.id)
    // (item 1837: how many are taken and not in their customer's hands yet: the staff don't go home on them (App's autoPilot))
    SHOP.owed = 0
    for (const o of TAKEOUT.orders) if (!o.gone && !o.handed) SHOP.owed++
    // (item 1403: and how each on the phone's list stands)
    for (const x of phoneList()) if (x.state === 'cooking' || x.state === 'ready') phoneMark(x.id, { state: stateAs(x.state, TAKEOUT.orders.find((o) => o.id === x.id)) })
    TAKEOUT.orders = TAKEOUT.orders.filter((o) => !o.gone)
    // (a box under another taken away: those over it come down onto the table, their food with them)
    TAKEOUT.orders.filter((o) => !o.taken && o.tier !== undefined).sort((a, b) => a.tier! - b.tier!).forEach((o, k) => {
      if (o.tier === k) return
      const d = (o.tier! - k) * BOX_TIER
      o.tier = k
      for (const p of pieces.current) if (p.guest === o.id && p.container === 'takeout' && !p.eaten) { p.local.y -= d; p.toP.y -= d; p.fromP.y -= d }
    })
    // (item 1780: and the clamshells stacked beside them, the same: one under another taken away, those over it down onto the next, in the
    // order they stood (game/guests/takeoutPack's settleTiers; kitchen/PulpBoxes lets them fall))
    {
      const held = TAKEOUT.orders.filter((o) => !o.taken && o.ptier !== undefined)
      if (held.some((o, i) => o.ptier! >= held.length || held.findIndex((x) => x.ptier === o.ptier) !== i)) {
        const k = settleTiers(held.map((o) => o.ptier!))
        held.forEach((o, i) => { o.ptier = k[i] })
      }
    }
    // someone kept waiting too long goes: till something off the fire's come, a soup or a sake before it no reason to wait longer for the rest
    // (item 203: a bowl of soup started the between-dishes clock, half an hour, and a fish that takes three quarters of an hour at a middling
    // fire never reached them: up and off mid-meal, refunded, a bad word left)
    // (how near the end of their patience each one waiting for their first dish is, for their face and the steam off them (item 347))
    for (const id of [...FUMING.keys()]) if (!seated.some((g) => g.id === id)) FUMING.delete(id)
    // (and the staff feel it (item 381, game/crewMood): the shop's load from those waiting for their food, as last reckoned)
    CREW_LOAD.value = loadOf([...FUMING.values()])
    for (const id of [...CALM_ASK.used.keys()]) if (!seated.some((g) => g.id === id)) CALM_ASK.used.delete(id)
    for (const id of [...CALM_ASK.treats]) if (!seated.some((g) => g.id === id)) CALM_ASK.treats.delete(id)
    // (item 2023: the shop seeing to those kept waiting (item 348) is guestbar/calmRun's, from the press on: `giveBack`, above)
    for (const id of eased.current.keys()) if (!seated.some((g) => g.id === id)) eased.current.delete(id)
    // (item 1945: a dish more for the sake of whoever's looking after them: asked for once the rest's been said back, looking round at them; and thanked for it)
    for (const [id, m] of SAY_SEATED.more) {
      if (performance.now() < m.at || SAY_SEATED.away(id)) continue
      SAY_SEATED.more.delete(id)
      const g = seated.find((x) => x.id === id), spot = CREW_SPOTS.get(m.by)
      if (!g) continue
      onSay?.('guest', m.text, id)
      const heard = echoAfter(m.text, guestPace(id), guestBreath(id))
      if (spot) GAZE.set(id, { x: spot.x, z: spot.z, until: performance.now() + heard + 1200 })
      crewCharmed(lang, m.by, heard, SEAT_MARKS.get(g.seat)?.getWorldPosition(GRIPE_AT))
    }
    // (a customer sat at ease, now and then, of the room's things: a look at it and a word (item 348); once a visit at most, a third of them)
    for (const g of seated) {
      g.propAt ??= now + 18 + Math.random() * 50
      if (g.propAt < 0 || now < g.propAt) continue
      g.propAt = -1
      // (item 1946: one with something of their own to say of their day, mostly that (game/guests/ownTalk))
      const own = ownPool(g.id, lang, 'sat')
      if (own && Math.random() < OWN_SAT && (FUMING.get(g.id) ?? 0) <= 0.3) {
        const word = sayNow(own), altar = /神棚|little shrine/.test(word) ? room.getObjectByName('look-altar') : undefined
        if (altar) {
          altar.getWorldPosition(GAZE_AT)
          GAZE.set(g.id, { x: GAZE_AT.x, z: GAZE_AT.z, until: performance.now() + 4200 })
        }
        onSay?.('guest', word, g.id)
        continue
      }
      if (Math.random() > 0.35 || (FUMING.get(g.id) ?? 0) > 0.3) continue
      const things = (['altar', 'window', 'fridge', 'cat'] as const).map((k) => [k, room.getObjectByName(k === 'cat' ? 'lucky-cat' : `look-${k}`)] as const).filter(([, o]) => !!o)
      if (!things.length) continue
      const [k, o] = things[Math.floor(Math.random() * things.length)]
      o!.getWorldPosition(GAZE_AT)
      GAZE.set(g.id, { x: GAZE_AT.x, z: GAZE_AT.z, until: performance.now() + 4200 })
      const lines = PROP_TALK[k][lang]
      onSay?.('guest', lines[Math.floor(Math.random() * lines.length)], g.id)
    }
    const limit = patienceNow()
    for (const g of seated) {
      // (item 1800: the time their eyes were on the TV counts half)
      const felt = feltWait(now - g.since, tvEased(g.id) + blessEasedOf(g.since, now))
      FUMING.set(g.id, g.lastAte === undefined ? Math.min(1, felt / limit) : 0)
      // (item 1837: nor kept with nothing left of what they'd ordered, the last of it burnt)
      // (item 2023: nor off while they're being seen to: somebody bowing to them, a dish on the house on its way, no longer than CALM_HOLD; nor before they've finished it)
      if (g.lastAte === undefined && walksOut({ felt, limit, none: !g.orders.length, kind: calmKind(g.id), eating: treated.current.has(g.id) })) {
        g.state = 'angry'
        if (mood === 'dark') gripe(g.id, 'dark')
        const owed = [...g.orders]
        for (const a of g.ate) owed.splice(owed.indexOf(a), 1)
        onWalkOut?.(owed, g.id, 'first')
        onSay?.('guest', mood === 'dark' ? L().darkGone(g.id) : L().angry(g.id), g.id)
        report()
      }
    }
    // (and a takeaway or a delivery waited for as long as one sat in waits for their first, then given up: off without it, given back what
    // they paid, a word left (item 203: they stood in the genkan all night for a box that never came))
    // (item 1837: and one the shop can't get done in time after closing (game/guests/lastOrders' lateFate) given up by the shop: told sorry at the
    // till (GuestBar3D), given back what it came to, and let go; the staff went home on it, its money still in the books)
    for (const g of guests.current) {
      if (!g.takeout || g.state !== 'waiting') continue
      const o = TAKEOUT.orders.find((x) => x.id === g.id), sorry = !!o && (nothingLeft(g.orders) || lateFate(o, SHOP.late, minutesNow(), cookLeft(g, o)) === 'sorry')
      if (!sorry && now - g.since - blessEasedOf(g.since, now) <= PATIENCE * flowerBuffs(SHRINE_FLOWERS).patience * musicBuffs(MUSIC.on).patience * RATING_FLOW.patience) continue
      if (o?.taken) continue
      g.state = 'angry'
      g.cleared = true
      if (o) { o.gone = true; o.sorry = sorry }
      onWalkOut?.([...g.orders], g.id, 'takeout')
      if (!sorry) onSay?.('guest', L().angry(g.id), g.id)
      else { phoneMark(g.id, { state: 'late' }); onSay?.('chef', L().takeoutGivenUp(o!.by === 'app' ? platformOf(g.id).name : '')) }
      onVisit?.({ id: g.id, taste: null, waited: now - g.since, walkedOut: true, gripes: ['wait'] })
      report()
    }
    // (item 1560: the face over each one's head (game/guests/guestFace): how their visit's going, as they'd score it if they went now (what
    // they've eaten, their wait for it, what's put them out), and their wait for their first dish or, nothing before them, for the next;
    // told on as one changes)
    let faced = false
    for (const g of guests.current) {
      if (g.takeout || g.cleared) continue
      let sum = 0
      for (const x of g.eaten) sum += x
      FACE_IN.blessed = wasBlessed(g.since, now)
      FACE_IN.glad = blessed
      FACE_IN.walkedOut = g.state === 'angry'
      FACE_IN.taste = g.eaten.length ? sum / g.eaten.length : null
      FACE_IN.waited = (g.firstAte ?? now) - g.since
      FACE_IN.fuming = FUMING.get(g.id) ?? 0
      FACE_IN.nextWait = g.state === 'eating' && g.lastAte !== undefined && !FED.has(g.id) ? nextWaitShare(g.lastAte, now - tvEased(g.id) - blessEasedOf(g.lastAte, now)) : 0
      FACE_IN.gripes = GRIPES.get(g.id)
      FACE_IN.sick = SICK.has(g.id)
      FACE_IN.toilet = WC_GRUMBLE.has(g.id)
      FACE_IN.smoke = smokeSatIn(g.id)
      const own = faceOf(FACE_IN)
      // (item 2023: just seen to, that much easier a while, unless they look better still of themselves)
      const e = eased.current.get(g.id), f = e && performance.now() < e.until && own !== 'smile' && own !== 'love' ? e.face : own
      if (f !== (g.face ?? null)) { g.face = f; faced = true }
    }
    if (faced) report()
    // (item 1947: what's set at their place besides lasts them till they've had it (guestbar/eating), not twelve seconds by the clock)
    for (const g of guests.current) if (g.sideAt !== undefined) {
      const m = MEALS.get(g.id)
      g.sideUntil = sideTill(m && sidesLeft(m), g.sideAt, now, SIDE_EAT_S)
      if (g.sideUntil <= now) { g.sideAt = undefined; treated.current.delete(g.id) }
    }
    // (item 2037: what's begun on before them and not a bite of it gone in half an hour of the shop's, with them there: something's kept their hands from it for
    // good; taken as had, and on. They sat before it till the shop broke up at half past six, their place gone all night)
    for (const g of guests.current) {
      if (g.takeout || g.cleared) continue
      let sum = 0, any = false
      for (const p of pieces.current) if (p.guest === g.id && p.eat > 0 && !p.eaten && !p.stickOnly && !p.quit) { any = true; sum += p.eat }
      if (!any) { stalled.current.delete(g.id); continue }
      if (!stalls(stalled.current, g.id, sum, now, SAY_SEATED.away(g.id))) continue
      const m = MEALS.get(g.id)
      if (import.meta.env?.DEV) console.warn('[item 2037] a meal that stood still', g.id, JSON.stringify({ meal: m, hold: CHOP_HOLDS.get(g.id), dash: DASHING.has(g.id),
        lie: pieces.current.filter((p) => p.guest === g.id && p.eat > 0 && !p.eaten && !p.stickOnly && !p.quit).map((p) => [p.key, p.eat, layState(p), p.skewerAt !== undefined, p.pullAt !== undefined, p.mats.length]) }))
      dropMorsel(g.id)
      if (m) endPiece(m)
      for (const p of pieces.current) if (p.guest === g.id && p.eat > 0 && !p.eaten && !p.stickOnly && !p.quit) hadAtOnce.current.add(p)
    }
    // someone who's finished (or walked out): once the last piece is eaten they get up and their plate is taken away
    // (GuestBar3D: it's told when they're done, after that last piece, and clears the plate a moment later), and
    // the bare sticks on it go with it
    for (const g of guests.current) {
      if (g.state === 'waiting' || g.state === 'eating' || g.cleared) continue
      if (!ateAll({ biting: pieces.current.some((p) => p.guest === g.id && p.eat > 0 && !p.stickOnly && !p.eaten && !p.quit), sideUntil: g.state === 'done' ? g.sideUntil : 0 }, now)) continue
      if (g.leftAt === undefined) { g.leftAt = now; report() }
      if (now - g.leftAt < 1.6) continue
      g.cleared = true
      // (what they leave at their place to be washed (item 600, the owner's: the bowls, the renge and the chopsticks as the plates are): their
      // bowls as they were brought, and their chopsticks if they ate with them (a pair laid there); GuestBar3D clears them with their plate)
      if (g.seat >= 0 && !g.takeout) {
        const left = leftBehind({ rice: RICE_SEATS.has(g.seat) && BOWLS.setAt.has(`rice:${g.seat}`), soup: SOUP_SEATS.has(g.seat) && BOWLS.setAt.has(`soup:${g.seat}`),
          // (ate anything: rice and soup with them too, not only what's off the fire (only that has the pair up in their hand: CHOPS_UP))
          ate: (CHOPS_USED.has(g.seat) || g.eaten.length > 0) && !CHOPS_OFF.has(g.seat) })
        CHOPS_USED.delete(g.seat)
        if (wareCount(left) > 0) SEAT_LEFT.set(g.seat, addWares(SEAT_LEFT.get(g.seat) ?? noWares(), left))
      }
      // (their soup bowl off the drawn ones at the places, and their rice bowl (GuestBar3D draws them left there now, item 600); their bowls
      // not yet brought, not to be now)
      if (SOUP_SEATS.delete(g.seat)) SOUP.served++
      if (RICE_SEATS.delete(g.seat)) BOWLS.ver++
      // (and the dishes from the stove and the fryer at their place, and what of theirs wasn't made yet (items 461, 469))
      if (KITCHEN.seats.delete(g.seat)) KITCHEN.ver++
      KITCHEN.want = KITCHEN.want.filter((x) => x.guest !== g.id)
      KITCHEN.asked.delete(g.id)
      BOWLS.setAt.delete(`rice:${g.seat}`)
      BOWLS.setAt.delete(`soup:${g.seat}`)
      BOWLS.want = BOWLS.want.filter((x) => x.guest !== g.id)
      BOWLS.asked.delete(g.id)
      treated.current.delete(g.id)
      RICE_AGAIN.delete(g.id)
      BOWLS.got.delete(`rice:${g.id}`)
      BOWLS.got.delete(`soup:${g.id}`)
      if (SAKE_SEATS.delete(g.seat)) SAKE.served++
      // (a tokkuri asked for them and not brought: not to be poured now)
      const wi = SAKE.want.indexOf(g.id)
      if (wi >= 0) SAKE.want.splice(wi, 1)
      SAKE.ready.delete(g.id)
      sakeAsked.current.delete(g.id)
      SAKE.unpoured.delete(g.id)
      // (their visit, scored: the food, the wait for it, what put them out (the tissues, the toilet, the dark, their stomach))
      const gr = GRIPES.get(g.id) ?? new Set<Gripe>()
      if (SICK.has(g.id)) gr.add('sick')
      if (WC_GRUMBLE.has(g.id)) gr.add('toilet')
      const waited = (g.firstAte ?? now) - g.since
      if (waited > WAIT_GRIPE_AT) gr.add('wait')
      // (item 1655: and the smoke they sat in, its mean over their stay)
      const smoke = smokeSatIn(g.id, true)
      if (smoke >= SMOKE_GRIPE) gr.add('smoke')
      onVisit?.({ id: g.id, taste: g.eaten.length ? g.eaten.reduce((a, b) => a + b, 0) / g.eaten.length : null, waited, walkedOut: g.state === 'angry', gripes: [...gr], smoke, care: careGot(g.id),
        ...(g.eaten.length && g.state !== 'angry' && wasBlessed(g.since, now) ? { blessed: true } : {}) })
      GRIPES.delete(g.id)
      GUEST_DRANK.delete(g.id)
      // (item 1553) what they left of what they put down, counted for their place in quarters of a dish as they get up from it: their bitten
      // pieces go from their plate now, GuestBar3D drawing what's left on it in their place (scraped into the food bin by the sink). Counted
      // as they put it down, it was drawn on the plate as the plate was let go, the half-eaten piece still lying on it beside it
      let left = 0
      for (const p of pieces.current) {
        if (p.guest !== g.id || p.container !== 'bar') continue
        if (p.quit && p.stopAt !== undefined) left += quartersOf(1 - p.stopAt)
        p.eaten = true
        p.slot = null
      }
      // (item 1947: and nothing of it in their tips; the bones on their plate are the plate's own from now)
      dropMorsel(g.id)
      clearBones(g.id)
      if (left > 0 && g.seat >= 0) SEAT_SCRAPS.set(g.seat, (SEAT_SCRAPS.get(g.seat) ?? 0) + left)
    }
    // (who has food before them: drawn eating only then (bar.ts's FED))
    FED.clear()
    // (a tokkuri sold to someone no longer here (the shop shut on them, the day over): not to be poured (item 199))
    if (SAKE.unpoured.size) for (const id of SAKE.unpoured) if (!guests.current.some((g) => g.id === id)) SAKE.unpoured.delete(id)
    // (item 841, the Tester window's: only what they'll eat: theirs still owed, and done. A piece taken off half cooked and set before them,
    // or one more of a dish they'd had, counted as food before them, and they never gave up or went: kept there 166 to 464 minutes)
    for (const p of pieces.current) if (p.container === 'bar' && p.guest >= 0 && p.collected && p.flight >= 1 && !p.eaten && !p.stickOnly && !p.quit && p.via !== 'plated' && present(p)
      && stageOf(p.progress / roast.times[p.id]).key === 'done') {
      const g = guests.current.find((x) => x.id === p.guest)
      if (g && theirsToEat(p.eat > 0, g.orders.filter((o) => o === p.id).length, g.ate.filter((a) => a === p.id).length)) FED.add(p.guest)
    }
    // (item 1565: and those eating what was set at their place besides, for as long as it lasts them (sideUntil): drawn eating it; up to wipe
    // their mouth once it's done, as they're kept here till then (ateAll))
    SIDE_EATING.clear()
    // (item 2023: one still waiting for what they ordered too, at the dish on the house)
    for (const g of guests.current) if (!g.takeout && g.seat >= 0 && (g.state === 'eating' || g.state === 'done' || (g.state === 'waiting' && g.sideAt !== undefined)) && !g.cleared && (g.sideUntil ?? 0) > now) SIDE_EATING.add(g.id)
    /** a customer's tokkuri: asked for the first time (SAKE.want: poured by hand at the sake station on the serving counter and carried out to
     * them on a server's tray, GuestBar3D, item 177); whether it's been set at their place now (SAKE.ready); with no station or nobody to pour
     * at it (SAKE.station false: a bar on its own), set at their place after SAKE_WAIT_S as it was */
    const sakePoured = (id: number, now: number) => {
      const asked = sakeAsked.current.get(id)
      if (asked === undefined) { sakeAsked.current.set(id, now); SAKE.want.push(id); SAKE_AT.set(id, performance.now()); SAKE_MIN.set(id, minutesNow()); return false }
      const done = SAKE.ready.delete(id)
      const queued = SAKE.want.indexOf(id)
      if (!done && !(queued >= 0 && !SAKE.station && now - asked > SAKE_WAIT_S)) return false
      if (!done) SAKE.want.splice(queued, 1)
      sakeAsked.current.delete(id)
      SAKE.unpoured.delete(id)
      return true
    }
    // a guest eats a piece of what they ordered, if it's ready (each one piece at a time: the whole shop waited on one mouthful at a time
    // before, and with the room full everyone sat on and on)
    for (const g of guests.current) {
      if (g.state !== 'waiting' && g.state !== 'eating') continue
      // (a takeaway's eaten at home)
      if (g.takeout) continue
      if (pieces.current.some((p) => p.guest === g.id && p.eat > 0 && !p.eaten && !p.stickOnly && !p.quit)) continue
      // (eaten some, and the rest long in coming (lost, or the kitchen swamped): up to pay for what they've had, the rest let go, not sat
      // at an empty plate for ever)
      // (or hurried out half an hour past closing (SHOP.hurry), nothing before them: up to pay for what they've had, the rest refunded)
      // (or sat their time out (game/stay, item 207): up to pay for what they've had, the rest given back)
      // (item 838: nor hurried out with their food done and on its way to them (ON_ITS_WAY): they eat it, quickly, and go)
      // (item 1005: nor sent off at their time, nor giving up on the rest, with a dish, their bowls or their tokkuri on its way: the Tester
      // window's 874 saw a tokkuri set down the very minute its customer was sent off)
      // (and its own, the Tester window's 877: held for it, they left the minute it was set down, uneaten: this ran before what has them
      // eat what's set down, and a side being eaten wasn't something before them. What's set down and not yet taken, and a side being eaten
      // (sideUntil), they stay for; for what's still on its way, at most HOLD_MAX past when they'd have gone: 456 sat 35 minutes for a soup
      // that stood 44 at the counter)
      // (item 1800: watching the TV meanwhile, the wait for the next as long as it's felt)
      const tired = g.state === 'eating' && gaveUpOnNext(g.lastAte ?? now, now - tvEased(g.id) - blessEasedOf(g.lastAte ?? now, now))
      const going = (tired && !FED.has(g.id)) || (SHOP.hurry && (!FED.has(g.id) || SHOP.late >= FED_LATE))
        || (g.ate.length > 0 && !FED.has(g.id) && overstayed(g.since, now - blessEasedOf(g.since, now)))
      if (!going) heldFrom.current.delete(g.id)
      // (item 1023: and what a server has in hand for them, on the way to their place: as good as set down)
      const setDown = SAKE.ready.has(g.id) || BOWLS.got.has(`rice:${g.id}`) || BOWLS.got.has(`soup:${g.id}`) || IN_HAND.has(g.id)
        || g.orders.some((id) => KITCHEN_IDS.has(id) && (KITCHEN.got.get(`${id}:${g.id}`) ?? 0) > 0)
      if (going && !heldFrom.current.has(g.id)) heldFrom.current.set(g.id, now)
      const held = holdsOn({ setDown, eatingSide: (g.sideUntil ?? 0) > now, coming: ON_ITS_WAY.has(g.id), heldFor: now - (heldFrom.current.get(g.id) ?? now) })
      if (going && !held) {
        heldFrom.current.delete(g.id)
        const owed = [...g.orders]
        for (const a of g.ate) owed.splice(owed.indexOf(a), 1)
        const why = SHOP.hurry && !FED.has(g.id) ? 'hurry' : tired ? 'next' : 'stay'
        g.state = 'done'
        // (item 1118: from their seat, where it's heard)
        if (!SHOP.hurry || g.ate.length === 0) gripe(g.id, 'wait', SEAT_MARKS.get(g.seat)?.getWorldPosition(GRIPE_AT))
        onWalkOut?.(owed, g.id, why)
        report()
        continue
      }
      const owed = [...g.orders]
      for (const id of g.ate) owed.splice(owed.indexOf(id), 1)
      // (their dishes from the stove, the fryer and the board (items 461, 469): each asked for once (bar.ts's KITCHEN), made at its station by
      // the third cook and carried out to them (GuestBar3D); theirs, and eaten, once set at their place. With no room drawn, made meanwhile:
      // had once its time's gone by. Item 1780: a takeaway's packed in its clamshell (the takeaways' round above), not had here: had here,
      // their wait was over ('done'), and so never cleared as their bag was taken out to them (only one still waiting is))
      const dishOwed = owed.filter((id) => KITCHEN_IDS.has(id))
      if (space === 'open' && dishOwed.length) {
        if (bar && !g.takeout) {
          const asked = KITCHEN.asked.get(g.id) ?? []
          const left = [...asked]
          for (const id of dishOwed) {
            const k = left.indexOf(id)
            if (k >= 0) left.splice(k, 1)
            else { KITCHEN.want.push({ guest: g.id, id, at: performance.now() }); asked.push(id) }
          }
          KITCHEN.asked.set(g.id, asked)
          const got = dishOwed.find((id) => (KITCHEN.got.get(`${id}:${g.id}`) ?? 0) > 0)
          if (got) {
            const key = `${got}:${g.id}`
            KITCHEN.got.set(key, (KITCHEN.got.get(key) ?? 1) - 1)
            asked.splice(asked.indexOf(got), 1)
            g.firstAte ??= now
            // (item 836: whatever they ate, kitchen dish, rice, soup or sake, not only what's grilled: had their first bite been one of those,
            // they never gave up waiting on the next (gaveUpOnNext of undefined) and sat on till STAY_MAX)
            g.lastAte = now
            // (item 2021: and by its rice, those with any in them)
            g.eaten.push(Math.max(0, DISH_TASTE + riceDoes(got, g.id) - (WC_GRUMBLE.get(g.id) ?? 0)))
            wordOnRice(got, g.id)
            g.ate.push(got)
            g.sideAt = now
            g.sideUntil = Math.max(g.sideUntil ?? 0, now + SIDE_EAT_S)
            g.state = g.eaten.length >= g.orders.length ? 'done' : 'eating'
            report()
            return
          }
        } else if (!g.takeout && now - g.since > cookSeconds(dishOwed[0]) + 6) {
          g.firstAte ??= now
          // (item 836: whatever they ate, kitchen dish, rice, soup or sake, not only what's grilled: had their first bite been one of those,
          // they never gave up waiting on the next (gaveUpOnNext of undefined) and sat on till STAY_MAX)
          g.lastAte = now
          g.eaten.push(Math.max(0, DISH_TASTE + riceDoes(dishOwed[0], g.id) - (WC_GRUMBLE.get(g.id) ?? 0)))
          g.ate.push(dishOwed[0])
          g.state = g.eaten.length >= g.orders.length ? 'done' : 'eating'
          report()
          return
        }
      }
      // (item 1604: おかわり (game/guests/okawari): their rice gone with their fish before them and more of their food to eat, at the bar, sat at
      // their place: the question put once a visit, asked by a few, the more of their food left the likelier; another bowl charged as one
      // (data/sides' RICE_SIDE), said with a hand up, their own bowl taken up off their place by a server, filled again at the cooker and
      // brought back (BOWLS.want's `again`: GuestBar3D))
      if (space === 'open' && bar && !g.takeout && g.seat >= 0 && !RICE_AGAIN.has(g.id) && !SAY_SEATED.away(g.id) && !SAY_SEATED.lines.has(g.id)
        && RICE_SEATS.has(g.seat) && BOWLS.setAt.has(`rice:${g.seat}`) && !owed.includes(RICE_SIDE.id)) {
        // (what's before them, on their plate and not eaten yet, in pieces; what of all they ordered's still to eat: not begun, and the rest of
        // what they're at)
        let before = 0, at = 0
        for (const p of pieces.current) {
          if (p.guest !== g.id || p.container !== 'bar' || p.via === 'plated' || p.flight < 1 || p.eaten || p.stickOnly || p.trash >= 0) continue
          before += 1 - Math.min(1, p.eat)
          if (p.eat > 0) at += 1 - Math.min(1, p.eat)
        }
        let dishes = 0, had = 0
        for (const id of g.orders) if (isDish(id)) dishes++
        for (const id of g.ate) if (isDish(id)) had++
        const s = { hadRice: true, riceLeft: riceLeftOf(`rice:${g.seat}`), foodLeft: foodLeftOf(dishes, had - at), before, asked: false, takeout: false,
          lastOrders: SHOP.closing || SHOP.leaving || SHOP.hurry }
        // (in development, one asked to at once (window.__okawari.ask), whatever's before them)
        const forced = !!import.meta.env?.DEV && OKAWARI_DEV.ask.delete(g.id)
        if (forced || thinksOfOkawari(s)) {
          RICE_AGAIN.add(g.id)
          if ((forced || Math.random() < okawariChance(s.foodLeft) * blessBuffs(blessed).again) && SIDE_SALE.sell(RICE_SIDE.id, g.id)) {
            g.orders.push(RICE_SIDE.id)
            g.state = 'eating'
            BOWLS.want.push({ guest: g.id, rice: true, soup: false, at: performance.now(), min: minutesNow(), again: true })
            SAY_SEATED.lines.set(g.id, L().okawari(g.id))
            if (doesCue(g.id, 'raise', isChild(g.id))) askMotion(g.id, 'raise', performance.now(), 500)
            report()
            return
          }
        }
      }
      // (their rice and soup, sat at the bar with the room drawn (items 205, 206): asked for once, scooped and ladled at the counter and carried
      // out to them (bar.ts's BOWLS, GuestBar3D); theirs, and eaten, once they're set down at their place)
      if (space === 'open' && bar && !g.takeout && (owed.includes('MisoSoup') || owed.includes(RICE_SIDE.id))) {
        if (!BOWLS.asked.has(g.id)) {
          BOWLS.asked.add(g.id)
          BOWLS.want.push({ guest: g.id, rice: owed.includes(RICE_SIDE.id), soup: owed.includes('MisoSoup'), at: performance.now(), min: minutesNow() })
        }
        const got = owed.includes(RICE_SIDE.id) && BOWLS.got.has(`rice:${g.id}`) ? RICE_SIDE.id : owed.includes('MisoSoup') && BOWLS.got.has(`soup:${g.id}`) ? 'MisoSoup' : null
        if (got) {
          BOWLS.got.delete(`${got === 'MisoSoup' ? 'soup' : 'rice'}:${g.id}`)
          // (something to start on, but not a dish off the fire: the wait for the rest goes on from when they sat down (item 203))
          g.firstAte ??= now
          // (item 836: whatever they ate, kitchen dish, rice, soup or sake, not only what's grilled: had their first bite been one of those,
          // they never gave up waiting on the next (gaveUpOnNext of undefined) and sat on till STAY_MAX)
          g.lastAte = now
          // (item 2021: the bowl of rice by which rice it is)
          g.eaten.push(Math.max(0, SOUP_TASTE + riceDoes(got, g.id) - (WC_GRUMBLE.get(g.id) ?? 0)))
          wordOnRice(got, g.id)
          g.ate.push(got)
          g.sideAt = now
          g.sideUntil = Math.max(g.sideUntil ?? 0, now + SIDE_EAT_S)
          g.state = g.eaten.length >= g.orders.length ? 'done' : 'eating'
          report()
          return
        }
      }
      // (their miso soup: ladled from the pot a while after they've ordered, once it's hot, set at their place and drunk (bar.ts's SOUP_SEATS);
      // the pot run dry, they wait for the next (the third cook makes it); a takeaway's in a cup with the box; with no room drawn (a phone),
      // as it always was)
      if (space === 'open' && (!bar || g.takeout) && owed.includes('MisoSoup') && now - g.since > SOUP_SERVE_S && soupReady(SOUP.pot, SOUP.left)) {
        const b = takeBowl(SOUP.pot, SOUP.left)
        SOUP.pot = b.pot
        SOUP.left = b.left
        if (!g.takeout) { SOUP_SEATS.add(g.seat); SOUP.served++ }
        // (something to start on, but not a dish off the fire: the wait for the rest goes on from when they sat down (item 203))
        g.firstAte ??= now
        // (item 836: whatever they ate, kitchen dish, rice, soup or sake, not only what's grilled: had their first bite been one of those,
        // they never gave up waiting on the next (gaveUpOnNext of undefined) and sat on till STAY_MAX)
        g.lastAte = now
        g.eaten.push(Math.max(0, SOUP_TASTE - (WC_GRUMBLE.get(g.id) ?? 0)))
        g.ate.push('MisoSoup')
        g.state = g.eaten.length >= g.orders.length ? 'done' : 'eating'
        report()
        return
      }
      // (their sake: a little after they've ordered, asked for (SAKE.want): poured at the sake station on the serving counter and carried out on
      // a server's tray, who sets it at their place (SAKE.ready, SAKE_SEATS: GuestBar3D, item 177); then drunk. With no station (a bar on its
      // own), set at their place after SAKE_WAIT_S)
      if (space === 'open' && owed.includes('Sake') && now - g.since > SAKE_SERVE_S && sakePoured(g.id, now)) {
        SAKE_SEATS.add(g.seat)
        SAKE.served++
        g.firstAte ??= now
        // (item 836: whatever they ate, kitchen dish, rice, soup or sake, not only what's grilled: had their first bite been one of those,
        // they never gave up waiting on the next (gaveUpOnNext of undefined) and sat on till STAY_MAX)
        g.lastAte = now
        g.eaten.push(Math.max(0, SOUP_TASTE - (WC_GRUMBLE.get(g.id) ?? 0)))
        g.ate.push('Sake')
        g.state = g.eaten.length >= g.orders.length ? 'done' : 'eating'
        report()
        return
      }
      // (item 1553: nor one they've put down unfinished (quit): of two of the same dish, the first left half eaten was taken for the second
      // as it lay there, the second never begun and gone with them)
      const dish = pieces.current.find((p) => present(p) && p.collected && p.flight >= 1 && !p.eaten && !p.stickOnly && !p.quit &&
        // (with the shop open only their own, and only once it's set before them (via 'plated': still on the plating place, the server not
        // there yet): one nobody's in the kitchen's bowl, or their own on the plating place, was eaten where it lay, from the bar, and what was
        // cooked after came off the fire for nobody, into the bowl: the bowl filled with twenty and more an hour in; the bowl's go to the next
        // owed one through serveTo, carried)
        p.trash < 0 && owed.includes(p.id) && (space === 'open' ? p.guest === g.id && p.container === 'bar' && p.via !== 'plated' : p.guest === g.id || p.guest < 0) && stageOf(p.progress / roast.times[p.id]).key === 'done')
      if (!dish) continue
      if (inBasket(dish) && !dish.unwrapped) {
        dish.unwrapped = true
        return
      }
      // (item 1530: off their stool just now (the fridge, the toilet): it waits at their place till they're sat again, begun then (it was
      // begun as it was set down, and eaten with nobody at it; game/guests/stay))
      if (bar && SAY_SEATED.away(g.id)) continue
      // (not made the way it's on the menu: not what they ordered)
      const asOrdered = !dish.want || dish.want.dabs.slice().sort().join() ===
        Object.entries(dish.dabs).filter(([k, n]) => n > 0 && k !== 'water').map(([k]) => k).sort().join()
      // (and as fresh as what it was made from: a tired fish tastes of it)
      // (and as they're feeling: a dirty toilet, or one with no paper, sours what they eat after it)
      // (item 2024: one made of the shop's own fish as fresh as those are, not always just in)
      const fresh = stalestOf(Object.keys(takesOf(DISHES[0], dish.id)), (x) => PANTRY.used[x] ?? PANTRY.fresh[x])
      const taste = Math.max(0, tasteOf(dish) * freshFactor(fresh) - (asOrdered ? 0 : 15) - (WC_GRUMBLE.get(g.id) ?? 0))
      // (made with what wasn't fit to eat: likely as not it upsets their stomach, and they're off to the toilet)
      const sick = Math.random() < sickChance(fresh)
      dish.node.userData.byGuest = true
      eat(dish)
      // (item 1553, the owner's 「增加一個廚餘桶，如果有客人沒吃完」: not everyone finishes: how much of it they'll leave, decided as they begin it
      // (game/guests/leftovers: their appetite and how many dishes they've had, their drinks, the shop hurrying them, what's put them out, how
      // it tastes, their stomach); they put it down there, what's left lying on the plate till it's cleared, scraped into the food bin then)
      if (space === 'open' && bar && g.seat >= 0 && !g.takeout) {
        const nth = g.ate.filter((a) => a !== 'MisoSoup' && a !== 'Sake').length
        const drinks = (GUEST_DRANK.get(g.id) ?? 0) + g.ate.filter((a) => a === 'Sake').length
        const gripes = (GRIPES.get(g.id)?.size ?? 0) + (WC_GRUMBLE.has(g.id) ? 1 : 0)
        const lo = leftOf({ kind: kindOf(g.id).kind, nth, drinks, hurry: !!SHOP.hurry, gripes, taste, sick }, Math.random())
        if (lo.left > 0) { dish.stopAt = 1 - lo.left; dish.leftWhy = lo.why ?? undefined }
        else { dish.stopAt = undefined; dish.leftWhy = undefined }
      }
      g.firstAte ??= now
      g.lastAte = now
      g.eaten.push(taste)
      g.ate.push(dish.id)
      g.state = g.eaten.length >= g.orders.length ? 'done' : 'eating'
      const stars = taste >= 80 ? 5 : taste >= 65 ? 4 : taste >= 45 ? 3 : taste >= 25 ? 2 : 1
      window.setTimeout(() => {
        if (sick) SICK.add(g.id)
        // (item 1526: off their stool just now (at the fridge, the toilet), what they think of it said as they're sat again, not from the toilet;
        // and answered from the fire)
        const away = bar && !sick && SAY_SEATED.away(g.id) && !SAY_SEATED.lines.has(g.id)
        // (item 2021: a rice ball that's come off: now and then it's the rice they speak of)
        const word = sick || away || stars < 4 ? null : riceWord(dish.id, dish.key, lang)
        riceGone(dish.id, dish.key)
        const line = sick ? L().sick(g.id, nameOfP(dish)) : word?.text ?? sayNow(soberly(g.id, VERDICT[stars as 1 | 2 | 3 | 4 | 5][lang]), dish.id)
        if (away) { SAY_SEATED.lines.set(g.id, line); SAY_SEATED.praise.set(g.id, stars) }
        else {
          onSay?.('guest', line, g.id)
          const after = echoAfter(line, guestPace(g.id), guestBreath(g.id))
          if (word?.asked) crewRice(lang, word.asked, after)
          else if (!sick) crewPraised(lang, stars, after)
        }
        report()
      }, EAT_SECONDS * 1000)
      return
    }
  }
  const [saltInHand, setSaltInHand] = useState(false)
  const hand = useRef<THREE.Group>(null)
  const controls = useThree((s) => s.controls) as unknown as { enabled: boolean } | null

  // seasonings beside the fire (salt, soy and brush, condensed milk, peanut powder): pick one up, carry it over a
  // piece of food and let go to season that piece
  const tools = useMemo(() => Object.entries(roast.tools ?? {}).flatMap(([name, kind]) => {
    const node = root.getObjectByName(name)
    return node ? [{ node, kind, home: node.position.clone(), home0: node.position.clone(),
      homeQ: node.quaternion.clone(), back: 1 }] : []
  }), [root, roast.tools])
  // (the utensils' thin handles cast no shadow: from the spot high over the bar they only laid thin dark stripes across the table)
  useEffect(() => {
    for (const t of tools) t.node.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = false })
  }, [tools])
  // the seasoning box and what stands in it (but not the utensils, which have their own homes), for dragging
  // the seasoning box and the water bucket: each moves as one with whatever stands in it (the utensils have their
  // own homes, which move along)
  const carriers = useMemo(() => {
    const group = (names: string[] | undefined) => (names ?? []).flatMap((name) => {
      const node = root.getObjectByName(name)
      if (!node || Object.prototype.hasOwnProperty.call(roast.tools ?? {}, name)) return []
      return [{ node, home: node.position.clone() }]
    })
    const out: Record<string, { node: THREE.Object3D; home: THREE.Vector3 }[]> = {}
    const box = group(roast.toolBox)
    const bucket = group(roast.bucket)
    if (box.length) out.box = box
    if (bucket.length) out.bin = bucket
    return out
  }, [root, roast.toolBox, roast.bucket, roast.tools])
  useLayoutEffect(() => {
    // (the seasoning box turned right round, about its own middle: its pots and spoons swung with it)
    const bx = root.getObjectByName('SeasoningBox')
    if (bx && !bx.userData.turned) {
      bx.userData.turned = true
      const n = nudge('box')
      const c = (carriers.box?.[0]?.home ?? bx.position).clone()
      const flip = (v: THREE.Vector3) => new THREE.Vector3(2 * c.x - v.x, v.y, 2 * c.z - v.z)
      for (const k of carriers.box ?? []) {
        k.home.copy(flip(k.home))
        k.node.position.copy(k.home).add(n)
        k.node.rotation.y += Math.PI
      }
      for (const t of tools) if (carrierOf(t.node.name) === 'box') {
        t.home0.copy(flip(t.home0))
        t.home.copy(t.home0).add(n)
        if (t.back >= 1) t.node.position.copy(t.home)
      }
    }
  }, [root, carriers, tools])
  useLayoutEffect(() => {
    // (the water bucket and its dipper, drawn bigger: scaled about the bucket's own place)
    const b = root.getObjectByName('WaterBucket'), d = root.getObjectByName('WaterDipper')
    if (b && !b.userData.scaled) {
      b.userData.scaled = true
      const c = b.position.clone()
      for (const n of [b, d]) if (n) {
        n.scale.multiplyScalar(BUCKET_SCALE)
        n.position.sub(c).multiplyScalar(BUCKET_SCALE).add(c)
      }
      const nd = nudge('bin')
      for (const t of tools) if (t.node === d) { t.home.copy(d!.position); t.home0.copy(d!.position).sub(nd) }
    }
  }, [root, carriers, tools])
  useEffect(() => {
    // grabbing the box or the bucket itself (not a pot or a utensil) drags the whole thing
    for (const [key, nodes] of Object.entries(carriers)) if (nodes[0]) nodes[0].node.userData.container = key
  }, [carriers])
  /** which group a utensil belongs to (it moves when that group is dragged) */
  const carrierOf = (name: string) =>
    (roast.toolBox ?? []).includes(name) ? 'box' : (roast.bucket ?? []).includes(name) ? 'bin' : null
  type Tool = (typeof tools)[number]
  // (the cutting board, the seasoning box and the water bucket are moved in edit mode by the same nudge a hand moves them by: the change in what
  // the edit says is added to it, and the box's pots and the bucket's dipper go along)
  // (redrawn as those pieces' own places change (item 186: the whole kitchen redrew with each step of any piece's drag))
  const editOffsets = useEditSel((s) => Object.values(EDIT_PIECES).map((id) => String(s.offsets[id])).join('|'))
  const editSeen = useRef<Record<string, THREE.Vector3>>({})
  useLayoutEffect(() => {
    let any = false
    for (const [key, id] of Object.entries(EDIT_PIECES)) {
      const at = new THREE.Vector3(...positionOf(id))
      const was = editSeen.current[key] ?? new THREE.Vector3()
      const d = at.clone().sub(was)
      if (d.lengthSq() < 1e-10) continue
      editSeen.current[key] = at
      const next = nudge(key).clone().add(d)
      moved.current.set(key, next)
      // (it can't be set down in the stones or through another piece: pushed clear, as when it's moved by hand)
      const here = containerAt(key)
      const clear = settle(key, here.clone())
      clear.y = here.y
      const push = clear.sub(here)
      next.add(push)
      moved.current.set(key, next)
      // (and the edit's place goes where it's ended up, so its box and handles stay on it, not where it couldn't go)
      if (push.lengthSq() > 1e-8) {
        const o = offsetOf(id)
        editSeen.current[key] = at.clone().add(push)
        settleOffset(id, [o[0] + push.x, o[1] + push.y, o[2] + push.z])
      }
      for (const b of carriers[key] ?? []) b.node.position.copy(b.home).add(next)
      for (const t of tools) {
        if (carrierOf(t.node.name) !== key) continue
        t.home.copy(t.home0).add(next)
        if (t.back >= 1) t.node.position.copy(t.home)
      }
      any = true
    }
    if (any) setMoveTick((t) => t + 1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editOffsets, carriers, tools])
  // the pots they stand in: pointing at or grabbing a pot means its utensil
  const pots = useMemo(() => Object.entries(roast.toolPots ?? {}).flatMap(([potName, toolName]) => {
    const pot = root.getObjectByName(potName)
    const tool = tools.find((t) => t.node.name === toolName)
    return pot && tool ? [{ pot, tool }] : []
  }), [root, roast.toolPots, tools])
  const drag = useRef<{ tool: Tool; target: Piece | null; at: THREE.Vector3; pour: number; scoop: number
    /** where it's held, eased after the pointer; its own clock (its working motion); the piece it's over and how long it's been there; the
     * time since it last went on; the pieces it's put some on this time; the grains owed; the time since the last patter */
    base: THREE.Vector3; t: number; on: Piece | null; dwell: number; since: number; dabbed: Set<Piece>; acc: number; tick: number } | null>(null)
  /** the pieces just seasoned, each bouncing a little (how far through, 0..1) */
  const bounces = useRef(new Map<Piece, number>())
  /** the rings spreading where a seasoning's just gone on */
  const ringObjs = useRef<(THREE.Mesh | null)[]>([])
  const ringLife = useRef<number[]>(Array(RINGS).fill(0))
  const ringNext = useRef(0)
  /** a seasoning goes on: the piece seasoned, a burst of it falling, the piece bouncing a little, a ring spreading from it in its colour,
   * and its sound */
  const dabNow = (p: Piece, kind: Seasoning, from: THREE.Vector3) => {
    season(p, kind)
    emit(kind, from.clone().add(new THREE.Vector3(0, -0.04, 0)), kind === 'salt' || kind === 'peanut' || kind === 'shichimi' ? 22 : 10)
    bounces.current.set(p, 0)
    const k = ringNext.current
    ringNext.current = (k + 1) % RINGS
    const ring = ringObjs.current[k]
    if (ring) {
      ring.position.copy(p.node.position).add(new THREE.Vector3(0, 0.03, 0))
      ;(ring.material as THREE.MeshBasicMaterial).color.copy(GRAIN_COLORS[kind])
      ringLife.current[k] = RING_LIFE
    }
    seasonSound(kind)
    // (on what's over the coals, the fire answers: a burst of sizzle (salt a lighter one))
    if (!p.collected && !p.staged && p.homeFlight >= 1) sizzleBurst(p.node.getWorldPosition(SIZZLE_AT), kind === 'salt' ? 0.7 : 1)
  }
  /** the dipper pouring out what it scooped, where it was let go: how long it has left (s) */
  const pouring = useRef<{ tool: Tool; left: number; at: THREE.Vector3 } | null>(null)
  // (the seasoning ledge drawn as one while all of it is at home (ledgeCopy): made once it has settled, again whenever the ledge is moved)
  const ledge = useRef<{ key: string; since: number; copy: ReturnType<typeof ledgeCopy> }>({ key: '', since: 0, copy: null })
  useEffect(() => () => { ledge.current.copy?.dispose(); ledge.current = { key: '', since: 0, copy: null } }, [root])
  /** the water standing in the dipper's cup (shown once it's scooped some up, gone as it's poured out) */
  const dipperWater = useMemo(() => root.getObjectByName('DipperWater') ?? null, [root])
  useLayoutEffect(() => { if (dipperWater) dipperWater.visible = false }, [dipperWater])
  const hoveredTool = useRef<Tool | null>(null)
  const [toolLabel, setToolLabel] = useState<{ kind: Seasoning; at: [number, number, number] } | null>(null)

  // the grains and drops that fall while a seasoning is held over food
  const grains = useMemo(() => {
    const pos = new Float32Array(GRAINS * 3)
    for (let i = 0; i < GRAINS; i++) pos[i * 3 + 1] = -1e4
    const col = new Float32Array(GRAINS * 3)
    const vel = new Float32Array(GRAINS * 3)
    const life = new Float32Array(GRAINS)
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geometry.setAttribute('color', new THREE.BufferAttribute(col, 3))
    return { pos, col, vel, life, geometry, next: 0 }
  }, [])
  // (round grains and drops, crisp-edged (item 242: they were squares))
  const grainMaterial = useMemo(() => new THREE.PointsMaterial({ size: 0.024, sizeAttenuation: true, vertexColors: true, map: SOFT_DOT, alphaTest: 0.5 }), [])
  /** (`onto`, item 1829: off the owner's fingers onto a piece, all along what's on its rod: most of them stay on it, the rest go on past) */
  const emit = (kind: Seasoning, from: THREE.Vector3, count: number, onto?: Piece) => {
    const { pos, col, vel, life } = grains
    const c = GRAIN_COLORS[kind]
    for (let n = 0; n < count; n++) {
      const i = grains.next
      grains.next = (grains.next + 1) % GRAINS
      pos.set([from.x + (Math.random() - 0.5) * 0.06, from.y, from.z + (Math.random() - 0.5) * 0.06], i * 3)
      col.set([c.r, c.g, c.b], i * 3)
      // powders scatter, sauces fall in drops
      const spread = kind === 'salt' || kind === 'peanut' ? 0.25 : 0.05
      vel.set([(Math.random() - 0.5) * spread, -0.2 - Math.random() * 0.3, (Math.random() - 0.5) * spread], i * 3)
      life[i] = 0.9
      if (!onto) continue
      alongOf(onto, 0.15 + 0.75 * Math.random(), GRAIN_TO)
      const dx = GRAIN_TO.x + (Math.random() - 0.5) * 0.08 - pos[i * 3], dz = GRAIN_TO.z + (Math.random() - 0.5) * 0.08 - pos[i * 3 + 2], t = inAir(Math.hypot(dx, dz))
      vel[i * 3] = dx / t; vel[i * 3 + 1] = letUp(from.y - GRAIN_TO.y, t, GRAIN_FALL); vel[i * 3 + 2] = dz / t
      if (Math.random() < 0.7) life[i] = t
    }
  }
  /** more of a seasoning showing on a piece */
  const coat = (p: Piece, kind: Spice, amount: number) => {
    const u = { salt: p.looks.uSalt, soy: p.looks.uSoy, milk: p.looks.uMilk, peanut: p.looks.uPeanut, miso: p.looks.uMiso,
      wasabi: p.looks.uGreen, yuzu: p.looks.uGreen, shichimi: p.looks.uRed, lemon: p.looks.uLemon }[kind]
    u.value = Math.min(1, u.value + amount)
  }
  /** (item 1829) some of what the owner's putting on a piece lands on it (roasting/handDabs): grains or drops off his fingers (by itself, from just over
   * it), more of it showing; with the first of it its own sound, heard as by hand, over the coals the fire's sizzle, and what it did to its 美味 */
  const lotOn: DabLot<Piece, Spice> = (one, share, first, byHand) => {
    const p = one.on, fr = fireFrame.current
    // (item 2025: the last handful, over the fire itself (lastHandful))
    if (p === OVER_FIRE) {
      if (!fr || !byHand) return
      SALT_SNOW.fling?.(dabFrom(fr, LOT_AT), null, share)
      // (into it as it's flown there)
      saltIn.current.push({ in: saltFor(LOT_AT.y, TOWER.top), first })
      if (first) { handfulThrown(); seasonSound('salt') }
      return
    }
    if (byHand && fr) dabFrom(fr, LOT_AT); else { dabTop(p, LOT_AT); LOT_AT.y += 0.16 }
    for (const k of one.kinds) {
      coat(p, k, DAB * share)
      // (item 2025: from up high, by the handful, falling by itself (roasting/saltSnow))
      // (one handful over them all: each its part of it; item 2024: more of it on what's salted for all to see)
      if (byHand && k === 'salt') SALT_SNOW.fling?.(LOT_AT, p, (SHOWN.has(p.id) ? 1.5 : 1) * share / (1 + (DABBING.now?.also?.length ?? 0)) ** 0.7)
      else emit(k, LOT_AT, Math.round((byHand && (one.how === 'spoon' || k === 'salt') ? 54 : 30) * share), p)
      if (first) seasonSound(k)
    }
    // (item 1866: off a brush a drop or two runs down past it onto the coals: they hiss, a wisp of smoke goes up)
    if (byHand && one.how === 'brush' && !p.collected && !p.staged) {
      LOT_AT.multiplyScalar(0.86).setY(LOT_AT.y / 0.86)
      emit(one.kinds[0], LOT_AT, 2)
      if (first) WISP_FEED.to?.({ key: 'drip', at: [LOT_AT.x, 0.24, LOT_AT.z] })
    }
    if (!first) return
    if (!p.collected && !p.staged) sizzleBurst(p.node.getWorldPosition(SIZZLE_AT), one.kinds.includes('salt') ? 0.7 : 1)
    pop(p.node.position.clone().add(new THREE.Vector3(0, 0.3, 0)), one.taste)
  }
  /** (item 1866) how far through its grilling a piece is; off the fire, before any on it: its plate waits */
  const farOn = (p: Piece) => (p === OVER_FIRE ? 0 : p.collected ? 9 : p.progress / roast.times[p.id])
  /** (item 1829) one turned over about its own rod: by him, or by itself (roasting/turnOver) */
  const turnNow = (p: Piece) => {
    p.turned = true; p.turnT = 0.0001; p.turnWay = turnWay(p)
    sizzleBurst(p.node.getWorldPosition(SIZZLE_AT), 0.55)
  }
  /** a seasoning lands on a piece: its look changes (more of it with every dab), what that does to its 美味 over it. How much that is; null, there's none
   * of it left. (`told`, item 1829: only decided on, it goes on by the owner's hand (lotOn), how it looks and the word with it; `off`, item 1866: put on as it
   * comes off, it counts as that) */
  const season = (p: Piece, kind: Seasoning, told = false, off = false) => {
    // (a dose of it from stock, unless it's one the dish was ordered with, the first time: that went with the order. None left, it doesn't
    // go on)
    const paid = !!p.want?.dabs.includes(kind) && !p.dabs[kind]
    if (kind !== 'water' && !paid && !SUPPLIES.dab(kind)) return null
    const before = tasteOf(p)
    p.dabs[kind]++
    if (kind === 'water') {
      meterWater('dipper')
      // a splash of water cools it (it stops short of charring for a while) — and leaves it soggy
      p.progress = Math.max(0, p.progress - roast.times[p.id] * 0.15)
    } else {
      if (!told) coat(p, kind, DAB)
      // (when it went on: before the fire, while cooking, just before it's done, or once it's off)
      p.steps.push({ k: kind, at: seasonStage(p.collected || off ? null : p.progress / roast.times[p.id]) })
    }
    const delta = tasteOf(p) - before
    if (!told) pop(p.node.position.clone().add(new THREE.Vector3(0, 0.3, 0)), delta)
    return delta
  }

  // little floating words: how a seasoning changed a piece's 美味
  // (shown in a few places kept mounted, each word taking the next free one: one mounted for each word, a React root and its page element
  // made and thrown away two or three times a second while the chef seasoned, kept in development (the heap rose with them))
  const popId = useRef(0)
  const pop = (at: THREE.Vector3, delta: number) => {
    if (!delta) return
    const id = ++popId.current
    const word = lang === 'en' ? 'Taste' : '美味'
    const text = delta > 0 ? `${word} +${delta}` : `${word} ${delta}`
    POP_FEED.to?.({ id, at: at.toArray() as [number, number, number], text, good: delta > 0 })
  }
  // the 美味 of whatever's pointed at
  const [tasteTip, setTasteTip] = useState<{ at: [number, number, number]; taste: number } | null>(null)

  const hovered = useRef<Piece | null>(null)
  // the hovered food's tag brightens too (tags sit at low opacity until pointed at)
  const [hoveredKey, setHoveredKey] = useState<string | null>(null)
  const setHover = (p: Piece | null) => {
    hovered.current = p
    setHoveredKey(p?.key ?? null)
  }
  useEffect(() => {
    const el = gl.domElement
    if (!active) {
      hovered.current = null
      el.style.cursor = ''
      return
    }
    const pointer = { x: 0, y: 0 }
    const aim = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect()
      pointer.x = e.clientX - rect.left
      pointer.y = e.clientY - rect.top
      raycaster.setFromCamera(new THREE.Vector2((pointer.x / rect.width) * 2 - 1, -(pointer.y / rect.height) * 2 + 1),
        camera)
    }
    // (item 2000, the owner's 「變成任何合情況皆可」: worked from any view the shop's seen from, not the hearth's own only) Everything there is to take up at the hearth
    // inside one ball, its place and size looked at again with the tagged things, once a second: from another view the pointer's nowhere near it nearly always, and
    // nothing of it's looked for then
    const ball = new THREE.Sphere(), ballBox = new THREE.Box3(), ballAt = new THREE.Vector3()
    let ballOf = -1
    const tableBall = () => {
      const t = taggedNow()
      if (ballOf === t.at) return ball
      ballOf = t.at
      ballBox.makeEmpty().expandByPoint(root.getWorldPosition(ballAt))
      for (const x of tools) ballBox.expandByPoint(x.node.getWorldPosition(ballAt))
      for (const o of t.decor) ballBox.expandByPoint(o.getWorldPosition(ballAt))
      for (const p of pieces.current) if (present(p)) ballBox.expandByPoint(p.node.getWorldPosition(ballAt))
      ballBox.getBoundingSphere(ball).radius += BALL_OVER
      return ball
    }
    /** whether the hearth's worked by hand now, and the pointer near it at all */
    const reach = () => byHandRef.current && (VIEW_NOW.id === 'grill' || raycaster.ray.intersectsSphere(tableBall()))
    /** (item 2000) whether what's `far` off along the ray is behind something else, well in front of it (its own lid or holder isn't): something that answers the pointer
     * itself (a person, the cat, a door: r3f's hovered; right in front of it too, if it takes a press: the torch lying before a jar) or anything solid. Never from the
     * hearth's own view, where nothing's in its way */
    const hidden = (far: number) => {
      if (VIEW_NOW.id === 'grill') return false
      const near = far - IN_FRONT
      for (const h of internal.hovered.values()) if (h.distance < near || (h.distance < far - 0.04 && takesPress(h.eventObject))) return true
      return !!solidBefore(raycaster, world, near, root)
    }
    /** a bare stick left on the plate is thin and hard to hit, so anywhere near it counts (item 2000: nearer, from further off) */
    const nearStick = () => {
      const rect = el.getBoundingClientRect()
      const v = new THREE.Vector3()
      let best: Piece | null = null
      let bestD = VIEW_NOW.id === 'grill' ? 30 : 12
      for (const p of pieces.current) {
        if (!p.stickOnly || p.eaten || !present(p)) continue
        for (const s of p.sticks) {
          s.getWorldPosition(v).project(camera)
          const d = Math.hypot((v.x + 1) / 2 * rect.width - pointer.x, (1 - v.y) / 2 * rect.height - pointer.y)
          if (d < bestD) {
            bestD = d
            best = p
          }
        }
      }
      return best && !hidden(camera.position.distanceTo(best.node.getWorldPosition(v))) ? best : null
    }
    /** the food under the pointer: on the fire, or on the plate / in the basket once it's landed */
    const pickFood = (seasoning = false) => {
      if (!reach()) return null
      const candidates = pieces.current.filter((p) => present(p) && !p.eaten &&
        // (not one on the fire still waiting for its place on the net (it isn't drawn); one waiting on the tray or the rice balls' dish is
        // there to be clicked onto the fire: it holds no place on the net till then)
        !(roast.net?.includes(p.id) && !p.collected && !p.staged && p.netSpot === null) &&
        (!p.collected || (p.flight >= 1 && (p.eat === 0 || p.stickOnly))) && !(seasoning && p.stickOnly))
      const hits = raycaster.intersectObjects(candidates.map((p) => p.node), true)
      if (!hits.length) return seasoning ? null : nearStick()
      if (!seasoning && hidden(hits[0].distance)) return null
      let o: THREE.Object3D | null = hits[0].object
      while (o && !candidates.some((p) => p.node === o)) o = o.parent
      return candidates.find((p) => p.node === o) ?? null
    }
    const pickTool = () => {
      if (!reach()) return null
      // (the whole water bucket is a handle on its dipper: pointing anywhere on it takes the dipper, to scoop up water)
      const bucket = root.getObjectByName('WaterBucket')
      const dipper = tools.find((t) => t.kind === 'water') ?? null
      const hits = raycaster.intersectObjects([...tools.map((t) => t.node), ...pots.map((p) => p.pot), ...(bucket && dipper ? [bucket] : [])], true)
      if (!hits.length || hidden(hits[0].distance)) return null
      let o: THREE.Object3D | null = hits[0].object
      while (o && !tools.some((t) => t.node === o) && !pots.some((p) => p.pot === o) && o !== bucket) o = o.parent
      if (o && o === bucket) return pouring.current ? null : dipper
      return tools.find((t) => t.node === o) ?? pots.find((p) => p.pot === o)?.tool ?? null
    }
    // where a carried seasoning is held: on a level plane a little above the food, under the pointer
    const holdPlane = new THREE.Plane()
    const carry = (e: PointerEvent) => {
      const d = drag.current!
      aim(e)
      const y = root.localToWorld(new THREE.Vector3(0, 0.95, 0)).y
      holdPlane.set(UP, -y)
      const hit = raycaster.ray.intersectPlane(holdPlane, new THREE.Vector3())
      if (hit) d.at.copy(root.worldToLocal(hit))
      const target = pickFood(true)
      d.target = target
      if (target !== hovered.current) setHover(target)
    }

    /** soup on the table (miso soup): the bowl under the pointer, if it still has any in it */
    const pickDrink = () => {
      if (byHandRef.current && !reach()) return null
      const bowls: THREE.Object3D[] = []
      root.traverse((o) => {
        const id = o.userData.itemId as string | undefined
        if (id && roast.drinks?.includes(id) && o.visible && o.scale.x > 0.01) bowls.push(o)
      })
      for (const hit of raycaster.intersectObjects(bowls, true)) {
        if (byHandRef.current && hidden(hit.distance)) return null
        for (let o: THREE.Object3D | null = hit.object; o; o = o.parent) {
          if (bowls.includes(o) && (sips.current.get(o.uuid)?.left ?? SIPS) > 0) return o
        }
      }
      return null
    }

    // (the crate's charcoal, the fan and the skewer holder (userData.decor), the plates, dishes, boxes and baskets (userData.container): found
    // by one walk of the whole scene and kept, not walked for on every pointer move (three or four walks a move, some 2 ms of 3.5 in
    // research); walked again once one of them has left the scene, or a second on, so one mounted since is taken in)
    const tagged = { at: -1e9, decor: [] as THREE.Object3D[], container: [] as THREE.Object3D[] }
    const inWorld = (o: THREE.Object3D) => { let p: THREE.Object3D | null = o; while (p && p !== world) p = p.parent; return p === world }
    const taggedNow = () => {
      const now = performance.now()
      if (now - tagged.at < 1000 && tagged.decor.every(inWorld) && tagged.container.every(inWorld)) return tagged
      tagged.at = now
      tagged.decor.length = 0
      tagged.container.length = 0
      world.traverse((o) => {
        if (typeof o.userData.decor === 'string') tagged.decor.push(o)
        if (typeof o.userData.container === 'string') tagged.container.push(o)
      })
      return tagged
    }
    let down: { x: number; y: number } | null = null
    let ownTip = false
    // (only what this lit is put out here: the glow is shared, and the till's drawers, the shrine and the rest light their own through the pointer events)
    let ownGlow = false
    const onMove = (e: PointerEvent) => {
      if (lockedRef.current) { if (ownGlow) { glowOnly(null); ownGlow = false } if (ownTip) { setTip(null); ownTip = false } return }
      if (drag.current || held.current) return
      if (e.buttons) return
      aim(e)
      const tool = pickTool()
      const p = tool ? null : pickFood()
      if (tool !== hoveredTool.current) {
        hoveredTool.current = tool
        setToolLabel(tool ? { kind: tool.kind, at: [tool.home.x, tool.home.y + 0.32, tool.home.z] } : null)
      }
      if (p !== hovered.current) {
        setHover(p)
        // pointing at a piece shows how good it'd be to eat right now (not a bare skewer: there's nothing on it to eat)
        setTasteTip(p && !p.stickOnly ? { at: p.node.position.clone().add(new THREE.Vector3(0, 0.42, 0)).toArray() as [number, number, number],
          taste: tasteOf(p) } : null)
      }
      const soup = tool || p ? null : pickDrink()
      if (!soup && !p && !hovered.current) setTasteTip(null)
      if (soup && !p) setTasteTip({ at: soup.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.32, 0)).toArray() as [number, number, number], taste: SOUP_TASTE })
      const dec = tool || p || soup ? null : pickDecor()
      // (the skewer holder says itself, with its count, by its own pointer events)
      setDecorTip(dec === 'skewer' ? null : dec)
      // (what's under the pointer, other than the food (which shows its own taste tip), lights up)
      const cont = tool || p || soup || dec ? null : pickContainer()
      let lit: THREE.Object3D | null = null
      if (tool) lit = tool.node
      else if (soup) lit = soup
      else if (dec) lit = taggedNow().decor.find((o) => o.userData.decor === dec) ?? null
      else if (cont) lit = taggedNow().container.find((o) => o.userData.container === cont) ?? null
      if (lit || ownGlow) { glowOnly(lit); ownGlow = !!lit }
      // (what's under the pointer, named by a tag, for what isn't food or a tool (those have their own): a dish or the table's boxes, dragged about)
      // (only its own tag is cleared here: the scene's other things set theirs through the pointer events)
      const shell = !tool && p?.stickOnly && SHELLED.has(p.id)
      if (!tool && !p && !soup && !dec && cont) { setTip(CONTAINER_TIP(cont, TRAY_SWAP.k > 0.5)); ownTip = true } else if (shell) { setTip(SHELL_TIP); ownTip = true } else if (ownTip) { setTip(null); ownTip = false }
      // (a person under the pointer keeps their own (FigureHit, item 643: the owner's hand over him asleep, put back here on the next move))
      if (!figureCursorOn(el)) el.style.cursor = tool || dec ? 'grab' : p || soup ? 'pointer' : pickContainer() ? 'grab' : hintCursor()
    }
    // (item 2000) what the hearth takes a press for is the hearth's alone, from a view with other things to press about it: not a press on the owner behind it too, nor the
    // start of a turn of the view, nor (what it ends in) a click on anything
    const ours = (e: PointerEvent) => {
      if (VIEW_NOW.id === 'grill') return
      e.stopPropagation()
      window.addEventListener('pointerup', eatClick, { capture: true, once: true })
    }
    const onDown = (e: PointerEvent) => {
      down = { x: e.clientX, y: e.clientY }
      if (ownGlow) { glowOnly(null); ownGlow = false }
      if (e.button !== 0 || lockedRef.current) return
      aim(e)
      const tool = pickTool()
      if (!tool) {
        // any skewer or piece of food can be picked up and carried to the bin (a plain click still eats or
        // complains as usual: carrying only starts once the pointer moves)
        const food = pickFood()
        if (food) {
          // the camera holds still from the press on (otherwise the first few pixels, before the carry starts,
          // turn the view a little and it keeps drifting after)
          if (controls) controls.enabled = false
          ours(e)
          scrap.current = { p: food, x: e.clientX, y: e.clientY, started: false }
          window.addEventListener('pointermove', haul)
          window.addEventListener('pointerup', dropScrap, { once: true })
          return
        }
        // a stick of binchotan from the crate, or the fan (item 1832: not one of those the irons are bringing: with none but those left in it, none's to be had)
        const dec = pickDecor()
        if (dec && (dec !== 'charcoal' || CRATE.left > CRATE.apart.left)) {
          held.current = { kind: dec, at: new THREE.Vector3(), wave: -1 }
          // (a stick out of the crate: gone from it as it's taken up (item 109))
          if (dec === 'charcoal') liftFromCrate()
          setDecorTip(null)
          if (controls) controls.enabled = false
          ours(e)
          document.body.classList.add('is-carrying')
          el.style.cursor = 'grabbing'
          holdDecor(e)
          window.addEventListener('pointermove', holdDecor)
          window.addEventListener('pointerup', dropDecor, { once: true })
          return
        }
        // otherwise grab a plate, side dish, the basket, the seasoning box or the bin (not the food on them)
        const picked = food ? null : pickContainer()
        // (charcoal goes on only by dragging a stick from the crate: a click on the fire does nothing)
        // (nor the seasoning ledge, hung on the hearth's frame: dragged past the table's edge it fell to the kitchen floor, its pots and
        // the fan in its holder with it (the owner found it lying by the sink); its pots and utensils are still taken up one by one)
        if (!picked || FIXED.has(picked)) return
        // (from a stack, the one on top comes off)
        const key = STACKABLE(picked) ? stackTop(picked) : picked
        if (stackOn.current.has(key)) {
          stackOn.current.delete(key)
          const n = nudge(key).clone()
          n.y = 0
          moved.current.set(key, n)
        }
        const start = groundHit()
        if (!start) return
        shift.current = { key, start, from: nudge(key).clone() }
        lightContainer(key)
        if (controls) controls.enabled = false
        document.body.classList.add('is-carrying')
        window.addEventListener('pointermove', slide)
        window.addEventListener('pointerup', release, { once: true })
        return
      }
      // pick it up: the camera holds still while it's carried, and the pointer is followed over the whole window
      // (it passes over the food tags, which sit above the canvas)
      if (pouring.current?.tool === tool) return
      drag.current = { tool, target: null, at: tool.node.position.clone(), pour: 0, scoop: tool.kind === 'water' ? 0 : 1,
        base: tool.node.position.clone(), t: 0, on: null, dwell: 0, since: DAB_EVERY, dabbed: new Set(), acc: 0, tick: 0 }
      if (tool.kind === 'salt') setSaltInHand(true)
      if (controls) controls.enabled = false
      ours(e)
      el.style.cursor = 'grabbing'
      document.body.classList.add('is-carrying')
      setToolLabel(null)
      carry(e)
      window.addEventListener('pointermove', carry)
      window.addEventListener('pointerup', drop, { once: true })
    }
    const drop = () => {
      const d = drag.current
      window.removeEventListener('pointermove', carry)
      document.body.classList.remove('is-carrying')
      if (!d) return
      // let go over food: season it; either way the seasoning goes back to its place
      // (the dipper, once it's scooped, pours where it's let go first, tipping its water out over a moment, then goes back)
      const scooped = d.tool.kind === 'water' && d.scoop >= 1
      const overCoals = d.tool.kind === 'water' && Math.hypot(d.at.x, d.at.z) < RING_CLEAR * 0.7
      if (d.target) {
        if (d.tool.kind === 'water') season(d.target, 'water')
        else if (!d.dabbed.has(d.target)) dabNow(d.target, d.tool.kind, d.tool.node.position)
      } else if (overCoals && scooped) {
        // water thrown on the coals: they hiss and steam, and the fire drops right down (item 1943: dark where it fell, till those round there have them red again)
        if (fire && KINDLED.red) { fire.current = Math.max(0, fire.current - 0.3); quench(downNow.current, d.at.x, d.at.z, SPLASH_R, 0.75) }
        meterWater('dipper')
        WISP_FEED.to?.({ key: 'douse', at: [0, 0.15, 0] })
      }
      // (scooped, it's always poured out where it's let go: on the food, the coals, or just the table)
      if (scooped) pouring.current = { tool: d.tool, left: 0.8, at: d.tool.node.position.clone() }
      else {
        d.tool.back = 0
        if (d.tool.kind === 'water' && dipperWater) dipperWater.visible = false
      }
      drag.current = null
      setSaltInHand(false)
      if (controls) controls.enabled = true
      el.style.cursor = ''
      setHover(null)
    }
    /** the crate of charcoal or the fan under the pointer */
    const pickDecor = () => {
      // (the crate's charcoal and the fan are only taken up by hand while researching, as the food and the tools are)
      if (!reach()) return null
      const hit = raycaster.intersectObjects(taggedNow().decor, true)[0]
      if (hit && hidden(hit.distance)) return null
      for (let o: THREE.Object3D | null = hit?.object ?? null; o; o = o.parent) {
        if (typeof o.userData.decor === 'string') {
          const d = o.userData.decor as 'charcoal' | 'fan' | 'skewer'
          // (a clean skewer taken from the holder only while there's one in it; the fan only while it's in its holder, not out of it with the
          // owner (item 1561: hidden there meanwhile, it's still found by the pointer))
          return (d === 'skewer' && SKEWERS.s.clean <= 0) || (d === 'fan' && OWNER_GRILL.fanOut) ? null : d
        }
      }
      return null
    }
    // carried a little above the fire; the fan, waved over a lit fire, fans the coals up
    /** the stick or fan in hand: how fast it's moving (scene units a second) and when it last moved */
    const swing = { v: 0, t: 0 }
    /** whether the 'heap full' tag is showing over the fire while a stick's held */
    let heapWarn = false
    const holdDecor = (e: PointerEvent) => {
      const h = held.current
      if (!h) return
      const tNow = performance.now()
      aim(e)
      const y = root.localToWorld(new THREE.Vector3(0, h.kind === 'fan' ? 0.62 : h.kind === 'skewer' ? 0.3 : 0.5, 0)).y
      holdPlane.set(UP, -y)
      const hit = raycaster.ray.intersectPlane(holdPlane, new THREE.Vector3())
      if (!hit) return
      const at = root.worldToLocal(hit)
      if (h.wave < 0) {
        h.at.copy(at)
        h.wave = 0
        return
      }
      const moved = at.distanceTo(h.at)
      // (a stick held over a fire that has no room for it: its tag says so before it's let go)
      if (h.kind === 'charcoal') {
        const over = Math.hypot(at.x, at.z) < RING_CLEAR
        const full = over && !canPlaceCoal()
        if (full !== heapWarn) { heapWarn = full; setTip(full ? { title: '炭堆已滿', hint: '放不下了，等底下的炭燒成灰再加' } : null) }
      }
      // (how fast it's being swung (eased over the last few moves): let go, that's how hard it's thrown)
      const dt = Math.max(0.008, (tNow - swing.t) / 1000)
      swing.v = swing.v * 0.5 + (moved / dt) * 0.5
      swing.t = tNow
      h.at.copy(at)
      if (h.kind !== 'fan') return
      h.wave += moved
      if (fire && heatOf() > 0.02 && Math.hypot(at.x, at.z) < RING_CLEAR + 0.1) {
        // (the heat the fanning calls up is banked and let into the fire a little at a time: the fire rises, it doesn't jump)
        const gain = Math.min(moved * FAN_GAIN, FAN_MAX - fanned.current.extra - fanned.current.pending)
        if (gain > 0) fanned.current.pending += gain
        fanned.current.last = performance.now()
      }
    }
    const dropDecor = () => {
      const h = held.current
      // (a swing stopped before letting go is no throw: only what's moving at the moment of release counts)
      const force = throwForce(swing.v, performance.now() - swing.t)
      if (heapWarn) { heapWarn = false; setTip(null) }
      swing.v = 0
      window.removeEventListener('pointermove', holdDecor)
      document.body.classList.remove('is-carrying')
      // the charcoal let go over the fire goes on it
      // (one stick, from where it's let go; the crate is a stick the fewer)
      if (h?.kind === 'charcoal' && Math.hypot(h.at.x, h.at.z) < RING_CLEAR) {
        // (full, it isn't taken from the crate or paid for: it goes back, with a word why)
        if (!canPlaceCoal()) { onNotice?.('heapFull'); backToCrate() }
        else if (fire && fire.current >= 1 - 1e-6) { onNotice?.('heapFull'); backToCrate() }
        else if (dropCoals({ x: h.at.x, y: h.at.y, z: h.at.z }, 1, force) > 0) { coldAsk.current = KINDLED.red === 0; onAddCharcoal?.(1, true); takeFromCrate() }
        else backToCrate()
      } else if (h?.kind === 'charcoal') backToCrate()
      // (a clean skewer let go over something on the board not yet on one: pushed through it (the owner's: while researching, it's skewered by
      // hand); let go anywhere else, it goes back in the holder)
      if (h?.kind === 'skewer') {
        // (the one the pointer's over: the nearest to its ray, measured to the middle of what's on the board (the owner's, 2026-11-10: it was
        // judged where the ray met a level 0.3 over the table, off to the side of what the eye saw under the pointer: let go over one fish,
        // the one beside it got the skewer, or none did))
        let best: Piece | null = null
        let d = SKEWER_DROP * root.getWorldScale(new THREE.Vector3()).x
        for (const p of pieces.current) {
          if (!present(p) || !p.staged || p.fetching || !p.sticks.length || p.skewerAt !== undefined || p.trash >= 0) continue
          const c = new THREE.Box3().setFromObject(p.food[0] ?? p.node).getCenter(new THREE.Vector3())
          const q = raycaster.ray.distanceToPoint(c)
          if (q < d) { d = q; best = p }
        }
        const t = best ? takeSkewer(SKEWERS.s) : null
        if (best && t) {
          SKEWERS.s = t
          best.skewerAt = performance.now()
          pierceSound()
          // (the owner does it with the player: turned to it, pushing the rod through (Boss, item 105))
          OWNER_GRILL.pierceUntil = best.skewerAt + PIERCE_MS
          new THREE.Box3().setFromObject(best.food[0] ?? best.node).getCenter(OWNER_GRILL.pierceAt)
        }
      }
      held.current = null
      if (controls) controls.enabled = true
      el.style.cursor = ''
    }
    /** the plate / dish / basket under the pointer, by the container key its group carries */
    const pickContainer = () => {
      if (!DRAG_PIECES || !byHandRef.current) return null
      for (const hit of raycaster.intersectObjects(taggedNow().container, true)) {
        for (let o: THREE.Object3D | null = hit.object; o; o = o.parent) {
          if (typeof o.userData.container === 'string') return o.userData.container as string
        }
      }
      return null
    }
    /** where the pointer meets the table, in the dish's own coordinates */
    const groundHit = () => {
      const plane = new THREE.Plane(UP, -root.localToWorld(new THREE.Vector3()).y)
      const hit = raycaster.ray.intersectPlane(plane, new THREE.Vector3())
      return hit ? root.worldToLocal(hit) : null
    }
    /** while a plate, the basket, the box or the bucket is being dragged, it (and whatever it carries) glows */
    const lit: { mat: THREE.MeshToonMaterial; was: THREE.Color }[] = []
    const lightContainer = (key: string | null) => {
      for (const { mat, was } of lit) mat.emissive.copy(was)
      lit.length = 0
      if (!key) return
      const roots = taggedNow().container.filter((o) => o.userData.container === key)
      for (const b of carriers[key] ?? []) roots.push(b.node)
      const seen = new Set<THREE.Material>()
      for (const r of roots) r.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return
        for (const mat of Array.isArray(o.material) ? o.material : [o.material]) {
          if (!(mat instanceof THREE.MeshToonMaterial) || seen.has(mat)) continue
          seen.add(mat)
          lit.push({ mat, was: mat.emissive.clone() })
          mat.emissive.add(HOVER_GLOW)
        }
      })
    }
    const slide = (e: PointerEvent) => {
      const s = shift.current
      if (!s) return
      aim(e)
      const hit = groundHit()
      if (!hit) return
      const before = nudge(s.key).clone()
      // where it would go, kept clear of the fire and of everything else on the table
      const base = containerAt(s.key).sub(before)
      const want = base.clone().add(s.from).add(hit.sub(s.start))
      want.y = base.y
      // (a plate or dish carried past the table's edge goes where it's taken, off the table; let go there, it falls to the floor below)
      const out = outsideTable(want, footprint(s.key))
      const next = out ? want.clone().sub(base) : settle(s.key, want, STACKABLE(s.key) && !holds(s.key)).sub(base)
      next.y = 0
      carriedOut.current = out
      if (carriedOut.current) next.y = LIFT - base.y
      // (taken out of the cubby, it comes up onto the table's top)
      moved.current.set(s.key, next)
      if (carriers[s.key]) {
        // the box carries its pots and utensils with it, the bucket its dipper
        for (const b of carriers[s.key]) b.node.position.copy(b.home).add(next)
        for (const t of tools) {
          if (carrierOf(t.node.name) !== s.key) continue
          t.home.copy(t.home0).add(next)
          if (t.back >= 1 && drag.current?.tool !== t) t.node.position.copy(t.home)
        }
      }
      // potatoes rolling about in the basket go along with it
      const delta = next.clone().sub(before)
      for (const p of pieces.current) if (p.body?.live && p.container === s.key) p.node.position.add(delta)
      setMoveTick((t) => t + 1)
    }
    const release = () => {
      const s = shift.current
      if (s && carriedOut.current) {
        // (let go off the table: it falls under gravity to the floor, a small bounce, and lies there)
        const key = s.key
        const n0 = nudge(key).clone()
        const baseY = containerAt(key).y - n0.y
        let y = n0.y, vy = 0, last = performance.now()
        const fall = () => {
          const now = performance.now()
          const d = Math.min(0.05, (now - last) / 1000)
          last = now
          vy -= 9.8 * d
          y += vy * d
          const floorN = FLOOR_Y - baseY + 0.0
          if (y <= floorN) {
            y = floorN
            // (a plate or dish that falls this far (the table's top is well over a metre up) is ceramic on a hard floor: it shatters,
            // shards scattered on the floor, and a fresh one is set out in the cubby a moment later)
            if (vy < -2.5 && /^(plate|dish|rawdish)/.test(key) && !shattered.current.has(key)) {
              shattered.current.add(key)
              const at = containerAt(key)
              setShards((all) => [...all, ...Array.from({ length: 9 }, (_, n) => ({ id: Math.random(), x: at.x + (Math.random() - 0.5) * 0.5, y: at.y + 0.005, z: at.z + (Math.random() - 0.5) * 0.5, s: 0.03 + Math.random() * 0.05, r: Math.random() * 6, t: performance.now() + n * 0 }))].slice(-40))
              y = -20   // (the broken plate is gone from the floor at once)
              vy = 0
              window.setTimeout(() => {
                moved.current.delete(key)
                stackOn.current.delete(key)
                shattered.current.delete(key)
                setMoveTick((t) => t + 1)
              }, 1800)
              window.setTimeout(() => setShards((all) => all.filter((sh) => performance.now() - sh.t < 6000)), 6200)
            }
            if (vy < -1) vy = -vy * 0.2
            else vy = 0
          }
          const cur = nudge(key).clone()
          cur.y = y
          moved.current.set(key, cur)
          // (the box carries its pots and utensils down with it, the bucket its dipper)
          for (const b of carriers[key] ?? []) b.node.position.copy(b.home).add(cur)
          for (const t of tools) {
            if (carrierOf(t.node.name) !== key) continue
            t.home.copy(t.home0).add(cur)
            if (t.back >= 1) t.node.position.copy(t.home)
          }
          setMoveTick((t) => t + 1)
          if (y < -10) return
          if (vy !== 0 || y > floorN) requestAnimationFrame(fall)
        }
        requestAnimationFrame(fall)
      } else if (s && STACKABLE(s.key)) {
        const at = containerAt(s.key)
        // the nearest other empty one it's been let go over (the top of its stack), if any
        const target = containerKeys()
          .filter((k) => k !== s.key && STACKABLE(k) && !holds(k) && stackTop(k) === k && !sameStack(k, s.key))
          .map((k) => ({ k, d: Math.hypot(containerAt(k).x - at.x, containerAt(k).z - at.z) }))
          .filter((o) => o.d < footprint(o.k) * 0.75)
          .sort((a, b) => a.d - b.d)[0]
        const base = at.clone().sub(nudge(s.key))
        if (!holds(s.key) && target) {
          // set square on top of it
          const there = containerAt(target.k)
          stackOn.current.set(s.key, target.k)
          const n = there.clone().sub(base)
          n.y = there.y + stackStep(target.k) - base.y
          moved.current.set(s.key, n)
        } else {
          // not over one: it's pushed clear of whatever it was carried across
          const n = settle(s.key, at.clone()).sub(base)
          n.y = 0
          moved.current.set(s.key, n)
        }
        setMoveTick((t) => t + 1)
      }
      shift.current = null
      lightContainer(null)
      window.removeEventListener('pointermove', slide)
      document.body.classList.remove('is-carrying')
      if (controls) controls.enabled = true
    }
    // carrying scraps to the bin
    const haul = (e: PointerEvent) => {
      const q = scrap.current
      if (!q) return
      if (!q.started) {
        if (Math.hypot(e.clientX - q.x, e.clientY - q.y) < 6) return
        q.started = true
        setTasteTip(null)
        q.p.carried = true
        q.p.node.userData.onPlate = true
        if (controls) controls.enabled = false
        document.body.classList.add('is-carrying')
        setHover(q.p)                  // what's being carried glows
      }
      aim(e)
      const plane = new THREE.Plane(UP, -root.localToWorld(new THREE.Vector3(0, 0.55, 0)).y)
      const hit = raycaster.ray.intersectPlane(plane, new THREE.Vector3())
      if (hit) q.p.node.position.copy(root.worldToLocal(hit))
      // raw food being carried: the fire lights up to say it can go there, brighter right over it
      if (q.p.staged) setFireHint(Math.hypot(q.p.node.position.x, q.p.node.position.z) < RING_CLEAR ? 2 : 1)
    }
    const dropScrap = () => {
      const q = scrap.current
      window.removeEventListener('pointermove', haul)
      scrap.current = null
      setFireHint(0)
      if (controls) controls.enabled = true
      if (!q?.started) return
      document.body.classList.remove('is-carrying')
      if (controls) controls.enabled = true
      q.p.carried = false
      setHover(null)
      setTasteTip(null)
      const bin = containerAt('trash')
      const pos = q.p.node.position
      // over the bin is judged where the pointer meets the height of its rim, not where the carried food floats
      const rim = raycaster.ray.intersectPlane(new THREE.Plane(UP, -root.localToWorld(new THREE.Vector3(0, TRASH_H, 0)).y),
        new THREE.Vector3())
      const atRim = rim ? root.worldToLocal(rim) : pos
      const overBin = roast.trash && Math.hypot(atRim.x - bin.x, atRim.z - bin.z) < TRASH_R + 0.12
      const burnt = stageOf(q.p.progress / roast.times[q.p.id]).key === 'burnt'
      if (overBin && burnt) {
        // let go over the food waste bin: what's burnt drops in (only that: item 114)
        q.p.trash = 0
        q.p.trashFrom.copy(pos)
        q.p.staged = false
      } else if (overBin) {
        // (anything that can still be eaten isn't thrown away: it goes back where it was, with a word why)
        onNotice?.(stageOf(q.p.progress / roast.times[q.p.id]).key === 'done' ? 'waste' : 'binBurnt')
        if (!q.p.collected && !q.p.staged) q.p.node.userData.onPlate = false
      } else if (q.p.staged && Math.hypot(pos.x, pos.z) < RING_CLEAR) {
        // raw food from the tray, let go over the fire: onto its skewer spot (or the net, or the ash)
        putOnFire(q.p)
      } else if (!q.p.collected && !q.p.staged) {
        q.p.node.userData.onPlate = false            // back onto its skewer spot
      }
    }
    const onUp = (e: PointerEvent) => {
      // (item 2025: the food clicked as the owner's making the hearth ready: told whose it is meanwhile, not left without an answer)
      if (!lockedRef.current && !byHandRef.current && space !== 'open' && hearthHis() && e.button === 0 && down && Math.hypot(e.clientX - down.x, e.clientY - down.y) <= 5) {
        aim(e)
        if (pickFood()) onNotice?.('hearthHis')
        return
      }
      if (lockedRef.current || !byHandRef.current) return
      if (drag.current || shift.current || scrap.current?.started) return
      if (e.button !== 0 || !down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return
      aim(e)
      const p = pickFood()
      if (!p) {
        // a sip of soup: it goes down a little each time, and the last sip counts as having had it
        const bowl = pickDrink()
        if (!bowl) return
        const s = sips.current.get(bowl.uuid) ?? { left: SIPS, level: 1 }
        s.left -= 1
        sips.current.set(bowl.uuid, s)
        if (s.left === 0) onEat?.(bowl.userData.itemId as string, SOUP_TASTE)
        return
      }
      if (p.staged) putOnFire(p)
      else if (p.collected && space === 'open') return      // (served at the bar: it's the customers')
      else if (p.collected && inBasket(p) && !p.unwrapped) p.unwrapped = true      // unwrap the foil first
      else if (p.collected) eat(p)
      else collect(p)
    }
    const onLeave = () => {
      if (drag.current) return
      hoveredTool.current = null
      setToolLabel(null)
      setHover(null)
      el.style.cursor = ''
    }
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointerleave', onLeave)
    return () => {
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointerleave', onLeave)
    }
  })

  /** what's been let go in the basket, coming to rest there (settleIn) */
  const settleBasket = (dt: number) => {
    // (not what's being carried off it by the pointer: the settling pulled it back in under the hand)
    const live = pieces.current.filter((p) => p.body?.live && present(p) && !p.eaten && !p.carried)
    if (live.length) settleIn(live, basketAt(0), basketScale(), dt, tuberLong)
  }

  const anchors = useRef<Record<string, THREE.Group | null>>({})
  const [tags, setTags] = useState<{ key: string; id: string; name?: string; state: TagState }[]>([])
  const lastTags = useRef('')
  const lastOff = useRef(-1)
  const since = useRef(0)
  const tint = useMemo(() => new THREE.Color(), [])

  // glowing charcoal: mostly black at a low fire, more and more of it red-hot as the fire builds; as the fire
  // burns down the coals are used up and slowly turn to pale grey ash (fresh charcoal brings the black back)
  const embers = useRef<{ mat: THREE.MeshToonMaterial; base: number; color: THREE.Color }[] | null>(null)
  // (starts at the fire's own level, so a cold pit is ash from the first frame, not charcoal easing down to it)
  const fuel = useRef((heat ?? fire)?.current ?? 0.55)

  useFrame(({ clock: clk, camera: frameCam }, delta) => {
    const clock = clk.elapsedTime
    const cdt = Math.min(delta, 0.05)
    SEEN.ms += seenStep(delta * 1000)
    // (as many of the sticks kept burning as the fire's level has on the bed (item 199: the gauge at 94% over a bed gone to grey ash,
    // each stick ashing on its own five minutes while the gauge took ninety to fall); the tower's foot the last to go, its top and the ones leant on it first)
    {
      const on = burningNow.current
      on.length = 0
      HEARTH.crew = crew.length > 0
      fallStep(delta)
      for (const c of coals.current) if (c && !c.gone && !c.dying && !c.tongs) on.push(c)
      keepBurning(on, fire ? glowingFor(fire.current) : COAL_MAX)
      brokeAgo.current += delta
      // (item 1943: each of them hotter by the torch's flame where it meets the bed, by what's red against it and along its own length, and by nothing else
      // (game/kitchen/kindle); all of them going dark as the fire's put out for the night)
      const down = downNow.current, lit = TORCH.heating && TORCH.hits
      down.length = 0
      // (item 2025: the last handful's salt down into it: up it jumps, crackling)
      for (let i = saltIn.current.length - 1; i >= 0; i--) {
        const s = saltIn.current[i]
        if ((s.in -= delta) > 0) continue
        saltIn.current.splice(i, 1)
        FIRE_FLARE.fat = 1.2; FIRE_FLARE.catch = Math.max(FIRE_FLARE.catch, 0.7)
        if (s.first && fireFrame.current) hearthSound(fireFrame.current.localToWorld(LOT_AT.set(0, 0.4, 0)), 'crackle', 1.9)
      }
      for (const c of on) if (c.bounced) down.push(c)
      if (lit) { FLAME_AT.x = TORCH.hitL.x; FLAME_AT.z = TORCH.hitL.z; FLAME_AT.k = TORCH.flame }
      const airNow = performance.now(), blown = airNow < OWNER_GRILL.fanUntil || airNow - fanned.current.last < 600
      kindleStep(down, touching.current, lit ? FLAME_AT : null, delta, KINDLED.out, blown ? 1 : 0)
      let red = 0, fresh = 0
      for (const c of on) {
        if (!c.burnt && isRed(c.along)) {
          // (just gone red: it spits; the first of them on a cold hearth, the flames come up over it (item 276's))
          c.burnt = true
          const end = c.along[0] > c.along[2] ? -0.6 : c.along[2] > c.along[0] ? 0.6 : 0
          spit(c.x + Math.cos(c.yaw) * end * c.half, c.y + 0.03 + c.slope * end * c.half, c.z + Math.sin(c.yaw) * end * c.half)
          if (!KINDLED.red) FIRE_FLARE.catch = Math.max(FIRE_FLARE.catch, 0.6)
        }
        if (c.burnt && (c.along[0] >= RED || c.along[1] >= RED || c.along[2] >= RED)) red++
        if (!c.burnt) fresh++
      }
      // (as told to whoever goes by the fire's heat: app/domains/stage, kitchen/torch. No bed to ask yet, the tab taken up again: as it was kept)
      if (on.length || bedSeeded.current) KINDLED.share = litShare(on)
      KINDLED.coldFor = red > 0 || on.length !== KINDLED.laid ? 0 : KINDLED.coldFor + delta
      KINDLED.laid = on.length; KINDLED.red = red; KINDLED.fresh = fresh
    }
    const coalList = coals.current
    for (let ci = 0; ci < coalList.length; ci++) {
      const c = coalList[ci]
      if (!c || !c.g) continue
      // (the glow: black at first, then a deep red creeping in, orange, and the face going grey under it as it kindles)
      if (c.gone) continue
      // (item 1832: not on the fire yet: stood in the crate, or in the irons, which have it where they are (guestbar/coalAct))
      if (c.tongs) continue
      if (c.bounced) {
        // (held by the fire's level: burning on short of its ash, or kindled back to it (fanned up, the level up again); else burning down)
        // (item 1943: only as much of it as is lit burns down; one put out goes on to its ash with the rest of the night's; one that's never caught lies as it was laid)
        c.age = burntOn(c.age, !!c.held && !c.dying, delta * (c.dying ? 1 : !c.burnt ? 0 : c.held ? c.heat : 1), COAL_HOLD_S)
        // (burning down: a stick of binchotan keeps its length and shape as it goes, only a little slimmer, its glow dying back at the end as it
        // greys over with ash and lies there pale until it's pushed out; pushed out by new ones, it crumbles to a puff of ash, fading away in a second and a half)
        const burnt = c.dying ? (c.dyT += delta) / 1.5 : Math.min(1, c.age / COAL_LAST_S)
        if (c.dying) {
          if (c.dyT <= delta) burst(c.x, c.y, c.z)
          // (crumbled away before what lay on it comes down; its ink fading with it: the same instance's, coalLayer)
          const slim = 0.94 - 0.6 * Math.min(1, c.dyT / CLEARED_S)
          c.g.scale.set(slim, 1, slim)
          c.look.left = Math.max(0, 1 - burnt)
        } else {
          const slim = 1 - 0.1 * burnt * burnt
          c.g.scale.set(slim, 1, slim)
        }
        if (c.dying && burnt >= 1) { c.gone = true; c.g.visible = false; restack(); continue }
        // (burnt through near the end of its life, it gives way and breaks, the pieces falling: item 2025, one after another from the tower's top, none
        // from under what still stands on it)
        if (!c.dying && c.age / COAL_LAST_S >= 0.95) {
          if (!c.bears && brokeAgo.current > BREAK_GAP) { brokeAgo.current = 0; breakStick(c); continue }
          c.age = 0.95 * COAL_LAST_S
        }
        // (item 1943: how far it's caught, the whole of it: worked out above with the rest of the bed)
        c.heat = litOf(c.along)
        // (item 1835: how that looks, each bit of it by where it lies in the fire, is coalLayer's: black, catching from its head in, red-hot under
        // a film of ash, the last third of its life the ash taking over as the glow dies back)
        c.look.lit = c.heat
        c.look.spent = Math.max(c.age / COAL_LAST_S, c.dying ? 0.72 + 0.5 * burnt : 0)
      }
      if (c.settled) {
        // (what lay on it comes down as sticks beneath burn away: it gives, slowly at first, then goes, and stops where it lies now)
        if (c.slip) {
          if (slipOn(c.g, c.slip, delta, c.tx, c.top, c.tz, c.qEnd)) c.slip = undefined
          c.x = c.g.position.x; c.y = c.g.position.y; c.z = c.g.position.z
        }
        // (jolted by one landing hard beside it: a little hop, falling back with a smaller bounce or two)
        if (c.hopV || c.hopY) {
          c.hopV = (c.hopV ?? 0) - 9.8 * cdt
          c.hopY = (c.hopY ?? 0) + c.hopV * cdt
          if (c.hopY <= 0) { c.hopY = 0; c.hopV = c.hopV < -0.35 ? -c.hopV * 0.3 : 0 }
          c.g.position.set(c.x, c.y + c.hopY, c.z)
        }
        continue
      }
      if (c.delay > 0) {
        c.delay -= cdt
        c.g.visible = c.delay <= 0
        if (c.delay > 0) continue
      }
      // (item 1832: let go of by the irons, on its way to its place (layOn); by the game's clock, as the hand that let it go is)
      if (c.laid) {
        const l = c.laid, u = Math.min(1, (l.t += tick(delta)) / l.s)
        layOn(c, u)
        if (u >= 1) { c.laid = undefined; c.bounced = c.settled = true; burst(c.x, c.y, c.z); coalClink(0.25); slipTo(c, 0.3) }
        continue
      }
      c.vy -= 9.8 * cdt
      c.x += c.vx * cdt
      c.z += c.vz * cdt
      c.y += c.vy * cdt
      // (tumbling in the air, then turning to the way it lies as it lands)
      if (!c.bounced) { c.rx += c.sx * cdt; c.rz += c.sz * cdt; c.g.rotation.set(c.rx, c.ry, c.rz) }
      else c.g.quaternion.slerp(c.qEnd, Math.min(1, delta * 14))
      if (c.y <= c.ly && c.vy < 0) {
        c.y = c.ly
        if (!c.bounced) burst(c.x, c.y, c.z)
        // (it clatters as it lands: loud on the first strike, softer on the bounce)
        const f = c.force ?? 0
        if (c.vy < -0.4) coalClink(Math.min(1, (-c.vy / 4) * (c.bounced ? 0.5 : 1)))
        // (landing hard, it jolts the sticks lying by it: each hops a little, more the nearer and the harder)
        if (!c.bounced && f > 0.15) jolt(c.x, c.z, f, c)
        c.bounced = true
        if (c.vy < -0.9) { c.vy = -c.vy * (0.3 + 0.3 * f); c.vx *= 0.35 + 0.3 * f; c.vz *= 0.35 + 0.3 * f }
        else { c.vy = 0; c.vx = 0; c.vz = 0; c.settled = true }
      }
      c.g.position.set(c.x, c.y, c.z)
      // (come to rest: the last of the way to where it lies)
      if (c.settled) slipTo(c, 0.14 + 1.6 * Math.hypot(c.x - c.tx, c.y - c.top, c.z - c.tz))
    }
    // (the broken pieces: falling to rest, red where they broke and dying out (it's burnt nearly through), then lying grey until they fade)
    const crumbList = crumbs.current
    let crumbOld = false
    for (let ki = 0; ki < crumbList.length; ki++) {
      const k = crumbList[ki], l = k.lay
      k.age += delta
      // (burning away where it lies: smaller, its underside where it was)
      const left = 1 - 0.28 * Math.min(1, k.age / CRUMB_FADES), at = l.y - CHUNK_R * (1 - left)
      k.m.scale.setScalar(left)
      if (!k.slip) k.m.position.y = at
      else if (slipOn(k.m, k.slip, delta, l.x, at, l.z, k.qEnd, true)) k.slip = undefined
      k.look.spent = CRUMB_SPENT + (1 - CRUMB_SPENT) * Math.min(1, k.age / 14)
      if (k.age > CRUMB_FADES) k.look.left = Math.max(0, 1 - (k.age - CRUMB_FADES) / (CRUMB_GONE - CRUMB_FADES))
      if (k.age > CRUMB_GONE) crumbOld = true
    }
    if (crumbOld) {
      crumbs.current = crumbList.filter((k) => k.age <= CRUMB_GONE)
      restBits(bedNow())
    }
    // (the sticks and the crumbs drawn as they now are, brighter while the fan's on them)
    const blownAt = performance.now()
    coalDraw.draw(coals.current, crumbs.current, delta, blownAt < OWNER_GRILL.fanUntil || blownAt - fanned.current.last < 600)
    // (sparks and ash from the landings: thrown up, falling back, fading out)
    {
      const sp = sparkPts.current
      const pa = sparkGeo.attributes.position as THREE.BufferAttribute, ca = sparkGeo.attributes.color as THREE.BufferAttribute
      const pb = ashGeo.attributes.position as THREE.BufferAttribute, cb = ashGeo.attributes.color as THREE.BufferAttribute
      let ns = 0, na = 0
      for (let i = sp.length - 1; i >= 0; i--) {
        const q = sp[i]
        q.life -= cdt
        if (q.life <= 0) { sp.splice(i, 1); continue }
        if (q.ash) {
          // (a flake of ash (item 242): light, held up by the air, its rise slowed and its fall a slow drift, side to side as it goes)
          const drag = Math.exp(-2.4 * cdt)
          q.vx *= drag; q.vz *= drag
          q.vy = q.vy * drag - 0.55 * cdt
          q.x += Math.sin(q.life * 7 + q.s) * 0.05 * cdt
          q.z += Math.cos(q.life * 5.3 + q.s) * 0.05 * cdt
        } else q.vy -= 3.2 * cdt
        q.x += q.vx * cdt
        q.y += q.vy * cdt
        q.z += q.vz * cdt
        const k = Math.min(1, q.life / 0.5)
        if (q.ash) {
          if (na >= SPARKS) continue
          // (pale grey, catching the light as it turns over; fading out over its last moments)
          const tumble = 0.82 + 0.18 * Math.sin(q.life * 15 + q.s)
          pb.setXYZ(na, q.x, q.y, q.z); cb.setXYZW(na, 0.86 * tumble, 0.84 * tumble, 0.8 * tumble, 0.9 * Math.min(1, q.life / 0.6)); na++
        } else {
          if (ns >= SPARKS) continue
          pa.setXYZ(ns, q.x, q.y, q.z); ca.setXYZ(ns, k, 0.45 * k * k, 0.08 * k ** 3); ns++
        }
      }
      for (let i = ns; i < SPARKS; i++) { pa.setXYZ(i, 0, -9, 0); ca.setXYZ(i, 0, 0, 0) }
      for (let i = na; i < SPARKS; i++) { pb.setXYZ(i, 0, -9, 0); cb.setXYZW(i, 0, 0, 0, 0) }
      pa.needsUpdate = ca.needsUpdate = pb.needsUpdate = cb.needsUpdate = true
    }
    if (!embers.current || !embers.current.length) {
      const found = new Map<THREE.MeshToonMaterial, number>()
      root.traverse((o) => {
        if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshToonMaterial &&
          (o.material.name === 'Ember' || o.material.name === 'Binchotan')) {
          found.set(o.material, o.material.emissiveIntensity)
        }
      })
      embers.current = [...found].map(([mat, base]) => ({ mat, base, color: mat.color.clone() }))
    }
    // (Dish sets every mesh to cast and receive shadows as it loads, so the net's put right here, once it has)
    if (!root.userData.shadowsFixed) {
      const n = root.getObjectByName('GrillNet')
      // (the net a group of its meshes now (its wires a cut-out card of their own material beside the iron's, item 85): every one of them)
      let casts = false
      n?.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.castShadow) casts = true })
      if (n && casts) {
        n.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = false })
        root.userData.shadowsFixed = true
      }
    }
    const target = heatOf()
    // (what's over the fire, counted by index, not a list made of them every frame (item 804); and of it, what's on the fire itself (item
    // 1233): not still being fetched, nor got ready on the board, for the owner (OWNER_GRILL.over); and what's on the big chopping board, raw
    // waiting its turn or being got ready there (OWNER_GRILL.onBoard: he wipes it down only bare))
    // (item 1843: whether what's done on it is left on for him to come back to)
    const fireWaits = fireLeft()
    let over = 0, onTheFire = 0, boardN = 0, ready = 0
    const frameMs = performance.now()
    for (let i = 0; i < pieces.current.length; i++) {
      const p = pieces.current[i]
      // (nor one just ordered, before it's put out on the board, below, this same frame: counted as on the fire, the owner reached for his tongs a frame)
      if (!present(p) || !p.wasPresent || p.collected || p.carried) continue
      if (p.staged) { boardN++; if (!p.fetching && !((p.prepUntil ?? 0) > frameMs)) ready++; continue }
      over++
      if (p.fetching) continue
      if ((p.prepUntil ?? 0) > frameMs) boardN++
      else onTheFire++
    }
    OWNER_GRILL.over = onTheFire
    OWNER_GRILL.onBoard = boardN
    OWNER_GRILL.raw = ready
    OWNER_GRILL.waits = ready + DABBING.line.length + (OWNER_GRILL.done ? 1 : 0)
    PLACE_BUSY.fire = busyOf(onTheFire + boardN)
    // (item 2000: the player at it, from whatever view: something in hand, or food of theirs over the fire and not burnt through, none of what the owner's grilling for himself; item 2028: nor the second cook's, out of its
    // store for him: counted as the player's as it came, he'd wait a quarter of a minute for the hearth by himself)
    let theirs = 0
    // (item 2025: nor his own just out of the stock, on its way to the board)
    const his = SELF_GRILL.on && selfGrill.current.step === 'ask' ? selfGrill.current.id : null
    if (space !== 'open') for (const p of pieces.current) {
      if (present(p) && !p.collected && !p.staged && !p.carried && p.id !== his && p.key !== selfGrill.current.key && !ofTrial(p) && stageOf(p.progress / roast.times[p.id]).until < Infinity) theirs++
    }
    handsTick(space === 'open', !!(drag.current || held.current || scrap.current?.started || shift.current || TORCH.player.held), theirs, frameMs)
    // (the fire's sound: its crackle by how hot, its sizzle by what's over it; loud with the camera near the fire, faint across the room)
    if (active) {
      const snd = fireSound(Math.min(1, target), over)
      const camD = frameCam.position.distanceTo(root.getWorldPosition(FIRE_ROOT_AT))
      fireAmbience(snd.crackle, snd.sizzle, THREE.MathUtils.clamp(1.4 - camD / 12, 0.15, 1), tick(delta), panOf(FIRE_ROOT_AT, frameCam))
    }
    // (the coals' own state eases toward the fire: it comes up as they catch (item 1943: the heat's theirs, a stick at a time: it lagged behind a number that
    // climbed by itself), and dies back slowly as they burn)
    const ease = target > fuel.current ? 0.6 : 0.35
    fuel.current += (target - fuel.current) * Math.min(1, delta * ease)
    const f = fuel.current
    const ash = THREE.MathUtils.smoothstep(0.5 - f, 0, 0.45)
    // (no fire: only a few lumps of grey ash and slag; charcoal is what swells the heap, kindles and glows)
    // (the ash bed stays as it is under the charcoal, lit or not: the first sticks go on over it, and it isn't swapped away)
    const burning = f > 0.02
    // (item 1233: whether it's lit, for the owner: as it's drawn, its coals glowing or grey)
    OWNER_GRILL.lit = burning
    // (the model's own heap of orange lumps is never shown: the bed is the sticks thrown on it, all one kind, and a fire lit with none gets a few laid on it)
    for (let i = 0; i < HEAP_NAMES.length; i++) {
      const o = root.getObjectByName(HEAP_NAMES[i])
      if (o) o.visible = false
    }
    // (as many as the fire's level has burning (item 199: a handful's six or seven under a gauge at half, eighteen's worth). Item 1943: the fire a tab's taken up
    // again with, the only one that comes with no sticks of its own: lying there as they were, burning, or black)
    if (!bedSeeded.current && (fire?.current ?? 0) > 0.02) dropCoals(undefined, Math.max(1, glowingFor(fire?.current ?? f)), 0, KINDLED.share > 0.15 ? 1 : 0)

    for (let i = 0; i < embers.current.length; i++) {
      const e = embers.current[i]
      // no fire, no glow; as the heap kindles its glow goes from a deep red, through orange, toward a yellower white at the full blaze, and it breathes
      const flick = 0.93 + 0.07 * Math.sin(clock * 6.1 + i * 2.3) * Math.sin(clock * 2.7 + i)
      e.mat.emissiveIntensity = e.base * 1.23 * f ** 1.6 * flick
      e.mat.emissive.setRGB(0.55 + 0.45 * Math.min(1, f * 1.3), 0.1 + 0.5 * Math.min(1, f) ** 1.5, 0.02 + 0.18 * Math.min(1, f) ** 3)
      const gain = 1 + ((ASH_GAIN[e.mat.name] ?? 1) - 1) * ash ** 1.5
      e.mat.color.copy(e.color).lerp(ASH_TINT, ash).multiplyScalar(gain)
    }
    if (scannedCount.current !== root.children.length) scan()
    const dt = tick(delta)
    // fanned-up heat burns the coals faster while it lasts (more the hotter it's been fanned), and dies back once the
    // fanning stops
    const fan = fanned.current
    if (fan.pending > 0 && fire) {
      const rise = Math.min(fan.pending, dt * FAN_RISE, Math.max(0, FIRE_FANNED_MAX - fire.current))
      fire.current += rise
      // (fanned, the bed's coals flare at once: the heat with it, as much of them as are lit)
      if (heat) heat.current += rise * KINDLED.share
      fan.extra += rise
      fan.pending -= rise
      if (rise <= 0) fan.pending = 0
    }
    if (fan.extra > 0 && fire) {
      fire.current = Math.max(0, fire.current - dt * FAN_BURN * (fan.extra / FAN_MAX))
      if (performance.now() - fan.last > 600) {
        const back = Math.min(fan.extra, dt * FAN_FADE)
        fan.extra -= back
        fire.current = Math.max(0, fire.current - back)
      }
      if (fire.current <= 0.02) { fan.extra = 0; fan.pending = 0 }
    }
    // (past 100% the coals are going up fast: the more over, the faster they're used up)
    if (fire && fire.current > 1) fire.current = Math.max(1, fire.current - dt * FAN_OVER_BURN * ((fire.current - 1) / (FIRE_FANNED_MAX - 1)))
    // soup going down as it's drunk: the surface sinks into the bowl and narrows with it; a bowl taken off the
    // order comes back full next time
    LIQ.drinks = roast.drinks; LIQ.sips = sips.current; LIQ.dt = dt
    root.traverse(liquidStep)
    LIQ.sips = null
    // seasonings: the one being carried follows the pointer, tipped to pour over the food beneath it (a little
    // sprinkle or drip falls while it's over something); the rest sit in their places, glowing when pointed at
    const d = drag.current
    for (let ti = 0; ti < tools.length; ti++) {
      const t = tools[ti]
      const held = d?.tool === t
      if (held && t.kind === 'salt' && hand.current) hand.current.position.copy(t.node.position).add(HAND_OFFSET)
      const pour = pouring.current?.tool === t ? pouring.current : null
      // (item 1866: in the owner's hand as he seasons with it: put there by Boss, once his hand's drawn)
      if (inHisHand(t)) continue
      if (held && t.kind === 'water' && d!.scoop < 1) {
        // (the dipper first goes down into the bucket and comes up full: down to the water, a dip under it, and up out again)
        d!.scoop = Math.min(1, d!.scoop + dt / 0.55)
        const k = d!.scoop
        const down = Math.sin(Math.min(1, k * 1.25) * Math.PI)
        t.node.position.copy(t.home).add(TOOL_V.set(0, -0.11 * down + 0.06 * Math.max(0, k - 0.6) / 0.4, 0))
        t.node.quaternion.copy(t.homeQ).premultiply(TOOL_Q.setFromAxisAngle(TOOL_TIP, -0.25 * down))
        if (k > 0.45 && dipperWater) { dipperWater.visible = true; dipperWater.scale.setScalar(1) }
        if (Math.random() < dt * 12 * down) emit('water', t.node.position.clone().add(TOOL_V.set(0, 0.02, 0)), 2)
      } else if (held) {
        const dd = d!
        dd.t += dt
        // (the dipper, full, held level so as not to spill until it's let go; the rest tip toward the food they're over, and work it there)
        const want = t.kind === 'water' ? 0 : dd.target ? 1 : 0
        dd.pour += (want - dd.pour) * Math.min(1, dt * 8)
        dd.base.lerp(dd.at, Math.min(1, dt * 14))
        const act = toolAction(t.kind, dd.t)
        t.node.position.copy(dd.base).addScaledVector(act.off, dd.pour)
        t.node.quaternion.copy(t.homeQ).premultiply(TOOL_Q.setFromAxisAngle(
          TOOL_TIP, (t.kind === 'water' ? 0 : 0.2) + dd.pour * (0.9 + act.tilt)))
        // (its grains or drops falling evenly, as fast as it's worked: none while it's only being carried)
        if (t.kind !== 'water' && dd.target) {
          dd.acc += dt * act.rate * dd.pour
          for (; dd.acc >= 1; dd.acc -= 1) emit(t.kind, t.node.position.clone().add(TOOL_V.set(0, -0.05, 0)), 1)
          dd.tick += dt
          if (dd.tick > 0.16) { dd.tick = 0; sprinkleTick(t.kind) }
          // (held over a piece, it goes on every so often: a moment after it's come over the piece, and no sooner after the last time than
          // DAB_EVERY, however the hand wavers between pieces)
          if (dd.on !== dd.target) { dd.on = dd.target; dd.dwell = 0 }
          dd.dwell += dt
          if (dd.dwell >= DAB_FIRST && dd.since >= DAB_EVERY) {
            dd.since = 0
            dabNow(dd.target, t.kind, t.node.position)
            dd.dabbed.add(dd.target)
          }
        } else {
          dd.on = null
          dd.dwell = 0
        }
        dd.since += dt
      } else if (pour) {
        // (pouring: the dipper tips over where it was let go, its water running out in a stream, then it's carried back)
        pour.left -= dt
        const k = 1 - Math.max(0, pour.left) / 0.8
        t.node.position.lerp(pour.at, Math.min(1, dt * 14))
        t.node.quaternion.copy(t.homeQ).premultiply(TOOL_Q.setFromAxisAngle(TOOL_TIP, Math.min(1, k * 2) * 1.9))
        if (k > 0.2 && k < 0.95) emit('water', t.node.position.clone().add(TOOL_V.set(0.03, -0.04, 0.03)), 4)
        if (dipperWater) dipperWater.scale.setScalar(Math.max(0.01, 1 - Math.max(0, k - 0.25) / 0.6))
        if (pour.left <= 0) {
          pouring.current = null
          t.back = 0
          if (dipperWater) dipperWater.visible = false
        }
      } else if (t.back < 1) {
        // carried back home in a little arc
        t.back = Math.min(1, t.back + dt * 2.5)
        t.node.position.lerp(t.home, Math.min(1, dt * 10))
        t.node.quaternion.slerp(t.homeQ, Math.min(1, dt * 10))
        if (t.back >= 1) {
          t.node.position.copy(t.home)
          t.node.quaternion.copy(t.homeQ)
        }
      }
      const lit = active && (held || hoveredTool.current === t ||
        (!!shift.current && carrierOf(t.node.name) === shift.current.key))
      TOOL_LIT.v = lit
      t.node.traverse(toolGlow)
    }
    {
      // (the ledge as one: once it's been still a second where it is, and only while nothing on it is held, pointed at or carried back)
      const L = ledge.current
      const n = nudge('box')
      const key = `${n.x.toFixed(4)},${n.y.toFixed(4)},${n.z.toFixed(4)}`
      if (key !== L.key) { L.copy?.dispose(); L.copy = null; L.key = key; L.since = 0 }
      const still = !d && !pouring.current && !hoveredTool.current && !shift.current && tools.every((t) => t.back >= 1 && !inHisHand(t))
      lidsTouch((d?.tool ?? hoveredTool.current)?.kind, !!d)      // (item 1972)
      if (!L.copy && still && carriers.box && (L.since += dt) > 1) {
        const members = [...carriers.box.map((b) => b.node), ...tools.filter((t) => carrierOf(t.node.name) === 'box').map((t) => t.node)]
        L.copy = ledgeCopy(root, members)
        // (couldn't be made: not tried again till the ledge moves)
        if (!L.copy) L.since = -Infinity
      }
      L.copy?.home(still)
    }
    {
      const { pos, vel, life } = grains
      let any = false
      for (let i = 0; i < GRAINS; i++) {
        if (life[i] <= 0) continue
        any = true
        life[i] -= dt
        vel[i * 3 + 1] -= GRAIN_FALL * dt
        pos[i * 3] += vel[i * 3] * dt
        pos[i * 3 + 1] += vel[i * 3 + 1] * dt
        pos[i * 3 + 2] += vel[i * 3 + 2] * dt
        // (a grain that reaches the table top is gone into it; one that's done is put far out of sight: parked just
        // under the table it would show on the floors, which lie below it)
        if (pos[i * 3 + 1] < 0.004) life[i] = 0
        if (life[i] <= 0) pos.set([0, -1e4, 0], i * 3)
      }
      if (any) grains.geometry.attributes.position.needsUpdate = true
      grains.geometry.attributes.color.needsUpdate = true
    }
    // (the seasoned pieces' bounces run on; the rings spread and fade)
    BOUNCE_DT.v = dt
    bounces.current.forEach(bounceOn)
    for (let k = 0; k < ringObjs.current.length; k++) {
      const ring = ringObjs.current[k]
      if (!ring) continue
      const left = ringLife.current[k]
      ring.visible = left > 0
      if (left <= 0) continue
      ringLife.current[k] = left - dt
      const u = 1 - Math.max(0, ringLife.current[k]) / RING_LIFE
      ring.scale.setScalar(0.6 + u * 1.6)
      ;(ring.material as THREE.MeshBasicMaterial).opacity = 0.75 * (1 - u)
    }
    // the grill net holds a few at a time: hand free spots to waiting pieces, first ordered first
    const spots = netSpots
    if (spots.length) {
      const onNet = (p: Piece) => roast.net?.includes(p.id) && present(p) && !p.collected && !p.staged
      // (one spot, one piece: should two hold the same, the one that's been on longest keeps it and the other waits its turn off the net;
      // and what's done but still lying on it, waiting to be taken to the plating place, keeps its own (item 332))
      // (item 804: the set and the two lists kept and refilled, in the same order and sorted the same way (a stable sort), by index; nothing
      // made for it every frame)
      const taken = NET_TAKEN
      taken.clear()
      const all = pieces.current
      for (let i = 0; i < all.length; i++) { const p = all[i]; if (p.collected && p.netSpot !== null && roast.net?.includes(p.id)) taken.add(p.netSpot) }
      const held = NET_LIST
      held.length = 0
      for (let i = 0; i < all.length; i++) if (onNet(all[i]) && all[i].netSpot !== null) held.push(all[i])
      held.sort(longestOnFirst)
      for (let i = 0; i < held.length; i++) {
        const p = held[i]
        if (taken.has(p.netSpot!)) p.netSpot = null
        else taken.add(p.netSpot!)
      }
      held.length = 0
      for (let i = 0; i < all.length; i++) if (onNet(all[i]) && all[i].netSpot === null) held.push(all[i])
      held.sort(firstOrderedFirst)
      for (let i = 0; i < held.length; i++) {
        const p = held[i]
        const free = netFree(taken, spots.length, !!roast.netWhole?.includes(p.id))
        if (free < 0) break
        p.netSpot = free
        taken.add(free)
      }
      held.length = 0
    }
    const waiting = (p: Piece) => !!roast.net?.includes(p.id) && !p.collected && !p.staged && p.netSpot === null
    // what's waiting on the tray, in the order it arrived
    // (what the chef has brought back to his place: onto the board, from his hands, and prepared there a moment before it can go on;
    // with no chef walking the orders (the shop shut, a phone), what's waiting comes out as it used to)
    const T = CHEF_TRIP
    // (not as the shop's closing, the staff going home: what's taken out of the freezer then would wait for a second cook who never comes for it,
    // and never show (item 124, the owner's, 2026-11-15: "I clicked the fish and it didn't come onto the board"); out on the board at once)
    // (item 2028: nor the shop shut, but for what the second cook's trying out, his alone: that's out of its store in his hands, got ready by him)
    if (space !== 'open') takeForTrial((id) => !!onOrder?.(id))
    const fetchLive = bar && seenLately(T.seenAt) && (space === 'open' ? !SHOP.leaving && !SHOP.closing : trialFetching())
    // (item 1829: once he's turned round to the board with it; it was off his hands and over there by itself as he got to his place. Item 1831: laid
    // down one after another from his hands (inArms), and got ready from when they all lie)
    if (T.phase === 'prepping' && T.keys.length && (T.began >= 0 || !fetchLive)) {
      toTheBoard(pieces.current, trayAt())
      for (const p of T.work) BROUGHT.add(p)
      layFrom(T.work)
      // (item 1829: but what's to be cut, his right hand at the knife already: he's over it with that as it lies)
      if (fetchLive && !atHolder()) T.began += allDown(T.work.length) * paceOfStaff(FETCHER.id)
    }
    if (fetchLive && T.phase === 'prepping') pushInTurn(performance.now())
    // (item 1831: what he has in his hands lies over them, no two in one place, kept clear of the table (inArms))
    const armful = bringArms(dt, (key) => pieces.current.find((p) => p.key === key), heldBox, lyingUnder)
    // (item 1825: what he's at has its rod in the last of his preparing it, by his own time, as he works; by the wall's clock from when he
    // began, at double speed he'd done and was off for the next when the rod went in)
    readyByThemselves(pieces.current, fetchLive, performance.now())
    // (item 1212: no one to fetch it, out on the board at once; the freezer's lid no longer springs up by itself for it, no one at it)
    if (!fetchLive) for (let pi = 0, all = pieces.current; pi < all.length; pi++) { const p = all[pi]; if (p.fetching) { p.fetching = false; p.fresh = true; p.node.userData.shrink = undefined } }
    // (item 1965: and the one the owner's tongs are on their way to, till they have it up: the rest closed up over it as it still lay there)
    const onTray = pieces.current.filter((p) => (p.staged ? !p.fetching : toBeLifted(p)) && present(p) && !p.carried && p.trash < 0)
      .sort((a, b) => a.stagedAt - b.stagedAt)
    // (those on the raw dish don't take a place on the tray; nor the potatoes in their foil, which wait in the basket (item 583))
    const onDish = (p: Piece) => !!roast.rawDish?.items.includes(p.id) && !BROUGHT.has(p)
    const onBoard = onTray.filter((p) => !onDish(p) && !isTuber(p))
    // (the tray takes so many: the rest wait in the fridge, unseen, until there's room)
    const boardSticks = onBoard.filter(inColumn), boardLoose = onBoard.filter((q) => !inColumn(q))
    // (and the rice balls' little dish takes three, round it: the rest wait in the fridge too (the fourth and after stood in a column over
    // its middle, one on another: the owner's "heaped like a mountain", 2026-11-13))
    const onRawDish = onTray.filter(onDish)
    const inFridge = new Set([...boardSticks.slice(TRAY_CAP), ...boardLoose.slice(LOOSE_CAP), ...onRawDish.slice(RAW_DISH_CAP)])
    // (how many are on the board, for the freezer to hold back more while it's full (item 115) and the board to say)
    BOARD.n = onBoard.reduce((n, p) => n + (p.staged ? 1 : 0), 0)
    layBoard(boardSticks.slice(0, TRAY_CAP), boardLoose.slice(0, LOOSE_CAP))

    // ---- the places round the fire (game/fireSlots): each given up as what holds it leaves it, in his hands to the plating place, flying off
    // by itself, done with, or back on the board; every piece, a fish's rod its own or not (held by those without one, a rush's fire was
    // taken up whole by what had long been eaten, and nothing more went on)
    for (let pi = 0, all = pieces.current; pi < all.length; pi++) {
      const p = all[pi]
      if (p.ringSlot === undefined && p.netSpot === null) continue
      const gone = !present(p) || p.trash >= 0 || p.eaten || p.staged || p.fetching ||
        (p.collected && (CHEF_CARRY.key === p.key ? CHEF_CARRY.phase !== 'reach' : p.flight > 0))
      if (gone) { p.ringSlot = undefined; p.netSpot = null }
    }
    // ---- the iron skewers (the owner's: fifty of them, game/skewers): a piece's pushed onto one from the holder in the last of its preparing on
    // the board (none clean: it waits there, said once); pulled out as it lands on its plate (the shop open) into the used tray; its rod drawn
    // growing in as it's pushed through, shrinking out as it's pulled. And how many are on food, for the count; the pool kept whole
    {
      const now = performance.now()
      let inUse = 0
      for (let pi = 0, all = pieces.current; pi < all.length; pi++) {
        const p = all[pi]
        if (!p.sticks.length) continue
        const here = present(p) && p.trash < 0 && !p.eaten
        // (researching, what's on the board is skewered by hand: a clean skewer dragged from the holder onto it (the owner's))
        if (here && toPierce(p, now, space !== 'open' && p.key !== TRIAL.key)) {
          let t = takeSkewer(SKEWERS.s)
          // (the shop shut, the owner on his own: he washes the used ones himself when the holder's empty)
          if (!t && space !== 'open' && SKEWERS.s.dirty + SKEWERS.s.carrying > 0) { SKEWERS.s = washAll(SKEWERS.s); t = takeSkewer(SKEWERS.s) }
          if (t) { SKEWERS.s = t; p.skewerAt = now; pierceSound() }
          else {
            p.prepUntil = Math.max(p.prepUntil ?? 0, now + 800)
            if (now - noSkewerSaid.current > 15000) { noSkewerSaid.current = now; chefSay(L().noSkewer) }
          }
        }
        // (researching too: what's tasted is in the bowl without its skewer (the owner's: no skewer in a bowl or on a plate; one was left
        // lying in the bowl when the food was eaten off it, a taste shown for it))
        // (pulled as it's down where it's going, whatever it's done with: a takeaway's in its box had kept its rod when it wasn't counted here
        // (the owner saw rods on the box))
        if (p.skewerAt !== undefined && p.pullAt === undefined && p.collected && p.flight >= 1 && p.trash < 0 && !p.eaten) {
          p.pullAt = now
          SKEWERS.s = usedSkewer(SKEWERS.s)
          clinkSound()
          // (pulled out by the chef, the food left on the plate, the rod dropped in the used bucket (SkewerStore flies it there))
          // (it flies from where it's drawn out to, once it's out)
          const rod = p.sticks[0]
          if (rod?.parent && PULLED.length < 8) PULLED.push({ from: rod.parent.localToWorld((rod.userData.rodHome as THREE.Vector3).clone().addScaledVector(rod.userData.rodOut as THREE.Vector3, rod.scale.x * PULL_OUT)), at: now + PULL_MS })
        }
        if (here && p.skewerAt !== undefined && p.pullAt === undefined) inUse++
        // (every rod the one standard size (the owner's, 2026-11-11: some long and thick, a week of it): its shape is made for the piece at its
        // home size; however much larger than that the piece is drawn in the world now (its own size, popping in or served, and everything it's
        // in), the rod's taken back by as much: never larger than standard. Smaller (popping in, shrunk away) it goes with the piece, as it did.
        // (it went by the piece's own size against what it was meant to be, and the whole fish, drawn 1.1 to 1.3 as they're served, kept rods
        // to 2 m long))
        const hs = p.node.userData.home?.s as THREE.Vector3 | undefined
        // (read from its world matrix as last drawn: getWorldScale would work the whole chain above it out again, for every piece, every frame)
        const wk = hs && hs.x > 0 ? ROD_WS.setFromMatrixScale(p.node.matrixWorld).x / hs.x : 1
        // (item 1829: in the second cook's hand on its way over to it from the holder)
        if (T.rod === p && T.phase === 'prepping') holdRod(p, T.end, T.way, T.size)
        else drawRod(p, now, wk)
      }
      SKEWERS.inUse = inUse
      const lost = SKEWER_POOL - skewerTotal(SKEWERS.s, inUse)
      if (lost !== 0) SKEWERS.s = { ...SKEWERS.s, clean: Math.max(0, SKEWERS.s.clean + lost) }
    }
    // (how far into their dish each customer is, kept afresh each frame below (bar.ts's EAT_PHASE))
    EAT_PHASE.clear()
    EAT_FEEL.clear()
    sweepMorsels()
    const layNow = performance.now()
    noneDue()
    pieces.current.forEach((p, n) => {
      bindMaterials(p)
      // (item 1669: laid out on its plate once its rod's drawn out of it (or it had none); anywhere else drawn as the model has it)
      stepLay(p, p.container === 'bar' && p.collected && p.flight >= 1 && !p.eaten && p.trash < 0 && !p.stickOnly
        && (p.pullAt !== undefined ? rodClear(layNow - p.pullAt) : p.skewerAt === undefined), dt)
      // (its one ink line shown while its food is)
      if (p.ink && p.inkOf) p.ink.visible = p.inkOf[0].visible
      if (present(p) && !p.wasPresent) {
        // just ordered: it's brought out raw on the tray (the base fish, not on the menu, starts on the fire)
        p.wasPresent = true
        p.node.userData.shrink = undefined
        // (in the open shop: the next one of these ordered, as what dish; item 1837: one made again, as what the one thrown away was)
        const redo = p.node.userData.redo as { want: Piece['want']; at: number } | undefined
        p.node.userData.redo = undefined
        if (redo) p.want = redo.want
        else if (space === 'open') {
          const i = wants.current.findIndex((w) => w.id === p.id)
          p.want = i >= 0 ? wants.current.splice(i, 1)[0] : null
        }
        if (menuIds.has(p.id) && roast.tray) {
          p.staged = true
          p.fresh = true
          // (no place on the grill net while it's on the tray: the net's spots were handed out above, this same frame, to whatever wasn't
          // on the tray or off the fire, this one too the moment it was put out; it kept that spot on the tray, the spot went to the next
          // one (on the tray it holds none), and it went on the net with it, on top of that one: four mochi on one spot in a rush, rice
          // balls one on another (the owner's, 2026-11-13, "heaped like a mountain"))
          p.netSpot = null
          p.stagedAt = redo ? redo.at : ++stageSeq.current
          p.node.userData.asked = minutesNow()
          p.tended = false
          p.prepUntil = undefined
          // (in the open shop the chef goes and gets it: it stays where it's kept till he brings it; else it's out on the board at once)
          p.fetching = fetchLive && !mealFish(p.id) && (space === 'open' || trialsPiece(p.key, p.id))
          if (p.fetching && space !== 'open') p.selfGrill = true
          p.node.userData.onPlate = true
        }
      }
      // (a takeaway's, shut in its box once its lid's on, or gone out with it: not drawn through the lid (it lay over it, the owner saw);
      // drawn again as soon as it's anything else; item 1783: a set's bento has a clear lid, what's in it seen through it till it's taken up:
      // with its lid on it looked empty but for the leaf and the salad)
      const inBox = p.container === 'takeout' && p.collected, lidded = inBox ? readyOrder(p.guest) : undefined
      const boxed = inBox && (p.eaten || (!!lidded && (!lidded.set || !!lidded.taken || !!lidded.gone)))
      // (item 1831: and no steam up through a lid, a set's clear one either (roasting/pops' OneWisp))
      p.node.userData.lidOn = !!lidded
      if (boxed) { p.node.visible = false; p.node.userData.boxed = true } else if (p.node.userData.boxed) { p.node.visible = true; p.node.userData.boxed = false }
      if (!present(p)) {
        // taken off the order: next time it comes back raw, on the tray
        // (sent home to the fire's place but kept at no size, so it isn't seen there for the moment it takes Dish to shrink it away)
        if (menuIds.has(p.id)) p.node.userData.shrink = 0.0001
        p.wasPresent = false
        p.staged = false
        p.fetching = false
        // (and off its skewer: kept, it came back on its next order raw from the freezer with last time's rod through it (the owner saw rods
        // on what was being fetched), and wasn't skewered again at the board)
        p.skewerAt = undefined
        p.pullAt = undefined
        // (nor anyone's but whoever orders it next: the owner's own mark kept, the player's taste of it told him nothing; the cat's, it came back half its size)
        p.selfGrill = undefined
        p.forCat = undefined
        p.homeFlight = 1
        p.unwrapped = false
        p.unwrapT = 0
        p.chefSeasoned = false
        // (item 767: put back like this every frame it's off the order, thirty of the forty a rush: nothing made for it each time (its keys'
        // and its looks' lists, an empty list of steps, every frame for each: some 0.4 MB of garbage a second), the keys walked where they are,
        // the steps' list made anew only when there's something in it)
        for (const k in p.dabs) p.dabs[k as Seasoning] = 0
        if (p.steps.length) p.steps = []
        p.progress = 0
        p.lead = 0; p.turned = false; p.turnT = 0; p.sideSet = false; p.wasDone = p.outOfHeat = false
        p.netSpot = null
        p.ringSlot = undefined
        p.container = null
        p.carried = false
        p.trash = -1
        p.body = null
        for (const k in p.looks) { const u = p.looks[k as keyof Looks]; if (!u) continue; if (typeof u.value === 'number') u.value = 0; else u.value.set(1, 0, 0) }
        p.stickOnly = false
        // (its bitten-away parts back; not the piece itself where it's a single mesh (the daikon, the onion, the mochi): that's Dish's to show
        // or hide, and set shown here every frame it was drawn shrunk to nothing on the net, never ordered)
        for (const m of p.food) if (m !== p.node) m.visible = true
        if (p.bites.uBiteCount.value) {
          p.bites.uBiteCount.value = 0
          for (const { mat, foil } of p.mats) if (!foil && mat.side !== THREE.FrontSide) {
            mat.side = THREE.FrontSide
            mat.needsUpdate = true
          }
        }
        p.landed = -1
        p.via = undefined
        p.small = false
        p.trayAt = undefined
        p.tonged = false
        p.tong = false
        p.collected = false
        p.flight = 0
        p.slot = null
        p.eat = 0
        p.eaten = false
        p.stopAt = undefined
        p.leftWhy = undefined
        p.quit = false
        p.want = null
        p.node.userData.onPlate = false
        p.node.userData.follow = undefined
        p.node.quaternion.copy(p.homeQ)
        p.node.position.copy(p.homeP)
        return
      }
      // eaten and gone (or in the bin): nothing more to work out for it, every frame, however many there have been
      // (and nothing of it left for a server to carry; nor anything left told of one that isn't going through the
      // pass, should the floor have set it down just as it was taken away)
      if (!p.via && SERVICE.delivered.size) SERVICE.delivered.delete(p.key)
      if (p.eaten && p.via) {
        p.via = undefined
        SERVICE.waiting.delete(p.key)
        SERVICE.carried.delete(p.key)
        SERVICE.claimed.delete(p.key)
        SERVICE.delivered.delete(p.key)
        SERVICE.spot.delete(p.key)
      }
      if (p.eaten && p.trash < 0) {
        if (menuIds.has(p.id)) p.node.userData.shrink = 0.0001
        else p.node.scale.setScalar(0.0001)
        return
      }
      const time = roast.times[p.id]
      /** (item 1825) still to be fetched, and in the second cook's hands already */
      let inHand = false
      if (p.trash >= 0) {
        // tossed into the bin: a short arc down into it, and gone
        p.trash = Math.min(1, p.trash + dt / 0.45)
        const k = p.trash
        const into = containerAt('trash')
        into.y += 0.12
        p.node.position.lerpVectors(p.trashFrom, into, k)
        p.node.position.y += Math.sin(k * Math.PI) * 0.12
        if (k >= 1) {
          p.trash = -1
          p.eaten = true
          // it's in the bin now: one more thing lying in it
          trashedRef.current += 1
          setTrashed(trashedRef.current)
          p.slot = null
          p.collected = true
          const burnt = !p.stickOnly
          p.stickOnly = false
          if (burnt && space === 'open') makeAgain(p)
        }
      } else if (p.carried) {
        // (held by the pointer, see haul)
      } else if (p.staged && p.fetching) {
        // (still where it's kept, unseen (inSight, below); then in the chef's hands as he takes it out and carries it back, side by side)
        // (item 1212: out of the freezer, from his hand's coming up out of it with it)
        // (item 1831: each at its place in the armful, turned with him (inArms): they hung in one place at his waist, one through another, and
        // went through the table's front edge as he came up to the board)
        inHand = armful && !!p.node.parent && heldAt(p, p.node.parent, p.node.position)
        if (inHand) {
          p.node.userData.shrink = undefined
          flatQ(p, p.node.quaternion, heldDir())
        }
      } else if (p.staged && onDish(p) && !inFridge.has(p)) {
        // rice balls wait raw on their own little dish, sitting the way they'll go on the net, three round it
        const k = Math.max(0, onRawDish.indexOf(p))
        const a = (k / RAW_DISH_CAP) * Math.PI * 2 + 0.4
        const at = containerAt('rawdish').add(new THREE.Vector3(Math.cos(a) * RAW_DISH_R, 0.05, Math.sin(a) * RAW_DISH_R))
        // (out of the fridge (or just ordered), set straight down in its place, as on the tray)
        if (p.fresh) { p.node.position.copy(at); p.fresh = false } else p.node.position.lerp(at, Math.min(1, dt * 10))
        p.node.quaternion.copy(p.homeQ)
      } else if (p.staged && inFridge.has(p)) {
        // (still in the fridge: set straight down in its spot when it's brought out)
        p.fresh = true
      } else if (p.staged && isTuber(p)) {
        // (item 583, the owner's 「然後這類根莖塊類食物，不應該在生食沾坂上」: a potato or a sweet potato in its foil waits in the bamboo basket by
        // the board, not on the board, where raw fish and meat wait: let go over the basket as it's set out, it drops in and comes to rest
        // there by the basket's own settling (settleBasket), with any roasted ones come back to it; taken from there onto the fire)
        if (!p.body?.live) {
          // (its size as made (Dish's), not as it's drawn this moment: the first of each, waiting unseen till then, was still at nothing, and
          // came to rest as a point, the two firsts one inside the other (the Tester's, item 583))
          const sc = (p.node.userData.home?.s as THREE.Vector3 | undefined) ?? p.node.scale
          const k = onTray.indexOf(p)
          const at = basketAt(0).add(new THREE.Vector3(Math.cos(k * 2.4) * 0.12, 0.3 + (k % 4) * 0.06, Math.sin(k * 2.4) * 0.12))
          // (item 1831: put in by his own hands, let go over its near side (it was gone from his hands and there in the same moment))
          if (layDown(p, dt, at.addScaledVector(LAY_DIR, 0.16), flatQ(p, HELD_Q, STACK_DIR), (k) => 0.12 * Math.sin(Math.PI * k)) >= 1) {
            p.node.position.copy(at)
            flatQ(p, p.node.quaternion, STACK_DIR)
            p.body = { v: new THREE.Vector3(0, -0.4, 0), r: tuberR(p, sc), live: true }
            p.fresh = false
          }
        }
      } else if (p.staged) {
        // waiting raw on the board, in its place there: lying along its long side, which runs across the front, its point away from the cook
        const laid = ON_BOARD_AT.get(p)
        if (laid) {
          const at = trayAt().add(laid.at)
          if (p.fresh) { p.node.position.copy(at); p.node.quaternion.copy(laid.q); p.fresh = false } else if (layDown(p, dt, at, laid.q, laidArc) >= 1) {
            p.node.position.lerp(at, Math.min(1, dt * 10))
            p.node.quaternion.slerp(laid.q, Math.min(1, dt * 10))
          }
        }
      } else if (!p.collected) {
        if (active && !waiting(p) && !p.carried && p.homeFlight >= 1) {
          // (item 1843: what's done, left on for him while he's out, only just goes on, till he's back and has it off; his own fish, the shop shut, till he's back)
          const waits = fireWaits && (space === 'open' || !!p.selfGrill)
          p.outOfHeat = outOfHeat(p.progress / (roast.times[p.id] ?? 1), waits, !!p.outOfHeat && space === 'open')
          const went = dt * roastRate(heatOf()) * leftPace(p.outOfHeat)
          p.progress += went
          // (fat dripping onto the coals as it cooks (item 276): a fatty fish or meat, from a third done on, now and then, a flare of flame
          // under it a moment and the hiss of it; nothing over a bed too low to flame)
          const r = p.progress / (roast.times[p.id] ?? 1)
          // (item 473: standing round the fire on its stick, the flank it shows the coals browns first; turned on its stick half way (a
          // hiss as its paler side meets the heat), the other catches up. What lies on the net, loose in the ash, or swells as it
          // toasts cooks evenly)
          if (p.netSpot === null && !p.loose && !p.puffs.length) {
            FIRE_SIDE.set(-p.node.position.x, -0.25, -p.node.position.z).normalize().applyQuaternion(FIRE_INV.copy(p.node.quaternion).invert())
            if (!p.sideSet) { p.looks.uSide.value.copy(FIRE_SIDE); p.sideSet = true }
            p.lead = flankLead(p.lead, r, went / (roast.times[p.id] ?? 1), SIDE_LEAD, FIRE_SIDE.dot(p.looks.uSide.value) < 0)
            // (item 1829: by the owner's tongs, as soon as he can; by itself, as it did, with nobody at the fire; item 1843: with him out a moment, as late as it can be)
            if (!p.turned && r >= TURN_AT && turnDue(p, r, waits || atHisFire())) turnNow(p)
          }
          // (just right: a hiss, a wisp of its smell off it, a warm glint on it a moment)
          if (!p.wasDone && r >= 1) {
            p.wasDone = true
            flashUntil.current.set(p.key, performance.now() + 650)
            sizzleBurst(p.node.getWorldPosition(SIZZLE_AT), 1)
            WISP_FEED.to?.({ key: `done-${p.key}`, at: [0, 0.05, 0], on: p.node })
          }
          // (item 2024: the fattest of them oftener, and higher (tuning's FLARES))
          const flares = FLARES[p.id] ?? 1
          if (FATTY.test(p.id) && r > (flares > 1 ? 0.15 : 0.33) && r < 1.1 && heatOf() > 0.15 && Math.random() < dt * 0.14 * flares) {
            FIRE_FLARE.fat = Math.max(FIRE_FLARE.fat, (flares > 1 ? 0.8 : 0.55) + (flares > 1 ? 0.2 : 0.45) * Math.random())
            sizzleBurst(p.node.getWorldPosition(SIZZLE_AT), 0.8)
          }
        }
        p.node.quaternion.copy(p.homeQ)
        // (item 1825: and as high as its place has it, the menu's too: Dish had theirs from where they'd stood when the menu was last gone over)
        p.node.position.copy(p.homeP)
        if (p.netSpot !== null) {
          p.node.position.x = spots[p.netSpot][0]
          p.node.position.z = spots[p.netSpot][1]
        }
        if (p.homeFlight < 1) {
          // carried from the tray onto the fire: a little arc to its spot, turning upright onto the stick
          p.homeFlight = Math.min(1, p.homeFlight + dt / 0.6)
          const e = p.homeFlight < 0.5 ? 2 * p.homeFlight ** 2 : 1 - (-2 * p.homeFlight + 2) ** 2 / 2
          const to = new THREE.Vector3(p.node.position.x, p.homeP.y, p.node.position.z)
          p.node.position.lerpVectors(p.fromP, to, e)
          p.node.position.y += Math.sin(p.homeFlight * Math.PI) * 0.35
          p.node.quaternion.slerpQuaternions(p.fromQ, p.homeQ, e)
          if (p.homeFlight >= 1) p.node.userData.onPlate = false
        }
        // (item 473: turned on its stick, half a second, eased; turned, it stays so. Item 1825: where it stands, on its own rod. Item 1829: the way
        // his tongs go round with it; and as far as he has it round just to look at it)
        // (item 2025: up out of the salt by its end in his tongs, turned there, stood back in: a puff of it as it goes in)
        const his = CHEF_TURN.key === p.key, peek = his ? CHEF_TURN.peek : 0
        if (p.turnT > 0 || peek) {
          const was = p.turnT
          if (was > 0 && was < 1) p.turnT = Math.min(1, was + dt / (his && !CHEF_TURN.look ? CHEF_TURN.long : TURN_S))
          turnOnRod(p, roundAt(p.turnT) * Math.PI * (p.turnWay ?? 1) + peek)
          if (his && was < 0.95 && p.turnT >= 0.95) emit('salt', SET_AT.copy(p.homeP).setY(p.homeP.y + 0.05), 6)
        }
        // (left off in the middle of it, it sinks back)
        const up = his ? CHEF_TURN.up : p.up ? Math.max(0, p.up - dt * 0.7) : 0
        if (up || p.up) { p.up = up; p.node.position.y += up }
      } else {
        if (p.flight >= 1) p.landed += dt
        else p.landed = -1
        if (p.flight < 1 && p.flight + dt / FLIGHT_SECONDS >= 1 && !p.eaten) {
          p.landed = 0
          WISP_FEED.to?.({ key: p.key, at: [0, STEAM_FROM, 0], on: p.node })
        }
        // (served at the bar, it waits in the cook's hand by the fire till the customer's plate is set down for it)
        const plateless = p.container === 'bar' && bar && !SERVICE.servers && !p.via && p.flight === 0 && !PLATES_SET.has(p.seat)
        // (served through the plating place: out there till a server takes it, then on the tray with them, then onto the plate)
        if (p.via === 'plated') {
          if (SERVICE.delivered.has(p.key)) {
            SERVICE.delivered.delete(p.key)
            // (its stick left on the plate once it's eaten: cleared with it, into the bin by the sink)
            if (!p.loose && p.skewerAt !== undefined && p.pullAt === undefined) SEAT_STICKS.set(p.seat, (SEAT_STICKS.get(p.seat) ?? 0) + 1)
            if (WHOLE_FISH.has(p.id)) SEAT_BONES.set(p.seat, (SEAT_BONES.get(p.seat) ?? 0) + 1)
            p.fromP.copy(p.node.position)
            p.fromQ.copy(p.node.quaternion)
            // (on the seat's plate as it lies before its customer, turned along their counter (item 228); at its place on it (item 1333))
            seatFoodAt(p.seat, p.spot ?? PLATE_MIDDLE, p.toP)
            if (!p.passQ) p.passQ = p.toQ.clone()
            p.toQ.copy(p.passQ).premultiply(TURN_Q.setFromAxisAngle(UP_AXIS, seatTurn(p.seat)))
            SERVICE.turn.delete(p.key)
            SERVICE.spot.delete(p.key)
            // (its spot is kept as where it is from the bar (the frame below puts it there each frame): moved to the plate, or it went back to
            // the plating place every frame, and lay there, on the plating place, while its customer's plate went out empty (the owner saw two skewers
            // left on the board))
            p.local.copy(p.toP).sub(containerAt('bar'))
            p.via = undefined
            // (on the plate already, the plate put down: there at once (item 203: its flight restarted at 0.6, it jumped up 0.43 off the plate
            // as the server set it down, and dropped back))
            p.flight = 1
            // (and steaming, as its customer has it before them (item 1831: only at the plating place, before))
            WISP_FEED.to?.({ key: `seat-${p.key}`, at: [0, STEAM_FROM, 0], on: p.node })
            // (item 2024: the lobster, the kinki: they've a word for it, and those by them look round at it (guestbar/treatServed); at their meal till it's eaten, not till the last of it's begun (seenState))
            const whose = p.guest
            if (TREAT_IDS.has(p.id)) treatServed({ dish: p.id, name: nameOf(p.id), guest: whose, seat: p.seat, at: p.node.getWorldPosition(SIZZLE_AT), near: guests.current, lang,
              where: (id) => { const g = guests.current.find((x) => x.id === id); return !g || !atMeal(seenState(g.state, g.leftAt !== undefined)) ? 'gone' : SEATS_SAT.has(g.seat) ? 'here' : 'off' },
              whole: () => p.guest === whose && !p.eaten && p.eat < 0.3 })
          } else if (SERVICE.carried.has(p.key)) {
            // (on the server's tray, where they hold it: its spot moved with it, as above; the bar hands it in its own frame)
            // (item 1133: and noted, for the server's frame to move it on with its plate this frame (CARRIED_NODES))
            CARRIED_NODES.set(p.key, p.node)
            // (item 1831: this frame's slid along with the kitchen since (item 1678): it was left out here, and what a server carried hung in the
            // air 20 cm to the side of its plate)
            p.fromP.copy(SERVICE.carried.get(p.key)!).sub(FIRE_SHIFT).sub(KITCHEN_SLID)
            p.toP.copy(p.fromP)
            // (and turned as its plate's turned, set down before its customer (item 228))
            if (!p.passQ) p.passQ = p.toQ.clone()
            p.toQ.copy(p.passQ).premultiply(TURN_Q.setFromAxisAngle(UP_AXIS, SERVICE.turn.get(p.key) ?? 0))
            p.local.copy(p.toP).sub(containerAt('bar'))
            p.flight = 1
          } else if (p.readyAt === undefined) {
            // (held by the fire: a slot on the plating place, and a plate in it, asked for again; with the owner at the grill, only once his
            // hands are free, and then he takes it there (it flew over by itself, the owner saw: the head chef takes everything off the fire))
            // (with him away from it (washing up by hand, tasting, a drink), it waits by the fire till he's back (item 203: it went over to the
            // plating place by itself, through the air, nobody at the fire))
            const owner = atHisFire() && !dueLong(OWNER_DUE, SEEN.ms)
            if (owner && CHEF_CARRY.key === null && !turnsFirst() && !OWNER_GRILL.late && !dabOn(DABBING) && !ownerBows() && plateReady(p)) takeUp(p, 'toPlate')
          } else if (!SERVICE.claimed.has(p.key) && PLATING.slots[p.readyAt]?.seat !== p.seat) {
            // (its slot taken up, or freed, without it: it goes to a slot of its own again, from where it is)
            p.readyAt = undefined
            SERVICE.waiting.delete(p.key)
            p.fromP.copy(p.node.position)
            p.fromQ.copy(p.node.quaternion)
            p.flight = 0
            plateReady(p)
          } else if (p.flight >= 1) {
            p.small = true
            // (on the tray by the fire it isn't on its plate yet (item 317): the server claims it once the tongs have put it there)
            if (p.trayAt === undefined && !p.tong && !SERVICE.waiting.has(p.key) && !SERVICE.claimed.has(p.key)) SERVICE.waiting.set(p.key, p.seat)
          }
        }
        const held = p.via === 'plated' && p.readyAt === undefined
        if (!plateless && !held) p.flight = Math.min(1, p.flight + dt / (p.tong ? TONG_LIFT_S : FLIGHT_SECONDS))
        if (!p.body?.live) {
          const e = p.flight < 0.5 ? 2 * p.flight * p.flight : 1 - (-2 * p.flight + 2) ** 2 / 2
          // (its spot follows the plate or dish if that's been dragged somewhere; on the tray, the tray (item 317))
          const row = p.trayAt !== undefined || p.container?.startsWith('bowl') ? IN_ROW.get(p) : undefined
          // (moved along the row for another (item 1831))
          if (row && row.x !== row.to) row.x += THREE.MathUtils.clamp(row.to - row.x, -dt * ROW_SLIDE, dt * ROW_SLIDE)
          if (row) rowSpot(p, p.toP)
          else if (p.container) p.toP.copy(containerAt(p.container)).add(p.local)
          p.node.position.lerpVectors(p.fromP, p.toP, e)
          // (a little arc through the air; lifted in the tongs, a low one)
          p.node.position.y += Math.sin(p.flight * Math.PI) * (p.tong ? 0.12 : 0.45)
          p.node.quaternion.slerpQuaternions(p.fromQ, p.toQ, e)
          // (landed on a plate (or in a takeaway's box): its own underside put on the plate's face, so a thick fish doesn't sink through it
          // and a thin slice doesn't hover over it (they were all set at one height: the owner saw both). Every frame, from how far its lowest
          // point is under its origin for the way it's turned (measured again only when it's turned or sized otherwise): measured once for
          // where it was and put into its spot, the correction was lost at the plating place, whose spots are given afresh each frame at
          // one height, and it was never measured again there: a thick fish sank into its plate and a slice of fillet hovered over it
          // (item 258, the owner's 「2倍速看，時常有這問題」))
          // (and on the open shop's tray, on its rack (item 317): what waits there for its plate, and what's kept warm on it)
          const onTray = p.trayAt !== undefined || (space === 'open' && !!p.container?.startsWith('bowl'))
          if (p.flight >= 1 && (p.container === 'bar' || p.container === 'takeout' || onTray) && p.node.parent) {
            // (and the face it rests on: the plate's own surface under it (or what it lies on there), found by a ray straight down onto the
            // plates as they're drawn (bar.ts's PLATE_FACES) and the other pieces lying on them, where it is, and again each second (what
            // it lay on eaten from under it); none under it (a takeaway's box, the table's top): from its spot's height as before (item
            // 258: worked out from its spot's height for the plates before item 228's, it rested 3 cm over the new ones' faces)
            const nowMs = performance.now()
            // (and with gravity (item 271, the owner's: 「我覺得你對食物要考究一下，應該會有重力」): what holds it up either side of it, across
            // the plate (the way things lie side by side on it), measured too: one side on the plate and the other on the piece beside it, or
            // against the rim, it rolls over about its length to lie on both, its lower side on what's under it; it hung level over
            // whatever was highest under its middle)
            const across = REST_ACROSS.copy(PLATING_FRAME.across)
            if (p.readyAt === undefined && p.seat !== undefined && p.seat >= 0) across.applyAxisAngle(UP_AXIS, seatTurn(p.seat))
            // (measured again only when what's under it may have changed: where it is, the plates drawn, and each piece lying at the same place at
            // the bar, where it is (to 2 mm), how big and how it's rolled; or after REST_STALE (item 374: three rays every second for every piece
            // on the bar, against every plate and every piece on it, whatever had changed: three's triangle tests the most garbage the shop made,
            // 100 MB the half minute in a rush))
            const carried = SERVICE.carried.has(p.key)
            const rx = carried ? TRAY_SPOT : Math.round(p.local.x * 1000), rz = carried ? TRAY_SPOT : Math.round(p.local.z * 1000)
            let sig = 0
            if (p.container === 'bar' && !onTray) {
              sig = PLATE_FACES.size
              // (only those carried as it is or not: one on a tray rests on nothing on the bar, nor one on the bar on anything on a tray. On a
              // tray only which are on it with it: what's on its plate was laid there before it was picked up and stays so till it's set down,
              // and the pieces on a tray, each a little rolled and turned as the tray turns, measured one another again and again by where
              // they were)
              for (const q of pieces.current) {
                if (q === p || q.container !== p.container || q.seat !== p.seat || (q.flight ?? 0) < 1 || q.eaten || !q.node) continue
                if (SERVICE.carried.has(q.key) !== carried) continue
                const at = q.node.position
                sig = (Math.imul(sig, 31) + (q.hid ??= ++REST_HID)) | 0
                if (carried) continue
                sig = (Math.imul(sig, 31) + Math.round(at.x * 500) * 3 + Math.round(at.y * 500) * 5 + Math.round(at.z * 500) * 7) | 0
                sig = (Math.imul(sig, 31) + Math.round(q.node.scale.x * 200) + Math.round((q.restFace?.roll ?? 0) * 100) * 11) | 0
              }
            }
            const rf = p.restFace
            const anew = !rf || rf.on !== p.container || rf.x !== rx || rf.z !== rz || rf.sig !== sig || nowMs - rf.t > REST_STALE
            if (p.container === 'bar' && !onTray && (anew || (carried && nowMs - rf!.t > TRAY_REST_MS))) {
              const par = p.node.parent
              const under: THREE.Object3D[] = [...PLATE_FACES]
              for (const q of pieces.current) if (q !== p && q.container === p.container && (q.flight ?? 0) >= 1 && !q.eaten && q.node) under.push(q.node)
              const faceAt = (side: number) => {
                // (from over the middle of what's drawn of it, not its origin, which can be at a stick's end: from there the ray found the
                // fish beside it, and it hung over the plate on that)
                REST_RAY.ray.origin.copy(par.localToWorld(LOW_AT.set(p.node.position.x + (p.restDrop?.cx ?? 0), p.node.position.y + 0.25, p.node.position.z + (p.restDrop?.cz ?? 0)).addScaledVector(across, side * REST_SIDE)))
                // (item 1133: on a tray, nothing over where it is: lifted onto the tray off the plating place, it went down past the plates still
                // lying there, and the ray down from over it found one of those first, 0.17 over its own plate: it rose off its plate that much till
                // it was measured again, a tenth of a second on)
                const hit = REST_RAY.intersectObjects(under, true).find((h) => drawnUp(h.object) && (!carried || par.worldToLocal(LOW_AT.copy(h.point)).y <= p.node.position.y + 0.01))
                return hit ? par.worldToLocal(LOW_AT.copy(hit.point)).y : null
              }
              const mid = faceAt(0)
              if (!anew && rf) {
                // (on a tray, a while on: its middle alone, what it rests on moved as much as that did; kept from here as a height over its
                // spot where it is now)
                if (mid !== null && rf.mid !== null && rf.face !== null) rf.face += mid - rf.mid
                if (mid !== null) { rf.mid = mid; rf.base = p.toP.y }
                rf.t = nowMs
              } else {
                const l = faceAt(-1), r = faceAt(1)
                const roll = l !== null && r !== null ? THREE.MathUtils.clamp(Math.atan2(r - l, 2 * REST_SIDE), -0.4, 0.4) : 0
                // (rolled, it lies on its lower side's support: the lower of either side's, or its middle's if a side found nothing)
                const low = Math.min(...[l, r, mid].filter((v): v is number => v !== null))
                p.restFace = { on: p.container, x: rx, z: rz, sig, t: nowMs, face: Number.isFinite(low) ? (roll ? low : mid ?? low) : null, roll, base: p.toP.y, mid }
              }
            }
            const roll = p.container === 'bar' && !onTray ? p.restFace?.roll ?? 0 : 0
            if (roll) p.node.quaternion.premultiply(REST_ROLL.setFromAxisAngle(REST_LONG.crossVectors(across, UP_AXIS).normalize(), roll))
            // (its lowest point for the way it lies now, rolled or not: measured again only when that changes)
            const r = p.restDrop
            if (!r || r.s !== p.node.scale.x || r.q.angleTo(p.node.quaternion) > 1e-3) {
              p.node.updateWorldMatrix(true, true)
              // (only what's drawn of it: the model's own bamboo stick is kept, hidden (the rod drawn is the game's), and a box round all of
              // it put that hidden stick's foot on the plate, the fillet itself 4 cm over it)
              let low = Infinity
              REST_BOX.makeEmpty()
              p.node.traverseVisible((o) => {
                const m = o as THREE.Mesh
                const a = m.isMesh ? (m.geometry?.attributes?.position as THREE.BufferAttribute | undefined) : undefined
                if (!a) return
                for (let i = 0; i < a.count; i++) { LOW_AT.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld); low = Math.min(low, LOW_AT.y); REST_BOX.expandByPoint(LOW_AT) }
              })
              if (low === Infinity) low = new THREE.Box3().setFromObject(p.node).min.y
              // (and where the middle of what's drawn of it is, from its origin, for the rays above)
              const mid = REST_BOX.isEmpty() ? null : p.node.parent.worldToLocal(REST_BOX.getCenter(LOW_AT))
              const cx = mid ? mid.x - p.node.position.x : 0, cz = mid ? mid.z - p.node.position.z : 0
              low = p.node.parent.worldToLocal(LOW_AT.set(0, low, 0)).y
              p.restDrop = { q: p.node.quaternion.clone(), s: p.node.scale.x, drop: p.node.position.y - low, cx, cz }
            }
            // (on a tray, kept as a height over its spot as the tray moves on)
            const kept = p.container === 'bar' && !onTray ? p.restFace : undefined
            const face = (kept && kept.face !== null ? kept.face + (kept.x === TRAY_SPOT ? p.toP.y - kept.base : 0) : null) ?? p.toP.y - (p.container === 'takeout' ? 0.04 : 0.023)
            p.node.position.y = face + 0.003 + p.restDrop!.drop
          }
          if (p.flight >= 1 && inBasket(p)) {
            // let go above the basket: size the ball from the potato's two shorter axes
            p.body = { v: new THREE.Vector3((Math.random() - 0.5) * 0.3, -0.4, (Math.random() - 0.5) * 0.3), r: tuberR(p, p.node.scale), live: true }
          }
        }
        // (no bar drawn, on a phone: what's served is carried off to the customers, who are on the 2D board; and with
        // the shop shut there's no bar at all, so nothing left served on it hangs in the air where it was)
        if (!bar && p.container === 'bar') p.node.visible = p.flight < 1
        if (space !== 'open' && p.container === 'bar') p.node.visible = false
      }

      // browning, then a slow char: black patches spread across the texture and the whole piece darkens,
      // deepening the longer it's left on
      const r = p.progress / time
      const charred = THREE.MathUtils.smootherstep(r, CHAR_START, CHAR_FULL)
      // (item 473: its two sides' own doneness, the shader browning and charring each by its own; its fat's shine from a third done,
      // going as it dries past done; item 1831: neither side drawn burnt while the piece as a whole is still done, however far ahead of it)
      const atMost = Math.max(r, SIDE_MOST)
      p.looks.uChar.value = 0
      p.looks.uCookA.value = THREE.MathUtils.clamp(r + p.lead, 0, atMost)
      p.looks.uCookB.value = THREE.MathUtils.clamp(r - p.lead, 0, atMost)
      p.looks.uOil.value = THREE.MathUtils.smoothstep(r, 0.3, 0.9) * (1 - THREE.MathUtils.smoothstep(r, 1.8, 2.6)) * (FATTY.test(p.id) ? 1 : 0.4)
      // (the grill's marks come on as it browns: none raw, full by the time it's done)
      if (p.looks.uSear) p.looks.uSear.value = THREE.MathUtils.smoothstep(r, 0.25, 0.9)
      // mochi on the net swells up as it toasts, and breathes a little while it's still over the coals
      if (p.puffs.length) {
        const puff = THREE.MathUtils.smoothstep(r, 0.55, 1.15)
        const breathe = p.collected ? 0 : Math.sin(performance.now() / 380 + p.copy) * 0.05 * puff
        for (let mi = 0; mi < p.puffs.length; mi++) p.puffs[mi].morphTargetInfluences![0] = Math.min(1, puff + breathe)
      }
      // (raw to done its sides' own colour now, the shader's; past done the whole of it darkening as before)
      if (r < 1) tint.copy(DONE_TINT)
      else tint.copy(DONE_TINT).lerp(BURNT_TINT, charred * 0.6)
      tint.multiplyScalar(underLamp(p.id, Math.hypot(p.node.position.x, p.node.position.z), HEARTH_LAMP.k, HEARTH_LAMP.fire))
      const glow = hovered.current === p || (flashUntil.current.get(p.key) ?? 0) > performance.now()
      // potatoes keep their foil in the ash, and in the basket till they're clicked. (item 1831: and set on its plate for a customer, it's opened
      // there: they were served, and eaten, shut in it, a grey lump on a plate.) Opened, the sheet's folded back and stays cupped round its foot
      // (it swelled, faded and fell away through the basket before)
      if (p.container === 'bar' && p.flight >= 1) p.unwrapped = true
      // (item 1824: in a takeaway's box out of it altogether: shut in it, its twisted top stood up through the lid)
      const bare = p.container === 'takeout' && p.flight >= 1
      if (p.unwrapped) p.unwrapT = Math.min(1, p.unwrapT + dt / 0.7)
      const opened = p.unwrapped && p.unwrapT > 0.05
      for (let mi = 0; mi < p.mats.length; mi++) {
        const { mat, mesh, base, emissive, foil, show, eye } = p.mats[mi]
        // (hide the mesh rather than the material, so its ink outline goes with it; what it rests on its plate by measured again)
        const was = mesh.visible
        if (show) mesh.visible = !bare && opened === (show === 'open')
        if (show === 'open' && opened) mesh.scale.setScalar(0.86 + 0.14 * THREE.MathUtils.smoothstep(p.unwrapT, 0.05, 0.6))
        if (show && mesh.visible !== was) p.restDrop = undefined
        if (!foil && !eye) mat.color.copy(base).multiply(tint)
        mat.emissive.copy(emissive)
        if (glow) mat.emissive.add(HOVER_GLOW)
      }
      // burnt food shrivels a little. Menu items get their scale from Dish's pop-in, which applies this factor;
      // the base fish has no pop-in, so set it directly.
      let shrink = (1 - 0.08 * THREE.MathUtils.smoothstep(r, 1.8, CHAR_FULL)) * (p.forCat ?? 1)
      // being eaten, a mouthful at a time: on each bite the piece is lifted a little as if picked up, a chunk with
      // tooth-marked edges disappears from the end, and it settles back while it's chewed (阿姆阿姆). On a skewer
      // only the food goes and the bare stick is left lying on the plate
      // (the boss come over to taste it: the bites begin; if he can't get there, it's eaten anyway after a while)
      if (p.awaitBoss && (BOSS_TASTE.arrived || performance.now() - p.awaitBoss > 6000)) {
        p.byBoss = BOSS_TASTE.arrived
        p.awaitBoss = 0
        p.eat = 0.0001
      }
      if (p.eat > 0 && !p.eaten && !p.stickOnly && !p.quit) {
        // (item 1530: a customer's at the bar not while they're off their stool, at the fridge or the toilet: it lies as it is till they're
        // back (it went on being bitten, a bite at a time, with nobody at it; game/guests/stay))
        const atBar = p.container === 'bar' && !p.byBoss
        // (item 1565: nor while they're taking their chopsticks up off the rest or laying them down (game/guests/chopHold): a moment, the bite
        // taken once they're in the hand; item 1870: nor with the shared soy or seven spice in it)
        // (item 1947, the owner's 「明明是在喝飲品，但食物卻在減少」: a customer's by the mouthfuls they take of it (game/guests/meal), one portion after another, each
        // up off the plate in their tips and bitten there (roasting/morsel); it was all gone in eight seconds from its first moment, whatever their hands were at)
        const had = hadAtOnce.current.size > 0 && hadAtOnce.current.delete(p)
        const meal = !had && atBar && bar && space === 'open' && p.guest >= 0 ? MEALS.get(p.guest) : undefined
        if (meal && meal.piece !== p.key) beginMeal(p, meal)
        const theirs = !!meal && meal.piece === p.key
        if (had) p.eat = 1
        else if (theirs) p.eat = eatPiece(p, p.guest, meal!)
        else if (!meal) p.eat = eatenAfter(p.eat, dt, atBar ? GUEST_EAT_SECONDS / (SHOP.hurry ? 4 : 1) : p.byBoss ? TASTE_S : EAT_SECONDS, atBar && p.guest >= 0 && (SAY_SEATED.away(p.guest) || chopsMoving(CHOP_HOLDS.get(p.guest)) || DASHING.has(p.guest)))
        // (item 1553) a customer who won't finish it: put down at the bite they stop at, what's left of it lying on the plate (game/guests/
        // leftovers) till they're up from their place (counted for it then, below)
        const quits = atBar && p.stopAt !== undefined && (meal ? theirs && p.eat < 1 && meal.of === null && p.eat >= p.stopAt - 1e-3 : p.eat >= p.stopAt)
        if (quits) { if (meal) putDown(p, p.guest, meal); p.eat = p.stopAt! }
        const phase = p.eat * BITES_PER_PIECE
        const feel = feelOf(p.id, r > CHAR_START + 0.2)
        if (p.container === 'bar' && p.guest >= 0 && !p.byBoss && (theirs || (!meal?.piece && phase >= (EAT_PHASE.get(p.guest) ?? 0)))) { EAT_PHASE.set(p.guest, phase); EAT_FEEL.set(p.guest, feel) }
        const wanted = meal ? 0 : p.byBoss ? tasteBites(p.eat, BITES_PER_PIECE) : Math.min(BITES_PER_PIECE, Math.floor(phase + 0.35))
        while (p.bites.uBiteCount.value < wanted) {
          takeBite(p)
          // (the owner's own taste: bitten off at his mouth, and he's chewing)
          if (p.byBoss) { bitten(BOSS_TASTE.mouth, feel); BOSS_TASTE.chewing = true }
        }
        // (item 1933: each mouthful of his chewed and swallowed (game/guests/chew), heard as his teeth meet; his chopsticks up to his mouth for each bite.
        // It was a crunch a bite and a munch every quarter second, whatever it was, his jaw and his hand on beats of their own)
        if (p.byBoss) {
          BOSS_TASTE.lift = tasteLift(p.eat, BITES_PER_PIECE)
          const beat = munch(BOSS_TASTE.mouth, dt)
          if (beat) tasteHeard(beat, BOSS_TASTE.mouth.feel, p.node.getWorldPosition(SIZZLE_AT))
        }
        // (only what's eaten off your own plate hops up to be bitten: at the bar it's the customer you see eating, so
        // the piece just lies there getting smaller)
        if (!p.body?.live && p.container !== 'bar') {
          const lift = Math.max(0, Math.sin(Math.min(1, (phase % 1) * 1.6) * Math.PI))
          p.node.position.y += 0.06 * lift
          p.node.rotateOnWorldAxis(STACK_DIR, -0.12 * lift)
        }
        // (the boss's: up out of the bowl to his chopsticks' tips, held there as he eats it (item 112: he tastes with a bowl and chopsticks);
        // his hand till he's got them out)
        const hand = p.byBoss && !BOSS_TASTE.tipOn ? room.getObjectByName('BossHandR') : null
        if (p.byBoss && p.node.parent && (BOSS_TASTE.tipOn || hand)) {
          const to = p.node.parent.worldToLocal(BOSS_TASTE.tipOn ? BOSS_TASTE.tip.clone() : hand!.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.08, 0)))
          // (item 2024: an empty shell's put back down in it once the last of its meat's in his mouth)
          p.node.position.lerp(to, THREE.MathUtils.smoothstep(p.eat, 0, 0.15) * (SHELLED.has(p.id) ? 1 - THREE.MathUtils.smoothstep(p.eat, 0.76, 0.94) : 1))
        }
        if (quits) {
          p.quit = true
          // (and now and then why, as they put it down (data/lines' LEFT_LINES); not while they're off their stool)
          const why = p.leftWhy ?? null
          if (p.guest >= 0 && !SAY_SEATED.away(p.guest) && saysLeft(why, Math.random())) onSay?.('guest', leftLine(lang, p.guest, why), p.guest)
        } else if (p.eat >= 1) {
          // (he's had it: what he thinks of it, then off back to his round)
          const shell = SHELLED.has(p.id) && p.guest < 0 && !!p.container?.startsWith('bowl')
          if (p.byBoss) { BOSS_TASTE.verdict = TRIAL.now && p.key === TRIAL.key ? TRIAL.now.score : tasteOf(p); BOSS_TASTE.chewing = false; BOSS_TASTE.lift = 0 }
          // (a whole fish eaten off its bones: they're left in the bowl, a few lying about it one over another)
          if (p.byBoss && WHOLE_FISH.has(p.id)) {
            const k = ++bonesSeq.current
            const at = bowlAt().add(new THREE.Vector3(Math.cos(k * 2.4) * 0.035, 0.055 + ((k - 1) % 3) * 0.012, Math.sin(k * 2.4) * 0.035))
            setBones((all) => [...all.slice(-2), { key: k, at: at.toArray() as [number, number, number], yaw: k * 1.9 }])
          }
          if (!p.node.userData.byGuest) BOSS_TASTE.at = null
          p.byBoss = false
          // (what an AI customer eats fills their stomach, not yours)
          // (item 1360: nor what the owner grilled himself to try: his, not the player's tasting)
          if (!p.node.userData.byGuest && !p.selfGrill) onEat?.(p.id, tasteOf(p), { doneness: p.progress / roast.times[p.id], dabs: { ...p.dabs }, steps: [...p.steps] })
          // (item 2024: a lobster's shell's left in the bowl, with nothing in it, as a stick is)
          if (shell) p.stickOnly = true
          else if (p.sticks.length && p.pullAt === undefined) {
            p.stickOnly = true
            for (const m of p.food) m.visible = false
          } else {
            p.eaten = true
            p.slot = null
          }
        }
      }
      // (item 1831, the owner's 「看起來太虛、小小的，比例很不真實」: as big on its plate, on the tray by the fire and at the plating place as it
      // is over the fire (BAR_FOOD_SCALE); it came down to a half or two thirds of that on its way there)
      // (item 1333: or as much smaller as its plate needs (servedFit), and as an order's plate too full for all of it at its size has it (crowd))
      // (in a takeaway's box smaller than on a plate: a whole saury lies in its main cell's length (item 331))
      // (and on the open shop's tray, kept warm there (item 317), as what waits there for its plate)
      if ((p.container === 'bar' || p.container === 'takeout' || (space === 'open' && p.container?.startsWith('bowl'))) && p.collected) {
        const plated = p.container === 'takeout' ? BAR_FOOD_SCALE
          : BAR_FOOD_SCALE * (p.crowd ?? 1) * servedFit(p, menuIds.has(p.id) ? (p.node.userData.home as { s?: THREE.Vector3 } | undefined)?.s : undefined)
        // (item 1732: as the owner sets it down there in his tongs, down to it with his setting it down (userData.placeK): at the fire's size
        // to the last, it came down in its box 86 cm off where his tongs could get to)
        const flown = Math.max(p.flight, (p.node.userData.placeK as number | undefined) ?? 0)
        // (item 1783: in a takeaway's box as big as the room its place there has, p.crowd: serveTo's)
        shrink *= (p.small ? plated : THREE.MathUtils.lerp(1, plated, THREE.MathUtils.smoothstep(flown, 0, 1))) * (p.container === 'takeout' ? TAKEOUT_FOOD * (p.crowd ?? 1) : 1)
      }
      // (item 1947: nor what's all up in a customer's hand, the last of it or a rice ball: drawn there)
      const unseen = !inSight(p, inHand, waiting(p) || inFridge.has(p)) || offPlate(p)
      if (unseen) shrink = UNSEEN
      const bounce = bounces.current.get(p)
      if (bounce !== undefined) shrink *= 1 + BOUNCE * Math.sin(Math.PI * bounce)
      // (and out of sight in this very frame: Dish has already sized it, by last frame's shrink, and what's just been ordered stood whole at the
      // fire for that one frame, a blink of it with every order)
      if (menuIds.has(p.id)) { p.node.userData.shrink = shrink; if (unseen) p.node.visible = false }
      else p.node.scale.setScalar(shrink)

      // tags sit above the food, staggered over three heights so neighbouring tags don't overlap
      const a = anchors.current[p.key]
      if (a) {
        a.position.copy(p.node.position)
        a.position.y += (p.loose ? 0.2 : 0.32) + (n % 3) * 0.15
      }
    })

    if (roast.basket) settleBasket(dt)
    // (item 1831: the second cook's hands with what he's laying down (inArms))
    layHands(dt)

    // AI simulation: the chef works the grill, customers order and eat
    // the plating place's slots: how many of each one's pieces are flying to it and are down on it (GuestBar3D sends a server once it's all there); one
    // left with nothing (its customer gone, what was on it binned) freed, its plate back on the stack
    if (space === 'open') for (let k = 0; k < READY_SLOTS; k++) {
      const sl = PLATING.slots[k]
      if (!sl) continue
      let flying = 0, landed = 0, onTray = 0
      for (let qi = 0, all = pieces.current; qi < all.length; qi++) {
        const q = all[qi]
        if (q.via !== 'plated' || q.readyAt !== k || q.eaten || q.trash >= 0 || SERVICE.claimed.has(q.key) || SERVICE.carried.has(q.key)) continue
        // (one just set down by the tongs is still theirs this frame (item 317): it's waiting for its server from the next, and the plate
        // taken up in between went without it; item 1831: nor one the owner's just set down or that's just landed: a server stood there waiting took
        // its plate up that same frame, and it went out after it by itself, 5 to 10 s later)
        if (q.flight >= 1 && !q.tong && (q.trayAt !== undefined || SERVICE.waiting.has(q.key))) landed++
        else flying++
        if (q.trayAt !== undefined) onTray++
      }
      sl.flying = flying
      sl.landed = landed
      sl.onTray = onTray
      if (!flying && !landed) {
        if (sl.plate) putKinds(PLATING.clean, [sl.kind ?? 'round'])
        PLATING.slots[k] = null
      }
    }

    // (the server's tongs by the tray, lifting what's on it onto its plate (item 317)); and how much is on it, for the stock's tableware tab
    tongStep(dt)
    KAKUBAT.out = space === 'open'
    {
      let n = 0
      if (space === 'open') for (let qi = 0, all = pieces.current; qi < all.length; qi++) { const q = all[qi]; if (!q.eaten && q.trash < 0 && (q.trayAt !== undefined || (q.keepWarm && q.collected && q.container?.startsWith('bowl')))) n++ }
      KAKUBAT.n = n
    }

    // (item 1562: the skewers on the fire or waiting for it, as runChef's fire tending counts them: 單多, for the torch; and the sticks on
    // the bed, for where it's played: the list itself, never copied)
    {
      TORCH.coals = coals.current
      let n = 0
      if (space === 'open') for (let qi = 0, all = pieces.current; qi < all.length; qi++) { const q = all[qi]; if (present(q) && !q.loose && !q.eaten && q.trash < 0 && !q.collected) n++ }
      TORCH.load = n
    }
    // (what the owner's hands are at over his fire: a piece carried in his tongs (roasting/tongsCarry), one turned over where it stands, or looked at
    // (turnOver), something put on one (handDabs); and where he stands to it, in the world, and how, for Boss.tsx)
    const fr = fireFrame.current
    if (fr) {
      const C = CHEF_CARRY, G = OWNER_GRILL, all = pieces.current, now = performance.now()
      const torch = C.key === TORCH_KEY, there = atHisFire()
      G.top = fr.localToWorld(TOP_AT.set(0, 0, 0)).y
      G.looking = false
      TONGS_AIM.aim = false; TONGS_AIM.holding = false
      teethNow(fr, dt)
      // (item 1562: the torch in his hands (kitchen/torch holds them with TORCH_KEY, no piece's): left to it, where he stands, turns and leans too)
      if (torch || !there) { leaveOff(); leaveTurn() }
      if (!torch) { G.beat.id = null; G.beat.wind = 0; G.handY = NaN }
      const p = C.key && !torch ? pieceByKey(all, C.key) : undefined
      // (gone meanwhile, or nobody to carry it: let go of, it goes on by itself)
      if (C.key && !torch && (!p || !present(p) || p.eaten || p.trash >= 0 || !there)) dropIt(p)
      else if (p) {
        // (its own flight held still meanwhile; not once it's set down (item 1829: till he was back up from it, so a finished one on its plate already went
        // there again by itself, from the fire))
        if (C.phase !== 'back') { if (C.kind === 'toFire') { p.homeFlight = 0; p.node.userData.onPlate = true } else p.flight = 0 }
        // (the one he's just turning over seen to first)
        if (CHEF_TURN.key !== null && (CHEF_TURN.phase === 'twist' || !CHEF_TURN.look)) { p.node.position.copy(C.from); p.node.quaternion.copy(C.fromQ) }
        else {
          leaveTurn()
          C.t += dt
          // (where it's going: its place in the fire (on the net, if it's one for the net), or where it lands at the plating place)
          if (C.kind === 'toFire') SET_AT.set(p.netSpot !== null ? spots[p.netSpot][0] : p.homeP.x, p.homeP.y, p.netSpot !== null ? spots[p.netSpot][1] : p.homeP.z)
          else if (p.container) SET_AT.copy(containerAt(p.container)).add(p.local)
          else SET_AT.copy(p.toP)
          // (item 1831: onto its plate, the tray or into its box as high as it'll lie there: to its spot's height it went half into the plate and the table's
          // top, and came up out of them after)
          // (item 1995: the cat's fish on the cat's plate as high as it's to lie there already)
          if (C.kind === 'toPlate' && C.phase !== 'back' && p.container !== 'cat') {
            const at = p.key + (C.phase === 'place' ? ' down' : '')
            if (SET_DOWN.key !== at) { SET_DOWN.key = at; SET_DOWN.y = lieAt(p, SET_AT, p.toQ) }
            SET_AT.y = SET_DOWN.y
          }
          // (at the size it's drawn this frame, the menu's too (Dish has theirs in its own))
          const made = menuIds.has(p.id) ? (p.node.userData.home as { s?: THREE.Vector3 } | undefined)?.s : undefined
          if (made) p.node.scale.copy(made).multiplyScalar((p.node.userData.shrink as number | undefined) ?? 1)
          const went = carryInTongs(p, SET_AT, C.kind === 'toFire' ? p.homeQ : p.toQ, all, containerAt)
          // (item 2025: held over the tower's flames, its skin spitting, they up at the fat of it)
          if (SEARING.on === 'over' && SEARING.key === p.key) {
            if (C.t === 0) { sizzleBurst(p.node.getWorldPosition(SIZZLE_AT), 1); WISP_FEED.to?.({ key: 'sear', at: [0, 0.05, 0], on: p.node }) }
            FIRE_FLARE.fat = Math.max(FIRE_FLARE.fat, 0.75)
          }
          if (went === 'none') dropIt(p)
          else if (went === 'set') {
            // (it's where it goes now: on the fire it begins to cook, a puff of ash and sparks where the skewer goes in; on the plating place it
            // lands (the steam, the plate's count))
            if (C.kind === 'toFire') { p.homeFlight = 1; p.node.userData.onPlate = false; SET_AT.y += 0.05; emit('salt', SET_AT, 8) } else p.flight = 0.999
          }
        }
      }
      // (nothing of that for them to do: what he's to put on one with his hand first, then one that's due to be turned, or that one first if it's waited
      // long; a look at another now and then)
      const free = there && !torch && C.key === null && CHEF_TURN.key === null && !ownerBows(), fans = now < G.fanUntil, pierces = now < G.pierceUntil
      const dabs = handDabs(fr, dt, free && !G.fanning && !fans && !pierces && (DABBING.now !== null || !turnLate()), there, lotOn, tools, drag.current?.tool ?? null, farOn)
      if (free) {
        if (dabs || fans || pierces) { leaveOff(); if (fans && !dabs) lookIn(fr) }
        // (item 1843: wanted elsewhere, none of them only looked at; and after a while none turned over either)
        else if (!dueLong(OWNER_DUE, SEEN.ms)) nextTurn(all, containerAt, dt, (space === 'open' || SELF_GRILL.on) && !DABBING.line.length && !isDue(OWNER_DUE, SEEN.ms), roast.times)
      }
      if (!torch) {
        let at = C.phase !== 'idle'
        if (CHEF_TURN.key !== null) at = turning(fr, all, containerAt, dt, turnNow) || at
        if (!at && !(at = homeward(fr, dt))) { C.lean = 0; C.hold = false }
        if (!G.looking && there) glance(fr, all, dt)
        G.on = at
        fr.localToWorld(G.stand.copy(C.stand)); fr.localToWorld(G.face.copy(C.face))
        G.lean = C.lean
        G.hold = C.hold
      }
      // (item 1843: whether there's anything of it for him to see to yet, a job waiting for him to be off on it (OWNER_DUE))
      if (!ai || !active) G.done = G.late = false
      G.toDo = there && (C.key !== null || (CHEF_TURN.key !== null && !CHEF_TURN.look) || DABBING.now !== null || now < Math.max(G.dabUntil, G.fanUntil, G.pierceUntil) || G.done)
    }
    // (item 1360: the shop shut, now and then the owner grills himself a fish to try)
    if (active) {
      selfClock.current += dt
      if (selfClock.current > 0.3) { trialTick(selfClock.current, space === 'open'); selfClock.current = 0; hoursOn()
        // (item 2028: asked for each time round (lightUp), the torch: with a dish being tried out it wasn't looked at, so once he'd lit the evening's fire he was taken to be at it still, and the fish got ready before then was never put on)
        const salts = lastHandful()
        if (!lightUp() && !salts) runSelfGrill()
        tellCold()
      }
    }
    if (ai && active) {
      // (item 1775, the owner's 「好比放說，供完神桌的酒後」: a buff the player brings on told the frame it changes, its card up at once, not at
      // the next round of customers (up to 0.8 s on))
      const told = CROWD_TOLD
      if (told.blessed !== blessed || told.music !== MUSIC.on || told.crew !== CROWD.crewFull || told.menu !== CROWD.menu || told.day !== SHOP.day) tellCrowd()
      aiClock.current += dt
      chefClock.current += dt
      // (item 1829: his hands free, at once for one that can't wait)
      // (item 1858: his next thing sooner with a lot waiting, as his hands are)
      // (item 1965: and his hands come free of what was in them, his next look soon after)
      const full = CHEF_CARRY.key !== null || turnsFirst()
      if (chefFull.current && !full) chefClock.current = looksSoon(chefClock.current, chef.pace * hurry())
      chefFull.current = full
      if (chefClock.current > chef.pace * hurry() || (OWNER_GRILL.late && CHEF_CARRY.key === null && !turnsFirst())) {
        chefClock.current = 0
        runChef()
      }
      // (item 1844: the orders' turn come among what the second cook's at on his own: sent now, not as the grill looks round next; and back from them,
      // how many still wait looked at again, before he takes up the next thing)
      if (FETCHER.go) { FETCHER.go = false; sendCook(true) }
      else if (FETCHER.sent && CHEF_TRIP.phase === 'idle') { FETCHER.sent = false; if (seenLately(FETCHER.lone)) sendCook(false) }
      if (aiClock.current > 0.8) {
        aiClock.current = 0
        runGuests()
      }
    }

    // smoke rises once food over the coals starts to cook through (fat and juices dripping onto the charcoal):
    // none from a bare fire, more with every done piece, most when it's charring
    // (from four tenths cooked, as the fat begins to run (item 242: from seven, the fire stood smokeless half the evening, fish on it))
    if (smoke) {
      let s = 0
      let b = 0
      for (let pi = 0, all = pieces.current; pi < all.length; pi++) {
        const p = all[pi]
        if (!present(p) || p.collected || waiting(p)) continue
        const r = p.progress / roast.times[p.id]
        // (pale smoke while it cooks; once it's burning there's only the black. Item 1655: the fattier the more (game/world/air's smokeOf))
        s += THREE.MathUtils.smoothstep(r, 0.4, 1.05) * 0.32 * smokeOf(p.id) * (1 - THREE.MathUtils.smoothstep(r, 1.8, 2.2))
        // food left to burn sends up thick black smoke
        b += THREE.MathUtils.smoothstep(r, 2.0, 2.8) * 0.45
      }
      const glow = Math.min(1, heatOf() * 1.5)
      smoke.current += (Math.min(1, s) * glow - smoke.current) * Math.min(1, dt * 0.8)
      if (blackSmoke) blackSmoke.current += (Math.min(1, b) * glow - blackSmoke.current) * Math.min(1, dt * 0.6)
      // (item 1655: and into the room's air, what isn't drawn up the hood (game/world/air; the hood's own steps it, decor/hearthLamp))
      AIR.pale = smoke.current
      AIR.black = blackSmoke ? blackSmoke.current : 0
    }

    since.current += delta
    if (since.current < 0.25) return
    since.current = 0
    // keep as many plates out as the food on them needs (always at least one)
    let need = 1
    let needBaskets = 1
    let needDishes = 1
    const cap = basketHolds()
    for (let pi = 0, all = pieces.current; pi < all.length; pi++) {
      const p = all[pi]
      // (what's served at the bar has a slot too, but it's the customers' and needs no plate out by the fire)
      if (p.slot === null || p.eaten || !present(p) || p.container === 'bar' || p.container?.startsWith('bowl')) continue
      if (inBasket(p)) needBaskets = Math.max(needBaskets, Math.floor(p.slot / cap) + 1)
      else if (onDish(p)) needDishes = Math.max(needDishes, Math.floor(p.slot / roast.dish!.capacity) + 1)
      else need = Math.max(need, Math.floor(p.slot / PER_PLATE) + 1)
    }
    if (need !== plateCount) setPlateCount(need)
    if (needBaskets !== basketCount) setBasketCount(needBaskets)
    if (needDishes !== dishCount) setDishCount(needDishes)
    // skewers off the fire (for the fire's limit), and potatoes still around (for the basket's)
    let off = 0, loose = 0
    for (let pi = 0, all = pieces.current; pi < all.length; pi++) {
      const p = all[pi]
      if ((p.collected || p.staged) && present(p) && !p.loose) off++
      if (inBasket(p) && present(p) && !p.eaten) loose++
    }
    if (off * 1000 + loose !== lastOff.current) {
      lastOff.current = off * 1000 + loose
      onOffFire?.(off, loose)
    }
    // (the progress tags worked out only while they're shown (by hand at the fire; item 2000: from any view, while it's used): with the shop open they aren't, and each piece passing a
    // step redrew the whole kitchen, several times a second, for tags nobody saw)
    if (!active || !showsProgress(modeOf(ai, research), hands)) {
      if (lastTags.current !== '[]') {
        lastTags.current = '[]'
        setTags([])
      }
      return
    }
    const next: { key: string; id: string; name?: string; state: TagState }[] = []
    for (let pi = 0, all = pieces.current; pi < all.length; pi++) {
      const p = all[pi]
      if (!present(p) || p.collected || p.staged || (roast.net?.includes(p.id) && p.netSpot === null)) continue
      const r = p.progress / roast.times[p.id]
      const s = stageOf(r)
      next.push({ key: p.key, id: p.id, name: p.want?.name, state: { stage: s.key, label: s.label, pct: Math.round(Math.min(1, r) * 20) / 20 } })
    }
    const k = JSON.stringify(next)
    if (k !== lastTags.current) {
      lastTags.current = k
      setTags(next)
    }
  })

  const byKey = (key: string) => pieces.current.find((p) => p.key === key)
  if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __pieces: pieces, __collect: collect, __moved: moved, __servedFit: SERVED_FIT_BY_ID, __servedLie: SERVED_LIE_BY_KEY, __setLaid: SET_LAID, __setSizeOf: boxSize, __platingFrame: PLATING_FRAME,
    __table: () => containerKeys().map((k) => ({ k, at: containerAt(k).toArray().map((v) => +v.toFixed(3)), r: footprint(k) })) })

  // (the crew at their places, and their figures: made once for the crew there is (item 374: made in the drawing, their places' ways new
  // arrays each time, every one of them and all they hold were drawn again with every redraw of the fire, 7 times a second))
  // (item 1393: whoever's on the day's list, the shop's own second cook among them with none hired (App's, game/staff/handover); one of them
  // off today finishes what they're at and walks out)
  const crewWalks = useMemo(() => crewPlaces(crew).map(({ m, at, yaw, way, seat }, i, all) => (
    <CrewWalk key={m.id} id={m.id} role={m.role} at={at} yaw={yaw} way={way} seat={seat} round={m.role === 'chef' || m.role === 'sous'} off={!!m.off}
      fetcher={m.role === 'chef' && !m.going && all.findIndex((x) => x.m.role === 'chef' && !x.m.going) === i}
      helper={m.role === 'chef' && !m.going && all.findIndex((x) => x.m.role === 'chef' && !x.m.going) === i}>
      <BlobShadow r={0.17} /><StaffFigure id={m.id} role={m.role} look={m.look} seated={!!seat} swaps={m.role === 'chef' || m.role === 'sous'} />
    </CrewWalk>
  )), [crew])
  return (
    <>
      {Array.from({ length: plateCount }, (_, n) => (
        <WhenHeld key={n} holds={() => holds(`plate-${n}`)}><Plate container={`plate-${n}`} position={plateAt(n).toArray() as [number, number, number]} /></WhenHeld>
      ))}
      {roast.basket && Array.from({ length: basketCount }, (_, n) => (
        <Basket key={n} container={`basket-${n}`} position={basketAt(n).toArray() as [number, number, number]} />
      ))}
      {roast.dish && Array.from({ length: dishCount }, (_, n) => (
        <WhenHeld key={n} holds={() => holds(`dish-${n}`)}><SideDish container={`dish-${n}`} position={dishAt(n).toArray() as [number, number, number]} /></WhenHeld>
      ))}
      <TasteBowl container="bowl-0" position={bowlAt().toArray() as [number, number, number]} open={space === 'open'} />
      <ServeTongs />
      {/* (a whole fish's bones in the bowl, once eaten: clicked, into the bin with the rest) */}
      {bones.map((b) => (
        <group key={b.key} position={b.at} rotation-y={b.yaw} scale={BONE_SCALE} {...BONES_TIP}
          onClick={(e) => { e.stopPropagation(); if (locked) return; setBones((all) => all.filter((x) => x.key !== b.key)); trashedRef.current += 1; setTrashed(trashedRef.current); clinkSound() }}>
          <mesh geometry={BONES_GEO} material={BONE_MAT} />
          <mesh geometry={HEAD_GEO} material={BONE_MAT} />
        </group>
      ))}
      {/* the takeaway box, while one's being packed (game/takeout) */}
      {space === 'open' && <TakeoutBox at={() => containerAt('takeout')} />}
      {space === 'open' && <SetBoxes at={() => containerAt('takeout')} />}
      {/* (item 2025: the iron frame, the salt in it, the air pipe, the guard) */}
      <Suspense fallback={null}><EditBlock><HearthBed /></EditBlock></Suspense>
      <Suspense fallback={null}><EditBlock><HearthTools /></EditBlock></Suspense>
      <EmberBed fuel={fuel} />
      {/* (the sticks on the fire, their ink, and the crumbs they break into: a few instanced meshes, written each frame) */}
      <primitive object={coalDraw.group} />
      {/* (round, both (item 242: squares they were, the ash 5 cm grey tiles): the sparks hot dots, the ash small soft flakes) */}
      <points geometry={sparkGeo} frustumCulled={false}><pointsMaterial map={SOFT_DOT} size={0.02} vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></points>
      <points geometry={ashGeo} frustumCulled={false}><pointsMaterial map={SOFT_DOT} size={0.022} vertexColors transparent depthWrite={false} toneMapped={false} /></points>
      {shards.map((sh) => (
        <mesh key={sh.id} position={[sh.x, sh.y, sh.z]} rotation={[-Math.PI / 2, 0, sh.r]}>
          <circleGeometry args={[sh.s, 3]} /><meshToonMaterial color="#efece4" side={THREE.DoubleSide} />
        </mesh>
      ))}
      <Decor held={held} lanternAt={containerAt('lantern').toArray() as [number, number, number]} fanAt={fanAt().toArray() as [number, number, number]} />
      {active && decorTip && (
        <Html position={decorTip === 'fan' ? (fanAt().add(new THREE.Vector3(0, 0.3, 0)).toArray() as [number, number, number]) : [DECOR.crate.at[0], 0.5, DECOR.crate.at[1]]}
          center zIndexRange={zr(30, 10)} style={NO_POINTER}>
          <span className="tool-tag">{decorTip === 'fan' ? tl(lang, '團扇', 'うちわ', 'Fan') : tl(lang, '備長炭', '備長炭', 'Charcoal')}<small>{decorTip === 'fan' ? tl(lang, '拿到火上來回搧', '火の上であおぐ', 'Fan it over the fire') : KINDLED.red > 0 ? tl(lang, '拖到火上添炭', '火へドラッグして足す', 'Drag it onto the fire') : tl(lang, '拖進爐裡，再用噴燈點火', '炉に入れて、ガストーチで点火', 'Drag it in, then light it with the gas torch')}</small></span>
        </Html>
      )}
      {roast.tray && <Tray container="tray" position={trayAt().toArray() as [number, number, number]} />}
      {/* (the iron skewers' holder by the board and their used tray by the plating place) */}
      {roast.tray && bar && <group scale={SKEWER_SCALE}><SkewerStore lang={lang} byHand={space !== 'open'} yaw={Math.atan2(LAY.x, LAY.z)}
        holderAt={skewerHolderAt().divideScalar(SKEWER_SCALE).toArray() as [number, number, number]}
        usedAt={skewerUsedAt().divideScalar(SKEWER_SCALE).toArray() as [number, number, number]} /></group>}
      {/* (edit mode's boxes for what the nudge moves: an unseen block the size of each, in a group the edit moves; the pieces themselves follow by the nudge) */}
      {roast.tray && <EditProxy id="cutboard" label="大砧板" at={containerAt('tray')} size={[TRAY_W, 0.12, TRAY_D]} yaw={-Math.atan2(STACK_DIR.z, STACK_DIR.x)} />}
      {carriers.box && <EditProxy id="seasoning" label="調味架" at={containerAt('box').add(new THREE.Vector3(0, -0.12, 0))} size={[LEDGE_L, 0.42, 0.22]} yaw={-Math.atan2(STACK_DIR.z, STACK_DIR.x)} />}
      {/* (item 1972: the lids of the seasonings on it: on them with the shop shut, hung under its front edge while they're in use) */}
      {carriers.box && <LedgeLids at={containerAt('box')} yaw={-Math.atan2(STACK_DIR.z, STACK_DIR.x)} />}
      {carriers.bin && <EditProxy id="bucket" label="水桶" at={containerAt('bin')} size={[BIN_R * 2, 0.45, BIN_R * 2]} yaw={0} />}
      {roast.basket && <EditProxy id="basket" label="竹簍" at={containerAt('basket-0')} size={[BASKET_R * 2 * BASKET_SIZE, 0.14 * BASKET_SIZE, BASKET_R * 2 * BASKET_SIZE]} yaw={0} />}
      <EditProxy id="tastebowl" label="試吃碗" at={containerAt('bowl-0')} size={[BOWL_R * 2, BOWL_RIM, BOWL_R * 2]} yaw={0} />
      {roast.trash && <EditProxy id="trash" label="廚餘桶" at={containerAt('trash')} size={[TRASH_R * 2, 0.4, TRASH_R * 2]} yaw={0} />}
      {roast.rawDish && <EditProxy id="ricedish" label="飯糰小碟" at={containerAt('rawdish')} size={[DISH_R * 2, 0.06, DISH_R * 2]} yaw={0} />}
      {/* (the table, the crew and the bar stay where they were drawn: the fire and all round it stand FIRE_SHIFT along from them, to the table's middle) */}
      <group position={[-FIRE_SHIFT.x, 0, -FIRE_SHIFT.z]}>
      {/* (the table stands in edit mode's way: the pieces behind it and under it aren't chosen or lit through it (item 162)) */}
      <EditBlock><CookTable floor={!bar} /></EditBlock>
      {/* (item 1539: the order printer and its ticket rail on the table before the second cook's board) */}
      {bar && <OrderRail lang={lang} />}
      {/* (the crew keep their own places on the kitchen floor: carried back by the shift) */}
      <group ref={fireFrame} position={[FIRE_SHIFT.x, 0, FIRE_SHIFT.z]}>
      {/* the owner: at his grill while the shop's shut; open, his chef has the grill and he stands along the aisle from it, keeping an eye  (he fades himself out of the way when he stands between the camera and what it looks at: Boss.tsx) */}
      {bar && (<>
        <BossSpot open={space === 'open'} lang={lang} />
        {/* (his futon, the nights he's too tired for the stair, and his way to it (item 444); item 2000: called down as the player sets to at the hearth from another view too) */}
        <BossBedWays open={space === 'open'} research={research || hands} />
        <Suspense fallback={null}><BossFuton /></Suspense>
        {/* (and the notch's wooden step he and his cook stand on) */}
        <NotchStep />
        <NotchStep id="soustep" label="三廚木台階" node="SousStep" at={SOUS_STEP_AT} yaw={SOUS_STEP_YAW} />
        {/* (item 1562: the cassette torch on the table by his notch, taken up with the shop busy and the fire slow to catch) */}
        <Suspense fallback={null}><Torch fire={fire} heat={heat} lang={lang} /></Suspense>
        {/* (item 1732: the owner's good tongs' rest on the table at his right, the tongs on it when they're not in his hand) */}
        <Suspense fallback={null}><BossTongs lang={lang} /></Suspense>
        {/* (the staff's outfits drawn a moment under the notch's floor as the shop loads: their programs made then, not as they first walk in) */}
        <Suspense fallback={null}><group position={CHEF_AT}><StaffWarm /></group></Suspense>
      </>)}
      {(space === 'open' || crewIn) && bar && crewWalks}
      </group>
      {bar && <Bar />}
      </group>
      {/* (the rice balls' own little dish, set out while some wait raw on it) */}
      {roast.rawDish && (
        <WhenHeld holds={() => holds('rawdish') || pieces.current.some((q) => q.staged && !q.fetching && !!roast.rawDish?.items.includes(q.id) && !BROUGHT.has(q) && present(q))}>
          <SideDish container="rawdish" position={containerAt('rawdish').toArray() as [number, number, number]} />
        </WhenHeld>
      )}
      {/* (the floor's bin by the cook a food-waste bin now (the owner's, 2026-11-10): the woven basket's on the bar for the customers) */}
      {roast.trash && <FoodWasteBin container="trash" position={containerAt('trash').toArray() as [number, number, number]} />}
      {fireHint > 0 && (
        // where carried food can be set down: the fire bed glows
        <mesh rotation-x={-Math.PI / 2} position-y={SALT.y + 0.012}>
          <ringGeometry args={[0.18, RING_CLEAR - 0.18, 64]} />
          <meshBasicMaterial color="#ff8a1e" transparent opacity={fireHint === 2 ? 0.5 : 0.22} depthWrite={false} />
        </mesh>
      )}
      {/* salt is taken with the fingers: a pinching hand follows the pinch while it's carried */}
      {saltInHand && (
        <group ref={hand}>
          <Html center zIndexRange={zr(40, 30)} style={NO_POINTER}><PinchHand /></Html>
        </group>
      )}
      <points geometry={grains.geometry} material={grainMaterial} frustumCulled={false} renderOrder={3} />
      <SaltSnow />
      {Array.from({ length: RINGS }, (_, k) => (
        <mesh key={`ring${k}`} ref={(m) => { ringObjs.current[k] = m }} visible={false} rotation-x={-Math.PI / 2} renderOrder={4}>
          <ringGeometry args={[0.07, 0.085, 32]} />
          <meshBasicMaterial transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {active && tasteTip && (
        <Html position={tasteTip.at} center zIndexRange={zr(35, 25)} style={NO_POINTER}>
          <span className="taste-tip">美味 <b>{tasteTip.taste}</b></span>
        </Html>
      )}
      <PopWords />
      {active && toolLabel && (
        <Html position={toolLabel.at} center zIndexRange={zr(30, 10)} style={NO_POINTER}>
          <span className="tool-tag">{tipIn(toolLabel.kind === 'water' ? '水（退火用）' : TOOL_NAMES[toolLabel.kind], lang)}<small>{tipIn(toolLabel.kind === 'water' ? '拖至炭火／爐心' : '拖到食物上', lang)}</small></span>
        </Html>
      )}
      <Wisps />
      {active && showsProgress(modeOf(ai, research), hands) && tags.map(({ key, id, name, state }) => (
        <group key={key} ref={(g) => { anchors.current[key] = g }}>
          <Html center zIndexRange={zr(30, 10)}>
            <button type="button"
              className={`roast-tag roast-${state.stage}${hoveredKey === key ? ' roast-tag-lit' : ''}${research ? '' : ' is-far'}`}
              aria-label={`${roast.names[id]}${tl(lang, '，', '、', ', ')}${state.label}${tl(lang, '，點一下放到盤子上', '、クリックで皿へ', '. Click to plate it')}`}
              onClick={() => { const p = byKey(key); if (p) collect(p) }}>
              <svg className="roast-ring" viewBox="0 0 20 20" aria-hidden="true">
                <circle cx="10" cy="10" r="8" className="roast-ring-track" />
                <circle cx="10" cy="10" r="8" className="roast-ring-fill" pathLength={100}
                  strokeDasharray={`${state.pct * 100} 100`} />
              </svg>
              <span className="roast-name">{name ?? roast.names[id]}</span>
              <span className="roast-state">{state.label}</span>
            </button>
          </Html>
        </group>
      ))}
    </>
  )
}
