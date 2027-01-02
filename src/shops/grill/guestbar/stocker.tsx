import { memo, useEffect, useMemo, useRef } from 'react'
import { getClock, minutesNow } from '@/ui/kit/clockStore'
import { BOX_SHEETS, TISSUE } from '@/game/stock/tissues'
import { drinksToOrder, ROLL_LOW, stockerChore, type StockChore } from '@/game/stock/stocker'
import { bagGoes, bagOut, binToEmpty, sortOut, type BinKind, type Recyclable } from '@/game/service/bins'
import { BIN_BAG } from '@/game/stock/consumables'
import { ROLL, SOAP, SOAP_FULL, SOAP_REFILL_AT, topUp, TOWEL, TOWEL_FULL, TOWEL_REFILL_AT } from '@/game/guests/washroom'
import { useFrame, useThree } from '@react-three/fiber'
import { Html } from '@/scene/interact/Html'
import * as THREE from 'three'
import { delayOf, NOD_S, paceOf } from '@/game/staff/commute'
import type { Said } from '@/game/staff/crewActs'
import { DOOR_SHOVE_S, DOOR_SHOVED, doorShoveBeat } from '@/game/world/slideDoor'
import { makeTrip, mayTurnBack, offTrip, tripStep, turnBack, turnClear, turnToward, type Trip } from '@/shops/grill/staff/commuteWalk'
import { STAFF_IDLE, STOCK_TILL, idleTick, paceOfStaff } from '@/game/world/shopState'
import { StaffFigure, TRAY_AT as HELD_AT } from '@/scene/people/StaffFigure'
import { BlobShadow } from '@/scene/effects/BlobShadow'
import { mergedAway } from '@/scene/render/worldMerge'
import { STORE_PASS, BASKETS, askedLeft, atSinkBins, DRINK_ASK, sinkBinsBusy } from '@/shops/grill/bar'
import { binAtClose, CLOSE_BIN_HOLD_MIN, CLOSE_BIN_WAIT_MIN } from '@/game/service/closeUp'
import { BAG_STEP, bagGoesOut, bagWaits } from '@/game/service/closing'
import { worldMark } from '@/scene/render/hiddenMatrices'
import { activityOf, type Look as StaffLook } from '@/data/staff'
import { useBinBags } from '@/shops/grill/kitchen/Sink'
import { LATE_IN, LODGERS, ON_DUTY, SHOP, STAFF_SAY, clockIn, comeInNow, goneHome } from '@/game/world/shopState'
import { newRoll } from '@/game/guests/restroom'
import { GRILL_SCALE, bathAfterWork, FIGURES, aisleCornerOf, aisleOf, DRAWER_HELD, SHOP_PURSE, STOCKER_WC, SUPPLIES, setTissues, tissuesAt, KITCHEN_ROUTE, SINK_BIN, AISLE, SEATS_TAKEN, BAR_GATES, TOILETS, DRINK_BACK, FRIDGE, FRIDGE_STATE, FRIDGE_REARS, placesOf, FRIDGE_UNITS, farOf, fridgesOf, storeOf, STORE_STATE, gateOf, toiletsOf, alongPath, doorOf, crewOutOf, pathLength, seatsOf, type Counter, genkanY, FRIDGE_GAP } from '@/shops/grill/bar'
import { caseCost, emptyFillable, emptyGaps } from '@/game/stock/drinkStock'
import { buyPhase } from '@/game/stock/usePace'
import { drinksComing, orderDrink } from '@/shops/grill/stock/onOrder'
import { NO_POINTER, zr } from '@/scene/interact/htmlProps'
import { DOOR_BOUND } from './shopFront'
import { WINDING } from './closing'
import { LANE_TAKEN, ownerInLane } from './walking'
import { backDoorClear } from './vanNow'
import { onBreak } from '@/game/staff/mealBreak'
import { laneClearOf, laneWaits } from '@/game/staff/storeLane'
import { HOME_FREE, SETS_OFF, TURN_FIRST, setOffPace } from '@/game/staff/setOff'
import { STAFF_SCALE } from './fixedSizes'
import { type WallKeep, measureWall, SERVER_HALF, aisleSqueeze, squeezePath } from './aisle'
import { loaded, PASS_POSES } from '@/scene/people/passPose'
import { SACK_WAITS } from '@/game/guests/squeezePast'
import { DUMPSTER_LIDS } from './dumpster'
import { GROUND_FADE } from '@/game/world/groundEdge'
import { groundShowOf, inwardAt } from './onGround'
import { RECYCLE_LIDS } from './recycleCart'
import { FOOD_DRUM_LID, pourIn } from './foodDrum'
import { SCRAPS, SCRAP_ROUND, GARNISH_MAT } from './service'
import { DOOR } from './doorBoxes'
import { standStaff } from './doorStand'
import { PART_STOCK, stockBack, stockOver, stockTold } from './partStock'
import { carriedBy, endPort, newPort, portAsHeComes, portSoon, portStep, portWanted, type PortTrip } from './porter'
import { SHOP_ME } from '@/game/world/doorHands'
import { DOOR_FROM, doneAtDoor, doorHands, doorPlace, doorYaw, goThrough, leaveDoor, newPin, type DoorWalk, type How } from '@/shops/grill/staff/doorRun'
import { tripDoor, tripFaces, tripHands } from '@/shops/grill/staff/tripDoor'
import { StockerLoad, STOCKER_LOAD, holdHands, inArms, loadDone, loadUp, putActs, PUTS, putStep, stepIn, unload } from './stockerLoad'
import { tick } from '@/scene/kit/speed'
import { onWay } from './walking'
import { lipOf } from '@/scene/kit/lidLip'
import { CARRY_AT, DUMP, DUMP_IN, LET_DOWN, LET_GO, ONE_AT, OUT_AT, PUT_IN, SIDE_AT, TAKE_BACK, TAKE_OUT, bagSqueeze, beatAt, capOf, carrySwing, crushOf,
  BAG_HELD_IN, dropTime, dumpStep, ease as easeK, endOf, fitRound, onRim, holdAngle, hoistKnot, lidAngle, pullKnot, putBagIn, putLidUp, sideKnot, sortAt, sortBeats, sortPace, startOf,
  takeBagOut, takeLidUp, takeStep, tieHands, type Beats, type Out3, type SortBeat, type SortNow, type V3,
  POUR, pourBack, pourFoot, pourLeft, pourLidUp, pourShake, pourTurn } from '@/game/staff/binRound'
import { BAG_OVER_S, bagAway, handOn, slideLean, turnsAway } from '@/game/staff/backDoor'
import { backPull, letBackDoor, slideBy, yardRound } from './yardRound'
import { pedalFor } from '@/game/service/drumPedal'
import { bagRustle, bagThud, binDropSound, sortSound } from '@/shops/grill/sounds/restroomSound'
import { jugWants, seatBottle } from '@/game/service/waterJug'
import { JUG } from '@/game/stock/jugStock'
import { RACK_ABOUT, RACK_BACK_S, RACK_BY_POST, RACK_DRAWN, RACK_HELD, RACK_OVER, RACK_ROUND, RACK_S, RACK_STEP, RACK_TURN, SWAP, SWAP_BEATS, SWAP_OFF, SWAP_ON, SWAP_S, STOW_S, TAKE_S, floorToArms,
  rackAt, rackBackAt, rackLeft, rackPose, swapAt, swapPose, type BottlePose } from '@/game/staff/jugSwap'
import { RACK_FOOT, RACK_PLACES, rackBack, rackNext } from '@/game/stock/jugRack'
import { ease } from '@/game/staff/binRound'
import { DRINKS_GO, JUG_GO, JUG_NO_SPARE } from '@/data/waterLines'
import { CarriedJug, DISP_SCALE, useJugShapes } from '@/shops/grill/decor/waterDispenser'
import { WATER_JUG, setJug } from '@/shops/grill/decor/waterJugState'
import { RICE_GO, SACK_GO } from '@/data/riceLines'
import { comesWithSack, riceRunsLow } from '@/shops/grill/kitchen/riceStore'
import { SACK_S, sackDue, sackLaid, sackOver, sackPosed, sackTaken, wayWithSack } from './keeperSack'
import { binTaken, pourOf, pourOn, pourOver, pourPosed, pourStarts, pourWalks, PUT_BY_S, wayToBin } from './pourRound'
import { jugSetSound } from '@/shops/grill/sounds/waterJugSound'
import { binDue, binEmptied, feedSleeve, tubeWants } from '@/game/service/paperCups'
import { CUPS } from '@/game/stock/cupStock'
import { BAG_BEATS, BAG_IN_AT, BAG_OUT_AT, BAG_S, DROP_AT, FEED_BEATS, FEED_S, LANDED_AT, bagBendAt, beatOf, capOffAt, feedUpAt, feedingAt } from '@/game/staff/cupChores'
import { CUPS_GO, CUPS_NO_SPARE, CUP_BIN_GO } from '@/data/waterLines'
import { CUP_BIN_H, CarriedSleeve, SLEEVE_HALF } from '@/shops/grill/decor/cupTube'
import { PAPER_CUPS, setPaperCups } from '@/shops/grill/decor/paperCupState'
import { binBagSound, sleeveFeedSound } from '@/shops/grill/sounds/paperCupSound'

/**
 * The stocker (倉儲), there only once one's hired and while the shop's open (drawn as that hire): stands by the crates of drinks at the
 * back (the back stock, DRINK_BACK) and, when a fridge is three or more short
 * of what the back can fill, takes the drinks that'll go in from the back (game/drinkStock's restockRun, as many as a trip carries: in
 * his arms as they are, stockerLoad), carries them over, puts them in one by one, and goes back to the crates.
 */
const STOCK_CARRY = 8
/** (item 1777) changing the water dispenser's bottle: how far out from its axis he stands to it (his own frame: its bottle's middle straight
 * before him there, game/staff/jugSwap's places round it), and how much further out his way in to it starts, straight on */
// (item 1877: 2 cm of the room's further, it that much bigger)
const JUG_STAND = 0.385, JUG_IN = 0.5
/** (item 1810) the stock room's rack's his to take from within this of his place (his parent's units), its bottle's middle from him */
const RACK_REACH = 1.1
/** (item 1820) and by the doorway, turned about where that's clear and straight out through it (jugSwap's RACK_ROUND), stood to it within this of that spot;
 * moved further on along the room in the editor, by the lane and turned as he goes, as he was */
const RACK_NEAR = 0.35, RACK_AT = new THREE.Vector3()
/** (item 1820) his back to the stock room's noren as he stands to the rack: nearer in to it than this (from the wall's face), his head lifts it out toward
 * the shop, this much more for each unit nearer (of its whole swing), and this much at the most */
const NOREN_LIFT = { from: 0.34, by: 4, most: 0.4 }
/** (where a bottle's set down, for its sound: the world's; his hands at a bottle's sides as he carries it, his frame) */
const JUG_AT = new THREE.Vector3(), HUG_HANDS = { left: [0, 0, 0] as Out3, right: [0, 0, 0] as Out3 }
/** (item 1218) at the fridge's open back, a beat before the first of the drinks in his arms goes in */
const PUT_AFTER_S = 0.15
/** (item 2026) his body in it as he shoves the fridge's back door along with his back, a case in his arms (SHOVES_S from the shove's start, so he pushes as it goes), and as he takes something
 * up off the floor (game/staff/crewMotions') */
/** (item 2026) a seat's drawer as he puts a new box in it: his hand goes out to its front (`reach`), it slides out with it (`open`), let go of (`off`); the box in (`put`); his hand to it again
 * and it's pushed home (`again`, `shut`); done (s). Where on its front (barTableware's BarDrawer, the drawer's own frame) */
const DRAWER_S = { reach: 0.08, open: 0.42, off: 1, put: 1.35, again: 1.5, shut: 1.82, end: 2.4 }, DRAWER_FRONT = new THREE.Vector3(0, -0.055, -0.03), DRAWER_AT = new THREE.Vector3()
const SHOVES: Said = { id: 'shoveDoor', t: 0, amp: 0.7, free: 0 }, SHOVES_S = 1.65, LOWS: Said = { id: 'fromLow', t: 0, amp: 0.8, free: 0 }
/** (item 1792) the paper cups' sleeve carried before his chest (its middle, his own frame; item 1808: to his +x side, by the fridge as he stands
 * to the tube, clear of the dispenser's drip tray), his hands either side of it that far out; his
 * +x hand at his side with the bin's bag (his frame, at least so high: the bag clear of the floor); his last stretch in to the dispenser's
 * cups held this far short of where the customers come to it from, while one's up for water; (scratch: the world's, his frame's) */
/** (item 2021) with a sack of rice for the pile, the bin's corner his from so far off it (the cook measuring out of it meanwhile: waited for) */
const SACK_NEAR = 1.6
const SLEEVE_CARRY = new THREE.Vector3(0.13, 0.42, 0.22), SLEEVE_GRIP = 0.05, BAG_SIDE = new THREE.Vector3(0.3, 0.3, 0.06), CUP_HOLD_BACK = 0.4
const CUP_AT = new THREE.Vector3(), CUP_L = new THREE.Vector3(), CUP_R = new THREE.Vector3(), CUP_A = new THREE.Vector3(), CUP_B = new THREE.Vector3()
const CUP_C = new THREE.Vector3(), CUP_D = new THREE.Vector3(), CUP_E = new THREE.Vector3(), CUP_F = new THREE.Vector3(), CUP_V = new THREE.Vector3()
/** (item 1808) where his hands come down to from the tube (his own frame), and how far back he's gone with them there: together on his +x side,
 * before the gap the tube's in (straight to his sides, one was in the fridge's side and the other came down through the dispenser) */
const FED_L = new THREE.Vector3(0.08, 0.36, 0.16), FED_R = new THREE.Vector3(0.2, 0.32, 0.16), FED_BACK = 0.3
/** (item 1808) a hand's way from `a` to `b` by `via` (at half way), one smooth curve, `k` of the way along it (into `out`) */
function past(out: THREE.Vector3, a: THREE.Vector3, via: THREE.Vector3, b: THREE.Vector3, k: number) {
  const p = (1 - k) * (1 - 2 * k), q = 4 * k * (1 - k), w = k * (2 * k - 1)
  return out.set(a.x * p + via.x * q + b.x * w, a.y * p + via.y * q + b.y * w, a.z * p + via.z * q + b.z * w)
}
/** (item 854) taking a case from the stock along the stock room's back wall: how far before him it reaches bent to it (the case's far side,
 * tests/e2e/_stock852.mjs: 0.41 to 0.42 before him at its deepest) and a hair to spare; the most he backs off toward the fridge for it; how
 * far either side of him the stock counts; how long he takes to turn back to the fridge and step up to it (seconds) */
const TAKE_REACH = 0.44, TAKE_BACK_MOST = 0.22, TAKE_ACROSS = 0.25, TAKE_TURN_BACK = 0.35
/** (item 855) bent to the stock with his back to a fridge's back, his heels go back as he bends (StaffFigure's LEAN_WAIST: 0.55 of his height,
 * 0.92, times the bend's sine) from where they are stood (0.14 behind where he stands; 0.11 left them 3.8 cm in at the second): the bend
 * (TAKE_LEAN at most) kept to what leaves
 * them 1 cm off the fridge's back door, 2 cm proud of its back's face (FRIDGE_GAP's). Taking from 0.268 off the wall's face at the first
 * fridge, bent 0.4, his heels went 4.3 cm into its door, at the second (0.317) 3.5 (tests/e2e/sinkin.mjs, drinkfridge0, 1 Cube020) */
const TAKE_LEAN = 0.4, HEELS_K = 0.55 * 0.92, HEELS = 0.14
/** (item 1147) how far in toward the fridge's back he backs up to it, the back of him on its face (his frame: from where he waits, 0.43 off
 * its face, to his middle 0.3 off it: the back of his head 0.3 behind his middle (tests/e2e/_rear1147.mjs: at 0.13 off it, 0.17 of him went
 * into the door)), and how long the step over to its middle before he shuts it */
const SHOVE_IN = 0.12, SHUT_PRE_S = 0.45
/** (item 1814) how much quicker he puts them in when it's been asked for at the drinks' panel */
const ASKED_QUICK = 1.5
const SH_N = new THREE.Vector3(), SH_X = new THREE.Vector3(), SH_S = new THREE.Vector3()
/** (item 1218) how much of his step in toward a fridge's open back he takes with the drinks in his arms as they are (stockerLoad's stepIn,
 * from where he waits: its back's face is FRIDGE.D / 2 short of its middle) */
const ST_T = new THREE.Vector3(), ST_R = new THREE.Vector3()
const stepOf = (f: { at: THREE.Vector3; wait: THREE.Vector3; back: THREE.Vector3 }) => {
  const step = ST_T.subVectors(f.back, f.wait).setY(0).length()
  if (step < 1e-6) return 0
  ST_T.divideScalar(step)
  return Math.min(1, stepIn(ST_R.subVectors(f.at, f.wait).setY(0).dot(ST_T) - FRIDGE.D / 2) / step)
}
/** (item 1147) the fridge's back's outer door set where his back has it, the frame he's there (its own frame, worked out first, a frame behind) */
const rearTo = (unit: number, k: number) => {
  const r = FRIDGE_REARS[unit], q = Math.min(1, Math.max(0, k))
  if (r) r.leaf.position.x = r.restX + r.slide * q
  FRIDGE_STATE[unit].rear = q
}
const takeLeanAt = (at: number) => Math.min(TAKE_LEAN, Math.asin(Math.min(1, Math.max(0, (at - (0.02 - FRIDGE_GAP) - 0.01 - HEELS) / HEELS_K))))
/** (item 854) how far short of the stock's front his way along the stock room keeps: his shoulder's breadth walking (0.30 at its widest,
 * tests/e2e/_stock852.mjs) and a hair; how far either side of a point on his way the stock counts */
const LANE_CLEAR = 0.33, LANE_REACH = 0.15
/** (item 855) the stock's front looked for every this far along the stock room; what's nearer the wall than this (behind its face: its back's
 * at 0.21) isn't the stock's, nor is a lane he'd walk along */
const PROFILE_STEP = 0.05, STORE_INSIDE = 0.25
/** (stockProfile) whether a mesh in the crates is drawn: it and all it's under up to the crates' piece shown, or it drawn for by the room's
 * merge (worldMerge's mergeAway hides it) */
function stockDrawn(m: THREE.Object3D, root: THREE.Object3D) {
  for (let q: THREE.Object3D | null = m; q && q !== root.parent; q = q.parent) if (!q.visible && !(q === m && mergedAway(m))) return false
  return true
}
/** whether the stock's front would be taken from a mesh (stockProfile's own test) */
function stockTakes(m: THREE.Mesh, root: THREE.Object3D) {
  const mat = m.material as THREE.Material | undefined
  return !!m.geometry?.attributes.position && !!mat && !Array.isArray(m.material) && mat.visible !== false && stockDrawn(m, root)
}
/**
 * (item 804, the Origin window's list of the garbage) What the stock's front was last worked out from (stockProfile), set against as it's next
 * asked for, in the order it goes through them: for each mesh in the crates whether it's taken, and for each taken its world matrix's mark
 * (scene/render/hiddenMatrices' worldMark: made again, it's moved or what it's under has), its shape, its positions and its index (the same
 * ones, as they were written: their versions); his frame's mark, the counter's line and the room's stretch. All as they were, the front's as
 * it was: its few thousand faces gone through again only when something's moved (in the editor), been put away or brought out, not once a
 * second whatever; and the crates' piece found once (and again once it's gone), not by going through the whole scene each time
 */
type StockSeen = { nums: number[]; refs: unknown[]; n: number; r: number; same: boolean }
function seeNum(k: StockSeen, v: number) {
  if (k.n >= k.nums.length || k.nums[k.n] !== v) { k.same = false; k.nums[k.n] = v }
  k.n++
}
function seeRef(k: StockSeen, v: unknown) {
  if (k.r >= k.refs.length || k.refs[k.r] !== v) { k.same = false; k.refs[k.r] = v }
  k.r++
}
function seeStock(q: THREE.Object3D, root: THREE.Object3D, k: StockSeen) {
  const m = q as THREE.Mesh
  if (m.isMesh) {
    const takes = stockTakes(m, root)
    seeNum(k, takes ? 1 : 0)
    if (takes) {
      const pos = m.geometry.attributes.position as THREE.BufferAttribute, index = m.geometry.index
      seeNum(k, worldMark(m) ?? NaN)
      seeRef(k, m); seeRef(k, m.geometry); seeRef(k, pos); seeRef(k, index)
      seeNum(k, pos.version); seeNum(k, pos.count); seeNum(k, index ? index.version : -1); seeNum(k, index ? index.count : -1)
    }
  }
  const ch = q.children
  for (let i = 0; i < ch.length; i++) seeStock(ch[i], root, k)
}
const inSceneOf = (o: THREE.Object3D, scene: THREE.Object3D) => { for (let q: THREE.Object3D | null = o; q; q = q.parent) if (q === scene) return true; return false }
/** (item 208) the stock keeper's ways for a bin's bag (StockerImpl's binWays); (item 855) where he stands before the bins (`bin`), and to
 * take a new bag out of the cupboard under the basin: where he steps to (`stow`) and the noren he bends to (`noren`) */
type BinWays = { toBin: THREE.Vector3[]; mouths: Record<BinKind, THREE.Vector3>; scale: number
  bin: THREE.Vector3; stow: THREE.Vector3; noren: THREE.Vector3
  /** (item 859) along from the recycling bin to the rubbish bin, toward the sink's cabinet (unit, on the floor) */
  toward: THREE.Vector3
  /** (item 1178) out to before one of the bins outside; (item 1976, the owner's 「將垃圾桶往後院移動」) by the stock room's back door now, to the yard behind the shop:
   * from the bins by the sink out through the gate, along the aisles, in at the stock room's doorway and along its lane to before the back door
   * (`toDoor`: he slides it open there, facing `doorYaw`), out through it, down its steps to his lane along the bins, along it, to before the one he's
   * going to (`outTo(stand)`); back from wherever he's done out there to inside the door (`backFrom`: slid shut), and from there to the bins by the sink
   * (`fromDoor`) */
  toDoor: THREE.Vector3[]; doorYaw: number; outTo: (stand: THREE.Vector3) => THREE.Vector3[]; backFrom: (at: THREE.Vector3) => THREE.Vector3[]; fromDoor: THREE.Vector3[]
  /** (item 1349) his way home from where he's done outside, the shop being left: (item 1976) up onto the back door's landing to slide it shut behind him
   * (`toShut`), then down to his lane, along it away from the bins (the last stretch the one he's let fade on, as through the door) */
  toShut: (at: THREE.Vector3) => THREE.Vector3[]; homeFrom: (at: THREE.Vector3) => THREE.Vector3[]
  /** (item 1976) where he waits for one of the floor's staff in the stock room's lane: on the aisle by its doorway, on his way out; on the landing, back in */
  holdOut: THREE.Vector3; holdIn: THREE.Vector3; out: THREE.Vector3
  /** (item 1178) the dumpster: where he stands before its lid nearer the door, the point he faces, which lid it is, (item 1585) how far he
   * steps in to it from there (the bar's units); each recycling bin (PET, cans, glass) where he stands before it and the point he faces,
   * (item 1542) how far before its front that is (the bar's units: STAND_OFF, less where he's kept in on the yard); how far along the house
   * a point is from the door's (its side toward the bins -) */
  dump: { stand: THREE.Vector3; face: THREE.Vector3; lid: number; step: number }; recycle: { stand: THREE.Vector3; face: THREE.Vector3; room: number }[]
  /** (item 1553) the food waste drum beside the recycling bins: where he stands before it (FOOD_OFF) and the point he faces */
  food: { stand: THREE.Vector3; face: THREE.Vector3 }
  along: (p: THREE.Vector3) => number
  /** (item 1178) how high the ground is under a point: the room's floor (genkanY); (item 1976) the back door's landing and its steps, the yard's slab */
  ground: (p: THREE.Vector3) => number }
/** (item 1178) how far before a bin's front he stands at it (the bar's units) */
const STAND_OFF = 0.375
/** (item 1542) the room before a recycling bin (the bar's units, as STAND_OFF) in which he can't bend toward it at all, and how bent he is
 * at the most there, sorting (to the bag at his side, opening its neck, taking it up). Stood 0.33 off, his round front was a centimetre
 * short of the bin's front near its top: bent 0.3 to the bag it went 6.6 cm into the bin (lifting its lid, bent 0.06 to 0.3, 1 to 3 cm;
 * tests/e2e/_sort1542.mjs, every vertex of his figure): he stands STAND_OFF off now, and bends no further than the room there lets him
 * (kept in on the earth before it, item 1585's keptOut, less) */
const BEND_ROOM = 0.325, BEND_MOST = 0.32
/** (item 1349) how far along his lane he walks home from the dumpster, away from the door, fading as he goes (commuteWalk's doorway's fade) */
const HOME_ALONG = 1.4
/** (item 1381) how far before the dumpster's front he comes up to it (the doorway's measures, as STAND_OFF), the bag carried before him
 * clear of its front (that stands 0.19 of his measure out past its lid's lip; the rim 0.89 up, he 1.15 tall: tests/e2e/_bin1381b.mjs);
 * he steps in from there to its lid (game/staff/binRound's DUMP_IN) once the bag's at his side, his hand then at its lip */
const DUMP_OFF = 1.05
/** (item 1585, the owner's 「嚴禁角色在區域外還顯示」) how far in from the ground's edge his ways outside keep (his middle, the bar's
 * units: guestbar/onGround): at the front his lane along it ran a centimetre in from it, and he stood to the dumpster 54 cm out past it, its front 51 cm
 * in from it. Stood to it so, he's nearer it than his step in to it (DUMP_IN) ever had him, and he takes none (dump.step): stepped in, he
 * leant in over its rim with the bag 5 to 7 cm into it (tests/e2e/_offground1585shot.mjs) */
const KEEP_IN = 0.12
/** (item 1178) the recycling bins in the row (RecycleCart's KINDS: PET, cans, glass), by what goes in each */
const RECYCLE_BIN: Record<Recyclable, number> = { pet: 0, can: 1, glass: 2 }
const RECYCLE_NAME = [['寶特瓶', 'ペットボトル', 'PET bottles'], ['鐵鋁罐', '缶', 'cans'], ['玻璃瓶', 'びん', 'glass bottles']] as const
/** (item 1381) his hands at rest through a bin's round, held a little out from him (his own frame), and how far apart they are at the bag's
 * knot; the knot carried in both hands and in his right alone (game/staff/binRound's CARRY_AT, ONE_AT) */
const REST_L = new THREE.Vector3(-0.3, 0.28, 0.08), REST_R = new THREE.Vector3(0.3, 0.28, 0.08), KNOT_HALF = 0.05
/** (item 1381) his shoulder on his +x side (his own frame; the other's mirrored) and how far his hand reaches from it: a lid's lip further off
 * (swung up out of his reach as it's lifted, or stood open) is reached toward as far as that */
const SHOULDER_AT = new THREE.Vector3(0.2, 0.5, 0.05), REACH_MAX = 0.7
/** (item 1808) feeding the paper cups' tube, over the bin on the wall: how far he leans in (rad), up on his toes (his parent's units), and how far
 * his hands go then */
const FEED_LEAN = 0.12, FEED_TOES = 0.05, FEED_REACH = 0.86
/** (item 1381) how far a bin's bag hangs below its knot (blender/sink.py's BAG_KNOT, the sink's metres); (item 1956) half a bin's mouth, across and deep, to
 * the bag's fold over its rim, and how far that is over the mouth's mark (its BW, BD, BH: the three alike, they were round) */
const BAG_KNOT = 0.376, BIN_HALF = [0.082, 0.134] as const, BIN_RIM = 0.055, RIM_AT: [number, number] = [0, 0]
/** (item 1381) how fast what's let go of over a recycling bin falls into it (his own measure a second, a second) */
const FALL_G = 8
/** (item 1381) the roll of new bags in his left hand before his chest; the corner of the bag hanging off its front, taken in his right, and
 * where his hand tugs it to tearing it off; where the roll's put by (his apron's pocket, at his left side) */
const ROLL_AT = new THREE.Vector3(-0.12, 0.42, 0.28), TEAR_AT = new THREE.Vector3(-0.04, 0.35, 0.33), TORN_AT = new THREE.Vector3(0.1, 0.24, 0.35)
// (at his round body's side, not in it: at -0.29 forward 0.02 the roll went 20 cm into him)
const POCKET_AT = new THREE.Vector3(-0.31, 0.3, 0.1)
/** (item 1542) the recycling sorted by hand at the bins outside, in his own frame: where its bag stands on the ground at his +x side (out
 * past his round body and his hand at rest, short of the bin's front: he stands STAND_OFF before it), where a thing's held up before him to
 * be looked at and made ready, and where the emptied bag's folded before him. Over a bin: the rim's above his shoulder (the bins two thirds
 * of a person), so his hand goes over its front part (AIM_IN of the way from its lid's lip, lying shut, to its middle), as high over the rim
 * as a bottle's or a can's let go of (LET_OVER under its foot) or a glass bottle's set in from in both hands (GLASS_OVER, a hand each side
 * of it GRIP off its middle): his arm clear of the rim on the way */
const BAG_DOWN = new THREE.Vector3(0.4, 0, 0.22), LOOK_AT = new THREE.Vector3(0.05, 0.48, 0.3), FOLD_AT = new THREE.Vector3(0, 0.44, 0.3)
const AIM_IN = 0.45, LET_OVER = 0.12, GLASS_OVER = 0.05, GRIP = 0.04
/** (item 1542) the bag's knot as he comes up to the first bin, drawn in from before him (CARRY_AT) to his +x side, and as it's carried on
 * from bin to bin in his +x hand: straight over where it's set down (BAG_DOWN), past his round body and short of the bins' fronts. He stands
 * STAND_OFF before a bin (its front 0.4 of his measure off as he stood 0.33 off, 0.45 now): carried 0.45 out the bag and his hands were 5 cm
 * into it; at 0.3 (and his +x hand's ONE_AT, 0.42, from bin to bin) the bag's swell was up to 15 cm into a bin's body as he stepped along
 * to it, took it up and set it down (tests/e2e/_sort1542.mjs, outside git, every vertex of the bag) */
const SIDE_CARRY = new THREE.Vector3(0.4, 0.42, 0.22)
/** (item 1542) over how much of the last of his way to the first bin (along it, as STAND_OFF) the bag's drawn in from before him to his side
 * (SIDE_CARRY): it's there as he stops. Drawn in only once he'd stopped (sortBeats' 'step'), the frame he stopped it was still 0.45 out, the
 * bag and both his hands 5.5 cm into the bin's front (tests/e2e/_sort1542.mjs, outside git) */
const SIDE_IN = 0.5
/** (item 1976) the bag held away from the back door as he slides it, in his other hand (his -x: away from it, over the stock room's lane) */
const AWAY_AT = new THREE.Vector3(-SIDE_AT[0], SIDE_AT[1], SIDE_AT[2])
/** (item 1976) how quick a step aside along the stock is (seconds a unit) on top of what turning back to the fridge takes; half a case of drinks' breadth, kept in
 * from the stock's ends as he takes one */
const ASIDE_BY = 0.85, TAKE_HALF = 0.12
/** (item 1542) how far under a bin's rim what's let go of over it lands on what's in it, in his measure (blender/wheeliebin.py: its things
 * lie on a layer a little over its floor, about 0.6 of the model's metres under its rim; the row's 0.558 of them) */
const FALL_IN = 0.4
/** (item 1542) a hand's way between before him and over a bin's mouth, clear of its rim: up first and then over (`up`), or back first and
 * then down (into `out`; `k` 0..1) */
const overArc = (out: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3, k: number, up: boolean) => {
  const y = up ? easeK(k / 0.6) : easeK((k - 0.3) / 0.7), xz = up ? easeK((k - 0.3) / 0.7) : easeK(k / 0.6)
  return out.set(a.x + (b.x - a.x) * xz, a.y + (b.y - a.y) * y, a.z + (b.z - a.z) * xz)
}
/** (item 1542) where the sorting's at, worked out each frame into these (the round's, his pose's, his tag's), not new ones */
const NOW_ROUND: SortNow = { name: 'done', k: 1, item: -1, from: 0, to: 0 }, NOW_POSE: SortNow = { ...NOW_ROUND }, NOW_TAG: SortNow = { ...NOW_ROUND }
/** (item 1542) what goes in each recycling bin (the bins' order: PET, cans, glass), and how many of a kind are in a bag's load */
const SORT_KIND = ['pet', 'can', 'glass'] as const
const countOf = (load: { cans: number; pet: number; glass: number }, k: Recyclable) => (k === 'pet' ? load.pet : k === 'can' ? load.cans : load.glass)
/** (item 1542) a thing turned on a lathe, 16 round (the rule's least for a round thing), made about its own middle (its outline: radius,
 * and height up from its foot) */
const lathed = (pts: readonly (readonly [number, number])[]) => {
  const h = pts[pts.length - 1][1]
  return new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y - h / 2)), 16)
}
/** (item 1542) the things sorted, each its own shape in four bands (64 faces; its foot drawn in to a pin's hole, not to a point), its size
 * as the sink's bags have them (blender/sink.py's BOTTLE and CAN against his figure, 0.874 of its metres): a PET bottle (its cap apart:
 * it's twisted off), a can with its top's rim and its top sunk a little, a glass bottle's long neck; their heights; clear PET's pale blue,
 * a can's aluminium, a bottle's green glass; the cap, white. Before (item 1381), plain cylinders shaken out of the bag */
const ITEM_GEO = [
  lathed([[0.004, 0], [0.026, 0.008], [0.026, 0.092], [0.011, 0.124], [0.0095, 0.134]]),
  lathed([[0.004, 0], [0.029, 0.009], [0.029, 0.097], [0.024, 0.107], [0.006, 0.105]]),
  lathed([[0.004, 0], [0.027, 0.01], [0.027, 0.088], [0.0105, 0.122], [0.0105, 0.15]]),
]
const ITEM_H = [0.134, 0.107, 0.15]
const CAP_GEO = lathed([[0.0105, 0], [0.0105, 0.011], [0.003, 0.012]]), CAP_H = 0.012
const ITEM_MAT = [new THREE.MeshToonMaterial({ color: '#dceaf0' }), new THREE.MeshToonMaterial({ color: '#b8bdc3' }), new THREE.MeshToonMaterial({ color: '#3f6a3a' })]
const CAP_MAT = new THREE.MeshToonMaterial({ color: '#f2f2ee' })
/** (item 1704, the owner's 「廚餘桶要有腳踏板，人在互動的時候需要有。」) his foot put out onto the food waste drum's pedal: he's a round body with
 * no legs or feet (blender/boss.py's figures), so the toe of a navy jika-tabi (地下足袋, the split-toed work shoe a stock keeper in samue
 * wears) out from under his front and back under it, his own measure: FOOT_L long, its sole at its origin's height less half its height,
 * its toe narrowed and lower; where it's tucked under him (his left of his middle), and how high it's lifted going out and back. A
 * plain colour, as his other loose things are (ITEM_MAT's: no program of its own) */
const FOOT = { w: 0.072, h: 0.046, l: 0.13, tuck: new THREE.Vector3(-0.07, 0.023, 0.02), lift: 0.045, x: -0.07 }
const FOOT_GEO = (() => {
  const g = new THREE.BoxGeometry(FOOT.w, FOOT.h, FOOT.l)
  const p = g.attributes.position
  // (the toe's end (+z): narrower, its top lower)
  for (let i = 0; i < p.count; i++) {
    if (p.getZ(i) <= 0) continue
    p.setX(i, p.getX(i) * 0.72)
    if (p.getY(i) > 0) p.setY(i, p.getY(i) - 0.016)
  }
  g.computeVertexNormals()
  return g
})()
const FOOT_MAT = new THREE.MeshToonMaterial({ color: '#283246' })
/** (item 2026) how far out of the wall a toilet's `front` is (bar's toiletsOf), and how he comes to its door: the roll in the one hand */
const WC_FRONT_OUT = 0.45, WC_HOW: How = { hands: 'one' }
/** (item 1542) the beats at the recycling bin he's at now (`sortI`): how many of its kind are in the bag, whether it's the bag's first bin and
 * its last, at the bag's pace */
const sortBin = (s: { sort: number[]; sortI: number; load: { cans: number; pet: number; glass: number }; pace: number; n: number; beats: Beats<SortBeat> }) => {
  const into = SORT_KIND[s.sort[s.sortI]] ?? 'pet'
  s.n = countOf(s.load, into)
  s.beats = sortBeats(into, s.n, s.sortI === 0, s.sortI === s.sort.length - 1, s.pace)
}
/** (item 1542) the thing he's at of those going in this bin, after its name on his tag (「寶特瓶（3/8）」); none while there's none */
const sortCount = (s: { beats: Beats<SortBeat>; t: number; n: number }) => {
  if (s.n <= 0 || !s.beats.length) return ''
  const b = sortAt(s.beats, s.t, NOW_TAG), at = b.item >= 0 ? b.item + 1 : s.t >= startOf(s.beats, 'shut') ? s.n : 0
  return at > 0 ? `（${at}/${s.n}）` : ''
}
/** (item 855) stowing a full bag under the sink, in the sink's own metres from where he stands before the bins (blender/sink.py's SinkBinFront):
 * along toward the cabinet and out from the wall. The cupboard's under the basin, its noren from 0.06 in from the cabinet's end, and the step
 * stool stands before the basin (Sink's STEP_STOOL_AT, 0.66 wide: its end 0.045 short of the cabinet's), so he steps out past the cabinet's
 * front and to the stool's end (0.145 short of the cabinet's end, 0.395 out past its top's edge), turned to the noren's near end. Turned
 * where he stood to the cabinet's end, 0.285 from it, and bent to it, his body went into its side 13.9 cm, his hand 21, over the basin 13;
 * stepped out 0.195 past its top's edge, the bag in his hands held out before him swept 33 cm into the cabinet as he turned to the noren;
 * (item 859) stepped out square from between the bins, not along toward the cabinet as well (0.14 that way, stepping back facing the bins
 * the hand on the cabinet's side went into it 10.9 cm), and further out (0.55 out, straightened up from the bend facing the noren, the bag
 * held out before him touched the cabinet's corner, 5.9 cm) */
const STOW_AT = [0, 0.7] as const, NOREN_AT = [0.4, 0.134] as const
/** (item 855) the step to there and back (s), the bend to the noren (s) and how far he bends */
const STOW_STEP = 0.45, STOW_BEND = 1.1, STOW_LEAN = 0.38
/** (item 1381) how far short of the bins by the sink, along his way in to them (the bar's units), he's held while a server's at them; the
 * bins his from there on */
const BIN_HOLD = 0.55
/** (item 1842) and with the night's bag, waiting for the last to go in: further back, clear of where the servers come to them with it */
const BIN_WAIT = 0.95
/** (item 855) how far before the bins (the bar's units, square out from their fronts) he comes in to them from, and goes out from */
const BIN_APPROACH = 0.3
/** (item 859) how far from the bins he goes turned away from the sink's cabinet as he sets off, before turning on out */
const BIN_TURN_AWAY = 0.12
/** (item 859) how far along from between the bins, away from the sink's cabinet, he stands before them (the sink's metres) */
const BIN_SHIFT = 0.08
/** (item 859) the point he faces at a bin (the bar's frame, on the floor): its mouth; the rubbish bin's, which stands against the sink's
 * cabinet, from where he stands a little along from between the two, toward a third of the way to its mouth (turned to its mouth, his hand on
 * the cabinet's side went into the cabinet) */
const binFacing = (w: BinWays, which: BinKind): [number, number] => {
  const r = w.mouths.rubbish, c = w.mouths.recycle
  // (item 1553: the food bin's, the far end of the row from the cabinet (item 1956): its own mouth)
  if (which === 'food') return [w.mouths.food.x, w.mouths.food.z]
  return which === 'rubbish' ? [(r.x + c.x) / 2 + (r.x - c.x) * 0.15, (r.z + c.z) / 2 + (r.z - c.z) * 0.15] : [c.x, c.z]
}
/** (item 1553) how far before the food waste drum's front (its lid's lip) he stands to pour into it, in the doorway's measures (as STAND_OFF):
 * his round body a few centimetres off its lip, its mouth (0.16 in behind the lip) within his arms' reach before him; the food bin's bag a
 * smaller one than the rubbish's (blender/sink.py's FOOD_BAG_K) */
const FOOD_OFF = 0.24, FOOD_BAG_K = 0.72
/** (item 1704) the food waste drum's pedal (blender/fooddrum.py) */
const PEDAL_PART = /^FoodDrumPedal/
/** (item 1553) where the food bin's empty bag's folded up after the pour (his own measure), and the pocket it goes into: before his right
 * side and into his right pocket, the hand it's been in. Folded where the recycling's bags are (FOLD_AT, before him at his middle's
 * height) it was over the drum's front, under its lid's lip as the lid came down shut (tests/e2e/_foodlid1553.mjs: 4 frames, 19.5 cm into
 * the lid's reach) */
const FOOD_FOLD_AT = new THREE.Vector3(0.24, 0.44, 0.18), FOOD_POCKET_AT = new THREE.Vector3(0.31, 0.3, 0.1)
/** (item 1553) how far the clump of food poured out falls (his measure a second, a second), and a clump's size (of the plates' leftovers' own,
 * service's SCRAPS: the bag's worth comes out in two) */
const POUR_G = 8, CLUMP_K = 1.8 / SCRAP_ROUND
/** (item 1553) how much of the drum a full food bin's bag fills (it takes about five) */
const FOOD_POUR = 0.2
/** (item 1553) the clump's shape (the round plate's most left on it, service's SCRAPS) and its middle in its own frame: its fall's from there */
const CLUMP_GEO = SCRAPS?.round[3] ?? null
const CLUMP_MID = (() => {
  const v = new THREE.Vector3()
  if (CLUMP_GEO) { if (!CLUMP_GEO.boundingBox) CLUMP_GEO.computeBoundingBox(); CLUMP_GEO.boundingBox!.getCenter(v) }
  return v
})()
/** the stock keeper's figure (in the bar's frame, as the customers' are): they step round him as they do the servers (the owner's item 45) */
export const STOCKER_FIG: { o: THREE.Object3D | null } = { o: null }
/** (item 1510) his step aside, in the kitchen, for those of the staff coming at him or stood on his way (GuestBar3D's headOnStep, handed to
 * him as the bar's drawn): the offset from where his way has him (`p`, the bar's frame) going `dir`, `d` along a way `len` long, `step`
 * seconds of his walk since the frame before; null without the bar. BACK_GO the way he's going on his way back */
export const STOCKER_STEP: { at: ((p: THREE.Vector3, dir: THREE.Vector3, d: number, len: number, step: number) => { readonly x: number; readonly z: number }) | null } = { at: null }
const BACK_GO = new THREE.Vector3()
// (he walks by his own frame loop: drawn again only if he or the room changes, not with every redraw of the bar)
/** a washroom's paper towels or soap down to where they're topped up, with a spare in stock for it: the stock keeper goes round to it */
const wcLow = (w: 'm' | 'f') => {
  const t = TOILETS[w]
  return (t.towels < TOWEL_REFILL_AT && SUPPLIES.has(TOWEL) > 0) || (t.soap < SOAP_REFILL_AT && SUPPLIES.has(SOAP) > 0)
}
/** (item 1850) how much of the way from the toilet back to the turn he stands to change its roll (25 cm of the 61) */
const ROLL_SHORT = 0.42
/** whether it's a roll he's going to change there (else he's topping up the towels or the soap) */
const rolling = (w: 'm' | 'f') => TOILETS[w].room.paper < ROLL_LOW && SUPPLIES.has(ROLL) > 0
export const Stocker = memo(StockerImpl, (a, b) => a.counters === b.counters && a.fridges === b.fridges && a.who.id === b.who.id && a.who.look === b.who.look && a.who.off === b.who.off && a.who.lent === b.who.lent)
/**
 * The stock keeper (倉儲; the owner's: they order in and restock, and walk to do it), by game/stocker's chores: a toilet's roll running out,
 * changed for a new one (in through its door when nobody's using it, the guests leaving it till he's out); the drinks carried out of the back
 * to a fridge short of them; a place's box of tissues running low, changed for a spare (its drawer pulled out while he does, nobody sat
 * there); and, looking round, a case of a drink ordered in once the back's down to under half a case of it. From his place by the crates
 * along the aisles, round the corner for the long counter.
 */
/** `who.off` (item 1393): no longer wanted today, someone else on the list in his place: his round finished, then home (no bins to see to first); `who.lent` (item 2029): no stock keeper in, a
 * part-timer who does his round: theirs of the floor, unseen here, till they come in to it (guestbar/partStock) */
function StockerImpl({ counters, fridges, who }: { counters: Counter[]; fridges: NonNullable<ReturnType<typeof fridgesOf>>; who: { id: string; look: StaffLook; off?: boolean; lent?: boolean } }) {
  const g = useRef<THREE.Group>(null)
  // (item 1602: his toilet roll and box of tissues are his figure's now, told by his group's `holds`)
  const held = useRef<{ bag: THREE.Group | null }>({ bag: null })
  const scene = useThree((st3) => st3.scene)
  const drawerOf = useRef<{ seat: number; o: THREE.Object3D | null } | null>(null)
  // (a bin's bag tied up and carried out, and the new one brought back (item 208): copies of the sink's own)
  const bags = useBinBags()
  /** (item 1381) his hands and the bag through a bin's round (binPose): the bins by the sink, their lids (each one's lip in its own frame)
   * and mouths, found once; how far the bag hangs below its knot (his measure); the bag's drop into the dumpster (how long it's fallen, -1
   * not falling; how long it takes); the dumpster's lid's lip shut before him and its hinge, where the bag lands in it, the recycling bin's
   * mouth, each worked out with its lid still down; which dumpster lid's in his hand (-1 none) and where his hand let it go; how many things
   * have been shaken out at this recycling bin, the sounds played; points worked out each frame (made once) */
  const bp = useRef({
    on: false, sink: null as null | Record<BinKind, { lid: THREE.Object3D; lip: THREE.Vector3; top: THREE.Object3D }>,
    fly: -1, landed: false, dropT: 0.3, to: [0, 0, 0] as Out3, rim: [0, 0, 0] as Out3, rimAt: -1, held: -1, lipGo: new THREE.Vector3(),
    // (the dumpster's lid's lip and hinge, where the bag lands in it, and the bag's drop's ends, kept in the world: he steps in to it, and
    // in his own frame what was found a moment before is somewhere else)
    rimW: new THREE.Vector3(), hingeW: new THREE.Vector3(), landW: new THREE.Vector3(), fromW: new THREE.Vector3(), toW: new THREE.Vector3(), q2: new THREE.Vector3(),
    back: new THREE.Vector3(),
    L: new THREE.Vector3(), R: new THREE.Vector3(), K: new THREE.Vector3(), A: new THREE.Vector3(), B: new THREE.Vector3(), M: new THREE.Vector3(),
    lip: new THREE.Vector3(), mid: new THREE.Vector3(), q: new THREE.Vector3(), w: new THREE.Vector3(),
    a3: [0, 0, 0] as Out3, m3: [0, 0, 0] as Out3, tie: { left: [0, 0, 0] as Out3, right: [0, 0, 0] as Out3 }, sw: { knot: [0, 0, 0] as Out3, turnX: 0, turnZ: 0 },
    hands: { left: new THREE.Vector3(), right: new THREE.Vector3() },
    // (item 1542: the sorting's points worked out each frame; the thing let go of over a bin, falling into it: when (the bin's clock, -1
    // none), from where, which kind)
    D: new THREE.Vector3(), E: new THREE.Vector3(), F: new THREE.Vector3(), G: new THREE.Vector3(), H: new THREE.Vector3(), I: new THREE.Vector3(),
    P: new THREE.Vector3(), J: new THREE.Vector3(), rimF: [0, 0, 0] as Out3, dropAt: -1, dropFrom: new THREE.Vector3(), dropKind: 0,
    // (his hands as the figure has them (found once, and again if it's made anew), and where they are in his own frame this frame)
    figL: null as THREE.Object3D | null, figR: null as THREE.Object3D | null, hl: new THREE.Vector3(), hr: new THREE.Vector3(),
    // (item 1976: how far the bag's been brought over to his side away from the back door, 0 before him .. 1 there)
    over: 0,
  })
  /** (item 1542) the recycling sorted at the bins outside: the thing in his hand, a PET bottle's cap, and the last let go of, falling in */
  const shaken = useRef<(THREE.Mesh | null)[]>([null, null, null])
  const statusEl = useRef<HTMLSpanElement>(null)
  // (item 1777: the dispenser's bottles in his arms or set down by him (the full one he brings, the empty one he takes away); the swap's
  // places this frame; the way in to the dispenser and where he stands at it, square before its bottle (his parent's frame), how long the
  // last stretch is; the bottles' size in his frame (the model's metres to his), their height and width; its bottle's middle on its seat
  // (his frame, this frame); his hands on a bottle (the world's); how far he's set the empty one down at home)
  const jugFull = useRef<THREE.Group>(null), jugEmpty = useRef<THREE.Group>(null)
  const jug = useRef({ pose: swapPose(), stand: new THREE.Vector3(), in: new THREE.Vector3(), from: new THREE.Vector3(), yaw: 0, last: 0,
    k: 1, h: 0.4, r: 0.12, seat: [0, 0, 0] as Out3, mid: new THREE.Vector3(), hands: { left: new THREE.Vector3(), right: new THREE.Vector3() }, stow: 0, mark: 0,
    /** (item 1810: `mark`: the lane's (below) along his way with a bottle, set off with from the rack) the place on the stock room's rack he takes one from or puts the empty in (his parent's frame): whether there's one, the
     * bottle's middle as it lies there, straight out from the wall, how high it lies (his frame), the way he faces to it; where he'd come
     * back to; what's his at a moment of it; (item 1820) how far aside of it he goes (RACK_BY_POST); whether it's by the doorway (RACK_NEAR) */
    rack: { on: false, at: new THREE.Vector3(), out: new THREE.Vector3(), y: 0, yaw: 0, from: new THREE.Vector3(), pose: rackPose(), side: 0, near: false } })
  const jugShapes = useJugShapes()
  // (item 1792: the paper cups' sleeve in his hands and the cups' bin's bag (a copy of the recycling's, its shape and look shared); his way
  // in to the dispenser's cups and where he stands to the tube on the wall or the bin on the floor (his parent's frame), how long the last
  // stretch is, the way he faces; their size in his frame (the dispenser's metres to his: the sleeve's, the bag's); the tube's cap's pivot,
  // where the sleeve's held over its top, the bin's rim (the world's found from them each frame); his hands (the world's); whether this
  // round's sleeve came out of stock; how far he's set the bag down at home)
  const sleeveHeld = useRef<THREE.Group>(null), cupBag = useRef<THREE.Group>(null)
  const cupRun = useRef({ stand: new THREE.Vector3(), from: new THREE.Vector3(), yaw: 0, last: 0, k: 1, bagK: 1,
    cap: null as THREE.Object3D | null, over: null as THREE.Object3D | null, rim: null as THREE.Object3D | null, via: null as THREE.Object3D | null,
    hands: { left: new THREE.Vector3(), right: new THREE.Vector3() }, fed: false, stow: 0 })
  const cupBagObj = useMemo(() => { const o = bags.recycle.clone(); o.visible = true; return o }, [bags])
  /** (item 1553) the food poured out at the drum outside: how much the bag held (of the food bin), whether he's lifted its lid, the clump
   * falling out of the bag (its mesh, when it was let go of on the round's clock, from where, how far it falls, -1 none) and how many have
   * gone in; the drum's mouth and its lid's lip in his frame this frame */
  const pour = useRef({ k: 0, lid: false, clump: null as THREE.Mesh | null, at: -1, from: new THREE.Vector3(), fall: 0, gone: 0,
    mouth: new THREE.Vector3(), lip: new THREE.Vector3(), foot: new THREE.Vector3(), r: new THREE.Vector3(),
    /** (item 1704) his foot's toe (its mesh) and where the pedal's tread is in his frame */
    toe: null as THREE.Mesh | null, tread: new THREE.Vector3() })
  const c1 = counters[1]
  const home = useMemo(() => {
    // (in the stock room, standing by or slacking (item 481, the owner's 「倉儲如果在待命或是偷閒就待在倉庫內即可」): behind the second fridge,
    // a little short of its back's open half, half a metre in, facing its back (the idle below). It was in the near corner across from the
    // doorway (0.25 along from its middle toward the room's end, 0.6 in) until the tissues and cleaning things were put there (item 852,
    // DiningRoom's): stood facing the back wall his clipboard was in them, and before the milk crates instead it was in those
    // (tests/e2e/_stock852.mjs, 16.8 cm). Here: his clipboard 0.11 short of the fridge's back, his back 0.2 short of the crates' fronts
    // (0.83 in), and come back from either side he turns a quarter to it, not round past the crates (facing along the room, coming back the
    // other way his turn took his clipboard into them, 6 cm))
    // (item 1820: the crates' short sides to the room now, their fronts 0.77 in: he stands 4.5 cm nearer the fridge, his hands at his sides
    // (0.30 out from his middle) turned clear of them, his clipboard 6.5 cm short of the fridge's back still)
    const sto = storeOf(counters)
    if (sto) return sto.at(sto.mid + 0.48, 0.455)
    const last = fridges[fridges.length - 1]
    // (out from the crates and the cartons into the aisle (the owner's: stood against them, he read as staring at the wall), clear of the
    // fridge's front and its doors, a little along from it (the owner's: squeezed half into the gap by it). The wall's at farOf (the crates
    // 0.32 in from it): a move into the room is +lay (the last move went the other way, and stood him in the middle of the beer crates: the
    // owner saw him sunk in a red box, 2026-11-10))
    return c1.at.clone().addScaledVector(c1.along, last.z - FRIDGE.W / 2 - 0.42).addScaledVector(c1.lay, farOf(c1) + 0.32 + 0.95)
  }, [c1, fridges, counters])
  const seats = useMemo(() => seatsOf(counters), [counters])
  // (item 855: his ways bent in past what stands out from the first counter's wall, as the servers' are (guestbar/aisle's squeeze, item 387):
  // kept to the aisle's line he went into the cats' stand 4 to 7.6 cm, its front cat 0.10 over that line. What stands there measured now
  // and then, his own (measureWall); how far toward the aisle the first counter's stools' backs come, as GuestBar3D's stoolLine has them)
  const wallKeep = useRef<WallKeep>({ at: -9, boxes: [], roots: new Map(), sig: NaN, full: 0, looked: -1e9 })
  const stoolBack = useMemo(() => {
    const c = counters[0], at = seats.filter((st) => st.counter === 0).map((st) => st.stool.clone().sub(c.at))
    return at.length ? Math.min(...at.map((d) => d.dot(c.lay))) - 0.21 : null
  }, [counters, seats])
  const squeezed = (path: THREE.Vector3[]) => {
    const c0 = counters[0], par = g.current?.parent
    if (!par || stoolBack === null || path.length < 2) return path
    const keep = wallKeep.current, now = performance.now() / 1000
    if (now - keep.at > 3 || now < keep.at) { keep.at = now; measureWall(scene, par, c0, keep) }
    if (!keep.boxes.length) return path
    const line = -aisleOf(c0)
    return squeezePath(path, c0, line, aisleSqueeze(keep.boxes, line, stoolBack, SERVER_HALF))
  }
  const wcs = useMemo(() => toiletsOf(counters), [counters])
  // (the stock room's way in (items 430, 431): before its doorway in the aisle, in it, and just inside it; the drinks are fetched in there now
  // and put in the fridges from behind, out of the customers' way)
  const store = useMemo(() => storeOf(counters), [counters])
  // (just inside it a little along toward the fridges (item 852): at the doorway's middle, 0.46 in, it was 0.23 from the corner of the
  // tissues' stack, and turning there his hand went into it; 0.43 from it now)
  // (`round`: where he turns about with a bottle in his arms (item 1820, jugSwap's RACK_ROUND); `side`: the way out of the room at its near end, past
  // the doorway's post, he never turns by with one)
  const storeWay = useMemo(() => store && { out: store.at(store.mid, -0.42), mid: store.at(store.mid, 0.1), inside: store.at(store.mid + 0.1, 0.44),
    round: store.at(store.mid + RACK_ROUND.along, RACK_ROUND.in), side: Math.atan2(-c1.along.x, -c1.along.z) }, [store, c1])
  /** out of the stock room from his place in it (item 481): just inside its doorway, through it, before it in the aisle; none without it */
  const outOfStore = () => (storeWay ? [storeWay.inside.clone(), storeWay.mid.clone(), storeWay.out.clone()] : [])
  /** (item 1304) where he stands aside out of the floor's staff's way to the sweeping things in the far corner (the lane past his place is
   * one body wide): by the doorway's near side, in from it, clear of what stands in that corner and of their way in through the doorway and on
   * along the lane (0.46 from its middle at the nearest); how long he takes to get there and back. (Item 1820: the water bottles' rack there
   * now, their necks out to 0.80 in, a good 9 cm nearer than the tissues that were: at 0.55 in his hand brushed them as he turned) */
  const asideAt = useMemo(() => store && store.at(store.room[0] + 0.1, 0.5), [store])
  const ASIDE_S = 0.9
  /** his way out into the side counter's aisle, across from his place */
  // (from the stock room, across from the doorway a little toward the wall's end, as it was while his place was in that corner (item 852:
  // across from his place now it'd be before the second fridge's door, in its swing))
  const homeAisle = useMemo(() => {
    const from = store ? store.at(store.mid - 0.25, 0) : home
    return c1.at.clone().addScaledVector(c1.along, from.clone().sub(c1.at).dot(c1.along) / c1.along.lengthSq()).addScaledVector(c1.lay, -AISLE)
  }, [home, c1, store])
  /** (item 1407) how far out that is along his way from his place: past there the stock room's lane's clear of him, and on his way back he waits there for one
   * of the floor's staff to come out of it (game/staff/storeLane) */
  const mark = useMemo(() => (storeWay ? pathLength([home, storeWay.inside, storeWay.mid, storeWay.out, homeAisle]) : 0), [home, storeWay, homeAisle])
  /** (item 1777) his way in to the water dispenser and where he stands to it (square before its bottle, its axis straight before him), and
   * the bottles' size in his frame: worked out as he sets off (it may have been moved in the editor since); false if it isn't there */
  const jugWay = () => {
    const seat = WATER_JUG.seat, disp = seat?.parent, par = g.current?.parent, j = jug.current
    if (!seat || !disp || !par || !jugShapes) return false
    seat.updateWorldMatrix(true, false)
    par.updateWorldMatrix(true, false)
    const axis = seat.getWorldPosition(new THREE.Vector3())
    const front = new THREE.Vector3(0, 0, 1).applyQuaternion(disp.getWorldQuaternion(new THREE.Quaternion())).setY(0).normalize()
    const figK = par.getWorldScale(new THREE.Vector3()).x * STAFF_SCALE
    j.stand.copy(axis).addScaledVector(front, JUG_STAND * figK)
    j.in.copy(axis).addScaledVector(front, (JUG_STAND + JUG_IN) * figK)
    par.worldToLocal(j.stand).setY(home.y)
    par.worldToLocal(j.in).setY(home.y)
    par.worldToLocal(axis)
    j.yaw = Math.atan2(axis.x - j.stand.x, axis.z - j.stand.z)
    // (by the way the customers come to it: from out in front of it)
    const from = disp.getObjectByName('water-from')
    if (from) par.worldToLocal(from.getWorldPosition(j.from)).setY(home.y)
    else j.from.copy(j.in)
    j.k = seat.getWorldScale(new THREE.Vector3()).x / figK
    j.h = jugShapes.h * j.k
    j.r = jugShapes.r * j.k
    j.last = j.in.distanceTo(j.stand)
    return true
  }
  /** (item 1810) place `k` of the stock room's rack found for him (jug's rack), as it stands now; not there, or moved out of his reach from his
   * place in the editor: none, and a bottle's taken up off the floor before him as it was */
  const rackWay = (k: number) => {
    const rack = WATER_JUG.rack, par = g.current?.parent, R = jug.current.rack, at = RACK_PLACES[k]
    R.on = R.near = false
    if (!rack || !par || !at || !jugShapes) return false
    rack.updateWorldMatrix(true, false)
    par.updateWorldMatrix(true, false)
    const mid = RACK_FOOT + (jugShapes.h * DISP_SCALE) / 2
    par.worldToLocal(rack.localToWorld(R.at.set(at.x, at.y, mid)))
    par.worldToLocal(rack.localToWorld(R.out.set(at.x, at.y, mid + 1))).sub(R.at).setY(0).normalize()
    R.y = (R.at.y - home.y) / STAFF_SCALE
    R.yaw = Math.atan2(-R.out.x, -R.out.z)
    R.side = at.x < 0 ? RACK_BY_POST : 0
    R.on = Math.hypot(R.at.x - home.x, R.at.z - home.z) < RACK_REACH
    R.near = R.on && !!storeWay && rackStand(RACK_AT, RACK_S).setY(storeWay.round.y).distanceTo(storeWay.round) < RACK_NEAR
    return R.on
  }
  /** (item 1810) where he stands `t` into taking one off the rack (his parent's frame): from his place up to it, then back a step with it */
  const rackStand = (out: THREE.Vector3, t: number) => {
    const R = jug.current.rack, over = rackAt(R.pose, t, R.y, jug.current.r, R.side).aside * STAFF_SCALE
    // (aside of it to his -x: the way he faces it is -R.out)
    out.copy(R.at).addScaledVector(R.out, R.pose.stand * STAFF_SCALE).setY(home.y)
    out.x += R.out.z * over; out.z -= R.out.x * over
    return t < RACK_STEP ? out.lerp(home, 1 - ease(t / RACK_STEP)) : out
  }
  /** (item 1777) his way to the water dispenser from `from` in the stock room (item 1820: from the rack, turned about to the doorway with a full one in
   * his arms, and back to it with the empty: `byDoor`, straight through the doorway's middle, not by the lane) */
  const jugPath = (from: THREE.Vector3, byDoor = false) => {
    const j = jug.current, out = [from, ...outOfStore().slice(byDoor ? 1 : 0), homeAisle.clone()]
    j.mark = pathLength(out)
    return [...out, j.from.clone(), j.in.clone(), j.stand.clone()]
  }
  /** (item 1792) his way in to the dispenser's paper cups and where he stands to the tube on the wall (to feed it) or the bin (to empty it),
   * square before it, and their size in his frame: worked out as he sets off (they may have been moved in the editor since); false if it
   * isn't there */
  const cupWay = (kind: 'cups' | 'cupBin') => {
    const o = kind === 'cups' ? PAPER_CUPS.tube : PAPER_CUPS.bin, par = g.current?.parent, r = cupRun.current
    const keep = o?.getObjectByName(kind === 'cups' ? 'cup-keep' : 'bin-keep'), aim = o?.getObjectByName(kind === 'cups' ? 'cup-lip' : 'bin-rim')
    if (!o || !par || !keep || !aim) return false
    o.updateWorldMatrix(true, true)
    par.updateWorldMatrix(true, false)
    par.worldToLocal(keep.getWorldPosition(r.stand)).setY(home.y)
    const at = par.worldToLocal(aim.getWorldPosition(CUP_A))
    r.yaw = Math.atan2(at.x - r.stand.x, at.z - r.stand.z)
    // (by the way the customers come to the dispenser: from out in front of it)
    const from = scene.getObjectByName('water-from')
    if (from) par.worldToLocal(from.getWorldPosition(r.from)).setY(home.y)
    else r.from.copy(r.stand)
    r.last = r.from.distanceTo(r.stand)
    r.k = o.getWorldScale(CUP_A).x / (par.getWorldScale(CUP_B).x * STAFF_SCALE)
    // (the bag as long as the bin's deep, near enough: the recycling's bag's own measure to its knot, BAG_KNOT)
    r.bagK = ((CUP_BIN_H * 0.85) / BAG_KNOT) * r.k
    r.cap = o.getObjectByName('cup-cap') ?? null
    r.over = o.getObjectByName('cup-sleeve-at') ?? null
    r.rim = o.getObjectByName('bin-rim') ?? null
    r.via = o.getObjectByName('bin-via') ?? null
    return true
  }
  /** (item 1792) the paper cups' sleeve and the bin's bag this frame, his hands on them and his bend (game/staff/cupChores): the sleeve held
   * before him on his way; at the tube, his +x hand (`right`: the one by the fridge) up to its cap and on it while it's off, the sleeve in the
   * other raised over the tube's top and let go (the tube draws it going down); at the bin, both hands to its rim, the bag's top gathered up
   * and lifted out by it, into his +x hand at his side; the other shaking a new one into the bin; home with it, set down on the stock room's
   * floor */
  const cupDraw = (c: StockChore, s: typeof st.current) => {
    const fig = g.current, r = cupRun.current, sl = sleeveHeld.current, bg = cupBag.current
    const on = !!fig && (c?.kind === 'cups' || c?.kind === 'cupBin')
    let sleeveAt: THREE.Vector3 | null = null, bagAt: THREE.Vector3 | null = null, hands = false, lean = 0
    const L = CUP_L.copy(REST_L), R = CUP_R.copy(REST_R)
    if (fig && on) {
      fig.updateWorldMatrix(true, false)
      const grip = (at: THREE.Vector3, left: boolean, right: boolean) => {
        const half = SLEEVE_HALF * r.k
        if (left) L.set(at.x - SLEEVE_GRIP, at.y - half * 0.4, at.z)
        if (right) R.set(at.x + SLEEVE_GRIP, at.y + half * 0.2, at.z)
      }
      if (c?.kind === 'cups') {
        const carry = CUP_A.copy(SLEEVE_CARRY)
        if (s.phase === 'take') { if (s.t > TAKE_S * 0.5) { sleeveAt = carry; grip(carry, true, true); hands = true } }
        else if (s.phase === 'go') { sleeveAt = carry; grip(carry, true, true); hands = true }
        else if (s.phase === 'work') {
          const b = beatOf(FEED_BEATS, s.t), k = easeK(b.k)
          lean = FEED_LEAN * feedUpAt(s.t)
          const cap = r.cap ? ownOf(r.cap.getWorldPosition(CUP_B)) : null, over = r.over ? ownOf(r.over.getWorldPosition(CUP_C)) : null
          hands = true
          // (his +x hand: off the sleeve and up to the cap, on it while it's lifted off and put back, then down)
          const onSleeve = CUP_D.set(carry.x + SLEEVE_GRIP, carry.y + SLEEVE_HALF * r.k * 0.2, carry.z)
          if (cap) {
            if (b.beat === 'reach') R.lerpVectors(onSleeve, cap, k)
            else if (b.beat === 'down') R.lerpVectors(cap, FED_R, k)
            else if (b.beat !== 'done') R.copy(cap)
            reachable(R, 1, FEED_REACH)
          }
          // (the sleeve in the other: held before him, raised over the tube's top and let go into it; his hand back after)
          if (b.beat === 'reach' || b.beat === 'lift') { sleeveAt = carry; grip(carry, true, false) }
          else if (b.beat === 'raise' && over) { sleeveAt = CUP_E.lerpVectors(carry, over, k); grip(sleeveAt, true, false) }
          else if (over && (b.beat === 'drop' || b.beat === 'cap')) {
            const from = CUP_E.copy(over).set(over.x - SLEEVE_GRIP, over.y - SLEEVE_HALF * r.k * 0.4, over.z)
            L.lerpVectors(from, FED_L, b.beat === 'drop' ? k * 0.5 : 0.5 + 0.5 * k)
          } else L.copy(FED_L)
          reachable(L, -1, FEED_REACH)
        } else if (s.phase === 'back' && s.d < FED_BACK) { L.copy(FED_L); R.copy(FED_R); hands = true }
      } else if (c?.kind === 'cupBin') {
        const hang = BAG_KNOT * r.bagK
        const side = CUP_A.set(BAG_SIDE.x, Math.max(BAG_SIDE.y, hang + 0.06), BAG_SIDE.z)
        if (s.phase === 'work') {
          const b = beatOf(BAG_BEATS, s.t), k = easeK(b.k), rim = r.rim ? ownOf(r.rim.getWorldPosition(CUP_B)) : null
          lean = 0.34 * bagBendAt(s.t)
          hands = true
          if (rim) {
            // (its rim at its front either side, the bag's top gathered up off it into a knot, lifted out by that straight up, then out of the gap
            // to his side by the fridge; item 1808: his other hand in and out by way of before the gap (`bin-via`), not through the dispenser's
            // drip tray)
            const atL = CUP_C.set(rim.x - 0.04, rim.y + 0.01, rim.z - 0.06), atR = CUP_D.set(rim.x + 0.06, rim.y + 0.01, rim.z - 0.05)
            const knot = CUP_E.set(rim.x, rim.y + 0.02, rim.z), via = r.via ? ownOf(r.via.getWorldPosition(CUP_V)) : CUP_V.lerpVectors(REST_L, rim, 0.5)
            if (b.beat === 'bend') { past(L, REST_L, via, atL, k); R.lerpVectors(REST_R, atR, k) }
            else if (b.beat === 'gather') {
              L.lerpVectors(atL, CUP_AT.set(knot.x - KNOT_HALF, knot.y, knot.z), k)
              R.lerpVectors(atR, CUP_AT.set(knot.x + KNOT_HALF, knot.y, knot.z), k)
            } else if (b.beat === 'lift') {
              const up = Math.min(1, b.k / 0.55), over = Math.max(0, (b.k - 0.55) / 0.45)
              const K = CUP_AT.copy(knot).setY(knot.y + (hang + 0.03) * easeK(up)).lerp(side, easeK(over))
              bagAt = K
              R.set(K.x + KNOT_HALF * (1 - over), K.y, K.z)
              if (over > 0) past(L, CUP_F.set(knot.x - KNOT_HALF, knot.y + hang + 0.03, knot.z), via, REST_L, easeK(over))
              else L.set(K.x - KNOT_HALF, K.y, K.z)
            } else {
              bagAt = side
              R.copy(side)
              // (a new bag shaken out into it: his other hand down into its mouth and back)
              if (b.beat === 'fresh') past(L, REST_L, via, knot, Math.sin(Math.PI * b.k))
            }
            reachable(L, -1)
            reachable(R, 1)
          }
        } else if (s.phase === 'back') {
          // (home with it at his side; set down on the floor before him there, his bend down to it and up)
          hands = true
          if (r.stow < 1) {
            const k = easeK(r.stow), down = CUP_C.set(0.05, hang + 0.005, 0.3)
            bagAt = CUP_B.lerpVectors(side, down, Math.min(1, k * 1.6))
            R.copy(bagAt)
            lean = 0.3 * Math.sin(Math.PI * r.stow)
          }
        }
      }
    }
    if (sl) {
      const show = !!sleeveAt
      if (sl.visible !== show) sl.visible = show
      if (sleeveAt) { sl.position.copy(sleeveAt); sl.scale.setScalar(r.k) }
    }
    if (bg) {
      const show = !!bagAt
      if (bg.visible !== show) bg.visible = show
      if (bagAt) { bg.position.copy(bagAt); bg.scale.setScalar(r.bagK) }
    }
    if (!fig) return
    if (on && hands) {
      fig.localToWorld(r.hands.left.copy(L))
      fig.localToWorld(r.hands.right.copy(R))
      fig.userData.handsAt = r.hands
    } else if (fig.userData.handsAt === r.hands) fig.userData.handsAt = undefined
    if (on) fig.userData.lean = lean
  }
  /** (item 1777) a bottle drawn where its pose has it in his frame (its middle, turned about his x; the model's own turn half round, as the one
   * on the seat is to him), or put away */
  const placeJug = (o: THREE.Group | null, b: BottlePose | null) => {
    if (!o) return
    if (!b) { if (o.visible) o.visible = false; return }
    const j = jug.current, half = j.h / 2
    o.visible = true
    o.scale.setScalar(j.k)
    o.rotation.set(b.turn, Math.PI, 0)
    o.position.set(b.at[0], b.at[1] - half * Math.cos(b.turn), b.at[2] - half * Math.sin(b.turn))
  }
  /** (item 1777) the dispenser's bottles this frame and his hands on them: the full one taken up off the stock room's floor and hugged to
   * him on his way; the swap's own (jugSwap); the empty one hugged on his way back and set down at home */
  const jugDraw = (c: StockChore, s: typeof st.current) => {
    const j = jug.current, fig = g.current, p = j.pose
    let full: BottlePose | null = null, empty: BottlePose | null = null, lean = 0
    let hands: { left: Out3; right: Out3 } | null = null
    const hug = (b: BottlePose) => {
      const w = j.r + SWAP.grip, hs = HUG_HANDS
      hs.left[0] = b.at[0] - w; hs.left[1] = b.at[1]; hs.left[2] = b.at[2]
      hs.right[0] = b.at[0] + w; hs.right[1] = b.at[1]; hs.right[2] = b.at[2]
      return hs
    }
    if (c?.kind === 'jug' && fig) {
      if (s.phase === 'take') {
        if (j.rack.on) {
          const q = rackAt(j.rack.pose, s.t, j.rack.y, j.r, j.rack.side)
          full = q.bottle.shown ? q.bottle : null; hands = q.hands; lean = q.lean
        } else {
          lean = floorToArms(p.full.at, Math.min(1, s.t / TAKE_S), j.h, true)
          p.full.turn = 0; full = p.full; hands = hug(full)
        }
      } else if (s.phase === 'go') {
        p.full.at[0] = SWAP.carry[0]; p.full.at[1] = SWAP.carry[1]; p.full.at[2] = SWAP.carry[2]
        p.full.turn = 0; full = p.full; hands = hug(full)
      } else if (s.phase === 'work') {
        const seat = WATER_JUG.seat
        if (seat) {
          fig.updateWorldMatrix(true, false)
          seat.updateWorldMatrix(true, false)
          seat.localToWorld(j.mid.set(0, (jugShapes?.h ?? 0.44) / 2, 0))
          fig.worldToLocal(j.mid)
          j.seat[0] = j.mid.x; j.seat[1] = j.mid.y; j.seat[2] = j.mid.z
        }
        swapAt(p, s.t, j.seat, j.h, j.r)
        full = p.full.shown ? p.full : null
        empty = p.empty.shown ? p.empty : null
        hands = p.hands
        lean = p.lean
      } else if (s.phase === 'back' && j.stow > 0 && j.rack.on) {
        // (item 1810: the empty put back on the rack, the taking the other way round)
        const q = rackAt(j.rack.pose, rackBackAt(j.stow * RACK_BACK_S), j.rack.y, j.r, j.rack.side)
        empty = q.bottle.shown ? q.bottle : null; hands = q.hands; lean = q.lean
      } else if (s.phase === 'back') {
        if (j.stow > 0) lean = floorToArms(p.empty.at, j.stow, j.h, false)
        else { p.empty.at[0] = SWAP.carry[0]; p.empty.at[1] = SWAP.carry[1]; p.empty.at[2] = SWAP.carry[2] }
        p.empty.turn = 0
        // (set down: let go of as it touches the floor)
        empty = j.stow < 1 ? p.empty : null
        hands = j.stow < 0.92 ? hug(p.empty) : null
      }
    }
    placeJug(jugFull.current, full)
    placeJug(jugEmpty.current, empty)
    if (!fig || c?.kind !== 'jug') return
    if (hands) {
      fig.updateWorldMatrix(true, false)
      fig.localToWorld(j.hands.left.set(hands.left[0], hands.left[1], hands.left[2]))
      fig.localToWorld(j.hands.right.set(hands.right[0], hands.right[1], hands.right[2]))
      fig.userData.handsAt = j.hands
    } else if (fig.userData.handsAt === j.hands) fig.userData.handsAt = undefined
    fig.userData.lean = lean
  }
  const st = useRef({ phase: 'idle' as 'idle' | 'take' | 'go' | 'work' | 'back' | 'leave', t: 0, chore: null as StockChore, path: [] as THREE.Vector3[], len: 0, d: 0,
    pos: home.clone(), yaw: 0, check: 0, done: false,
    /** (a fridge filled from behind, item 535) its hatch let go to close, and he waits by it till it's shut before he turns away */
    filled: false,
    /** (item 554) how far he's stepped in from where he stands while its back's door slides (0) to where he fills it (1), and how long he's
     * been filling it */
    slide: 0, fill: 0,
    /** (item 1147) how far through his beat with his back to the fridge's back door, opening it and shutting it; and turned as the beat has
     * it, not eased round at a radian a second (a half turn took three seconds) */
    shove: 0, shut: 0, turnNow: false,
    /** (a bin's bag, item 208) which part of the round he's at (0 at the bins, its bag out; (item 1976) 5 to the back door with it, slid open; 1 out in the
     * yard with it (item 1178: it was at the front); 6 back in, the back door slid shut; 4 a new
     * bag out of the cupboard under the sink; 3 at the bins, the new bag in; 7 going home from out there, the back door slid shut behind him), his ways, and
     * what's in his hands; how far along his way he waits for one of the floor's staff in the stock room's lane (`hold`) */
    leg: 0, waits: 0, goes: 1, ways: null as BinWays | null, bag: null as BinKind | 'new' | null, hold: 0,
    /** (item 1178) the recycling's bag's things (sorted out at the bins outside), the bins he sorts them into (the nearest the door first) and which
     * he's at; a lid he's lifted and not yet let down; where he stepped over from; how much is left in the bag (of 1); (item 1542) how quick
     * its things are handled (game/staff/binRound's sortPace), the bin's beats and how many of its kind, how many were sorted at the bins
     * before, how many in all */
    load: { cans: 0, pet: 0, glass: 0 }, sort: [] as number[], sortI: 0, lid: false, from: new THREE.Vector3(), bagK: 1,
    pace: 1, beats: [] as Beats<SortBeat>, n: 0, gone: 0, all: 0,
    /** (item 854) the way he's to face standing by (the idle's) */
    face: 0,
    /** (item 854) how far he's backed off toward the fridge to take a case from the stock behind him, so his reach ends at its front (NaN:
     * not yet worked out for this case) */
    backOff: NaN,
    /** (item 1814) at the fridge for more of what's been asked for: where he stood as he turned back to the stock (null: come to it) */
    takeFrom: null as THREE.Vector3 | null,
    /** (item 1976) how far along the stock room he's stepped to be before the stock there, taking this case (asideTo) */
    aside: 0,
    /** (item 855) how far he bends to take this case (takeLeanAt) */
    takeLean: TAKE_LEAN,
    /** (item 1349) this bin's bag taken out as the shop's left: done once it's in the dumpster, home from there (not back in for a new bag: the
     * bins are seen to overnight); and that he's out there now, for his way home and the ground under him on it */
    closing: false, outside: false,
    /** (item 1952) the rice bin's sack: his way to it; home with it emptied, how long he's been putting it by (s) */
    toRice: null as THREE.Vector3[] | null, putBy: 0 })
  /** (item 854) how far behind the wall's face the stock along the back wall stands, the nearest of it within reach either side of `spot`
   * (its crates' and cartons' own boxes as they stand: they're moved in the editor); null when it isn't there to be found */
  const stockFrontAt = (spot: THREE.Vector3): number | null => {
    const across = alongOf(spot)
    return stockFront(across - TAKE_ACROSS, across + TAKE_ACROSS)
  }
  /** how far along the wall a spot is, and how far behind its face (the stock room's terms, bar's storeOf) */
  const alongOf = (p: THREE.Vector3) => p.clone().sub(c1.at).dot(c1.along) / c1.along.lengthSq()
  const behindOf = (p: THREE.Vector3) => farOf(c1) - p.clone().sub(c1.at).dot(c1.lay) / c1.lay.lengthSq()
  /** (item 854) his way along the stock room between his place and a fridge's back, kept off the stock along the back wall where it stands
   * forward of his shoulder's reach (the cartons by the first fridge, 0.71 in: walking there along 0.45 to 0.5 in, his shoulder went 5 cm
   * into them): along a lane short of its front by his shoulder's breadth over the stretch where it stands forward (looked for every 5 cm
   * along the way), on along his place's own line till just short of that stretch and turning onto the lane away from the stock there, on
   * along it to the fridge's back itself; none where the straight way's clear. Come back to his place along its line, not slantwise toward
   * the milk crates (his clipboard went 8 cm into them as he turned to the fridge's back) */
  const laneTo = (to: THREE.Vector3): THREE.Vector3[] => {
    if (!store) return []
    const a0 = alongOf(home), a1 = alongOf(to), b0 = behindOf(home), b1 = behindOf(to)
    if (Math.abs(a1 - a0) < 0.4) return []
    const dir = Math.sign(a1 - a0), n = Math.ceil(Math.abs(a1 - a0) / 0.05)
    let first = NaN, lane = Infinity
    for (let i = 0; i <= n; i++) {
      const k = i / n, a = a0 + (a1 - a0) * k
      const front = stockFront(a - LANE_REACH, a + LANE_REACH)
      if (front === null || front - LANE_CLEAR >= b0 + (b1 - b0) * k - 0.005) continue
      if (Number.isNaN(first)) first = a
      lane = Math.min(lane, front - LANE_CLEAR)
    }
    // (none where it'd take him up against the wall: he goes the straight way)
    if (Number.isNaN(first) || lane < STORE_INSIDE) return []
    // (on his place's line to a step short of that stretch (none if it starts at his place), then onto the lane)
    const off = first - dir * 0.15
    const along = dir > 0 ? off > a0 + 0.02 : off < a0 - 0.02
    return [...(along ? [store.at(off, b0)] : []), store.at(first, lane), store.at(a1, lane)]
  }
  /** (item 854) where he takes a case from the stock behind a fridge's back: as far toward the fridge from where he waits as his reach bent
   * to it needs to end at the stock's front (TAKE_REACH), so the case comes out of its front; and that distance; (item 1976) a step along to be before it */
  const takeAt = (f: { wait: THREE.Vector3; back: THREE.Vector3 }) => {
    const aside = asideTo(alongOf(f.wait)), by = f.wait.clone().addScaledVector(c1.along, aside), front = stockFrontAt(by)
    const off = front === null ? 0 : Math.min(TAKE_BACK_MOST, Math.max(0, behindOf(f.wait) + TAKE_REACH - front))
    return { off, aside, at: by.addScaledVector(f.back.clone().sub(f.wait).normalize(), off) }
  }
  /** (item 1976) how far along the stock room it is from `a` to where the stock along its back wall's straight behind him, half a case in from its ends: the beer
   * and milk crates stood behind the second fridge, out in the yard now and the back door there; only the cartons left along that wall, a step on. None where
   * it's behind him already, or there's none */
  const asideTo = (a: number): number => {
    const p = stockProfile()
    if (!p) return 0
    let by = Infinity, from = -1
    for (let i = 0; i <= p.front.length; i++) {
      const there = i < p.front.length && p.front[i] !== Infinity
      if (there && from < 0) from = i
      if (there || from < 0) continue
      const lo = p.from + from * PROFILE_STEP + TAKE_HALF, hi = p.from + (i - 1) * PROFILE_STEP - TAKE_HALF
      const d = (lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, a))) - a
      if (Math.abs(d) < Math.abs(by)) by = d
      from = -1
    }
    return by === Infinity ? 0 : by
  }
  /** the nearest front of the stock along the back wall (behind the wall's face) over a stretch along it; null when it isn't there */
  const stockFront = (from: number, to: number): number | null => {
    const p = stockProfile()
    if (!p) return null
    let near = Infinity
    for (let i = Math.max(0, Math.floor((from - p.from) / PROFILE_STEP)); i <= Math.min(p.front.length - 1, Math.floor((to - p.from) / PROFILE_STEP)); i++) near = Math.min(near, p.front[i])
    return near === Infinity ? null : near
  }
  /** (item 855) the stock along the back wall's front, every PROFILE_STEP along the stock room: the nearest of the crates' and cartons' drawn
   * points in the room past the wall's back, as they stand now (a merged mesh's box spans all of it, out to the wall's face, and a pointer's
   * unseen proxy under the piece stood 4.9 out in the shop: from boxes, his way along the stock room ran out across the kitchen, through the
   * vegetables' sacks, the freezer and the serving counter). Worked out at most once a second (its faces, a few thousand) */
  const profileMemo = useRef<{ at: number; p: { from: number; front: Float32Array } | null; crates: THREE.Object3D | null; seen: StockSeen }>({
    at: -1e9, p: null, crates: null, seen: { nums: [], refs: [], n: 0, r: 0, same: false } })
  const stockProfile = () => {
    const now = performance.now()
    const memo = profileMemo.current
    if (now - memo.at < 1000) return memo.p
    memo.at = now
    const par = g.current?.parent
    if (!par || !store) { memo.p = null; return null }
    if (!memo.crates || !inSceneOf(memo.crates, scene)) {
      let crates: THREE.Object3D | null = null
      scene.traverse((q) => { if (!crates && q.userData?.editId === 'crates') crates = q })
      memo.crates = crates
    }
    if (!memo.crates) { memo.p = null; return null }
    const root = memo.crates
    const from = store.room[0], n = Math.ceil((store.room[1] - store.room[0]) / PROFILE_STEP) + 1
    // (all it's made from as it was: the front as it was (not with the marks not kept, `?hidmat=0`: made afresh each time, as it was))
    const k = memo.seen
    k.n = 0; k.r = 0; k.same = true
    seeRef(k, root); seeNum(k, worldMark(par) ?? NaN); seeNum(k, from); seeNum(k, n); seeNum(k, store.deep)
    seeNum(k, c1.at.x); seeNum(k, c1.at.y); seeNum(k, c1.at.z); seeNum(k, c1.along.x); seeNum(k, c1.along.y); seeNum(k, c1.along.z)
    seeNum(k, c1.lay.x); seeNum(k, c1.lay.y); seeNum(k, c1.lay.z); seeNum(k, farOf(c1))
    seeStock(root, root, k)
    const same = k.same && k.n === k.nums.length && k.r === k.refs.length && worldMark(par) !== null
    k.nums.length = k.n; k.refs.length = k.r
    if (same && memo.p) return memo.p
    memo.p = null
    const front = new Float32Array(n).fill(Infinity)
    const inv = par.matrixWorld.clone().invert(), v = new THREE.Vector3(), m4 = new THREE.Matrix4()
    // (a face at a time, over every step along that it spans: a carton's front is one big face, its points only at its corners, and taken a
    // point at a time the steps between them had none, the front there unknown and his reach let go 7 cm on into it)
    const al = new Float32Array(3), be = new Float32Array(3)
    root.traverse((q) => {
      const m = q as THREE.Mesh
      // (drawn: it and all it's under, or drawn for it by the room's merge (worldMerge's mergeAway hides it))
      if (!m.isMesh || !stockTakes(m, root)) return
      m4.multiplyMatrices(inv, m.matrixWorld)
      const pos = m.geometry.attributes.position, index = m.geometry.index
      const faces = Math.floor((index ? index.count : pos.count) / 3)
      for (let f = 0; f < faces; f++) {
        let lo = Infinity, hi = -Infinity, near = Infinity
        for (let j = 0; j < 3; j++) {
          v.fromBufferAttribute(pos, index ? index.getX(f * 3 + j) : f * 3 + j).applyMatrix4(m4).sub(c1.at)
          al[j] = v.dot(c1.along) / c1.along.lengthSq()
          be[j] = farOf(c1) - v.dot(c1.lay) / c1.lay.lengthSq()
          lo = Math.min(lo, al[j]); hi = Math.max(hi, al[j]); near = Math.min(near, be[j])
        }
        // (only what's in the room past the wall's back: not the wall, nor what's out in the shop)
        if (near < STORE_INSIDE || near > store.deep + 0.05) continue
        for (let k = Math.max(0, Math.floor((lo - from) / PROFILE_STEP)); k <= Math.min(n - 1, Math.floor((hi - from) / PROFILE_STEP)); k++) if (near < front[k]) front[k] = near
      }
    })
    memo.p = { from, front }
    return memo.p
  }
  /** (item 208) his ways for a bin's bag, in the bar's frame on the floor: from his place along the aisles to the first counter's gate, through
   * it into the kitchen and across to before the bins; (item 1178) and from them out to the bins outside, (item 1976) by the stock room's back door to the yard, and
   * back. Null while the bins by the sink or those in the yard aren't there to be found */
  const binWays = (): BinWays | null => {
    const o = g.current, par = o?.parent, route = KITCHEN_ROUTE.route
    if (!o || !par || !route) return null
    let front: THREE.Object3D | null = null, mouth: THREE.Object3D | null = null, recMouth: THREE.Object3D | null = null
    scene.traverse((q) => {
      if (!front && q.name === 'SinkBinFront') front = q
      if (!mouth && q.name === 'SinkBinTop') mouth = q
      if (!recMouth && q.name === 'SinkBinRecTop') recMouth = q
    })
    let dumpO: THREE.Object3D | null = null
    scene.traverse((q) => { if (!dumpO && q.name === 'Dumpster') dumpO = q })
    const recO = [0, 1, 2].map((i) => scene.getObjectByName(`RecycleBin${i}`) ?? null)
    // (item 1553: the food bin by the sink's mouth, and the food waste drum outside)
    const foodMouth = scene.getObjectByName('SinkFoodTop') ?? null, drumO = scene.getObjectByName('FoodDrum') ?? null
    const yard = yardRound(counters)
    if (!front || !mouth || !recMouth || !dumpO || recO.some((q) => !q) || !foodMouth || !drumO || !yard || !store || !storeWay) return null
    const local = (q: THREE.Object3D) => par.worldToLocal(q.getWorldPosition(new THREE.Vector3())).setY(0)
    const c0 = counters[0], gate = gateOf(c0, BAR_GATES[0]).mid.clone().setY(0)
    const gateIn = gate.clone().addScaledVector(c0.lay, 0.45), gateOut = gate.clone().addScaledVector(c0.lay, -aisleOf(c0))
    // (item 855: on along the aisle's line to across from the gate, then the step to its outside (0.15 off that line, at the edge of what
    // squeezePath takes as along the aisle): so the aisle's stretch is on its line from end to end, bent in past the cats' stand)
    const gateLine = c0.at.clone().addScaledVector(c0.along, gateOut.clone().sub(c0.at).dot(c0.along)).addScaledVector(c0.lay, -aisleOf(c0)).setY(0)
    // (item 859: where he stands before the bins a step along from between them away from the sink's cabinet (BIN_SHIFT, the sink's metres):
    // between them, 0.285 from the cabinet's end, his round body (0.31 across from its middle) went into it 7.5 cm (tests/e2e/sinkin.mjs))
    const sk0 = (mouth as THREE.Object3D).getWorldScale(new THREE.Vector3()).x, ps0 = par.getWorldScale(new THREE.Vector3()).x, m0 = ps0 > 0 ? sk0 / ps0 : 1
    const towardCab = local(mouth).sub(local(recMouth)).normalize()
    const bin = local(front).addScaledVector(towardCab, -BIN_SHIFT * m0)
    // (item 855: the last of the way to the bins straight in from before them, and the first of the way from them straight out (BIN_APPROACH
    // before them, square to their fronts): from round the cabinet's corner, his hands held out before him went 30 cm into the cabinet
    // coming and going, the kitchen's way cutting the corner to where he stands, the same on main)
    const fromWall = local(front).sub(local(mouth).add(local(recMouth)).multiplyScalar(0.5)).normalize()
    const before = bin.clone().addScaledVector(fromWall, BIN_APPROACH)
    const inner = route(gateIn, before)
    if (!inner.length || inner[inner.length - 1].distanceTo(before) > 0.02) inner.push(before)
    inner.push(bin.clone())
    // (items 1031, 1034: in through the gate down the middle between the till counter's end and the warmer's side, 0.449 apart: on the
    // gate's middle he went 0.197 off the till's, his round body 6.6 to 7 cm into it, sinkin.mjs)
    const narrow = KITCHEN_ROUTE.narrow ?? ((p: THREE.Vector3[]) => p)
    const toBin = narrow([home.clone(), ...outOfStore(), homeAisle.clone(), aisleCornerOf(counters, c1), gateLine.clone(), gateOut.clone(), gate.clone(), gateIn.clone(), ...inner.slice(1)])
    // (item 1178: out to the bins; item 1976: in the yard. The back door's own frame (guestbar/yardRound: along the house, away from them; out to the back lane) in
    // the bar's: the bins' fronts and middles along the house from their boxes as they stand (they're moved in the editor))
    const { d0, dOut, dAlong } = yard
    // (each of its meshes' own box's corners into the bar's frame: the world's box round a piece turned with the room reached half a metre past
    // its front, and he stood that far off it)
    const corner = new THREE.Vector3()
    const reach = (q: THREE.Object3D) => {
      q.updateWorldMatrix(true, true)
      let front = -Infinity, lo = Infinity, hi = -Infinity
      q.traverse((m) => {
        const mesh = m as THREE.Mesh
        if (!mesh.isMesh || !mesh.geometry?.attributes?.position) return
        // (item 1704: the food waste drum's pedal out before it is trodden on, not stood off: he stands off its lid's lip as before)
        if (PEDAL_PART.test(mesh.name) || PEDAL_PART.test(mesh.parent?.name ?? '')) return
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
        const gb = mesh.geometry.boundingBox!
        for (let k = 0; k < 8; k++) {
          corner.set(k & 1 ? gb.max.x : gb.min.x, k & 2 ? gb.max.y : gb.min.y, k & 4 ? gb.max.z : gb.min.z).applyMatrix4(mesh.matrixWorld)
          const pp = par.worldToLocal(corner).setY(0).sub(d0)
          front = Math.max(front, pp.dot(dOut))
          const a = pp.dot(dAlong)
          lo = Math.min(lo, a); hi = Math.max(hi, a)
        }
      })
      return { front, mid: (lo + hi) / 2 }
    }
    const pt = (a: number, out: number) => d0.clone().addScaledVector(dAlong, a).addScaledVector(dOut, out)
    const along = (pp: THREE.Vector3) => pp.clone().setY(0).sub(d0).dot(dAlong)
    // (item 1585: out there no further out than KEEP_IN in from the ground's edge (guestbar/onGround), at `a` along the house: drawn in from
    // `out` as far as he'd be past that; as it was where there's room; item 1976: and clear of the low wall along the back lane)
    const keptOut = (a: number, out: number) => {
      out = Math.min(out, yard.most)
      for (let k = 0; k < 3; k++) {
        const q = pt(a, out), d = inwardAt(par, q.x, q.y, q.z)
        if (!Number.isFinite(d) || d >= KEEP_IN - 1e-3) break
        out -= KEEP_IN - d
      }
      return out
    }
    const lane = (pp: THREE.Vector3) => { const a = along(pp); return pt(a, keptOut(a, yard.lane)) }
    // (the dumpster: before its lid nearer the door (the bins and the door are that way), facing it)
    const dr = reach(dumpO as THREE.Object3D)
    let lid = 1, lidAlong = dr.mid
    if (DUMPSTER_LIDS.at) {
      const a0 = along(par.worldToLocal(DUMPSTER_LIDS.at(0, new THREE.Vector3()))), a1 = along(par.worldToLocal(DUMPSTER_LIDS.at(1, new THREE.Vector3())))
      lid = a0 > a1 ? 0 : 1
      lidAlong = Math.max(a0, a1)
    }
    // (item 1585: stood to it on the earth, and stepped in to it no nearer its front than his step in had him (DUMP_OFF less DUMP_IN): none,
    // stood to it there)
    const dumpOut = keptOut(lidAlong, dr.front + DUMP_OFF), stepIn = DUMP_IN * STAFF_SCALE
    const dump = { stand: pt(lidAlong, dumpOut), face: pt(lidAlong, dr.front - 0.3), lid, step: Math.max(0, Math.min(stepIn, dumpOut - (dr.front + DUMP_OFF - stepIn))) }
    const recycle = recO.map((q) => {
      const r = reach(q as THREE.Object3D), out = keptOut(r.mid, r.front + STAND_OFF)
      return { stand: pt(r.mid, out), face: pt(r.mid, r.front - 0.25), room: out - r.front }
    })
    // (item 1553: the food waste drum's, kept on the ground as theirs are (item 1585))
    const fr = reach(drumO), food = { stand: pt(fr.mid, keptOut(fr.mid, fr.front + FOOD_OFF)), face: pt(fr.mid, fr.front - 0.25) }
    // (out from the bins the way he came in to them, through the gate and along the aisles; (item 1976) in at the stock room's doorway, along its lane to before the
    // back door, side on to it (slid open there); out through it, down its steps to his lane along the bins, along it to before the one he's going to; back from
    // there the same way)
    const byLane = store.at(store.mid + 0.27, 0.4)
    const toDoor = narrow([...[...inner].reverse(), gateIn.clone(), gate.clone(), gateOut.clone(), gateLine.clone(), aisleCornerOf(counters, c1), homeAisle.clone(),
      storeWay.out.clone(), storeWay.mid.clone(), byLane, yard.stand.clone()])
    const outside = [yard.stand, yard.sill, yard.landing, yard.foot]
    // (a way with no two of its points on one spot: the dumpster's stood to from the lane itself)
    const clean = (ps: THREE.Vector3[]) => ps.filter((q, i) => i === 0 || q.distanceTo(ps[i - 1]) > 0.02)
    const outTo = (stand: THREE.Vector3) => clean([...outside.map((q) => q.clone()), lane(stand), stand.clone()])
    const backFrom = (p0: THREE.Vector3) => clean([p0.clone().setY(0), lane(p0), ...[...outside].reverse().map((q) => q.clone())])
    const fromDoor = [...toDoor].reverse().map((q) => q.clone())
    const toShut = (p0: THREE.Vector3) => clean([p0.clone().setY(0), lane(p0), yard.foot.clone(), yard.shut.clone()])
    const homeFrom = (p0: THREE.Vector3) => {
      const a = lane(p0)
      // (item 1585: that walk on along it no further than KEEP_IN short of the ground's edge, fading there)
      let go = HOME_ALONG
      for (; go > 0; go -= 0.05) { const q = a.clone().addScaledVector(dAlong, go); if (!(inwardAt(par, q.x, q.y, q.z) < KEEP_IN)) break }
      return [p0.clone().setY(0), a, a.clone().addScaledVector(dAlong, Math.max(0.05, go))]
    }
    const ground = (pp: THREE.Vector3) => yard.ground(pp) ?? genkanY(counters, pp)
    // (the bags in his hands at the sink's own size: his figure's drawn smaller than the room)
    const sk = (mouth as THREE.Object3D).getWorldScale(new THREE.Vector3()).x, gs = o.getWorldScale(new THREE.Vector3()).x
    // (item 855: the cupboard under the basin from where he stands before the bins, in the sink's metres (STOW_AT, NOREN_AT): along from the
    // recycling bin's mouth to the rubbish bin's (toward the cabinet), and out from the wall (from between their mouths to where he stands))
    const mouths = { rubbish: local(mouth), recycle: local(recMouth), food: local(foodMouth) }
    const ps = par.getWorldScale(new THREE.Vector3()).x, m = ps > 0 ? sk / ps : 1
    const toward = mouths.rubbish.clone().sub(mouths.recycle).normalize()
    const out = fromWall.clone()
    const fromBin = (p: readonly [number, number]) => bin.clone().addScaledVector(toward, p[0] * m).addScaledVector(out, p[1] * m)
    return { toBin, mouths, scale: gs > 0 ? sk / gs : 1, bin: bin.clone(), stow: fromBin(STOW_AT), noren: fromBin(NOREN_AT), toward: toward.clone(),
      toDoor, doorYaw: yard.yaw, outTo, backFrom, fromDoor, toShut, homeFrom, holdOut: homeAisle.clone(), holdIn: yard.landing.clone(), out: dOut.clone(), dump, recycle, food, along, ground }
  }
  if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __stocker?: typeof st }).__stocker = st
  // (his walk in as the shop opens and home as it shuts (commuteWalk): out along the side counter's aisle, round the corner, to the front door)
  const cm = useRef<{ trip: Trip | null; arrived: boolean }>({ trip: null, arrived: false })
  /** (item 1304) how far he's stepped aside from his place for a trip to the sweeping things (0 at his place .. 1 aside), and whether he's on
   * his way there or back this frame */
  const away = useRef({ k: 0, go: false })
  /** (item 1999) his trip out to what a van's put down by the front door (guestbar/porter) */
  const port = useRef<PortTrip | null>(null)
  /** (item 1349) the bins taken out as the shop shuts: when the leaving began (item 1793: the game's minute, minutesNow(); -1 not leaving), the day it's of and how
   * many he's taken out so far that night */
  const closeBin = useRef({ from: -1, day: -1, n: 0 })
  /** (item 2026) a toilet's door, going in with the new roll in one hand and out again: slid open and shut with the other (staff/doorRun) */
  const wcDoor = useRef<DoorWalk | null>(null), wcPin = useRef(newPin()), wcOn = useRef(new THREE.Vector3())
  useEffect(() => () => { if (who.lent) stockOver(who.id); else SHOP.walking.delete(who.id) }, [who.id, who.lent])
  // (item 1381: a dumpster lid in his hand as he goes (the page changed, the shop shut) let go of, to fall shut)
  useEffect(() => () => { const B = bp.current; if (B.held >= 0) DUMPSTER_LIDS.hold?.(B.held, null); B.held = -1 }, [])
  // ---- (item 1381) his hands and the bag through a bin's round
  /** a point of the world into his own frame (in place) */
  const ownOf = (v: THREE.Vector3) => g.current!.worldToLocal(v)
  /** a point of the bar's frame (his parent's) into his own (in place) */
  const ownFromBar = (v: THREE.Vector3) => { const o = g.current!; o.parent!.localToWorld(v); return o.worldToLocal(v) }
  const setV = (v: THREE.Vector3, a: V3 | Out3) => v.set(a[0], a[1], a[2])
  /** the bins by the sink: each one's lid, its lip in its own frame, its mouth; found once (again if the sink's been put up again) */
  const sinkOf = (which: BinKind) => {
    const B = bp.current
    if (!B.sink || !B.sink.rubbish.lid.parent) {
      const lid = scene.getObjectByName('SinkBinLid'), rlid = scene.getObjectByName('SinkBinRecLid')
      const top = scene.getObjectByName('SinkBinTop'), rtop = scene.getObjectByName('SinkBinRecTop')
      // (item 1553: the food bin's half lid and its mouth under it)
      const flid = scene.getObjectByName('SinkFoodLid'), ftop = scene.getObjectByName('SinkFoodTop')
      if (!lid || !rlid || !top || !rtop || !flid || !ftop) return null
      B.sink = { rubbish: { lid, lip: lipOf(lid), top }, recycle: { lid: rlid, lip: lipOf(rlid), top: rtop }, food: { lid: flid, lip: lipOf(flid), top: ftop } }
    }
    return B.sink[which]
  }
  /** a bin by the sink's lid's lip as it's turned now, in his frame (into `out`) */
  const sinkLip = (S: { lid: THREE.Object3D; lip: THREE.Vector3 }, out: THREE.Vector3) => {
    S.lid.updateWorldMatrix(true, false)
    return ownOf(S.lid.localToWorld(out.copy(S.lip)))
  }
  /** a place out of his reach brought in to as far as his arm on that side (`sd`) goes toward it (in place) */
  const reachable = (v: THREE.Vector3, sd: number, most = REACH_MAX) => {
    const B = bp.current, sh = B.w.set(sd * SHOULDER_AT.x, SHOULDER_AT.y, SHOULDER_AT.z), d = B.q.copy(v).sub(sh), n = d.length()
    if (n > most) v.copy(sh).addScaledVector(d, most / n)
    return v
  }
  /** both hands on the knot (`k`), either side of it (`apart` of KNOT_HALF) */
  const atKnot = (k: THREE.Vector3, apart = 1) => { const B = bp.current; B.L.set(k.x - KNOT_HALF * apart, k.y, k.z); B.R.set(k.x + KNOT_HALF * apart, k.y, k.z) }
  /** (item 1976) the bag (its knot `K`, both hands at it) brought over to his -x side in that hand alone (`away`: held off from the back door as he slides it), or
   * back before him in both, a step of it this frame */
  const bagOver = (dt: number, away: boolean) => {
    const B = bp.current
    B.over = Math.max(0, Math.min(1, B.over + (away ? dt : -dt) / BAG_OVER_S))
    if (B.over <= 0) return
    const e = easeK(B.over), one = easeK(2 * e - 1)
    const kx = B.K.x, ky = B.K.y, kz = B.K.z
    B.K.lerp(AWAY_AT, e)
    B.L.set(B.L.x + B.K.x - kx, B.L.y + B.K.y - ky, B.L.z + B.K.z - kz).lerp(B.K, one)
    B.R.set(B.R.x + B.K.x - kx, B.R.y + B.K.y - ky, B.R.z + B.K.z - kz).lerp(REST_R, one)
  }
  /** whether the round's clock (`t`, on by `dt` this frame) has just come to `at` */
  const came = (t: number, dt: number, at: number) => t >= at && t - dt < at
  /** where the hands go round a bin by the sink's mouth (`mouth`, his frame; `k` the sink's metres in his) at an angle from its front (+ to his +x side), into `out` */
  const roundMouth = (mouth: THREE.Vector3, a: number, k: number, out: THREE.Vector3) => { const r = onRim(a, BIN_HALF, RIM_AT); return out.set(mouth.x + r[0] * k, mouth.y + BIN_RIM * k, mouth.z - r[1] * k) }
  /** (item 1542) where his hand is in his own frame as the figure has it this frame (its frame's run before this one: a child's first), for
   * what's in it to be put there. It comes to where it's sent a frame late and no faster than the figure lets it (StaffFigure's
   * limitHand): put where the hand was sent, a bottle being sorted was out ahead of it in a quick beat, 5 cm to 50 (tests/e2e/_sort1542.mjs).
   * `or` if it's not to be found */
  const handNow = (o: THREE.Object3D, right: boolean, out: THREE.Vector3, or: THREE.Vector3) => {
    const B = bp.current
    let h = right ? B.figR : B.figL, up = h?.parent ?? null
    while (up && up !== o) up = up.parent
    if (!up) { B.figL = o.getObjectByName('handL') ?? null; B.figR = o.getObjectByName('handR') ?? null; h = right ? B.figR : B.figL }
    return h ? o.worldToLocal(h.getWorldPosition(out)) : out.copy(or)
  }
  /**
   * (item 1381, the owner's 「記得丟垃圾或做資源回收時，要有該動作」「及垃圾袋的模型」) his hands, his bend and the bag through a bin's round
   * this frame, after where he stands is set: the beats of game/staff/binRound for what he's at, each place his hands go found where it is
   * now in his own frame (the lids' lips as they're turned, the bins' mouths). At the bin by the sink: the lid lifted with the hand on its
   * side, both hands down into its mouth, the bag's top gathered and tied there, pulled up out of it by the knot and back to him (a step
   * back as it comes), the lid let down with the hand, the bag taken in both hands. Carried out before him in both, swinging with his step; (item 1976) held
   * to one side in one as he slides the stock room's back door with the other.
   * At the dumpster: its lid's lip taken with his free hand and lifted, the bag taken low in both, heaved up before him and let go of to fly
   * in over the rim (a thud as it lands), the lid pushed over. At each recycling bin: its lid lifted, the bag's neck over its mouth and its
   * foot lifted with the other hand, what goes in that one shaken out falling in one by one (each heard landing), back, the lid let down.
   * The new bags' roll out of the cupboard under the basin in his hand; at the bin, its lid lifted, a bag torn off the roll, the roll
   * pocketed, the bag shaken open and fitted round the rim with both hands, the lid let down. Before (item 208), the bag hung from his
   * tray hold the while, his hands never at a lid, and the lids rose and fell by themselves
   */
  const binPose = (c: StockChore, s: typeof st.current, dt: number) => {
    const o = g.current, h = held.current, B = bp.current, bag = h.bag, w = s.ways
    if (bag) {
      // (the group's three, in the order they're hung in it: the rubbish's bag, the recycling's, the new ones' roll)
      const [rub, rec, fresh, fd] = bag.children
      if (rub) rub.visible = s.bag === 'rubbish'
      if (rec) rec.visible = s.bag === 'recycle'
      if (fresh) fresh.visible = s.bag === 'new'
      // (item 1553: the food bin's, hung in it after the new ones' roll)
      if (fd) fd.visible = s.bag === 'food'
    }
    const sh = shaken.current
    for (let j = 0; j < sh.length; j++) { const m = sh[j]; if (m) m.visible = false }
    if (pour.current.clump) pour.current.clump.visible = false
    if (pour.current.toe) pour.current.toe.visible = false
    // (a dumpster lid in his hand let go of once he's not at it: falling shut)
    if (B.held >= 0 && !(c?.kind === 'bin' && c.which === 'rubbish' && s.phase === 'work' && s.leg === 1)) { DUMPSTER_LIDS.hold?.(B.held, null); B.held = -1 }
    if (!o || !bag || !w || c?.kind !== 'bin') {
      if (bag) bag.visible = false
      if (B.on && o) { o.userData.handsKeep = false; o.userData.lean = 0 }
      B.on = false
      B.over = 0
      B.fly = -1
      return
    }
    B.on = true
    o.updateWorldMatrix(true, false)
    const ud = o.userData, t = s.t
    const sc = w.scale * (s.bag === 'recycle' ? 0.55 + 0.45 * s.bagK : 1), below = BAG_KNOT * sc * (s.bag === 'food' ? FOOD_BAG_K : 1)
    const L = B.L.copy(REST_L), R = B.R.copy(REST_R), K = setV(B.K, CARRY_AT)
    // (`deepK` how much more it's from front to back than across: held in by a slim bin (item 1956))
    let lean = 0, put = false, sqz = 1, deepK = 1, tall = 1, turnX = 0, turnZ = 0, show = s.bag !== null, roll = false
    if (s.phase === 'work' && s.leg === 0) {
      // ---- the full bag out of the bin by the sink
      const S = sinkOf(c.which)
      if (S) {
        const lip = sinkLip(S, B.lip), mouth = ownOf(S.top.getWorldPosition(B.M)), b = beatAt(TAKE_OUT, t), e = easeK(b.k)
        // (the lid's side: that hand lifts it and lets it down; the bag ends up in the other, before him on that side)
        // ((item 1553) the food bin's lid with his left hand, its bag in his right: carried at his right side, to the drum's lid with his left)
        const sd = c.which === 'food' ? -1 : lip.x >= 0 ? 1 : -1, mir = -sd
        const lid = sd > 0 ? R : L, other = sd > 0 ? L : R, rest = sd > 0 ? REST_R : REST_L, restO = sd > 0 ? REST_L : REST_R
        const knot0 = B.A.set(mouth.x, mouth.y + 0.02, mouth.z), tie = tieHands(b.name === 'tie' ? b.k : 0, B.tie)
        put = true
        if (b.name === 'reach') { lid.lerpVectors(rest, reachable(lip, sd), e); lean = 0.12 * e }
        else if (b.name === 'lift') { lid.copy(reachable(lip, sd)); lean = 0.12 }
        else if (b.name === 'into') {
          // (both hands down into its mouth, to where the tie starts: the bag's top gathered up off the rim)
          const to = B.B.set(knot0.x + (sd > 0 ? tie.right : tie.left)[0], knot0.y + (sd > 0 ? tie.right : tie.left)[1], knot0.z + (sd > 0 ? tie.right : tie.left)[2])
          lid.lerpVectors(reachable(lip, sd), to, e)
          const to2 = B.w.set(knot0.x + (sd > 0 ? tie.left : tie.right)[0], knot0.y + (sd > 0 ? tie.left : tie.right)[1], knot0.z + (sd > 0 ? tie.left : tie.right)[2])
          other.lerpVectors(restO, to2, e)
          lean = 0.12 + 0.24 * e
        } else if (b.name === 'tie') {
          L.set(knot0.x + tie.left[0], knot0.y + tie.left[1], knot0.z + tie.left[2])
          R.set(knot0.x + tie.right[0], knot0.y + tie.right[1], knot0.z + tie.right[2])
          K.copy(knot0)
          lean = 0.36
          if (came(t, dt, startOf(TAKE_OUT, 'tie') + 0.05)) bagRustle(o.localToWorld(B.q.copy(K)), 0.6)
        } else if (b.name === 'pull') {
          // (up out of it by the knot, then back to him (his step back's the chore's), its hand on that side of him (mirrored to the bag's))
          B.m3[0] = mir * mouth.x; B.m3[1] = mouth.y; B.m3[2] = mouth.z
          const k3 = pullKnot(b.k, B.m3, mouth.y, below, B.a3)
          K.set(mir * k3[0], k3[1], k3[2])
          atKnot(K)
          lean = 0.36 - 0.26 * e
          if (came(t, dt, startOf(TAKE_OUT, 'pull') + 0.05)) bagRustle(o.localToWorld(B.q.copy(K)), 1)
        } else if (b.name === 'shut') {
          K.set(mir * ONE_AT[0], ONE_AT[1], ONE_AT[2])
          other.copy(K)
          const from = B.B.set(K.x + sd * KNOT_HALF, K.y, K.z)
          if (b.k < 0.3) lid.lerpVectors(from, reachable(lip, sd), easeK(b.k / 0.3))
          else lid.copy(reachable(lip, sd))
          lean = 0.1 + 0.05 * e
        } else if (c.which === 'food') {
          // ((item 1553) up: the food bin's small bag to his right side in the one hand, his other hand back from the lid: taken in both before
          // him, it went into the food bin, close before him (it stands nearer where he stands than the other two))
          K.set(mir * ONE_AT[0], ONE_AT[1], ONE_AT[2]).lerp(B.B.set(SIDE_AT[0], SIDE_AT[1], SIDE_AT[2]), e)
          other.copy(K)
          lid.lerpVectors(reachable(lip, sd), rest, e)
          lean = 0.15 * (1 - e)
        } else {
          // (up: taken in both hands to carry)
          K.set(mir * ONE_AT[0], ONE_AT[1], ONE_AT[2]).lerp(B.B.set(CARRY_AT[0], CARRY_AT[1], CARRY_AT[2]), e)
          other.set(K.x - sd * KNOT_HALF * e, K.y, K.z)
          lid.lerpVectors(reachable(lip, sd), B.B.set(K.x + sd * KNOT_HALF, K.y, K.z), e)
          lean = 0.15 * (1 - e)
        }
        // (held in by the bin while it's in it, swelling out as it's freed of it: while its knot's over the mouth, as much as its foot's below the
        // rim)
        if (show && Math.abs(K.x - mouth.x) < BIN_HALF[0] * w.scale && Math.abs(K.z - mouth.z) < BIN_HALF[1] * w.scale) {
          const inside = Math.max(0, Math.min(1, (mouth.y - (K.y - below)) / below))
          sqz = bagSqueeze(inside)
          deepK = bagSqueeze(inside, BAG_HELD_IN.deep) / sqz
        }
      }
    } else if (s.phase === 'go' && (s.leg === 5 || s.leg === 1)) {
      // ---- carried out before him in both hands, swinging with his step; (item 1542) to the recycling's first bin, drawn in to his +x side
      // over the last of the way (SIDE_IN), the swing let go of as it comes
      const sw = carrySwing(ud.stepPh ?? 0, ud.walkK ?? 0, B.sw)
      setV(K, sw.knot)
      turnX = sw.turnX; turnZ = sw.turnZ
      // (item 1553: the food bin's small bag in his right hand at his side as he takes it up and as he comes up to the drum: before him in both, it went into the
      // food bin, close before him, and 16 cm into the drum's front. Item 1976: before him between the two, as the others are: at his side it stuck out past the
      // back door's post and over the low wall along his lane)
      const food = c.which === 'food'
      const k = s.leg === 5 ? (food ? 1 - easeK((s.d - 0.25) / SIDE_IN) : 0) : c.which === 'rubbish' ? 0 : easeK(1 - (s.len - s.d) / SIDE_IN)
      if (k > 0) { K.lerp(food ? B.B.set(SIDE_AT[0], SIDE_AT[1], SIDE_AT[2]) : SIDE_CARRY, k); turnX *= 1 - k; turnZ *= 1 - k }
      const one = easeK(2 * k - 1)
      atKnot(K)
      // (to his side in his +x hand alone, the other let go of it: in both there, his -x arm reached across his middle)
      if (one > 0) { L.lerp(REST_L, one); R.lerp(K, one) }
      // (item 1976: up to the stock room's back door, over to his other side, away from it, as he comes to it)
      bagOver(dt, s.leg === 5 && s.len - s.d < SIDE_IN)
      put = true
    } else if (s.phase === 'work' && s.leg >= 5) {
      // ---- (item 1976) the back door slid by hand, side on to it (game/staff/backDoor's beats): his hand on that side to its pull, his weight against it, along
      // with it till it runs by itself; the bag held away from it in his other hand meanwhile, before him again in both as he turns to go out
      const inn = s.leg !== 7, sd = inn ? 1 : -1, pull = backPull(counters, !inn, B.lip), hand = inn ? R : L, on = handOn(t)
      if (show) { atKnot(K); bagOver(dt, bagAway(t)) }
      if (pull) hand.lerp(reachable(ownFromBar(pull), sd), on)
      lean = slideLean(t, s.leg === 5)
      put = true
    } else if (s.phase === 'work' && s.leg === 1 && c.which === 'rubbish') {
      // ---- into the dumpster, its lid held up over his head (game/staff/binRound's DUMP)
      const b = beatAt(DUMP, t), e = easeK(b.k), i = w.dump.lid
      // (its lid's lip and hinge as it lies shut, and where the bag lands in it, kept in the world: found through the reach, before it's lifted)
      if (b.name === 'reach' || B.rimAt !== 100 + i) {
        const lipW = DUMPSTER_LIDS.lip?.(i, B.rimW), midW = DUMPSTER_LIDS.mid?.(i, B.landW), hingeW = DUMPSTER_LIDS.at?.(i, B.hingeW)
        if (lipW && midW && hingeW) { B.rimAt = 100 + i; B.fly = -1; B.landed = false }
      }
      if (B.rimAt === 100 + i) {
        // (in his frame as he stands now: its lip shut, how deep its lid is, how far up he holds it)
        const rimO = ownOf(B.q.copy(B.rimW)), hO = ownOf(B.q2.copy(B.hingeW))
        B.rim[0] = rimO.x; B.rim[1] = rimO.y; B.rim[2] = rimO.z
        const aHold = holdAngle(B.rim, Math.hypot(hO.y - rimO.y, hO.z - rimO.z))
        // (the lid as his hand has it, let go of in the drop to fall shut)
        const la = lidAngle(t, aHold)
        if (la !== null) { DUMPSTER_LIDS.hold?.(i, la); B.held = i }
        else if (B.held === i) { DUMPSTER_LIDS.hold?.(i, null); B.held = -1 }
        // (his left hand on its lip as it's turned now, a little to his left of his middle, before its edge and under its top)
        const lipNow = DUMPSTER_LIDS.lip?.(i, B.lip)
        const grip = lipNow ? ownOf(lipNow).add(B.w.set(0, -0.03, -0.05)).setX(-0.15) : B.w.set(-0.15, B.rim[1] - 0.03, B.rim[2] - 0.05)
        put = true
        if (b.name === 'reach') {
          // (the bag to his right hand at his side, both on its knot till it's there; his left hand on to the lid's lip)
          setV(K, sideKnot(b.k, B.a3))
          R.set(K.x + KNOT_HALF * (1 - easeK(b.k / 0.6)), K.y, K.z)
          L.lerpVectors(B.B.set(K.x - KNOT_HALF, K.y, K.z), grip, easeK((b.k - 0.45) / 0.55))
          lean = 0.04 * e
        } else if (b.name === 'lift') {
          // (lifted, up over his head; he straightens and leans back a little under it)
          setV(K, SIDE_AT); R.copy(K); L.copy(grip)
          lean = 0.04 - 0.1 * e
        } else if (b.name === 'hoist') {
          // (the bag up at his side till its foot's over the rim, swinging out a little as it comes up)
          setV(K, hoistKnot('hoist', b.k, B.rim, below, B.a3)); R.copy(K); L.copy(grip)
          turnZ = -0.12 * Math.sin(b.k * Math.PI)
          lean = -0.06
          if (came(t, dt, startOf(DUMP, 'hoist') + 0.05)) bagRustle(o.localToWorld(B.q.copy(K)), 0.4)
        } else if (b.name === 'in') {
          // (on in under the lid, leaning in to it, and let go of; his hand back out)
          setV(R, hoistKnot('in', b.k, B.rim, below, B.a3)); L.copy(grip)
          if (b.k < LET_GO) { K.copy(R); turnX = 0.25 * easeK(b.k / LET_GO) }
          lean = -0.06 + 0.12 * easeK(b.k / LET_GO)
          if (b.k >= LET_GO && B.fly < 0 && !B.landed) {
            // (let go of: its drop worked out in his frame as he stands, its ends kept in the world)
            const f = hoistKnot('in', LET_GO, B.rim, below, B.a3), land = ownOf(B.q.copy(B.landW))
            B.to[0] = land.x; B.to[1] = land.y - 0.12; B.to[2] = land.z
            B.dropT = dropTime(f[1] - B.to[1])
            o.localToWorld(setV(B.fromW, f)); o.localToWorld(setV(B.toW, B.to))
            B.fly = 0
          }
        } else if (b.name === 'drop') {
          // (his right hand down to his side; the lid held a moment more while the bag drops, brought down a way and let go of)
          R.lerpVectors(B.B.set(OUT_AT[0], OUT_AT[1], OUT_AT[2]), REST_R, easeK(b.k / 0.6))
          if (b.k < LET_DOWN) { L.copy(grip); B.lipGo.copy(grip) }
          else L.lerpVectors(B.lipGo, REST_L, easeK((b.k - LET_DOWN) / (1 - LET_DOWN)))
          lean = 0.06 * (1 - e)
        }
        // (the bag's drop once let go of: down into it, a thump as it lands, gone in)
        if (B.fly >= 0 && !B.landed) {
          B.fly += dt
          const kf = Math.min(1, B.fly / B.dropT)
          K.lerpVectors(B.fromW, B.toW, kf)
          K.y = B.fromW.y + (B.toW.y - B.fromW.y) * kf * kf
          ownOf(K)
          turnX = 0.25 + 0.6 * kf
          if (kf >= 1) { B.landed = true; bagThud(o.localToWorld(B.q.copy(K))) }
        }
        // (gone in: or past its drop without it seen (the round run on ahead))
        if (B.landed || (B.fly < 0 && (b.name === 'drop' || b.name === 'done'))) show = false
      }
    } else if (s.phase === 'work' && s.leg === 1 && c.which === 'food') {
      // ---- (item 1553) the food poured out into the food waste drum outside (game/staff/binRound's POUR; the drum's lid lifted and let
      // down by the round, guestbar/foodDrum's own swing): the bag to his right side, (item 1704) his foot out onto the drum's pedal and
      // treading it down, the lid up with it; the bag up over the mouth in both hands, hanging into it, its knot undone; turned over, its neck
      // in his right hand down at the mouth, its foot up in his left, the food sliding out and falling in, a clump and then the rest shaken
      // out; turned back and to his side, clear of the mouth, the pedal let up (the lid falling shut) and his foot back under him; the empty
      // bag folded up before him and pocketed, for the rubbish. Before (item 1553), his left hand lifted the lid by its lip and pushed it over
      // to fall shut
      const P = pour.current, b = beatAt(POUR, t), e = easeK(b.k)
      const lipW = FOOD_DRUM_LID.lip?.(B.H), midW = FOOD_DRUM_LID.mid?.(B.I)
      if (lipW && midW) {
        const mouth = P.mouth.copy(ownOf(midW))
        // (the knot over the mouth, the bag's foot just over it (any lower, it went through the drum's front rim coming over); the neck down at
        // the mouth turned over)
        const hang = B.F.set(mouth.x, mouth.y + 0.05 + below, mouth.z), neck = B.G.set(mouth.x, mouth.y + 0.07, mouth.z)
        const left = pourLeft(t)
        sqz = 0.55 + 0.45 * left; tall = 0.55 + 0.45 * left
        put = true
        // (the bag's foot as it's turned over about its knot (the bag's origin), in his frame: where his other hand has it)
        const footAt = (k: THREE.Vector3, turn: number) => P.foot.set(k.x, k.y - below * tall * Math.cos(turn), k.z - below * tall * Math.sin(turn))
        if (b.name === 'reach' || b.name === 'lift') {
          // (the bag at his right side already (drawn in to it coming up), his foot going out onto the pedal and treading it, the lid coming up;
          // leant back a little as his weight goes onto it, then forward to the mouth)
          setV(K, SIDE_AT); R.copy(K)
          lean = b.name === 'reach' ? -0.03 * e : -0.03 + 0.1 * e
        } else if (b.name === 'over') {
          overArc(K, B.B.set(SIDE_AT[0], SIDE_AT[1], SIDE_AT[2]), hang, b.k, true)
          atKnot(K)
          lean = 0.1 + 0.06 * e
          if (came(t, dt, startOf(POUR, 'over') + 0.1)) bagRustle(o.localToWorld(B.q.copy(K)), 0.5)
        } else if (b.name === 'open') {
          // (its knot undone: his hands round each other at it, as it was tied, the other way)
          K.copy(hang)
          const tie = tieHands(1 - b.k, B.tie)
          L.set(K.x + tie.left[0], K.y + tie.left[1], K.z + tie.left[2])
          R.set(K.x + tie.right[0], K.y + tie.right[1], K.z + tie.right[2])
          lean = 0.16
          if (came(t, dt, startOf(POUR, 'open') + 0.05)) bagRustle(o.localToWorld(B.q.copy(K)), 0.7)
        } else if (b.name === 'tip' || b.name === 'shake') {
          // (turned over: the neck brought down to the mouth in his right, the foot lifted in his left; shaken twice at the end)
          turnX = pourTurn(t)
          K.lerpVectors(hang, neck, b.name === 'tip' ? e : 1)
          K.y += pourShake(t)
          R.set(K.x + 0.02, K.y + 0.01, K.z)
          L.copy(reachable(footAt(K, turnX), -1))
          lean = 0.18
        } else if (b.name === 'back') {
          // (turned back up and drawn back to his right side, clear of the mouth before the lid's let down (let down as it came back, it shut
          // through the bag turned over still: the side pour shots); his left hand with its foot as it comes up, then up to the lid stood open)
          turnX = pourTurn(t)
          // (back first, then down: straight down to his side its foot went through the drum's front rim)
          overArc(K, neck, B.B.set(SIDE_AT[0], SIDE_AT[1], SIDE_AT[2]), pourBack(t), false)
          R.copy(K)
          if (b.k < 0.6) L.copy(reachable(footAt(K, turnX), -1))
          else L.lerpVectors(reachable(footAt(K, turnX), -1), REST_L, easeK((b.k - 0.6) / 0.4))
          lean = 0.18 - 0.1 * e
        } else if (b.name === 'shut') {
          // (the bag at his right side, his hands down; the pedal let up, the lid falling shut, his foot back under him)
          setV(K, SIDE_AT)
          R.copy(K)
          lean = 0.08 * (1 - e)
        } else if (b.name === 'fold') {
          // (folded up before his right side, clear of the lid as it falls shut, smaller and smaller, then into his right pocket)
          const fk = easeK(b.k / 0.7)
          K.lerpVectors(B.B.set(SIDE_AT[0], SIDE_AT[1], SIDE_AT[2]), FOOD_FOLD_AT, easeK(b.k / 0.3))
          if (b.k > 0.7) K.lerp(FOOD_POCKET_AT, easeK((b.k - 0.7) / 0.3))
          L.set(K.x - KNOT_HALF * (1 - 0.5 * fk), K.y, K.z)
          R.set(K.x + KNOT_HALF * (1 - 0.5 * fk), K.y, K.z)
          sqz = 0.55 * (1 - 0.6 * fk); tall = 0.55 * (1 - 0.75 * fk)
          if (b.k > 0.9) show = false
          if (came(t, dt, startOf(POUR, 'fold') + 0.1)) bagRustle(o.localToWorld(B.q.copy(K)), 0.4)
        } else show = false
        // (item 1704: his foot: tucked under him, lifted out over the pedal's front edge and down onto its tread, on it as it's trodden down
        // (the tread followed as the pedal turns: guestbar/foodDrum's), lifted off it once it's let up and back under him; tipped as the
        // tread is; out of sight tucked)
        const toe = P.toe, out = pourFoot(t), treadW = FOOD_DRUM_LID.pedal?.(B.q)
        if (toe && treadW && out > 0.02) {
          const tread = P.tread.copy(ownOf(treadW))
          // (on it from the shut's start only while the pedal's still down: lifted off it after)
          const off = b.name === 'shut' ? Math.min(1, b.k / 0.2) : 0
          toe.position.set(FOOT.x, tread.y + FOOT.h / 2, tread.z - 0.01)
          toe.position.lerpVectors(FOOT.tuck, toe.position, out)
          toe.position.y += FOOT.lift * (Math.sin(Math.PI * Math.min(1, out)) + off * out * 0.6)
          toe.rotation.set(-pedalFor(-FOOD_DRUM_LID.up()) * out * (1 - off), 0, 0)
          toe.visible = true
        }
        // (the food out of the bag: a clump falls from its neck as it's half over, the rest as it's shaken; each into what's in the drum, heard
        // landing soft, the drum fuller)
        const cl = P.clump
        if (P.at < 0 && P.gone < 2 && ((P.gone === 0 && left < 0.7) || (P.gone === 1 && b.name === 'shake' && b.k > 0.3))) {
          P.at = t; P.from.copy(K).setY(K.y - 0.02); P.fall = Math.max(0.05, P.from.y - (mouth.y - 0.16))
        }
        if (P.at >= 0) {
          const ft = t - P.at, dy = 0.5 * POUR_G * ft * ft
          if (dy >= P.fall) {
            P.at = -1
            P.gone += 1
            pourIn(P.k * FOOD_POUR * (P.gone === 1 ? 0.6 : 0.4), SHOP.day)
            binDropSound('pack', o.localToWorld(B.q.copy(mouth)))
          } else if (cl) {
            // (the first the most of it, the rest shaken out after it smaller; its middle where it fell from, turning a little as it falls)
            const ck = CLUMP_K * sc * (P.gone === 0 ? 1 : 0.7)
            cl.visible = true
            cl.position.set(P.from.x - CLUMP_MID.x * ck, P.from.y - dy - CLUMP_MID.y * ck, P.from.z - CLUMP_MID.z * ck)
            cl.scale.setScalar(ck)
            cl.rotation.set(0, ft * 3, 0)
          }
        }
      }
    } else if (s.phase === 'work' && s.leg === 1) {
      // ---- (item 1542) the recycling sorted by hand into each bin its things go in: the bag set down at his side (its neck opened at the
      // first bin), the lid lifted, each thing taken out of the bag and looked at, made ready (a PET bottle's cap twisted off and pocketed,
      // the bottle squeezed flat; a can crushed; a glass bottle taken in both hands) and put in (let go of over the mouth; the glass lowered
      // in), the lid let down, the bag taken up again (or, emptied, folded flat and pocketed)
      const i = s.sort[s.sortI], b = sortAt(s.beats, t, NOW_POSE), e = easeK(b.k), ki = i ?? 0, kind = SORT_KIND[ki] ?? 'pet', glass = kind === 'glass'
      const lipW = RECYCLE_LIDS.lip?.(ki, B.lip), midW = RECYCLE_LIDS.mid?.(ki, B.mid)
      if (lipW && midW && i !== undefined) {
        const lip = ownOf(lipW), mid = ownOf(midW)
        // (its mouth, from its lid's middle and its lip lying shut, once he's before it and before it's lifted)
        if (b.name === 'step' || b.name === 'down' || B.rimAt !== i) {
          B.rimAt = i; B.rim[0] = mid.x; B.rim[1] = mid.y; B.rim[2] = mid.z; B.rimF[0] = lip.x; B.rimF[1] = lip.y; B.rimF[2] = lip.z
        }
        put = true
        const first = s.sortI === 0, h = ITEM_H[ki], at = (f: number) => b.from + f * (b.to - b.from)
        // (the bag's knot as it stands on the ground at his side, his hand in at its neck; over the bin's mouth's front part, where a bottle
        // or a can's let go of (its middle) and a glass bottle's set in from; the lid's lip as far as his hand goes to it)
        const down = B.D.set(BAG_DOWN.x, below, BAG_DOWN.z), neck = B.E.set(down.x - 0.02, below - 0.02, down.z)
        const aimX = B.rimF[0] + AIM_IN * (B.rim[0] - B.rimF[0]), aimZ = B.rimF[2] + AIM_IN * (B.rim[2] - B.rimF[2])
        const over = reachable(B.F.set(aimX, B.rim[1] + LET_OVER + h / 2, aimZ), 1)
        const into = reachable(B.I.set(aimX, B.rim[1] + GLASS_OVER + h / 2, aimZ), 1)
        const lidL = reachable(B.H.copy(lip), -1)
        // (where his hands are once a thing's in: over the mouth (a glass bottle in both, one each side of it), the other at rest)
        const putR = glass ? B.G.set(into.x + GRIP, into.y, into.z) : over, putL = glass ? B.P.set(into.x - GRIP, into.y, into.z) : REST_L
        // (what he holds is at his hand, but a glass bottle taken in both hands: between them)
        let itemAt: THREE.Vector3 = R, inBoth = false
        K.copy(down)
        switch (b.name) {
          case 'step':
            // (carried in from the sink in both hands and drawn in to his +x side in that hand over the last of the way there (SIDE_IN): held
            // there as he settles; to the next bin so too, clear of the bins' fronts (SIDE_CARRY))
            K.copy(SIDE_CARRY); R.copy(K)
            break
          case 'down':
            // (set down on its foot at his side, straight down, bent to it; at the first his other hand to its knot, to open its neck)
            K.copy(SIDE_CARRY).lerp(down, e)
            R.copy(K)
            if (first) L.lerp(B.A.set(K.x - KNOT_HALF, K.y, K.z), e)
            lean = 0.3 * e
            if (came(t, dt, at(0.8))) bagRustle(o.localToWorld(B.q.copy(K)), 0.5)
            break
          case 'open': {
            // (its neck worked open with both hands: round the knot the way it was tied, undone)
            const tie = tieHands(1 - b.k, B.tie)
            L.set(K.x + tie.left[0], K.y + tie.left[1], K.z + tie.left[2])
            R.set(K.x + tie.right[0], K.y + tie.right[1], K.z + tie.right[2])
            lean = 0.3
            if (came(t, dt, at(0.1))) bagRustle(o.localToWorld(B.q.copy(K)), 0.7)
            break
          }
          case 'reach': {
            // (up from the bag, his free hand to the lid's lip)
            const tie = tieHands(0, B.tie)
            if (first) R.lerpVectors(B.J.set(K.x + tie.right[0], K.y + tie.right[1], K.z + tie.right[2]), REST_R, e)
            else R.lerpVectors(K, REST_R, e)
            L.lerpVectors(first ? B.A.set(K.x + tie.left[0], K.y + tie.left[1], K.z + tie.left[2]) : REST_L, lidL, e)
            lean = 0.3 * (1 - e) + 0.06 * e
            break
          }
          case 'lift':
            // (the lid lifted (the round's set it going): his hand with its lip as far as it reaches; it swings on over by itself)
            L.copy(lidL)
            lean = 0.06
            break
          case 'dip':
            // (bent to the bag, his +x hand in at its neck (back from over the mouth first, then down); the other back to rest)
            overArc(R, b.item === 0 ? REST_R : putR, neck, b.k, false)
            overArc(L, b.item === 0 ? lidL : putL, REST_L, b.k, false)
            lean = 0.06 + 0.26 * e
            if (came(t, dt, at(0.85))) bagRustle(o.localToWorld(B.q.copy(neck)), 0.35)
            break
          case 'draw':
            // (up out of it with the thing, straight up out of its neck first and then in before him, held up to look at: on a line from its
            // neck to there it went out through the bag's side)
            overArc(R, neck, LOOK_AT, b.k, true)
            lean = 0.32 - 0.28 * e
            break
          case 'cap': {
            // (a PET bottle's cap: his other hand to it, twisted off, lifted off its neck and taken to his pocket)
            const c = capOf(b.k), top = B.A.set(LOOK_AT.x, LOOK_AT.y + h / 2 + CAP_H / 2 + 0.006 + 0.02 * c.off, LOOK_AT.z)
            R.copy(LOOK_AT)
            if (b.k < 0.2) L.lerpVectors(REST_L, top, easeK(b.k / 0.2))
            else if (c.away <= 0) L.set(top.x + 0.008 * Math.cos(c.turn), top.y, top.z + 0.008 * Math.sin(c.turn))
            else L.lerpVectors(top, POCKET_AT, c.away)
            lean = 0.04
            if (came(t, dt, at(0.25))) sortSound('cap', o.localToWorld(B.q.copy(top)))
            break
          }
          case 'crush': {
            // (pressed flat: his other hand on its top, coming down as it gives)
            const c = crushOf(kind, (b.k - 0.3) / 0.7), top = B.A.set(LOOK_AT.x, LOOK_AT.y + (h / 2) * c.tall + 0.012, LOOK_AT.z)
            R.copy(LOOK_AT)
            if (b.k < 0.3) L.lerpVectors(kind === 'pet' ? POCKET_AT : REST_L, top, easeK(b.k / 0.3))
            else L.copy(top)
            lean = 0.04
            if (came(t, dt, at(0.35))) sortSound(kind === 'can' ? 'can' : 'pet', o.localToWorld(B.q.copy(LOOK_AT)))
            break
          }
          case 'hold':
            // (a glass bottle taken in both hands, one each side of it)
            itemAt = LOOK_AT
            R.lerpVectors(LOOK_AT, B.J.set(LOOK_AT.x + GRIP, LOOK_AT.y, LOOK_AT.z), e)
            L.lerpVectors(REST_L, B.A.set(LOOK_AT.x - GRIP, LOOK_AT.y, LOOK_AT.z), e)
            lean = 0.04
            break
          case 'in':
            // (up and over the bin's mouth and let go of six tenths through: it falls in; his other hand back to rest)
            overArc(R, LOOK_AT, over, b.k / 0.6, true)
            L.lerpVectors(B.A.set(LOOK_AT.x, LOOK_AT.y + (h / 2) * crushOf(kind, 1).tall + 0.012, LOOK_AT.z), REST_L, easeK(b.k / 0.4))
            lean = 0.04 + 0.08 * e
            if (came(t, dt, at(0.6))) { B.dropAt = t; B.dropFrom.copy(over); B.dropKind = ki }
            break
          case 'lower': {
            // (in both hands up and over the mouth, its foot just over the rim, let go of (three quarters through): set in, not thrown)
            const mid2 = overArc(B.J, LOOK_AT, into, b.k / 0.75, true)
            itemAt = mid2
            inBoth = true
            R.set(mid2.x + GRIP, mid2.y, mid2.z)
            L.set(mid2.x - GRIP, mid2.y, mid2.z)
            lean = 0.04 + 0.1 * easeK(b.k / 0.75)
            if (came(t, dt, at(0.75))) { B.dropAt = t; B.dropFrom.copy(into); B.dropKind = ki }
            break
          }
          case 'shut':
            // (his hand to the lid's lip and it pushed over: it falls shut; the other back from over the mouth to rest)
            if (s.n > 0) {
              overArc(R, putR, REST_R, b.k / 0.5, false)
              overArc(L, putL, lidL, b.k / 0.4, true)
            } else L.copy(lidL)
            lean = 0.06
            break
          case 'up':
            // (bent to the bag, taken up by its knot in his +x hand to carry to the next bin)
            if (b.k < 0.35) { R.lerpVectors(REST_R, down, easeK(b.k / 0.35)); lean = 0.06 + 0.24 * easeK(b.k / 0.35) }
            else { K.lerp(SIDE_CARRY, easeK((b.k - 0.35) / 0.65)); R.copy(K); lean = 0.3 * (1 - easeK((b.k - 0.35) / 0.65)) }
            overArc(L, lidL, REST_L, b.k / 0.4, false)
            break
          case 'fold': {
            // (the emptied bag taken up in both hands, folded flat before him and put in his pocket)
            const a = easeK(b.k / 0.3), u = easeK((b.k - 0.3) / 0.3), f = easeK((b.k - 0.6) / 0.25), pk = easeK((b.k - 0.85) / 0.15)
            if (b.k < 0.3) {
              // (back from the lid's lip first, then down: on a line from it his hand went 2 cm through the bin's front)
              overArc(L, lidL, B.A.set(down.x - KNOT_HALF, down.y, down.z), b.k / 0.3, false)
              R.lerpVectors(REST_R, B.J.set(down.x + KNOT_HALF, down.y, down.z), a)
              lean = 0.06 + 0.24 * a
            } else {
              K.lerp(FOLD_AT, u)
              if (pk > 0) K.lerp(POCKET_AT, pk)
              atKnot(K, 1 - 0.6 * f)
              if (pk > 0) R.lerp(REST_R, pk)
              lean = 0.3 * (1 - u)
            }
            sqz = 1 - 0.7 * f
            tall = 1 - 0.65 * f
            if (b.k > 0.97) show = false
            if (came(t, dt, at(0.65))) bagRustle(o.localToWorld(B.q.copy(K)), 0.6)
            break
          }
          default:
            // ('done': carried on to the next bin, or the bag pocketed and his hand back from his pocket)
            if (s.sortI + 1 < s.sort.length) { K.copy(SIDE_CARRY); R.copy(K) }
            else { show = false; L.lerpVectors(POCKET_AT, REST_L, e) }
        }
        // (bent toward the bin no further than the room before it lets him (BEND_ROOM): stood his whole STAND_OFF off, as far as he bends
        // (BEND_MOST); kept in on the earth before it (item 1585's keptOut), less, and none at all with BEND_ROOM)
        const room = w.recycle[ki]?.room ?? STAND_OFF
        lean = Math.min(lean, BEND_MOST * Math.max(0, Math.min(1, (room - BEND_ROOM) / (STAND_OFF - BEND_ROOM))))
        // (the thing in his hand, from its draw out of the bag till it's let go of: squashed as it's crushed and staying so; a PET bottle's
        // cap on it till it's twisted off, then in his hand to his pocket. At his hand as the figure has it this frame (handNow), not where
        // it's sent; a glass bottle set in, between his two)
        const holding = b.item >= 0 && b.name !== 'dip' && !(b.name === 'in' && b.k >= 0.6) && !(b.name === 'lower' && b.k >= 0.75)
        const item = sh[0], cap = sh[1], fall = sh[2]
        const heldAt = !holding || (itemAt !== R && !inBoth) ? itemAt : !inBoth ? handNow(o, true, B.hr, R)
          : handNow(o, true, B.hr, R).add(handNow(o, false, B.hl, L)).multiplyScalar(0.5)
        if (item && holding) {
          if (item.geometry !== ITEM_GEO[ki]) { item.geometry = ITEM_GEO[ki]; item.material = ITEM_MAT[ki] }
          const c = crushOf(kind, b.name === 'crush' ? (b.k - 0.3) / 0.7 : b.name === 'in' ? 1 : 0)
          item.position.copy(heldAt)
          item.rotation.set(b.name === 'in' ? 0.35 * easeK(b.k / 0.6) : 0, 0, 0)
          item.scale.set(c.wide, c.tall, c.wide)
          item.visible = true
        }
        const capOn = kind === 'pet' && b.item >= 0 && (b.name === 'draw' || (b.name === 'cap' && capOf(b.k).away < 0.95))
        if (cap && capOn) {
          const c = capOf(b.name === 'cap' ? b.k : 0)
          if (c.away > 0) { const l = handNow(o, false, B.hl, L); cap.position.set(l.x, l.y + 0.012, l.z) }
          else cap.position.set(heldAt.x, heldAt.y + h / 2 + CAP_H / 2 + 0.02 * c.off, heldAt.z)
          cap.rotation.set(0, c.turn, 0)
          cap.visible = true
        }
        // (the last let go of, falling in: gone as it lands on what's in it, heard landing)
        if (fall && B.dropAt >= 0) {
          const ft = t - B.dropAt, y = B.dropFrom.y - 0.5 * FALL_G * ft * ft, dk = B.dropKind
          if (ft < 0 || y < B.rim[1] - FALL_IN) {
            if (ft >= 0) binDropSound(SORT_KIND[dk], o.localToWorld(B.q.set(B.dropFrom.x, B.rim[1], B.dropFrom.z)))
            B.dropAt = -1
          } else {
            if (fall.geometry !== ITEM_GEO[dk]) { fall.geometry = ITEM_GEO[dk]; fall.material = ITEM_MAT[dk] }
            const c = crushOf(SORT_KIND[dk], 1)
            fall.scale.set(c.wide, c.tall, c.wide)
            fall.position.set(B.dropFrom.x, y, B.dropFrom.z)
            fall.rotation.set(SORT_KIND[dk] === 'glass' ? 0 : 0.35 + ft * 6, 0, 0)
            fall.visible = true
          }
        }
      }
    } else if (s.phase === 'work' && s.leg === 4) {
      // ---- the new bags' roll out of the cupboard under the basin: both hands in under its noren, the roll out in his -x hand
      const bend = (t - STOW_STEP) / STOW_BEND, back = (t - STOW_STEP - STOW_BEND) / STOW_STEP
      if (bend > 0 && back <= 0) {
        const nor = ownFromBar(B.A.copy(w.noren))
        nor.y = 0.28
        if (nor.z > 0.48) nor.multiplyScalar(0.48 / nor.z).setY(0.28)
        lean = STOW_LEAN * Math.sin(Math.min(1, bend) * Math.PI)
        if (bend < 0.5) {
          const k2 = easeK(bend * 2)
          L.lerpVectors(REST_L, B.B.set(nor.x - 0.06, nor.y, nor.z), k2)
          R.lerpVectors(REST_R, B.w.set(nor.x + 0.06, nor.y, nor.z), k2)
        } else {
          const k2 = easeK((bend - 0.5) * 2)
          L.lerpVectors(B.B.set(nor.x - 0.06, nor.y, nor.z), ROLL_AT, k2)
          R.lerpVectors(B.w.set(nor.x + 0.06, nor.y, nor.z), REST_R, k2)
        }
        put = true
      } else if (back > 0) { L.copy(ROLL_AT); put = true }
      roll = s.bag === 'new'
    } else if (s.phase === 'work' && s.leg === 3) {
      // ---- the new bag in
      const S = sinkOf(c.which)
      if (S) {
        const lip = sinkLip(S, B.lip), mouth = ownOf(S.top.getWorldPosition(B.M)), b = beatAt(PUT_IN, t), e = easeK(b.k)
        const r = w.scale
        put = true
        roll = s.bag === 'new'
        L.copy(ROLL_AT)
        if (b.name === 'reach') { R.lerpVectors(REST_R, reachable(lip, 1), e); lean = 0.12 * e }
        else if (b.name === 'lift') { R.copy(reachable(lip, 1)); lean = 0.12 }
        else if (b.name === 'tear') {
          // (the bag hanging off the roll's front taken and tugged down off it, the roll jerked with it)
          if (b.k < 0.4) R.lerpVectors(reachable(lip, 1), TEAR_AT, easeK(b.k / 0.4))
          else R.lerpVectors(TEAR_AT, TORN_AT, easeK((b.k - 0.4) / 0.6))
          L.y -= 0.015 * Math.sin(Math.max(0, Math.min(1, (b.k - 0.4) / 0.3)) * Math.PI)
          lean = 0.12 - 0.08 * e
          if (came(t, dt, startOf(PUT_IN, 'tear') + 0.16)) bagRustle(o.localToWorld(B.q.copy(TEAR_AT)), 0.7)
        } else if (b.name === 'stow') { L.lerpVectors(ROLL_AT, POCKET_AT, e); R.copy(TORN_AT); lean = 0.04 }
        else if (b.name === 'fit') {
          // (shaken open and fitted round the rim, his hands going round it each their own way and back)
          const f = fitRound(b.k), e0 = easeK(b.k / 0.15)
          L.lerpVectors(POCKET_AT, roundMouth(mouth, f.left, r, B.B), e0)
          R.lerpVectors(TORN_AT, roundMouth(mouth, f.right, r, B.w), e0)
          lean = 0.04 + 0.32 * easeK(b.k / 0.2)
          if (came(t, dt, startOf(PUT_IN, 'fit') + 0.05)) bagRustle(o.localToWorld(B.q.copy(mouth)), 0.9)
        } else {
          const f = fitRound(1)
          if (b.k < 0.3) R.lerpVectors(roundMouth(mouth, f.right, r, B.B), reachable(lip, 1), easeK(b.k / 0.3))
          else R.copy(reachable(lip, 1))
          L.lerpVectors(roundMouth(mouth, f.left, r, B.w), REST_L, e)
          lean = 0.36 * (1 - e)
        }
      }
    }
    ud.lean = lean
    if (put) {
      o.localToWorld(B.hands.left.copy(L))
      o.localToWorld(B.hands.right.copy(R))
      ud.handsAt = B.hands
      ud.handsKeep = true
    } else ud.handsKeep = false
    bag.visible = show
    if (show) {
      if (roll) {
        // (the roll in his -x hand, on its palm)
        bag.position.set(L.x, L.y + 0.025, L.z + 0.03)
        bag.rotation.set(0, 0, 0)
        bag.scale.setScalar(w.scale)
      } else {
        bag.position.copy(K)
        bag.rotation.set(turnX, 0, turnZ)
        bag.scale.set(sc * sqz, sc * tall, sc * sqz * deepK)
      }
    }
  }
  useFrame((_, dt0) => {
    // (worn out, at half pace (the owner's))
    const dt = Math.min(dt0, 0.1) * paceOfStaff(who.id)
    // (his figure's own step, which his hands go by (StaffFigure's): the drinks in his arms nudged in with them (item 1218))
    const figDt = tick(dt0)
    // (his walk in and home at his own pace, as everyone else's is (commuteWalk's paceOf): the shift's done, not worn into it. Item 838, the
    // Tester window's 873: tired at half, the stock room to the front door, 14.9 long, took him 40 of the game's minutes, and the shop shut
    // as he got out of it, the last of them)
    const dtWalk = Math.min(dt0, 0.1)
    const s = st.current
    // (item 1814: there to see to what's asked for at the drinks' panel, once he's in and till he's off (below))
    DRINK_ASK.keeper = false
    /** (item 1349) the bin by the sink he's to take out now as the shop's left (set below), or none */
    let closeBinK: BinKind | null = null
    // (item 1304: about this frame, for the floor's staff's trips to the sweeping things in here (GuestBar3D's); where he is, set below)
    STORE_PASS.at = performance.now(); STORE_PASS.clear = STORE_PASS.stay = false
    const o = g.current
    // (item 2029: a part-timer comes in and goes home as one of the floor's)
    if (o && !who.lent) {
      const c = cm.current
      // (his status put away while he walks in or home: shown again below once he's at work)
      if ((!c.arrived || SHOP.leaving || c.trip) && statusEl.current) statusEl.current.style.visibility = 'hidden'
      const wayFrom = (from: THREE.Vector3) => {
        // (on out through the sliding door's open way and down its steps (item 410: a step past the door, through its shut middle))
        // (out of the stock room first, from his place in it (item 481); item 1407: or from where he's stepped aside in it)
        // (item 857: bent in past the cats' stand along the first counter's aisle, as his chores' ways are (squeezed))
        return squeezed([from.clone(), ...(from.distanceTo(home) < 0.05 || (storeWay && behindOf(from) > 0) ? outOfStore() : []), homeAisle.clone(), aisleCornerOf(counters, c1), doorOf(counters), ...crewOutOf(counters)])
      }
      const apply = (tr: Trip) => {
        // (item 2026: the front door by his own hand: staff/tripDoor)
        tripDoor(o, tr, figDt)
        const pose = tripStep(tr, dtWalk, 1.0, (v) => (o.parent ? o.parent.localToWorld(v.clone()) : v.clone()))
        if (pose.door) DOOR_BOUND.add(o); else DOOR_BOUND.delete(o)
        s.pos.copy(pose.p)
        s.yaw = tripFaces(o, tr, pose, s.pos, s.yaw, figDt)
        o.position.copy(s.pos)
        // (down on the genkan's stone as he crosses it, as the customers are (item 203: a step's height over it); item 1349: out on the earth,
        // gone home from the dumpster)
        // (item 1431: and over the door's steps, clear of them: doorStand)
        o.position.y += standStaff(counters, o, s.yaw, dtWalk, s.outside && s.ways ? s.ways.ground : undefined)
        o.rotation.y = s.yaw
        // (item 1585: none of him drawn off the earth round the shop (guestbar/onGround): his ways out there keep to it (keptOut); its last
        // hand's breadth fading him to nothing, should he ever be past it)
        const onGround = groundShowOf(o, GROUND_FADE.edge)
        o.visible = pose.shown && onGround > 0
        o.userData.fade = Math.min(tr.done ? 1 : pose.vis, onGround)
        o.userData.nod = pose.nod; o.userData.bow = pose.bow
        o.userData.stretch = pose.stretch
        tripHands(o, tr)
      }
      // (item 1393: off today before he's in at his place: turned back the way he came)
      if (who.off && !c.arrived && c.trip?.dir === 'in' && mayTurnBack(who.id)) { c.trip = turnBack(c.trip); c.arrived = true }
      if (!c.arrived) {
        if (!c.trip) {
          // (item 1117: as the shop opens, or at his own time of the day's getting ready before it (game/shopState's comeInNow); not yet:
          // unseen, at home still; come while the time was skipped over, there at his place. In before it opens, his rounds are its getting
          // ready: the fridges filled, the tissues and the rolls seen to)
          const how = comeInNow(who.id, minutesNow())
          // (item 1304: not in yet: none of his to meet in the stock room)
          if (how === 'wait') { o.visible = false; STORE_PASS.clear = STORE_PASS.stay = true; return }
          // (item 1999: a van's stacks stood by the door as he comes, the doors not open yet: one of them in with him)
          const sc = DOOR.scene, w = how === 'walk' && storeWay ? sc?.way() : null, T = sc && w ? portAsHeComes(who.id, { p: sc.frame.worldToLocal(o.parent!.localToWorld(home.clone())).setY(0), i: w.lane + 1.5 }) : null
          if (T) { port.current = T; c.arrived = true; clockIn(who.id, minutesNow()); o.visible = true }
          else if (how === 'walk') c.trip = makeTrip(who.id, 'in', wayFrom(home).reverse(), SHOP.open && !LATE_IN.has(who.id) ? delayOf(who.id, SHOP.day + 0.5) * 0.8 + 1.2 : 0.2, paceOf(who.id))
          else { c.arrived = true; clockIn(who.id, minutesNow()); o.visible = true }
        }
        if (c.trip) {
          // (item 1407: one of the floor's staff in the stock room's lane: not in till they're out of it)
          if (laneWaits(c.trip.len - c.trip.d, dtWalk * c.trip.pace, mark, LANE_TAKEN.on)) { STORE_PASS.clear = STORE_PASS.stay = true; return }
          apply(c.trip)
          STORE_PASS.clear = STORE_PASS.stay = laneClearOf(c.trip.len - c.trip.d, mark)
          if (!c.trip.done) return
          c.trip = null
          c.arrived = true
          s.pos.copy(home)
        }
      }
      // (item 1349, the owner's 「垃圾桶也得清」: the rubbish bin's bag taken out as he goes, if there's more than a little in it (closeUp's
      // binAtClose): out of the front door into the dumpster, home from there; once the floor's staff have the bar's tissues in it (the
      // baskets emptied onto their trays and tipped in: BASKETS.busy), at the latest closeUp's CLOSE_BIN_WAIT_MIN after the leaving began.
      // The night's shutting waits for him meanwhile, at most CLOSE_BIN_HOLD_MIN (item 1793: the game's minutes; they were the wall's 120 s
      // and 200 s, four and nearly seven of the shop's hours at ×2))
      // (item 1469: and as his shift ends (`who.off`: game/staff/shifts' wantsAt), a bag out of the bins as he goes, as at
      // the closing: the rest of the night without him; item 1975: not off for his break: he set about it then, and never got away)
      // (item 1842: home already, the shop just shut: not back at his place till the redraw takes him off)
      if (!who.off && goneHome(who.id)) { o.visible = false; STORE_PASS.clear = STORE_PASS.stay = true; return }
      // (item 1842: with the shop shut, as soon as the last customer's up from the bar (closing's bagGoesOut), and a few steps short of the bins he waits for what's left on the last plates and for
      // the tissues (below): once the shop was empty and all of the bar done, he was an hour and a quarter at it after the last customer, the rest of them gone home. Not out with it before they're
      // in: what the last tables leave would lie in the food bin till the next night (item 1553))
      const goes = bagGoesOut({ closing: SHOP.closing && WINDING.on, leaving: SHOP.leaving || (!!who.off && !onBreak(who.id)), sat: WINDING.sat })
      const cb = closeBin.current, now = performance.now(), mins = minutesNow()
      if (!goes) cb.from = -1
      else {
        if (cb.from < 0) cb.from = mins
        if (cb.day !== SHOP.day) { cb.day = SHOP.day; cb.n = 0 }
        if (SHOP.leaving && s.phase !== 'idle' && s.chore?.kind === 'bin' && mins - cb.from < CLOSE_BIN_HOLD_MIN) SHOP.sipAt = now
      }
      // (item 1842: off for it with some of it still to go in them, the last of the plates or the tissues: which of the bags it is, settled once he's there)
      const binLeft = goes && c.arrived && !c.trip && cb.n < 1, coming = binLeft && (BASKETS.busy || (WINDING.on && WINDING.scraps > 0))
      closeBinK = !binLeft || SINK_BIN.out ? null : binAtClose(SINK_BIN.b) ?? (coming ? 'rubbish' : null)
      // (item 1999, the owner's 「若老闆不在再由倉儲，然後最後是倉儲搬進儲藏室」) what a van's put down by the front door: signed for, if it's him its driver asks, and carried in here from there, a stack
      // at a time (guestbar/porter). His break come, or the shop's day over, with one in his arms: that one put down in here first, then off
      const sc = DOOR.scene, duty = c.arrived && !c.trip && !SHOP.leaving && !who.off
      if (sc && !port.current && duty && storeWay && s.phase === 'idle' && !s.outside && away.current.k === 0 && !closeBinK && portWanted('stock')) {
        const w = sc.way()
        sc.frame.updateWorldMatrix(true, false)
        const at = sc.frame.worldToLocal(o.parent!.localToWorld(home.clone())).setY(0)
        if (w) port.current = newPort('stock', who.id, at, s.yaw - sc.frame.rotation.y, w.lane + 1.5, { p: at.clone(), i: w.lane + 1.5 })
      }
      DOOR.stock = { in: duty, rest: onBreak(who.id), free: !!port.current || (s.phase === 'idle' && !s.outside && !closeBinK) }
      DOOR.stockAt = now
      const T = port.current
      if (T) {
        const on = !!sc && portStep(T, o, dt, now), u = o.userData, el = statusEl.current
        u.lean = 0; u.narrow = 0; u.carry = false; u.holds = null; u.prep = undefined
        u.walking = on && T.walking; u.stoop = on && T.stoop; u.nod = on ? T.nod : 0
        u.handsAt = (on && T.hands) || undefined; u.reachR = (on && T.pen) || undefined; u.handsDown = on && !T.hands && !T.pen
        if (on) {
          o.parent!.worldToLocal(sc.frame.localToWorld(s.pos.copy(T.at)))
          s.yaw = T.yaw + sc.frame.rotation.y
          o.position.copy(s.pos)
          o.rotation.y = s.yaw
          T.lift = standStaff(counters, o, s.yaw, dt, sc.under)
          o.position.y += T.lift
          u.fade = groundShowOf(o, GROUND_FADE.edge)
          carriedBy(T, o)
          doorHands(o, T.front, T.pin)
          if (SHOP.leaving) SHOP.walking.add(who.id)
          idleTick(who.id, false, dt, true)
          DRINK_ASK.keeper = duty && !SHOP.closing
          STORE_STATE.passing = 0
          STORE_PASS.clear = STORE_PASS.stay = behindOf(s.pos) < -0.3
          if (el) {
            const l = document.documentElement.lang, tl3 = (a: string, b: string, e: string) => (l === 'ja' ? b : l === 'en' ? e : a)
            const text = T.load?.up ? tl3('搬貨進倉庫', '倉庫へ搬入中', 'Carrying a delivery in') : T.aim === 'meet' ? tl3('簽收貨物', '荷物の受け取り', 'Signing for a delivery')
              : T.aim === 'home' ? tl3('返回待命', '戻り中', 'Heading back') : tl3('去門口搬貨', '店先の荷物を取りに', 'Fetching from the front door')
            if (el.textContent !== text) el.textContent = text
            el.style.visibility = SHOP.leaving ? 'hidden' : ''
          }
          return
        }
        port.current = null
        s.pos.copy(home); s.t = 0; s.check = 0
      }
      // (shut: once back from what he was about, finishing up, then home; item 1393: the same for one off today)
      if (SHOP.leaving || who.off) {
        if (SHOP.leaving || c.trip) SHOP.walking.add(who.id)
        // (item 1407: nor out along the stock room's lane with one of the floor's staff in it: stood aside till they're by)
        if ((s.phase === 'idle' && !closeBinK && (s.outside || !LANE_TAKEN.on)) || c.trip) {
          if (!c.trip) {
            // (item 1349: out at the dumpster with the night's rubbish, on home along the front from there: no nod back in at a doorway)
            const out = s.outside && s.ways ? s.ways.homeFrom(s.pos) : null
            c.trip = out || SHOP.leaving ? makeTrip(who.id, 'out', out ?? wayFrom(s.pos), out ? 0.3 : delayOf(who.id, SHOP.day), paceOf(who.id)) : offTrip(who.id, wayFrom(s.pos))
            if (out) c.trip.nod = NOD_S
          }
          apply(c.trip)
          STORE_PASS.clear = STORE_PASS.stay = s.outside || laneClearOf(c.trip.d, mark)
          // (item 1244: living in, their turn in the bath upstairs tonight booked as they're out)
          if (c.trip.done) { SHOP.walking.delete(who.id); if ((SHOP.leaving || SHOP.few) && LODGERS.has(who.id)) bathAfterWork(who.id); STORE_PASS.clear = STORE_PASS.stay = true; s.outside = false; s.ways = null }
          return
        }
      }
    }
    /** along his way, out or back (back: the same way, walked from its end) */
    const walk = () => {
      const back = s.phase === 'back'
      // (item 1848: home from up against a wall with nothing in his hands (HOME_FREE): turned to his way first, on along it as he comes round to it, as the rest are (game/staff/setOff's setOffPace):
      // off at his full pace with it behind him he went half a metre of it backward)
      let pace = 1
      if (back && SETS_OFF.on && s.d * GRILL_SCALE < TURN_FIRST.over && HOME_FREE.has(s.chore?.kind ?? '') && g.current) {
        const { dir } = alongPath(s.path, s.len - s.d)
        if (dir.x || dir.z) pace = setOffPace(Math.atan2(-dir.x, -dir.z) - g.current.rotation.y, s.d * GRILL_SCALE)
      }
      // (item 2021: a sack in his arms, half a step before him: whoever's coming let by first, whoever's before him not walked into the back of)
      const pass = g.current ? PASS_POSES.get(g.current) : undefined, t = performance.now(), stop = !!pass && loaded(pass, t) && t - pass.blocked < 150
      s.waits = stop ? Math.min(SACK_WAITS.most, s.waits + dt) : Math.max(0, s.waits - dt)
      s.goes += ((stop && s.waits < SACK_WAITS.most ? 0 : 1) - s.goes) * Math.min(1, dt * 9)
      pace *= s.goes
      // (item 1842: out with the night's bag at his own pace, as on his way home, not worn into the shift; and as briskly as the others go home (closing's BAG_STEP))
      const was = s.d
      s.d = Math.min(s.len, s.d + (s.closing ? dtWalk * BAG_STEP : dt * pace))
      // (item 2026, the owner's 「老闆下來前門就開了，很不合邏輯，請製作開門的動作」: a toilet's door by his own hand; the way in there ends in at its door, the turn, the stall)
      if (s.chore?.kind === 'roll' && g.current?.parent && s.path.length > 5) {
        const n = s.path.length, pane = s.len - pathLength(s.path.slice(n - 3)) - s.path[n - 3].distanceTo(s.path[n - 4]) + WC_FRONT_OUT, to = (back ? s.len - was - pane : pane - was) / SHOP_ME
        if (Math.abs(to) < DOOR_FROM) {
          const a = s.path[back ? n - 4 : n - 3], b = s.path[back ? n - 5 : n - 2]
          WC_HOW.on = wcOn.current.subVectors(b, a).transformDirection(g.current.parent.matrixWorld).setY(0)
          wcDoor.current = goThrough(wcDoor.current, s.chore.who === 'm' ? 'wcM' : 'wcF', !back, g.current, to, figDt, WC_HOW)
          s.d = Math.min(s.d, was + wcDoor.current.hold * SHOP_ME)
        } else if (wcDoor.current) { leaveDoor(wcDoor.current); wcDoor.current = null }
      }
      const { p, dir } = alongPath(s.path, back ? s.len - s.d : s.d)
      // (item 1462: those stepping aside for him see him on round its corners)
      onWay(g.current, s.path, back ? s.len - s.d : s.d, back)
      s.pos.copy(p)
      // (item 1510: in the kitchen, stepped aside for the staff coming at him or stood on his way, as they do for one another: stepping
      // aside for no one, he walked through a server stood at their place there)
      const ho = STOCKER_STEP.at?.(p, back ? BACK_GO.copy(dir).negate() : dir, s.d, s.len, dt)
      if (ho) { s.pos.x += ho.x; s.pos.z += ho.z }
      if (dir.x || dir.z) s.yaw = back ? Math.atan2(-dir.x, -dir.z) : Math.atan2(dir.x, dir.z)
      return s.d >= s.len
    }
    const set = (path: THREE.Vector3[]) => { s.path = squeezed(path); s.len = pathLength(s.path); s.d = 0 }
    /** (item 1976) how far along his way the point of it nearest `q` is */
    const alongTo = (q: THREE.Vector3) => {
      let near = 0
      for (let i = 1; i < s.path.length; i++) if (s.path[i].distanceToSquared(q) < s.path[near].distanceToSquared(q)) near = i
      return pathLength(s.path.slice(0, near + 1))
    }
    // (item 2029: a part-timer handed over on the aisle, before the doorway: in along the lane to his place from there, and at what there is)
    const lent = who.lent ? PART_STOCK : null
    if (lent && o) {
      lent.idle = 0
      if (lent.on && !lent.in && s.phase === 'idle') {
        lent.in = true
        s.pos.copy(lent.at); s.yaw = o.rotation.y = lent.yaw
        // (item 2046: nobody's stood aside in there for them as they came: the figure waiting hidden at its place had stepped aside for them, and come to it they were a metre and a half off it at once)
        away.current.k = 0; away.current.go = false
        s.chore = null
        set([home.clone(), ...outOfStore(), lent.at.clone()])
        s.phase = 'back'
        s.check = 9
      }
    }
    const c = s.chore
    // (item 2029: the shop's doors open, and they're in)
    DRINK_ASK.keeper = !SHOP.leaving && !who.off && !SHOP.closing && (!lent || (SHOP.open && ON_DUTY.in.has(who.id)))
    // (the stock room's noren swung aside as he goes through its doorway, either way)
    STORE_STATE.passing = storeWay && s.pos.distanceTo(storeWay.mid) < 0.3 ? 1 : 0
    // (item 1028, the Tester window's 880: which way he's going through, so the cloth's pushed ahead of him: into the room going in, out to the
    // shop coming out (it went into the room either way, behind him as he came out))
    if (STORE_STATE.passing && storeWay) {
      const ix = storeWay.inside.x - storeWay.out.x, iz = storeWay.inside.z - storeWay.out.z
      STORE_STATE.dir = Math.sin(s.yaw) * ix + Math.cos(s.yaw) * iz >= 0 ? 1 : -1
    }
    // (item 1820: stood to the water bottles' rack just inside it, it hangs down behind him, lifted a little by his head as he steps back to it: pushed the
    // way he faces, it was in the room and through his head all the while)
    if (storeWay && c?.kind === 'jug' && jug.current.rack.near && (s.phase === 'take' || (s.phase === 'back' && jug.current.stow > 0))) {
      const lift = Math.min(NOREN_LIFT.most, Math.max(0, (NOREN_LIFT.from - behindOf(s.pos)) * NOREN_LIFT.by))
      STORE_STATE.passing = lift > 0 ? 1 : 0
      STORE_STATE.dir = -lift
    }
    if (!lent) idleTick(who.id, s.phase === 'idle' && !SHOP.leaving, dt, true)
    let waits = false
    if (s.phase === 'idle') {
      s.check += dt
      s.t += dt
      // (standing by: facing the room most of the while, now and then turned to the stock behind him, bent over his clipboard counting it)
      // (slacking at his game instead, past a while with nothing to do: the only one who does (the owner's), his status plate put away for
      // its own badge over him)
      const slacking = activityOf(STAFF_IDLE.get(who.id)) === 'slack'
      const counting = !slacking && s.t % 14 > 9
      // (in the stock room (item 852): facing the second fridge's back, what's in it to be counted, bent over his clipboard as he stands;
      // turned to the stock along the back wall, his clipboard was in the crates)
      const face = storeWay || counting ? Math.atan2(c1.lay.x, c1.lay.z) : Math.atan2(-c1.lay.x, -c1.lay.z)
      s.face = face
      s.yaw += Math.atan2(Math.sin(face - s.yaw), Math.cos(face - s.yaw)) * Math.min(1, dt * 4)
      if (g.current) { g.current.userData.lean = counting ? 0.18 : 0; g.current.userData.prep = undefined }
      // (item 1304, the owner's 「角落會放一些掃地用具，給需要的人使用」: one of the floor's staff on a trip to the sweeping things in the far
      // corner and back (STORE_PASS, GuestBar3D's): his place is in the lane between them and the doorway, too narrow for two; stepped aside to
      // the doorway's near side, out of their way (eased there and back), facing along the room as they go by, back to his place once they're
      // out of it; no chore taken on meanwhile)
      // (item 1811: with the owner just inside the doorway for a candle he stays where he is: stepped aside there he'd be on him)
      const wanted = !!asideAt && performance.now() < STORE_PASS.until && !ownerInLane()
      const aw = away.current, was = aw.k
      aw.k = Math.min(1, Math.max(0, was + (wanted ? 1 : -1) * dt / ASIDE_S))
      aw.go = aw.k !== was
      if (asideAt && (aw.k > 0 || was > 0)) {
        const e = aw.k * aw.k * (3 - 2 * aw.k)
        s.pos.copy(home).lerp(asideAt, e)
        if (aw.go) s.yaw = wanted ? Math.atan2(asideAt.x - home.x, asideAt.z - home.z) : Math.atan2(home.x - asideAt.x, home.z - asideAt.z)
        else if (aw.k > 0) s.yaw = Math.atan2(c1.along.x, c1.along.z)
        s.face = s.yaw
        if (g.current) g.current.userData.lean = 0
      }
      // (item 1999: nor with a van's stack by the front door for him, somebody else in the way of it just now)
      if (wanted || aw.k > 0 || performance.now() < STORE_PASS.boss || (!SHOP.leaving && portSoon('stock'))) s.check = 0
      // (item 1814: asked for at the drinks' panel, sooner)
      const asked = fridges.map((f) => askedLeft(f.n))
      if (s.check > (asked.some((n) => n > 0) || lent?.in ? 0.25 : 1)) {
        s.check = 0
        // (a case ordered from the liquor shop of whatever the back, with what's on its way, is running out of, one a look (item 243: it came
        // that moment))
        const ids = FRIDGE_UNITS.flatMap((u) => u.shelves.flatMap((sh) => sh.ids))
        // (item 1117: ordered once the shop's open, the day's books begun: not before it, in its getting ready)
        // (item 1645: past nought on the suppliers' credit, SHOP_PURSE's budget)
        // (item 1977: put down with everything else that's ordered, and paid for with it: a drink nearly out at once, the rest at closing time for the day after)
        const phase = SHOP.open ? (SHOP.closing ? 'close' : buyPhase(getClock().minute, STOCK_TILL.at)) : null
        // (item 2029: not a part-timer's to buy in)
        const want = phase && !lent && drinksToOrder(DRINK_BACK.back, ids, drinksComing(), phase !== 'close')[0]
        if (want && SHOP_PURSE.budget() >= caseCost(want)) {
          SHOP_PURSE.spend(caseCost(want))
          orderDrink(want, 1, SHOP.closing)
          DRINK_BACK.ver++
        }
        const busy = (w: 'm' | 'f') => TOILETS[w].passing > 0 || TOILETS[w].inside > 0
        // (none taken on once the shop's closing (item 838, the Tester window's 873: at 05:12 he went to fill a fridge, at 05:13 to empty the
        // bin, 36 of the game's minutes there at his half pace, and the staff waited on him to shut): what's left is done as the shop opens)
        // (item 1349: as the shop's left, only the bins by the sink, taken out before he goes (above))
        // (item 1777: the water dispenser's bottle run dry: a full one carried up from here and put on, if there's one in stock; none, he says
        // so the once till it's been changed (it's bought in the stock's supplies))
        const jugNeed = WATER_JUG.seat && !SHOP.leaving && !who.off && !SHOP.closing ? jugWants(WATER_JUG.jug, SUPPLIES.has(JUG)) : null
        if (jugNeed === 'restock' && SHOP.open && WATER_JUG.saidDry !== WATER_JUG.swaps) { WATER_JUG.saidDry = WATER_JUG.swaps; STAFF_SAY.say(who.id, JUG_NO_SPARE) }
        // (item 1792: the paper cups' tube by it with room for a whole sleeve: one carried up from here and fed in at its top, if there's one
        // in stock; none, he says so the once till it's been fed (they're bought in the stock's supplies); and the used cups' bin beside it
        // full enough: its bag taken out and back here to the recycling)
        const cupsUp = !SHOP.leaving && !who.off && !SHOP.closing
        const cupNeed = PAPER_CUPS.tube && cupsUp ? tubeWants(PAPER_CUPS.cups, SUPPLIES.has(CUPS)) : null
        if (cupNeed === 'restock' && SHOP.open && PAPER_CUPS.saidLow !== PAPER_CUPS.feeds) { PAPER_CUPS.saidLow = PAPER_CUPS.feeds; STAFF_SAY.say(who.id, CUPS_NO_SPARE) }
        // (item 1977: not out by the back door while a delivery's boxes stand before it, or its driver's putting them there)
        const backWayOut = backDoorClear()
        const next: StockChore = closeBinK ? (backWayOut ? { kind: 'bin', which: closeBinK } : null) : SHOP.leaving || who.off || SHOP.closing ? null : stockerChore({
          rolls: { m: TOILETS.m.room.paper, f: TOILETS.f.room.paper }, wcBusy: { m: busy('m'), f: busy('f') },
          fridgeShort: fridges.map((f) => emptyFillable(placesOf(f.n), FRIDGE_UNITS[f.n].shelves.map((sh) => sh.ids), DRINK_BACK.back)),
          // (and the drinks gone from each one's shelves: that fridge first (item 541))
          fridgeGaps: fridges.map((f) => emptyGaps(placesOf(f.n), FRIDGE_UNITS[f.n].shelves.map((sh) => sh.ids), DRINK_BACK.back)),
          boxes: seats.map((_, i) => tissuesAt(i)), seatTaken: (n) => SEATS_TAKEN.has(n), spares: Math.max(0, SUPPLIES.has(TISSUE)),
          // (a roll changed only with a spare in stock; and the washrooms' paper towels and soap topped up from theirs, on the same round)
          rollSpares: Math.max(0, SUPPLIES.has(ROLL)), wcLow: { m: wcLow('m'), f: wcLow('f') },
          // (a bin by the sink full enough to empty (item 208), none of its bags out already)
          bin: SINK_BIN.out || !backWayOut ? null : binToEmpty(SINK_BIN.b),
          jug: jugNeed === 'swap',
          asked,
          cups: cupNeed === 'feed', cupBin: !!PAPER_CUPS.bin && cupsUp && binDue(PAPER_CUPS.cups),
          // (item 1952: the rice bin nearly down, a sack by it)
          rice: riceRunsLow(),
          // (item 2021: one that's come, in here still)
          sack: sackDue(),
        })
        if (next?.kind === 'rice') s.toRice = wayToBin([home.clone(), ...outOfStore(), homeAisle.clone()], g.current?.parent, counters, c1)
        if (next?.kind === 'sack') s.toRice = wayWithSack(wayToBin([home.clone(), ...outOfStore(), homeAisle.clone()], g.current?.parent, counters, c1), g.current?.parent)
        const ways = next?.kind === 'bin' ? binWays() : null
        const can = !!next && !(next.kind === 'roll' && !wcs) && !(next.kind === 'bin' && !ways) && !(next.kind === 'jug' && !jugWay())
          && !((next.kind === 'cups' || next.kind === 'cupBin') && !cupWay(next.kind)) && !((next.kind === 'rice' || next.kind === 'sack') && !s.toRice)
        // (item 2029: a part-timer on the floor: told what there is. In here with no more of it, or wanted out there: back out, once nobody's in the lane)
        if (lent && !lent.in) stockTold(who.id, can ? next : null, asked.some((n) => n > 0), next?.kind === 'drinks' ? emptyGaps(placesOf(next.unit), FRIDGE_UNITS[next.unit].shelves.map((sh) => sh.ids), DRINK_BACK.back) : 0, minutesNow())
        else if (lent && (!can || (lent.call && lent.did > 0))) { if (!LANE_TAKEN.on) { set([home.clone(), ...outOfStore(), lent.at.clone()]); s.phase = 'leave' } }
        else if (next && can) {
          s.chore = next
          if (lent) lent.did++
          s.done = false; s.closing = false
          s.slide = 0; s.fill = 0; s.filled = false; s.backOff = NaN; s.shove = 0; s.shut = 0; s.turnNow = false
          unload(g.current)
          s.takeFrom = null
          if (next.kind === 'drinks') {
            // (item 1814: a word as he sets out for what's been asked for)
            if (!DRINK_ASK.said && asked.some((n) => n > 0)) { DRINK_ASK.said = true; STAFF_SAY.say(who.id, DRINKS_GO) }
            const f = fridges.find((x) => x.n === next.unit)!
            // (in through the stock room's noren and along behind the fridges to this one's back (item 431); to its front, as before, if
            // there's no stock room)
            // (his place is in there now (item 481): straight along behind the fridges)
            // (before the half of its back that opens, a step back from it while its door slides (item 554))
            // (item 854: along the lane short of the stock where it stands forward, and to where he takes the case from it, a step short of
            // where he waits toward the fridge: come to it facing the fridge, not the stock (come up to where he waits, facing the cartons,
            // his hands held out before him went 11 cm into them))
            if (storeWay) {
              const take = takeAt(f)
              s.backOff = take.off
              s.aside = take.aside
              s.takeLean = takeLeanAt(behindOf(f.wait) - take.off)
              set([home.clone(), ...laneTo(take.at), take.at])
            } else set([home.clone(), f.front.clone()])
          }
          else if (next.kind === 'bin') {
            s.closing = !!closeBinK
            if (closeBinK) closeBin.current.n++
            s.ways = ways
            s.leg = 0
            set(ways!.toBin)
            if (held.current.bag) held.current.bag.scale.setScalar(ways!.scale)
          }
          else if (next.kind === 'roll') {
            const w = wcs![next.who]
            STOCKER_WC.who = next.who
            // (in at the door, past the washstand, round the corner to the toilet's paper: short of where a customer stands before it (item 1850: there his body was 17 cm into it))
            set([home.clone(), ...outOfStore(), homeAisle.clone(), w.aisle.clone(), w.front.clone(), w.inside.clone(), w.turn.clone(), w.stall.clone().lerp(w.turn, ROLL_SHORT)])
          } else if (next.kind === 'jug') {
            // (item 1777: up out of the stock room with it, along the side counter's aisle to the water dispenser, the last of the way in to it
            // straight on; no customer comes for water meanwhile)
            const j = jug.current
            set(jugPath(home.clone()))
            j.stow = 0
            // (item 1810: off the rack behind him, the last one filled)
            rackWay(rackNext(SUPPLIES.has(JUG)))
            WATER_JUG.busy = true
            STAFF_SAY.say(who.id, JUG_GO)
          } else if (next.kind === 'cups' || next.kind === 'cupBin') {
            // (item 1792: up out of the stock room (a sleeve off the shelf first), along the side counter's aisle to the dispenser's paper cups,
            // in by the way the customers come to it, squared up to the tube on the wall or the bin on the floor; no customer comes for water
            // meanwhile)
            const r = cupRun.current
            set([home.clone(), ...outOfStore(), homeAisle.clone(), r.from.clone(), r.stand.clone()])
            r.fed = false
            r.stow = 0
            PAPER_CUPS.doing = next.kind === 'cups' ? 'feed' : 'empty'
            STAFF_SAY.say(who.id, next.kind === 'cups' ? CUPS_GO : CUP_BIN_GO)
          } else if (next.kind === 'rice') {
            // (item 1952: into the kitchen as he goes to the bins by the sink, with nothing in hand: the sack's by the bin)
            set(s.toRice!)
            s.putBy = 0
            comesWithSack()
            STAFF_SAY.say(who.id, RICE_GO)
          } else if (next.kind === 'sack') {
            // (item 2021: a sack that's come, taken up off the floor in here first, and over there in his arms)
            set(s.toRice!)
            sackTaken()
            STAFF_SAY.say(who.id, SACK_GO)
          } else {
            const seat = seats[next.seat]
            // (beside the stool, on the drawer's side (the customer's left, + along), facing the bar)
            const beside = seat.aisle.clone().lerp(seat.stool, 0.55).addScaledVector(seat.along, 0.3)
            set([home.clone(), ...outOfStore(), homeAisle.clone(), ...(seat.counter === 1 ? [] : [aisleCornerOf(counters, c1)]), seat.aisle.clone(), beside])
          }
          // (the drinks: first bent to the cartons for a case, then off with it; with the stock room, in there first, the case taken from the
          // stock along its back wall behind him, then turned to the fridge's back)
          // (item 1777: the water bottle taken up off the floor before him first)
          // (item 1792: the paper cups' sleeve off the stock room's shelf before him first)
          if ((next.kind === 'drinks' && !storeWay) || next.kind === 'jug' || next.kind === 'cups' || next.kind === 'sack') { s.phase = 'take'; s.t = 0 } else { s.phase = 'go'; s.t = 0 }
        }
      }
    } else if (s.phase === 'take' && c?.kind === 'jug' && jug.current.rack.on) {
      // (item 1810: turned round and up to the rack, a full bottle drawn off it by its sides as he steps back, stood up and let down into his
      // arms (jugSwap's rackAt), then off with it from there)
      // (item 1820: and turned about to the doorway with it by where it's clear right round him, before he sets off)
      const was = s.t, byDoor = jug.current.rack.near ? storeWay : null, all = byDoor ? RACK_S + RACK_ABOUT[1] : RACK_S
      s.t = Math.min(all, s.t + dt)
      const about = s.t - RACK_S
      rackStand(s.pos, s.t)
      if (about > 0 && byDoor) s.pos.lerp(byDoor.round, ease(about / RACK_OVER))
      s.yaw = about >= RACK_ABOUT[0] && byDoor ? Math.atan2(byDoor.mid.x - byDoor.round.x, byDoor.mid.z - byDoor.round.z) : jug.current.rack.yaw
      s.turnNow = s.t >= RACK_HELD && about < RACK_ABOUT[0]
      waits = s.t >= RACK_STEP && (s.t < RACK_HELD || (s.t >= RACK_DRAWN && about <= 0))
      if (was < RACK_HELD && s.t >= RACK_HELD) {
        WATER_JUG.out = 1
        if (WATER_JUG.rack) jugSetSound(WATER_JUG.rack.getWorldPosition(JUG_AT), true)
      }
      if (s.t >= all) { s.phase = 'go'; s.t = 0; s.turnNow = false; set(jugPath(s.pos.clone(), !!byDoor)) }
    } else if (s.phase === 'take' && (c?.kind === 'jug' || c?.kind === 'cups')) {
      // (item 1777: the full bottle taken up off the stock room's floor before him, hugged to carry (jugDraw); item 1792: or a sleeve of the
      // paper cups off the shelf, held before him (cupDraw))
      s.t += dt
      s.yaw += Math.atan2(Math.sin(s.face - s.yaw), Math.cos(s.face - s.yaw)) * Math.min(1, dt * 4)
      if (s.t >= TAKE_S) { s.phase = 'go'; s.t = 0 }
    } else if (s.phase === 'take' && c?.kind === 'sack') {
      // (item 2021: bent to it, and up with it in his arms (keeperSack); his way there as the sacks by the bin stand by then)
      s.t += dt
      waits = true
      s.yaw += Math.atan2(Math.sin(s.face - s.yaw), Math.cos(s.face - s.yaw)) * Math.min(1, dt * 4)
      if (s.t >= SACK_S.take) {
        const way = wayWithSack(wayToBin([home.clone(), ...outOfStore(), homeAisle.clone()], g.current?.parent, counters, c1), g.current?.parent)
        if (way) set(way)
        s.phase = 'go'; s.t = 0
      }
    } else if (s.phase === 'take') {
      s.t += dt
      // (item 1218: the trip's very drinks in his arms as he takes them from the stock, those that'll go in, not a case)
      if (c?.kind === 'drinks' && s.t > 0.45 && STOCKER_LOAD.unit !== c.unit && g.current) loadUp(c.unit, scene, g.current, STOCK_CARRY)
      // (in the stock room, to the stock along its back wall behind him; by the crates and cartons, toward them)
      const inStore = !!(storeWay && store && c?.kind === 'drinks')
      // (straight back from where he stands before the fridge's back: the stock along the room's back wall)
      const fr = inStore ? fridges.find((x) => x.n === (c as { unit: number }).unit)! : null
      // (item 854: come to where he takes it, toward the fridge from where he waits by as much as his reach bent to it needs to end at the
      // stock's front (takeAt), so the case comes out of its front, not from inside it (stood where he waits, 28 cm off the cartons by the
      // first fridge, the case and his body went 13 cm into them); turned back to the fridge with it, he steps up to where he waits, then
      // fills it as before)
      if (fr && Number.isNaN(s.backOff)) { const tk = takeAt(fr); s.backOff = tk.off; s.aside = tk.aside; s.takeLean = takeLeanAt(behindOf(fr.wait) - s.backOff) }
      // (item 1976: and the step along the stock room to be before it, there and back: so much longer)
      const by = fr ? Math.abs(s.aside) * ASIDE_BY : 0, backS = TAKE_TURN_BACK + by
      const toFridge = fr ? fr.back.clone().sub(fr.wait).normalize() : null
      const ease = (x: number) => { const y = Math.min(1, Math.max(0, x)); return y * y * (3 - 2 * y) }
      // (item 1814: turned back from the fridge for more, its back's door left open the while)
      if (fr && s.takeFrom) { FRIDGE_STATE[fr.n].rearBy = null; FRIDGE_STATE[fr.n].stocker = true }
      const k = inStore ? Math.max(0, (s.t - 0.25) / 0.9) : s.t / 0.9
      const turning = inStore && k >= 1
      const to = fr ? s.pos.clone().addScaledVector(fr.wait.clone().sub(fr.back), 25) : null
      // (stepping along, turned the way he goes: from the stock round to the fridge by way of it)
      const along = by > 0.12 && (turning ? s.t - 1.15 < backS * 0.5 : s.t < 0) ? Math.sign(turning ? -s.aside : s.aside) : 0
      const face = along ? Math.atan2(c1.along.x * along, c1.along.z * along) : turning ? fr!.yaw : to ? Math.atan2(to.x - s.pos.x, to.z - s.pos.z) : Math.atan2(c1.lay.x, c1.lay.z)
      s.yaw += Math.atan2(Math.sin(face - s.yaw), Math.cos(face - s.yaw)) * Math.min(1, dt * 6)
      if (fr && toFridge) {
        const off = turning ? 1 - ease((s.t - 1.15) / backS) : 1
        s.pos.copy(fr.wait).addScaledVector(toFridge, s.backOff * off).addScaledVector(c1.along, s.aside * off)
        if (s.takeFrom && s.t < 0.25) s.pos.lerpVectors(s.takeFrom, s.pos, ease((s.t + by) / (0.25 + by)))
      }
      // (turned first, then bent to it: a quarter of a second to turn, the bend and back after; in the stock room, turned back to the fridge
      // and stepped up to it after that)
      if (g.current) g.current.userData.lean = (fr ? s.takeLean : TAKE_LEAN) * Math.sin(Math.min(1, k) * Math.PI)
      if (k >= 1 && (!inStore || s.t >= 1.15 + backS)) {
        if (g.current) g.current.userData.lean = 0
        if (fr) s.pos.copy(fr.wait)
        s.backOff = NaN
        s.takeFrom = null
        s.phase = inStore ? 'work' : 'go'
        s.t = 0
      }
    } else if (s.phase === 'go') {
      // (item 1381: the last stretch in to the bins by the sink, a server at them tossing in what they've cleared: held there till they're
      // done (they wait for him the same way, GuestBar3D's tossWait); the bins his from there in)
      const toBins = c?.kind === 'bin' && (s.leg === 0 || s.leg === 4) && s.len - s.d < (s.closing && s.leg === 0 ? BIN_WAIT : BIN_HOLD)
      // (item 1777: the last stretch in to the water dispenser held, facing it, while a customer's still up for water)
      const toJug = c?.kind === 'jug' && s.len - s.d <= jug.current.last + 0.02 && WATER_JUG.guests > 0
      // (item 1792: and to its paper cups, a little short of where the customers come to it from; item 1808: turned to where he'll stand, not as
      // he'll stand there: before the fridge's door, the sleeve in his hands was 16 cm into it)
      const toCups = (c?.kind === 'cups' || c?.kind === 'cupBin') && s.len - s.d <= cupRun.current.last + CUP_HOLD_BACK && WATER_JUG.guests > 0
      // (item 1842: and at the closing, there till the last plates' scraps and the baskets' tissues are in them (closing's bagWaits), the tissues at most closeUp's CLOSE_BIN_WAIT_MIN; then the bag
      // it is that goes out tonight (binAtClose))
      const stays = toBins && s.leg === 0 && s.closing && bagWaits({ leaving: SHOP.leaving || !!who.off || !WINDING.on, scraps: WINDING.scraps,
        tissues: BASKETS.busy && minutesNow() - closeBin.current.from < CLOSE_BIN_WAIT_MIN })
      // (item 1952: a step or two off the rice bin while the cook's measuring a pot's rice out of it)
      const toRice = c?.kind === 'rice' || c?.kind === 'sack'
      if (c?.kind === 'rice' || (toRice && s.len - s.d < SACK_NEAR)) comesWithSack()
      // (item 1976: through the stock room to the yard and back with a bin's bag: one of the floor's staff in its lane, waited for (game/staff/storeLane): on the aisle
      // by its doorway going out, on the back door's landing coming in)
      const toLane = c?.kind === 'bin' && (s.leg === 5 || s.leg === 6) && laneWaits(s.len - s.d, (s.closing ? dtWalk * BAG_STEP : dt) + 0.02, s.len - s.hold, LANE_TAKEN.on)
      if (stays || (toBins && sinkBinsBusy('stock'))) { /* waiting a step short of them */ }
      else if (toRice && binTaken('stock', s.len - s.d)) waits = true
      else if (toLane) { const at = s.leg === 5 ? storeWay!.mid : s.ways!.toDoor[s.ways!.toDoor.length - 1]; s.yaw = Math.atan2(at.x - s.pos.x, at.z - s.pos.z); waits = true }
      else if (toJug) { s.yaw = jug.current.yaw; waits = true }
      else if (toCups) { const at = cupRun.current.stand; s.yaw = Math.atan2(at.x - s.pos.x, at.z - s.pos.z); waits = true }
      else {
        if (toBins) atSinkBins('stock')
        if (toBins && s.leg === 0 && s.closing && c?.kind === 'bin') { const out = binAtClose(SINK_BIN.b); if (out && out !== c.which) s.chore = { ...c, which: out } }
        if (walk()) { s.phase = storeWay && c?.kind === 'drinks' ? 'take' : 'work'; s.t = 0 }
      }
    } else if (s.phase === 'work' && c) {
      s.t += dt
      if (c.kind === 'drinks') {
        const f = fridges.find((x) => x.n === c.unit)!
        // (facing its back square on (item 554: he stands before the half of it that opens, not its middle))
        s.yaw = storeWay ? f.yaw : Math.atan2(f.at.x - s.pos.x, f.at.z - s.pos.z)
        // (item 1218: put in one by one, each one of those in his arms (stockerLoad's putStep): the bundle nudged to the opening, the one at
        // its front in at the back of its place and down the shelf into it, then the next; what was a case (a brown box) all put in at once
        // after 1.6 s)
        if (STOCKER_LOAD.unit !== c.unit && g.current) loadUp(c.unit, scene, g.current, STOCK_CARRY)
        // (item 1814: quicker at it while it's been asked for)
        const quick = DRINK_ASK.units[c.unit] ? ASKED_QUICK : 1
        const putIn = (since: number) => since > PUT_AFTER_S && putStep(dt * quick, figDt * quick)
        if (storeWay) {
          // (from behind (items 431, 554): the case taken from the stock behind him, its back's outer door slid across from a step back (the
          // case in his arms reaches 2 cm past the back's face where he fills it, the door 2 cm proud of it), a step in once it's open, the
          // drinks put in row by row through the open half (seen through the glass from the room), a step back, slid shut, and away only
          // once it's home (he'd walk off with it still sliding). His own mark held each frame while it's to be open, as the bar counts those
          // at it afresh each frame (a count added to here was lost to that, and he filled it through the shut glass))
          const fs = FRIDGE_STATE[c.unit], rear = fs.rear
          // (item 1147: a case in both hands, its back's door slid with his back, not sliding by itself: turned round, backed up to its face,
          // shuffled along with it a way and let go, it rolling on; shut the same, over at it and the other way. The way it opens is his left
          // as he faces it (its outer leaf to its own +x); its way across in his frame, the world's over his own frame's scale)
          const toward = SH_N.subVectors(f.back, f.wait).setY(0).normalize(), along = SH_X.set(toward.z, 0, -toward.x)
          const run = (fs.rearRun || 0.66) / (g.current?.parent?.getWorldScale(SH_S).x || 2)
          if (!s.filled) {
            if (s.shove < DOOR_SHOVE_S) {
              s.shove += dt
              const b = doorShoveBeat(s.shove)
              fs.rearBy = b.drawn
              fs.stocker = b.drawn > 0
              rearTo(c.unit, b.drawn)
              s.pos.copy(f.wait).addScaledVector(along, run * DOOR_SHOVED * b.along).addScaledVector(toward, SHOVE_IN * b.inward)
              s.yaw = f.yaw + Math.PI * b.side
              s.turnNow = true
            } else {
              fs.rearBy = null
              fs.stocker = true
              s.turnNow = false
              // (item 1218: the step in only as far as leaves the bundle in his arms, nudged, just short of the back's face (stepOf), the
              // drinks put in from there, and the same step back before he shuts it: the whole step took the big oolong, two rows of four
              // across the half that's open, 1.6 cm into the inner door's edge (its leaf runs 2 cm past the middle, in the back's
              // thickness), and the nudge 2.2 more)
              if (rear > 0.97) s.slide = Math.min(1, s.slide + dt / 0.25)
              if (s.slide >= 1) {
                s.fill += dt
                if (putIn(s.fill)) {
                  // (item 1814: more of what's been asked for to go in here: round to the stock behind him for another armful, the door left
                  // open, till there's none left to put in)
                  if (askedLeft(c.unit) > 0) {
                    s.takeFrom = s.pos.clone()
                    s.backOff = NaN; s.slide = 0; s.fill = 0
                    unload(g.current)
                    // (item 1976: the step along to it first)
                    s.phase = 'take'; s.t = -Math.abs(s.aside) * ASIDE_BY
                  } else s.filled = true
                }
              }
              const e = s.slide * s.slide * (3 - 2 * s.slide)
              if (s.phase === 'work') s.pos.lerpVectors(f.wait, f.back, e * stepOf(f))
            }
          } else if (s.slide > 0) {
            s.slide = Math.max(0, s.slide - dt / 0.25)
            const e = s.slide * s.slide * (3 - 2 * s.slide)
            s.pos.lerpVectors(f.wait, f.back, e * stepOf(f))
          } else if (s.shut < SHUT_PRE_S + DOOR_SHOVE_S) {
            // (over to its middle, along its way, then his back to it and it shoved home, on to where he stands as it rolls shut)
            s.shut += dt
            const pre = Math.min(1, s.shut / SHUT_PRE_S), b = doorShoveBeat(Math.max(0, s.shut - SHUT_PRE_S))
            fs.rearBy = 1 - b.drawn
            fs.stocker = b.drawn < 1
            rearTo(c.unit, 1 - b.drawn)
            const pe = pre * pre * (3 - 2 * pre)
            s.pos.copy(f.wait).addScaledVector(along, run * (pe - b.on)).addScaledVector(toward, SHOVE_IN * b.inward)
            s.yaw = f.yaw + Math.PI * b.side
            s.turnNow = true
          } else {
            fs.rearBy = null
            fs.stocker = false
            s.turnNow = false
            s.pos.copy(f.wait)
            s.yaw = f.yaw
            // (item 854: home the way he came, from where he waits (his way there ended where he took the case))
            if (rear < 0.02) { s.filled = false; s.fill = 0; set([home.clone(), ...laneTo(f.wait), f.wait.clone()]); s.phase = 'back' }
          }
        } else {
          // (from the front, the room's glass door open while he fills it)
          if (!s.filled) FRIDGE_STATE[c.unit].stocker = true
          if (!s.filled && putIn(s.t)) { FRIDGE_STATE[c.unit].stocker = false; s.filled = true }
          if (s.filled) { s.filled = false; s.phase = 'back' }
        }
      } else if (c.kind === 'roll') {
        // (in, the door shut behind him: the old roll off the holder, a new one on, from the spares in stock; and the towel box and the soap
        // topped up from theirs while he's there)
        if (s.t > 2.4 && !s.done) {
          s.done = true
          const t = TOILETS[c.who]
          if (t.room.paper < ROLL_LOW && SUPPLIES.take(ROLL, 1)) {
            t.room = newRoll(t.room)
            t.rollAt = performance.now()
          }
          if (topUp(t.towels, TOWEL_FULL, TOWEL_REFILL_AT, 1).level !== t.towels && SUPPLIES.take(TOWEL, 1)) t.towels = TOWEL_FULL
          if (topUp(t.soap, SOAP_FULL, SOAP_REFILL_AT, 1).level !== t.soap && SUPPLIES.take(SOAP, 1)) t.soap = SOAP_FULL
        }
        if (s.t > 2.8) s.phase = 'back'
      } else if (c.kind === 'bin') {
        const w = s.ways!
        // (item 1381: at the bins by the sink, the full bag out, a new one from the cupboard under the basin and in: no server in to them
        // meanwhile)
        if (s.leg === 0 || s.leg === 3 || s.leg === 4) atSinkBins('stock')
        if (s.leg === 0 || s.leg === 3) {
          // (at the bins, bent to the one he's come for, its lid held up: the full bag lifted out and its neck tied (0), or the new one shaken
          // out and set in over its rim (3))
          // (item 859: the rubbish bin stands against the sink's cabinet: to it square to the wall, between the two bins, his hands over its
          // mouth and the one on the cabinet's side clear of it; turned to its mouth from between them, that hand went into the cabinet's side,
          // 6.6 cm lifting the bag out and 7.8 setting the new one in (tests/e2e/_sinkhand855.mjs))
          const [mx, mz] = binFacing(w, c.which)
          s.yaw = Math.atan2(mx - s.pos.x, mz - s.pos.z)
          // (item 1381: turned to it first, as he's drawn: what his hands do is worked out as he faces it)
          if (s.t < 0.15 && g.current && Math.abs(Math.atan2(Math.sin(s.yaw - g.current.rotation.y), Math.cos(s.yaw - g.current.rotation.y))) > 0.25) s.t = 0
          // (item 1381: its lid lifted by his hand and let down by it (binPose has his hand on its lip): up only while the beat has it)
          if (s.leg === 0 ? takeLidUp(s.t) : putLidUp(s.t)) SINK_BIN.lids[c.which].until = performance.now() + 120
          // (item 1381: a step back from it as the bag comes up out of it: there's no room for it between him and the bin)
          if (s.leg === 0) {
            const n = w.toBin.length, back = bp.current.back.copy(w.toBin[n - 2]).sub(w.toBin[n - 1]).setY(0)
            if (back.lengthSq() > 1e-6) s.pos.copy(w.bin).addScaledVector(back.normalize(), TAKE_BACK * STAFF_SCALE * takeStep(s.t))
          }
          if (s.leg === 0 && takeBagOut(s.t) && !s.done) {
            s.done = true
            // (item 1178: what's in the recycling's bag, to be sorted out at the bins outside)
            s.load = { cans: SINK_BIN.b.cans, pet: SINK_BIN.b.pet, glass: SINK_BIN.b.glass }
            // (item 1553: and how much food's in the food bin's, poured out at the drum)
            pour.current.k = SINK_BIN.b.food ?? 0
            SINK_BIN.b = bagOut(SINK_BIN.b, c.which)
            // (item 1973: the new bag he'll put in it)
            SUPPLIES.use(BIN_BAG)
            if (c.which === 'rubbish') SINK_BIN.sticks = 0
            SINK_BIN.out = c.which
            s.bag = c.which
          }
          // (item 1178, the owner's 「然後到快要滿或者滿了再由倉儲丟到外面。(記得分類)」: out with it (never the staff door,
          // item 318; item 1976: by the stock room's back door) to the bins outside: the rubbish to the dumpster; the recycling to the bins its things go in, the
          // nearest the door first (an empty bag's things none: to the nearest, as it is))
          if (s.leg === 0 && s.t > endOf(TAKE_OUT)) {
            const near = (a: number, b2: number) => Math.abs(w.along(w.recycle[a].stand)) - Math.abs(w.along(w.recycle[b2].stand))
            if (bagGoes(c.which) === 'recycling') {
              s.sort = sortOut(s.load).map((x) => RECYCLE_BIN[x.into]).sort(near)
              if (!s.sort.length) s.sort = [[0, 1, 2].sort(near)[0]]
            } else s.sort = []
            s.sortI = 0
            s.lid = false
            // (item 1553: the pour at the drum not begun)
            pour.current.lid = false; pour.current.at = -1; pour.current.gone = 0
            s.bagK = 1
            // (item 1542: how quick its things are handled for a bag this full, how many in all, the first bin's beats)
            if (s.sort.length) {
              s.pace = sortPace(s.sort.map((bi) => ({ into: SORT_KIND[bi], n: countOf(s.load, SORT_KIND[bi]) })))
              s.all = s.load.pet + s.load.cans + s.load.glass
              s.gone = 0
              sortBin(s)
              bp.current.dropAt = -1
            }
            s.leg = 5
            // (item 1381: from where he's stepped back to with it, not from before the bin)
            set([s.pos.clone(), ...w.toDoor.slice(1).map((q) => q.clone())])
            s.hold = alongTo(w.holdOut)
            s.phase = 'go'
          }
          // (item 1381: the roll put by as the new bag's fitted, the bin's own bag in once it's in)
          if (s.leg === 3 && s.t >= startOf(PUT_IN, 'fit') && s.bag) s.bag = null
          if (s.leg === 3 && putBagIn(s.t) && SINK_BIN.out === c.which) SINK_BIN.out = null
          if (s.leg === 3 && s.t > endOf(PUT_IN)) { if (g.current) g.current.userData.lean = 0; SINK_BIN.out = null; s.bag = null; set(w.toBin); s.phase = 'back' }
        } else if (s.leg === 4) {
          // (to the cupboard under the basin, the other side of the bins from the recycling's (the rubbish bin stands against the sink): a step
          // out past the cabinet's front, turned to its noren (item 855: STOW_AT), bent to it, a new bag out of the roll kept there (item 1178:
          // the full one's gone out to the front; it was stowed in there while customers were about, item 318); a step back to the bins,
          // turned to the one he's at, to set it in (leg 3))
          const ease = (x: number) => { const y = Math.min(1, Math.max(0, x)); return y * y * (3 - 2 * y) }
          const bend = (s.t - STOW_STEP) / STOW_BEND, back = (s.t - STOW_STEP - STOW_BEND) / STOW_STEP
          if (back > 0) s.pos.lerpVectors(w.stow, w.bin, ease(back))
          else s.pos.lerpVectors(w.bin, w.stow, ease(s.t / STOW_STEP))
          // (stepped out and back facing the bin he's at, turned to the noren only out there: turned to it at the bins first, the way round
          // the shorter way to it swept the bag held out before him through the cabinet's end, 33 cm in)
          const [lx, lz] = s.t < STOW_STEP || back > 0 ? binFacing(w, c.which) : [w.noren.x, w.noren.z]
          const face = Math.atan2(lx - s.pos.x, lz - s.pos.z)
          s.yaw += Math.atan2(Math.sin(face - s.yaw), Math.cos(face - s.yaw)) * Math.min(1, dt * 8)
          if (bend > 0.5 && s.bag !== 'new') s.bag = 'new'
          if (back >= 1) { if (g.current) g.current.userData.lean = 0; s.pos.copy(w.bin); s.leg = 3; s.t = 0 }
        } else if (s.leg === 1) {
          // (item 1178: out at the bins outside with it)
          const ease = (x: number) => { const y = Math.min(1, Math.max(0, x)); return y * y * (3 - 2 * y) }
          const turnTo = (q: THREE.Vector3) => { const f = Math.atan2(q.x - s.pos.x, q.z - s.pos.z); s.yaw += Math.atan2(Math.sin(f - s.yaw), Math.cos(f - s.yaw)) * Math.min(1, dt * 8) }
          // (item 1381: how far he's still to turn to face `q`, as he's drawn (his figure turns after his way, half a second right round): the
          // round's begun once he faces it, what his hands do worked out as he faces it (he comes up to the dumpster from along the lane, as
          // much as 140° from facing it: the lid's lip came out at his side and his hand went to it there))
          const turnLeft = (q: THREE.Vector3) => { if (!g.current) return 0; const f = Math.atan2(q.x - s.pos.x, q.z - s.pos.z), r = g.current.rotation.y; return Math.abs(Math.atan2(Math.sin(f - r), Math.cos(f - r))) }
          const goBack = () => { s.leg = 6; set(w.backFrom(s.pos)); s.hold = alongTo(w.holdIn); s.phase = 'go'; if (g.current) g.current.userData.lean = 0 }
          // (item 1349: the night's rubbish in, the shop being left: done here, home from here (his ways kept for it); item 1842: not left yet, back in with a new bag;
          // item 1976: home from out here, the back door slid shut behind him first)
          const offHome = () => s.closing && (SHOP.leaving || !!who.off)
          const doneOut = () => { s.leg = 7; set(w.toShut(s.pos)); s.phase = 'go'; if (g.current) g.current.userData.lean = 0 }
          if (c.which === 'rubbish') {
            // (before the dumpster's nearer lid: lifted, the bag put in over its rim, the lid let down to fall shut)
            // (item 1381: the bag to his side, a step in, its lid lifted and held up over his head in one hand, the bag hoisted up at his side
            // in the other and on in under it, let go of; the lid brought down a way and let go of, falling shut (binPose works his hands, the
            // lid and the bag))
            // (item 1585: as far as `step` has him: none, stood to it on the earth, nearer than this step ever had him)
            const d = w.dump
            s.pos.copy(d.stand).addScaledVector(bp.current.back.copy(d.face).sub(d.stand).setY(0).normalize(), d.step * dumpStep(s.t))
            turnTo(d.face)
            if (s.t < 0.15 && turnLeft(d.face) > 0.25) s.t = 0
            // (a stray cat sat up on its lids: sent off before it's lifted, and waited for off this one)
            if (DUMPSTER_LIDS.perch >= 0 && s.t < startOf(DUMP, 'lift')) {
              if (DUMPSTER_LIDS.perch === d.lid) s.t = Math.min(s.t, startOf(DUMP, 'lift') - 0.01)
              DUMPSTER_LIDS.shoo?.()
            }
            if (s.t > endOf(DUMP)) { s.bag = null; if (offHome()) doneOut(); else goBack() }
          } else if (c.which === 'food') {
            // (item 1553: before the food waste drum, turned to it: its lid lifted, the bag poured out into it (binPose has his hands, the bag and
            // the food falling in), the lid let down, the bag folded up and pocketed; home from here as the shop's left, else back in for a new
            // bag. What didn't fall in as he was drawn (the round run on ahead) goes in at the end)
            const f = w.food, P = pour.current
            s.pos.copy(f.stand)
            turnTo(f.face)
            if (s.t < 0.15 && turnLeft(f.face) > 0.25) s.t = 0
            const up = pourLidUp(s.t)
            if (up !== P.lid) { P.lid = up; FOOD_DRUM_LID.set?.(up) }
            if (s.t > endOf(POUR)) {
              if (P.gone < 2) pourIn(P.k * FOOD_POUR * (P.gone === 1 ? 0.4 : 1), SHOP.day)
              P.gone = 2; P.at = -1; P.lid = false
              s.bag = null
              if (offHome()) doneOut(); else goBack()
            }
          } else {
            // (item 1542: at each bin its things go in, the nearest the door first: stepped over to it from the last with the bag, the bag set
            // down at his side (its neck opened at the first), the lid lifted with his hand, its things taken out one by one, made ready and put
            // in (binPose has his hands and them), the lid let down, the bag taken up to the next (or, emptied, folded up and pocketed). Before
            // (item 1381) the bag was tipped over each bin's mouth and that kind fell out of it)
            const i = s.sort[s.sortI], r = w.recycle[i], b = sortAt(s.beats, s.t, NOW_ROUND)
            if (s.sortI > 0 && b.name === 'step') s.pos.lerpVectors(s.from, r.stand, ease(b.k))
            else s.pos.copy(r.stand)
            turnTo(r.face)
            if (s.sortI === 0 && s.t < 0.15 && turnLeft(r.face) > 0.25) s.t = 0
            const shut0 = startOf(s.beats, 'shut')
            if (s.t >= startOf(s.beats, 'lift') && !s.lid && s.t < shut0) { s.lid = true; RECYCLE_LIDS.set?.(i, true) }
            // (what's left in the bag: each thing gone from it as it's drawn out)
            s.bagK = 1 - (s.gone + (b.item >= 0 ? b.item + (b.name === 'dip' ? 0 : 1) : s.t >= shut0 ? s.n : 0)) / Math.max(1, s.all)
            if (b.name === 'shut' && b.k > 0.3 && s.lid) { s.lid = false; RECYCLE_LIDS.set?.(i, false) }
            if (s.t > endOf(s.beats)) {
              s.gone += s.n
              if (s.sortI + 1 < s.sort.length) { s.from.copy(s.pos); s.sortI++; s.t = 0; sortBin(s); bp.current.dropAt = -1 }
              // (the bag empty: folded up and pocketed (binPose); back in for a new one)
              else { s.bag = null; goBack() }
            }
          }
        }
        else if (s.leg >= 5) {
          // (item 1976, the owner's 「將垃圾桶往後院移動」: at the stock room's back door, side on to it (game/staff/backDoor): slid open with the full bag in his other
          // hand (5) and on out to the bins; back in from them, slid shut (6), and on to the kitchen for a new bag; or, the shop being left, shut behind him from its
          // landing (7), and home from there)
          const off = (y: number) => (g.current ? Math.abs(Math.atan2(Math.sin(y - g.current.rotation.y), Math.cos(y - g.current.rotation.y))) : 0)
          // (turned to it first, as he's drawn, before his hand's at it)
          if (s.t < 0.15 && off(w.doorYaw) > 0.4) s.t = 0
          const done = slideBy(s.t, dt, s.leg === 5 ? 1 : 0, paceOfStaff(who.id))
          const next = s.leg === 6 ? w.fromDoor[1].clone().sub(s.pos) : w.out
          s.yaw = turnsAway(s.t) || done ? Math.atan2(next.x, next.z) : w.doorYaw
          if (done) {
            if (g.current) g.current.userData.lean = 0
            if (s.leg === 5) {
              const way = w.outTo(c.which === 'rubbish' ? w.dump.stand : c.which === 'food' ? w.food.stand : w.recycle[s.sort[0]].stand)
              way[0] = s.pos.clone()
              set(way)
              s.leg = 1; s.phase = 'go'
            } else if (s.leg === 6) {
              set([s.pos.clone(), ...w.fromDoor.slice(1).map((q) => q.clone())])
              s.leg = 4; s.phase = 'go'
            } else { s.leg = 0; s.closing = false; s.outside = true; s.phase = 'idle'; s.t = 0; s.chore = null; unload(g.current) }
          }
        }
      } else if (c.kind === 'jug') {
        // (item 1777: changing the dispenser's bottle (game/staff/jugSwap): squared up to it, the full one set down at his right, the empty
        // one lifted off its seat and set down at his left, the full one heaved up to his chest and over onto the seat, his hands on it as
        // it glugs, the empty one taken up; the dispenser's own bottle off its seat between (its empty one in his hands, then his full one))
        const j = jug.current, was = s.t - dt
        s.yaw = j.yaw
        s.turnNow = was >= SWAP_BEATS[0][2]
        s.pos.copy(j.stand)
        if (was < SWAP_OFF && s.t >= SWAP_OFF) WATER_JUG.off = true
        if (was < SWAP_ON && s.t >= SWAP_ON) {
          // (out of the stock as it's put on (a day's end saved while he carried it over finds it still in the stock room))
          // (item 1810: the rack's told so as the stock's seen to go down, not a moment before)
          if (WATER_JUG.out) WATER_JUG.out = 2
          if (SUPPLIES.take(JUG, 1)) {
            const r = seatBottle(WATER_JUG.jug)
            setJug(r.jug)
            WATER_JUG.swaps++
            if (r.fed > 0) { WATER_JUG.glug = r.fed; WATER_JUG.glugAt = performance.now() }
          }
          WATER_JUG.off = false
          if (WATER_JUG.seat) jugSetSound(WATER_JUG.seat.getWorldPosition(JUG_AT), true)
        }
        // (set down on the floor: the full one at the end of the first beat, the empty one at the end of its turn)
        if (g.current && was < SWAP_BEATS[0][2] && s.t >= SWAP_BEATS[0][2]) jugSetSound(g.current.getWorldPosition(JUG_AT), true)
        if (g.current && was < SWAP_BEATS[3][2] && s.t >= SWAP_BEATS[3][2]) jugSetSound(g.current.getWorldPosition(JUG_AT), false)
        if (s.t >= SWAP_S) {
          s.phase = 'back'; s.turnNow = false; WATER_JUG.busy = false
          // (item 1810: back to the place on the rack the empty goes in, stood as he'd stand with it before him)
          // (none there for it: back to his own place)
          set(rackWay(rackBack(Math.max(0, SUPPLIES.has(JUG)), WATER_JUG.empties)) ? jugPath(rackStand(new THREE.Vector3(), RACK_S), jug.current.rack.near) : jugPath(home.clone()))
        }
      } else if (c.kind === 'cups' || c.kind === 'cupBin') {
        // (item 1792: squared up to the tube on the wall: its cap lifted off, a sleeve let go in at its top, its cups down onto the stack, the
        // cap back on; or to the bin beside the dispenser: its bag of used cups lifted out, a new one put in (game/staff/cupChores))
        const r = cupRun.current, was = s.t - dt
        s.yaw = r.yaw
        s.pos.copy(r.stand)
        if (c.kind === 'cups') {
          PAPER_CUPS.capOff = capOffAt(s.t)
          if (was < DROP_AT && s.t >= DROP_AT) {
            // (let go into the tube, if there's one in the stock for him to have brought)
            r.fed = SUPPLIES.has(CUPS) > 0
            if (r.fed && PAPER_CUPS.tube) sleeveFeedSound(PAPER_CUPS.tube.getWorldPosition(CUP_AT))
          }
          PAPER_CUPS.feeding = r.fed ? feedingAt(s.t) : -1
          if (r.fed && was < LANDED_AT && s.t >= LANDED_AT) {
            // (down on the stack: out of the stock and its cups the tube's at once, the stack settling from a step up; a day's end saved on
            // his way over finds it still in the stock room, and taken off it before it's down (gone home), it's still there)
            if (SUPPLIES.take(CUPS, 1)) {
              setPaperCups(feedSleeve(PAPER_CUPS.cups))
              PAPER_CUPS.feeds++
              PAPER_CUPS.drops++
            }
            r.fed = false
          }
          if (s.t >= FEED_S) { s.phase = 'back'; PAPER_CUPS.doing = null; PAPER_CUPS.capOff = 0; PAPER_CUPS.feeding = -1 }
        } else {
          if (was < BAG_OUT_AT && s.t >= BAG_OUT_AT) {
            PAPER_CUPS.bagOut = true
            setPaperCups(binEmptied(PAPER_CUPS.cups))
            if (PAPER_CUPS.bin) binBagSound(PAPER_CUPS.bin.getWorldPosition(CUP_AT))
          }
          if (was < BAG_IN_AT && s.t >= BAG_IN_AT) { PAPER_CUPS.bagOut = false; if (PAPER_CUPS.bin) bagRustle(PAPER_CUPS.bin.getWorldPosition(CUP_AT), 0.5) }
          if (s.t >= BAG_S) { s.phase = 'back'; PAPER_CUPS.doing = null; PAPER_CUPS.bagOut = false; r.stow = 0 }
        }
      } else if (c.kind === 'rice') {
        // (item 1952: the next sack cut open and poured in, the lid off the bin for it and back on: guestbar/ricePour has him by the hand all through it)
        if (!s.done) { s.done = true; s.t = 0; pourStarts('stock', g.current?.parent ?? null) }
        const run = pourOn('stock', s.t)
        if (run) { s.pos.copy(run.pos); s.yaw = run.yaw; s.turnNow = true; waits = !pourWalks('stock') }
        else { s.turnNow = false; s.phase = 'back'; if (g.current) g.current.userData.lean = 0 }
      } else if (c.kind === 'sack') {
        // (item 2021: in the corner by the bin, turned to the pile, the one he's brought swung onto the others)
        comesWithSack()
        s.turnNow = waits = true
        if (sackLaid(s, dt)) { s.turnNow = false; s.phase = 'back' }
      } else if (c.kind === 'tissue') {
        // (the drawer out, the box in it changed for a spare, the drawer back in)
        const seat = seats[c.seat]
        const at = seat.mid
        s.yaw = Math.atan2(at.x - s.pos.x, at.z - s.pos.z)
        // (item 2026: his hand out to its front first, and it slid out with that; the box in; his hand to it again and it pushed home: it slid out by itself as he came up to it)
        const D = DRAWER_S, can = !SEATS_TAKEN.has(c.seat)
        if (can && s.t > D.open && s.t < D.shut) DRAWER_HELD.add(c.seat); else DRAWER_HELD.delete(c.seat)
        if (s.t > D.put && !s.done) {
          s.done = true
          if (SUPPLIES.take(TISSUE, 1)) setTissues(c.seat, BOX_SHEETS)
        }
        const on = can && ((s.t > D.reach && s.t < D.off) || (s.t > D.again && s.t < D.end - 0.15))
        if (on && drawerOf.current?.seat !== c.seat) drawerOf.current = { seat: c.seat, o: scene.getObjectByName(`drawer-slider-${c.seat}`) ?? null }
        if (g.current) g.current.userData.reachR = on && drawerOf.current?.o ? drawerOf.current.o.localToWorld(DRAWER_AT.copy(DRAWER_FRONT)) : undefined
        if (s.t > D.end) { DRAWER_HELD.delete(c.seat); s.phase = 'back'; if (g.current) g.current.userData.reachR = undefined }
      }
      if (s.phase === 'back') { s.d = 0 }
    } else if (s.phase === 'leave') {
      // (item 2029: out at the aisle: the floor's again from there)
      if (walk()) { stockBack(s.pos, g.current?.rotation.y ?? s.yaw); s.phase = 'idle'; s.t = 0; s.pos.copy(home) }
    } else if (s.phase === 'back') {
      // (item 1407: one of the floor's staff in the stock room's lane: waited for on the aisle by its doorway, facing it)
      waits = c?.kind !== 'drinks' && laneWaits(s.len - s.d, dt, c?.kind === 'jug' ? jug.current.mark : mark, LANE_TAKEN.on)
      if (waits) s.yaw = Math.atan2(storeWay!.mid.x - s.pos.x, storeWay!.mid.z - s.pos.z)
      const arrived = !waits && walk()
      // (item 859: setting off from the bins, turned away from the sink's cabinet first, then on out: the way out is the other way round from
      // facing them, and turned the shorter way round to it his hands held out before him swept through the cabinet's end, 19 cm in)
      if (!arrived && c?.kind === 'bin' && s.ways && s.d < BIN_TURN_AWAY) s.yaw = Math.atan2(-s.ways.toward.x, -s.ways.toward.z)
      // (item 1820: in to the rack with the empty before him, faced to it from the doorway on: turned along the way in, it swept what's beside it)
      if (!waits && !arrived && c?.kind === 'jug' && jug.current.rack.near && behindOf(s.pos) > -0.3) s.yaw = jug.current.rack.yaw
      // (item 1777: home with the empty water bottle: set down on the stock room's floor before him, then standing by)
      if (arrived && c?.kind === 'jug' && jug.current.stow < 1) {
        const j = jug.current
        // (item 1810: a delivery come meanwhile: the place it goes in found again; none left, set down on the floor (item 1820: on to his own place
        // with it first: set down before the rack, he was at his place from one frame to the next))
        if (!j.stow && j.rack.on) { j.rack.from.copy(s.pos); if (!rackWay(rackBack(Math.max(0, SUPPLIES.has(JUG)), WATER_JUG.empties))) set([home.clone(), s.pos.clone()]) }
        if (s.d < s.len) { /* on his way there */ } else if (j.rack.on) {
          // (item 1810: turned to the rack, the empty laid back on it and pushed home, then back to his place)
          const tWas = rackBackAt(j.stow * RACK_BACK_S)
          j.stow = Math.min(1, j.stow + dt / RACK_BACK_S)
          const now = j.stow * RACK_BACK_S, t = rackBackAt(now)
          rackStand(s.pos, t)
          if (now < RACK_TURN) s.pos.lerp(j.rack.from, 1 - ease(now / RACK_TURN))
          // (item 1820: his hands back to him before he turns away and goes (jugSwap's RACK_LET): turning as he let go, they went through the necks
          // beside it)
          s.yaw = rackLeft(now) ? s.face : j.rack.yaw
          s.turnNow = now > RACK_TURN && t >= RACK_STEP
          waits = t >= RACK_STEP && (t < RACK_HELD || t >= RACK_DRAWN)
          if (tWas >= RACK_HELD && t < RACK_HELD) { WATER_JUG.empties++; if (WATER_JUG.rack) jugSetSound(WATER_JUG.rack.getWorldPosition(JUG_AT), false) }
        } else {
          j.stow = Math.min(1, j.stow + dt / STOW_S)
          waits = true
          s.yaw += Math.atan2(Math.sin(s.face - s.yaw), Math.cos(s.face - s.yaw)) * Math.min(1, dt * 4)
          if (j.stow >= 1 && g.current) jugSetSound(g.current.getWorldPosition(JUG_AT), false)
        }
      } else if (arrived && c?.kind === 'cupBin' && cupRun.current.stow < 1) {
        // (item 1792: home with the bag of used paper cups: set down on the stock room's floor with the recycling, then standing by)
        const r = cupRun.current
        r.stow = Math.min(1, r.stow + dt / STOW_S)
        waits = true
        s.yaw += Math.atan2(Math.sin(s.face - s.yaw), Math.cos(s.face - s.yaw)) * Math.min(1, dt * 4)
        if (r.stow >= 1 && g.current) bagThud(g.current.getWorldPosition(CUP_AT))
      } else if (arrived && c?.kind === 'rice' && pourOf('stock')) {
        // (item 1952: home from the rice bin with the emptied sack folded at his back: put by with the papers for recycling, then standing by)
        s.putBy += dt
        waits = true
        s.yaw += Math.atan2(Math.sin(s.face - s.yaw), Math.cos(s.face - s.yaw)) * Math.min(1, dt * 4)
        if (s.putBy >= PUT_BY_S) pourOver('stock')
      } else if (arrived) {
        s.phase = 'idle'
        s.t = 0
        s.pos.copy(home)
        if (c?.kind === 'roll') STOCKER_WC.who = null
        if (c?.kind === 'bin') { s.ways = null; s.leg = 0 }
        unload(g.current)
        s.chore = null
      }
    }
    // (his clipboard out only standing by, turned to the way he stands: put by as he goes (item 374: it was his state, and all of him was drawn
    // again each time he set off or stopped) and at all his chores (item 854: stopped at a fridge's back it came out, held before him to the
    // cartons behind him, 11 cm in them as he turned to them, the case in his hands as well; bent to the bins, 27 cm into the sink's cabinet);
    // and back at his place till he's turned to the way he stands by (come in through the stock room's doorway he was still facing the milk
    // crates as he got there, and out it came, 8 cm into them))
    // (item 1304: stood aside at his place, out of the way of a trip to the sweeping things)
    // (item 1407: or out on a chore past his spot on the aisle: a fridge is filled from in there, the rest are out in the shop or in the yard)
    // (item 1976: with a bin's bag through it to the yard and back: his from where he'd wait for it (`hold`) till he's out on the landing, or out on the aisle)
    const binLeg = s.chore?.kind === 'bin' && s.leg > 0 && s.leg !== 3 && s.phase !== 'back' && s.phase !== 'idle' ? s.leg : 0
    const outPast = binLeg ? (binLeg === 5 || binLeg === 6 ? s.phase === 'go' && s.d <= s.hold
      : binLeg === 1 && s.phase === 'go' ? !!store && behindOf(s.pos) > store.deep + 0.15 : binLeg === 4 && s.phase === 'go' ? behindOf(s.pos) < -0.45 : true)
      : s.phase !== 'idle' && !!s.chore && s.chore.kind !== 'drinks'
      && (s.phase === 'work' || laneClearOf(s.phase === 'back' ? s.len - s.d : s.d, s.chore.kind === 'jug' ? jug.current.mark : mark))
    STORE_PASS.clear = s.phase === 'idle' ? !asideAt || away.current.k >= 1 : outPast
    // (item 1811: for the owner in for a candle, at his own place further in)
    STORE_PASS.stay = s.phase === 'idle' ? away.current.k <= 0 : outPast
    // (item 2029: a part-timer out on the floor: nobody's in the lane)
    if (lent && !lent.in) STORE_PASS.clear = STORE_PASS.stay = true
    const settling = s.phase === 'idle' && !!g.current && Math.abs(Math.atan2(Math.sin(s.face - g.current.rotation.y), Math.cos(s.face - g.current.rotation.y))) > 0.6
    // (item 1820: and all the while he's stood aside, his hands at his sides: his clipboard or his game held before him there was in whoever
    // went by)
    const aside = away.current.go || away.current.k > 0
    if (g.current) g.current.userData.walking = (s.phase !== 'idle' && !waits) || settling || aside
    // (his hands down at his sides, not held out before him holding nothing (StaffFigure's carrying): going about in the stock room, turning at
    // his place, and come to take a case till it's in them (item 854: held out they went into the cartons, the fridges' backs and the milk
    // crates); held out as before going about the shop (down at his sides there, his left hand went 22 cm into the cats' stand at the door))
    const inStore = !!storeWay && behindOf(s.pos) > 0.15
    // (item 1827: and what he acts out there kept to his own place: his head went back into the cartons, 14 cm)
    if (g.current) g.current.userData.narrow = inStore ? 1 : 0
    // (item 1777: never down with a water bottle in them; item 1792: nor with the paper cups' sleeve or their bin's bag)
    // (item 1820: but with none in them yet, on his way up to the rack for one, or any more, back from it with the empty on it: held out, the
    // right went 12 cm into the beer crates beside it as he turned)
    const j = jug.current, bare = c?.kind === 'jug' && j.rack.on && ((s.phase === 'take' && s.t < RACK_STEP)
      || (s.phase === 'back' && j.stow > 0 && rackBackAt(j.stow * RACK_BACK_S) < RACK_STEP))
    const cupHands = (c?.kind === 'cups' && s.phase !== 'idle' && s.phase !== 'back') || (c?.kind === 'cupBin' && (s.phase === 'work' || s.phase === 'back'))
    if (g.current) g.current.userData.handsDown = bare || c?.kind === 'rice' || c?.kind === 'sack' ? true : (c?.kind === 'jug' && s.phase !== 'idle') || cupHands ? false
      : settling || aside || ((s.phase === 'go' || s.phase === 'back') && inStore) || (s.phase === 'take' && !inArms())
      || (c?.kind === 'drinks' && s.phase === 'work' && s.filled && !inArms())
    // (at a toilet's door: near enough to have it open; in, past it)
    if (c?.kind === 'roll' && wcs) {
      const w = wcs[c.who]
      STOCKER_WC.near = s.pos.distanceTo(w.front) < 1.3 && !(s.phase === 'work')
      // (item 2026: from its door shut behind him)
      STOCKER_WC.inside = s.phase === 'work' || (s.phase === 'go' && !!wcDoor.current && doneAtDoor(wcDoor.current))
    } else { STOCKER_WC.near = false; STOCKER_WC.inside = false }
    const atWc = c?.kind === 'roll' ? wcDoor.current : null
    if (!atWc && wcDoor.current) { leaveDoor(wcDoor.current); wcDoor.current = null }
    if (g.current) {
      g.current.position.copy(s.pos)
      // (item 1808: up on his toes at the paper cups' tube, over the bin under it)
      if (c?.kind === 'cups' && s.phase === 'work') g.current.position.y += FEED_TOES * feedUpAt(s.t)
      // (turned toward the way he's to face a frame at a time: set at once, he spun round at each corner and at the fridge, 130° in a frame)
      // (item 1820: from the water bottles' rack, one in his arms or just put back, round by the lane's mouth, not by the doorway's post)
      const byRack = c?.kind === 'jug' && !!storeWay && jug.current.rack.near && behindOf(s.pos) > -0.1 && !(s.phase === 'take' && s.t < RACK_STEP)
      if (atWc && g.current.parent) doorPlace(atWc, g.current.parent, g.current.position)
      const toDoor = atWc && g.current.parent ? doorYaw(atWc, g.current.parent) : null
      g.current.rotation.y = toDoor !== null ? turnToward(g.current.rotation.y, toDoor, figDt) : s.turnNow ? s.yaw : byRack ? turnClear(g.current.rotation.y, s.yaw, storeWay.side, dt) : turnToward(g.current.rotation.y, s.yaw, dt)
      doorHands(g.current, atWc, wcPin.current)
      // (item 1178: out of the front door with a bin's bag, down its steps and out on the earth: stood on the ground there, as the customers
      // and the crew are walking in and home (item 1431: clear of the steps: doorStand))
      if (c?.kind === 'bin' && s.ways) g.current.position.y += standStaff(counters, g.current, g.current.rotation.y, dt, s.ways.ground)
      // (item 1952: up on the kitchen's floor to the rice bin)
      else if (c?.kind === 'rice' || c?.kind === 'sack') g.current.position.y += standStaff(counters, g.current, g.current.rotation.y, dt)
      // (seen all the way in the toilet's stall changing the roll, as the customers are since the owner's 2026-11-12 (item 203: he alone still
      // faded out in there); seen all the way taking a bin's bag out of the front door too (item 1178: he faded through the staff door with it))
      // (item 1585: but never drawn off the earth round the shop: his ways out there keep to it (keptOut), its last hand's breadth fading him
      // to nothing should he ever be past it (guestbar/onGround)). Nor seen again once he's gone home and the shop's shut: between its
      // shutting and his being taken down he stood whole for two frames where he'd faded out (before, 35 cm out past the earth's edge)
      const gone = cm.current.trip?.dir === 'out' && cm.current.trip.done && !SHOP.open
      const fade = gone ? 0 : groundShowOf(g.current, GROUND_FADE.edge)
      g.current.userData.fade = fade
      g.current.visible = fade > 0.02 && (!lent || lent.in)
      // (item 2029: the one figure of them put by for the other, their cloth at their waist with them)
      if (lent?.in && lent.fig) { lent.fig.visible = false; g.current.userData.cloth = lent.fig.userData.cloth }
    }
    // (in his arms: a case of drinks carried out; a new roll; a new box of tissues; back empty-handed)
    const out = s.phase === 'go' || s.phase === 'work'
    const h = held.current
    // (the drinks: in the stock room taken at the fridge's back from the stock behind him, so in his arms from then on, not on his way there
    // (item 854: he walked over with it and then took one); taken from the crates first where there's no stock room; any there was no room
    // for after all back home with him (item 1218: the trip's own drinks, put in one by one, where it was a case))
    STOCKER_LOAD.held = c?.kind === 'drinks' && ((storeWay ? s.phase === 'work' || (s.phase === 'take' && s.t > 0.45) : out || (s.phase === 'take' && s.t > 0.45)) || s.phase === 'back')
    // (his hands under the bundle's two ends as he carries it, and as he nudges it to the opening to put them in)
    if (g.current) holdHands(g.current, inArms())
    // (item 2026: and the whole of him in what he's at: down to what he takes up off the floor or a stack, his back to the fridge's door and it shoved along, up on his toes to its top shelf and
    // down to its bottom one: he leant to them all alike, only his hands and what he held going. At a door, its own)
    if (g.current) {
      const u = g.current.userData, fr = s.phase === 'work' && c?.kind === 'drinks' && storeWay
      const shove = !fr ? 0 : !s.filled ? s.shove : s.shut - SHUT_PRE_S, low = s.phase === 'take' && c && c.kind !== 'cups' ? (c.kind === 'jug' ? s.t / TAKE_S : c.kind === 'sack' ? s.t / SACK_S.take : storeWay && c.kind === 'drinks' ? (s.t - 0.25) / 0.9 : s.t / 0.9) : 0
      const puts = putActs(fr && s.slide >= 1 ? dt : dt * 1.5)
      const mine = shove > 0 && shove < SHOVES_S ? ((SHOVES.t = shove / SHOVES_S), SHOVES) : low > 0 && low < 1 ? ((LOWS.t = low), LOWS) : puts
      if (mine) u.act = mine; else if (u.act === SHOVES || u.act === LOWS || u.act === PUTS) u.act = undefined
    }
    // (item 1777: the water dispenser's bottles in his arms or set down by him, his hands on them)
    jugDraw(c, s)
    // (item 1792: the paper cups' sleeve, the bin's bag; and the tube and the bin let go of should he be taken off them (gone home mid-round))
    cupDraw(c, s)
    // (his chore as it is now, not as the frame began: one taken on this frame (`s.chore = next` above) is his already, its `doing` kept)
    const cupChore = s.chore?.kind === 'cups' || s.chore?.kind === 'cupBin'
    if (PAPER_CUPS.doing && !cupChore) { PAPER_CUPS.doing = null; PAPER_CUPS.capOff = 0; PAPER_CUPS.feeding = -1; PAPER_CUPS.bagOut = false }
    // (item 1952: the rice bin's lid, the sack and his hands on them; the empty home at his back)
    if (g.current?.parent && pourOf('stock')) pourPosed('stock', g.current, g.current.parent, s.phase === 'work' ? 'pour' : s.putBy > 0 ? 'put' : 'home', s.putBy)
    // (item 2021: a sack from in here in his arms, and over onto the pile by the bin)
    if (g.current && s.chore?.kind === 'sack') { if (s.phase === 'back' || s.phase === 'idle') sackOver(); else sackPosed(g.current, s.phase === 'take' ? 'take' : s.phase === 'go' ? 'way' : 'lay', s.t) }
    // (what he's at, over his head (the owner's: standing about, nobody could tell): as words, the run's share done while it's under way)
    const el = statusEl.current
    if (el) {
      const zh = document.documentElement.lang !== 'ja' && document.documentElement.lang !== 'en', ja = document.documentElement.lang === 'ja'
      const tl3 = (a: string, b: string, e: string) => (ja ? b : zh ? a : e)
      const pct = (k: number) => ` ${Math.round(Math.min(1, k) * 100)}%`
      const slacking = s.phase === 'idle' && activityOf(STAFF_IDLE.get(who.id)) === 'slack'
      const text = s.phase === 'leave' ? tl3('回外場', 'ホールへ戻る', 'Back to the floor') : lent && s.phase === 'back' && !s.chore ? tl3('去倉庫', '倉庫へ', 'To the stock room')
        : s.phase === 'idle' ? (s.t % 14 > 9 && !slacking ? tl3('庫存清點中', '在庫チェック中', 'Counting stock') : tl3('待命', '待機中', 'Standing by'))
        : s.phase === 'take' ? (c?.kind === 'jug' ? tl3('搬桶裝水', 'ボトル運搬中', 'Carrying a water bottle')
          : c?.kind === 'cups' ? tl3('拿紙杯', '紙コップを出す', 'Taking out paper cups') : c?.kind === 'sack' ? tl3('搬米袋', '米袋運び', 'Carrying a rice sack') : tl3('取貨中', '荷出し中', 'Picking up a case'))
        // (item 1792: the used paper cups' bag carried back to the recycling)
        : s.phase === 'back' && c?.kind === 'cupBin' ? tl3('紙杯拿去回收', '紙コップを回収へ', 'Taking the cups to recycling')
        : s.phase === 'back' ? tl3('返回待命', '戻り中', 'Heading back')
        : c?.kind === 'drinks' ? (s.phase === 'work' ? tl3('補貨中', '補充中', 'Restocking') + pct(loadDone()) : tl3('搬運飲料中', '飲み物運搬中', 'Carrying drinks'))
        // (item 1777: the water dispenser's bottle carried over and changed)
        : c?.kind === 'jug' ? (s.phase === 'work' ? tl3('更換桶裝水', 'ボトル交換', 'Changing the water bottle') + pct(s.t / SWAP_S) : tl3('搬桶裝水', 'ボトル運搬中', 'Carrying a water bottle'))
        // (item 1792: the paper cups' tube fed, their bin emptied)
        : c?.kind === 'cups' ? (s.phase === 'work' ? tl3('補紙杯', '紙コップ補充', 'Filling the cup tube') + pct(s.t / FEED_S) : tl3('搬紙杯', '紙コップ運搬中', 'Carrying paper cups'))
        : c?.kind === 'cupBin' ? (s.phase === 'work' ? tl3('收紙杯回收袋', '回収袋の交換', 'Changing the cup bin bag') + pct(s.t / BAG_S) : tl3('去收紙杯', '紙コップ回収へ', 'Going for the cup bin'))
        // (item 1952: a sack of rice poured into the bin)
        : c?.kind === 'rice' ? (s.phase === 'work' ? tl3('倒米進桶', '米びつに移し替え', 'Filling the rice bin') + pct(s.t / (pourOf('stock')?.lasts ?? 12)) : tl3('去開米袋', '米袋を開けに', 'Going for a rice sack'))
        : c?.kind === 'sack' ? tl3('搬米袋', '米袋運び', 'Carrying a rice sack')
        : c?.kind === 'roll' ? (rolling(c.who) ? tl3('更換衛生紙', 'トイレ紙交換', 'Changing the toilet roll') : tl3('補充洗手間用品', 'トイレ用品の補充', 'Restocking the washroom'))
          + (s.phase === 'work' ? pct(s.t / 2.8) : '')
        : c?.kind === 'bin' ? (s.leg === 3 ? tl3('換新垃圾袋', 'ゴミ袋の交換', 'Putting in a new bag')
          : s.leg === 4 || s.leg === 6 ? tl3('拿新的垃圾袋', '新しいゴミ袋を出す', 'Getting a new bag')
          // (item 1976: going home from the yard, the back door shut behind him)
          : s.leg === 7 ? tl3('關後門', '裏口を閉める', 'Shutting the back door')
          // (item 1178: at the bins outside: into the dumpster, or sorting the recycling into the bin it goes in)
          : s.leg === 1 && s.phase === 'work' ? (c.which === 'rubbish' ? tl3('丟進子母垃圾桶', 'ゴミ収集コンテナへ', 'Into the waste container')
            // (item 1553: the food bin's bag poured out into the food waste drum)
            : c.which === 'food' ? tl3('倒進廚餘回收桶', '生ごみを回収容器へ', 'Into the food waste drum')
            : tl3(`資源回收分類：${RECYCLE_NAME[s.sort[s.sortI] ?? 0][0]}${sortCount(s)}`, `資源ごみの分別：${RECYCLE_NAME[s.sort[s.sortI] ?? 0][1]}${sortCount(s)}`,
              `Sorting the recycling: ${RECYCLE_NAME[s.sort[s.sortI] ?? 0][2]}${sortCount(s)}`))
          : c.which === 'rubbish' ? tl3('倒垃圾', 'ゴミ出し', 'Taking out the rubbish') : c.which === 'food' ? tl3('倒廚餘', '生ごみ出し', 'Taking out the food waste')
            : tl3('倒資源回收', '資源ごみ出し', 'Taking out the recycling'))
        : tl3('補充面紙', 'ティッシュ補充', 'Refilling tissues') + (s.phase === 'work' ? pct(s.t / 2.0) : '')
      if (el.textContent !== text) el.textContent = text
      el.style.visibility = slacking || (lent && s.phase === 'idle') || g.current?.visible === false || (g.current?.userData.fade ?? 1) < 0.5 ? 'hidden' : ''
    }
    // (item 1602: a new roll, a new box of tissues: drawn as part of his figure (StaffFigure's `holds`), no draw of their own)
    const holds = out && c?.kind === 'roll' && !s.done && rolling(c.who) ? 'roll' : out && c?.kind === 'tissue' && !s.done ? 'tissue' : null
    if (g.current) g.current.userData.holds = holds
    // (a bin's bag: the full one tied up and carried out, the new one brought back folded (item 208); item 1381: his hands with it where the
    // beat has them)
    binPose(c, s, dt)
    // (item 854: his hands out for what's in them (StaffFigure's carrying), at his sides going with nothing)
    if (g.current) g.current.userData.carry = !!(inArms() || holds || h.bag?.visible || sleeveHeld.current?.visible || cupBag.current?.visible)
  })
  // (shut, nothing of his left about: no drawer held out, no toilet waiting on him)
  useEffect(() => () => {
    leaveDoor(wcDoor.current); wcDoor.current = null
    STOCKER_WC.who = null; STOCKER_WC.near = false; STOCKER_WC.inside = false; DRAWER_HELD.clear(); for (const f of FRIDGE_STATE) { f.stocker = false; f.rearBy = null }
    // (item 1777: the water dispenser's bottle back on its seat as it was, its customers free to come to it)
    WATER_JUG.busy = false; WATER_JUG.off = false; WATER_JUG.out = 0
    // (item 1792: the paper cups' tube capped and the bin's bag in, their customers free to come to them)
    PAPER_CUPS.doing = null; PAPER_CUPS.capOff = 0; PAPER_CUPS.feeding = -1; PAPER_CUPS.bagOut = false
    unload(null)
    // (item 1952: nor a sack of rice in his arms)
    pourOver('stock')
    sackOver()
    DRINK_ASK.keeper = false
    // (a bin's bag he had out: put back in as it was (gone home or let go mid-round), the bin as he left it)
    SINK_BIN.out = null
    // (item 1976: and the back door he had open)
    letBackDoor()
    // (item 1999: nor what he had from the front door: back there)
    if (port.current) { endPort(port.current); port.current = null }
    DOOR.stockAt = -1e9
  }, [])
  return (
    <group ref={(o) => { g.current = o; STOCKER_FIG.o = o; if (o) FIGURES.set(o, 'other') }} position={home} scale={STAFF_SCALE} visible={!who.lent} userData={{ staffId: who.id, role: 'stock' }}>
      <BlobShadow r={0.17} />
      <StaffFigure id={who.id} role={who.lent ? 'part' : 'stock'} look={who.look} lent={who.lent} swaps={who.lent} />
      <Html position={[0, 1.95, 0]} center zIndexRange={zr(19, 9)} style={NO_POINTER}>
        <span ref={statusEl} className="staff-status" data-who={who.id} />
      </Html>
      {/* (item 1218: the trip's drinks in his arms, the shelves' own bottles and cans, put in one by one; it was a brown box) */}
      <StockerLoad />
      {/* (item 1777: the water dispenser's bottles: the full one he brings, the empty one he takes away) */}
      <group ref={jugFull} visible={false}><CarriedJug full /></group>
      <group ref={jugEmpty} visible={false}><CarriedJug full={false} /></group>
      {/* (item 1792: the paper cups' sleeve he feeds the tube by the dispenser, the bag of used ones he takes out of their bin) */}
      <group ref={sleeveHeld} visible={false}><CarriedSleeve /></group>
      <group ref={cupBag} visible={false}><primitive object={cupBagObj} /></group>
      {/* (item 1542: the recycling sorted at the bins outside: the thing in his hand, a PET bottle's cap, the last let go of falling in) */}
      {[0, 1, 2].map((j) => <mesh key={j} ref={(m) => { shaken.current[j] = m }} geometry={j === 1 ? CAP_GEO : ITEM_GEO[0]} material={j === 1 ? CAP_MAT : ITEM_MAT[0]} visible={false} />)}
      {/* (a bin's bag by its knot in his hands, hanging below them; or the new ones' roll (item 208)) */}
      <group ref={(o) => { held.current.bag = o }} position={[0, HELD_AT[1] + 0.02, HELD_AT[2]]} visible={false}>
        <primitive object={bags.rubbish} />
        <primitive object={bags.recycle} />
        <primitive object={bags.fresh} />
        {/* (item 1553: the food bin's) */}
        <primitive object={bags.food} />
      </group>
      {/* (item 1553: a clump of the food poured out of it at the drum, falling in) */}
      {CLUMP_GEO && <mesh ref={(m) => { pour.current.clump = m }} geometry={CLUMP_GEO} material={GARNISH_MAT} visible={false} />}
      {/* (item 1704: his foot's toe out onto the food waste drum's pedal) */}
      <mesh ref={(m) => { pour.current.toe = m }} geometry={FOOT_GEO} material={FOOT_MAT} visible={false} castShadow />
    </group>
  )
}
