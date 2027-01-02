import { useEffect, useMemo, useRef, useState } from 'react'
import { DORM_LIFE, SEEN, bathAfterWork } from '@/shops/grill/bar'
import { beforeHours, dropRound, newStockRound, stockRound, type RoundOf } from './stockRound'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { GAME_SPEED, tick } from '@/scene/kit/speed'
import { TRAY_AT } from '@/scene/people/StaffFigure'
import { commuteOf, delayOf, paceOf, unit } from '@/game/staff/commute'
import { COMMUTERS, makeTrip, mayTurnBack, offTrip, tripStep, turnBack, turnToward, type Trip } from '@/shops/grill/staff/commuteWalk'
import { DOOR_BOUND } from '@/shops/grill/guestbar/shopFront'
import { OFF_AFTER, OFF_STEP } from '@/shops/grill/guestbar/closing'
import { blobOf } from '@/scene/effects/BlobShadow'
import { shadeUnder, staffStand, standAt } from '@/shops/grill/guestbar/doorStand'
import { atStair, drawnInTurn, onStair, shadowsCast, staffDoorOf, stairTurn, stairWayUp } from '@/shops/grill/staff/stairTrip'
import { STAFF_W } from '@/shops/grill/dining/staffDoor'
import { STAIR_GAIT, newStairActs, stairActs } from '@/game/staff/stairWay'
import { afterPhase, CHEF_PACE, prepDone, PUSH_S, TAKE_S } from '@/game/kitchen/chefFlow'
import { freezerGripUp, freezerHoldAt, freezerLeanAt, freezerLidAt, freezerLidHandAt, freezerReachAt, FZ_TAKE, FZ_TAKE_UP } from '@/game/kitchen/freezerTake'
import { AT_THE_FREEZER } from '@/game/staff/shortArm'
import { CUBBY_TAKE, cubbyDoorAt, cubbyDoorHandAt, cubbyLeanAt, cubbyReachAt } from '@/game/kitchen/cubbyTake'
import { minutesNow } from '@/ui/kit/clockStore'
import { SHAPE_S } from '@/game/kitchen/rice'
import { dishUp } from '@/shops/grill/kitchen/riceServed'
import { BOARD_TOP, boardHands, comeOver, heldUp } from './boardHands'
import type { Role } from '@/data/staff'
import { TAKEN, timedTo, type Said } from '@/game/staff/crewActs'
import { givesChange, ringsUp } from '@/game/staff/floorActs'
import { FREEZER, FREEZER_HELD } from '@/shops/grill/decor/Decor'
import { cashierIn, TAKEOUT, TAKEOUT_STAND, BAG_HANDS, PAY_HANDS, TILL_PREP, TILL_STATE } from '@/shops/grill/bar'
import { CHAIR_ON, chairBody, chairGoes, chairHop, chairOffYaw, newChairBody, sideOver, sideUp, STOOL_PULL_S, stoolPullK } from '@/game/staff/counterCrew'
import { askedBy, overNow, COUNTER_BY, COUNTER_CREW, COUNTER_REST, COUNTER_WHO, drawerNear, PAYING, QUIET_TILL, STOOL_HANDS, stoolBusy, stoolIn, holdChair, TILL_STOOL_OUT } from '@/shops/grill/till/paying'
import { tillAsked } from '@/shops/grill/guestbar/vanNow'
import { BAG_OVER, bagOf } from '@/shops/grill/till/bagOver'
import { onPhone, PHONE } from '@/shops/grill/till/phoneState'
import { keepsHands, tillReach } from '@/game/staff/tillHands'
import { jobsOf, lookK, newQuiet, quietStep, tillHour, type LookTo } from '@/game/staff/quietTill'
import { STAFF_DOZE } from '@/game/staff/doze'
import { IDLE_NOW } from '@/game/staff/idleActs'
/** (item 1382) the cashier rocked forward in her chair as she leans out to the change tray, bent low about her middle and not at a standing
 * figure's waist: where she's bent, of her height from her seat (StaffFigure's leanAt: its LEAN_WAIST, 0.55, otherwise), how far she's
 * lifted for her bottom's front tipped down into the seat (the world's measure: StaffFigure tips her about her seat, sat back SAT_TIP), and
 * how far she's leant before she's bent there (from SEAT_FROM, wholly at SEAT_TO: sat back at her drawer, leant LEAN_SOME (0.06), she's
 * bent at her waist as she always was) */
const SEAT_BEND = 0.15, WAIST_BEND = 0.55, SAT_TIP = 0.07, SEAT_ROUND = 0.57, SEAT_FROM = 0.07, SEAT_TO = 0.12
/** (item 1382) the cashier's figure's body (StaffFigure's, its tip and its squash as it's drawn this frame), found once */
const FIG_BODY = new WeakMap<THREE.Object3D, THREE.Object3D>()
import { LATE_IN, SHOP, STAFF_GAZE, clockIn, comeInNow, goneHome, idleTick, paceOfStaff } from '@/game/world/shopState'
import { aisleCornerOf, aisleOf, CREW_OWN, FIGURES, CUBBY_HELD, CUBBY_OPEN, KITCHEN_ROUTE, PLATER_OUT, HELPER_OUT, FETCHER, staffWayOut, crewOutOf, alongPath, pathLength, KITCHEN_FOLK, BAR_GATES, gateOf, GRILL_COUNTERS, GRILL_SCALE, LAY } from '@/shops/grill/bar'
import { CHEF_AT, CHEF_SCALE, DAIS_LEVELS, NOTCH_STEP, fromBar, toBar, floorAt } from './kitchen'
import { TORCH } from '@/shops/grill/kitchen/torchJob'
import { tripDoor, tripFaces, tripHands } from '@/shops/grill/staff/tripDoor'
import { careTrip, dropCare, newCareTrip } from './careTrip'
import { CASE_HANDS, CASE_MID, CASE_TRIP, caseHeld, caseIsHis, caseSpot, caseTakes } from './caseTake'
import { careKeeps, cookIn } from '@/shops/grill/kitchen/counterStore'
import { wayLevel } from '@/game/world/daisEdge'
import { CHEF_TRIP, CUBBY_REACH, cubbyPull, counterStand, prepOf, takeOf, inHandFrom, freezerLid, freezerGrip, freezerWay, freezerHold, FZ_CLEAR_WALK, storeSpot, SACK_MOUTH, SACK_ACROSS, SACK_HAND_GAP, SACK_BEND, SACK_HANDS, SACK_LIFT_AT, SACK_CLEAR_WALK, ARRIVE_TURN, sackLift, chefWay, overFrom, type Over, SIT_S, SIT_HOP } from './crew'

/** (item 1391) one who lives upstairs on the stair behind the staff's door, up it or down it (stairTrip's onStair: how high they stand, how far
 * behind its pane); drawn in turn with its pane from this far before it (the door's units), and wholly through it from this far behind (their
 * front's 0.3 to 0.38 of it out before their middle coming down, tests/e2e/_stairsize.mjs outside git, and a margin) */
const ON_STAIR = { y: 0, back: 0 }
/** (item 2026) where they nod to the room before the stair's door, out from its pane (the world's): a step short of where they stop to open it; and scratch */
const NOD_OUT = 1.24
/** (item 1562) the second cook at the torch: the owner's place in the notch, up on its step (where he's to stand just now, kitchen/torch's
 * TORCH.stand, along it from there); and scratch for where that is and what he's turned to */
const TORCH_STAND = CHEF_AT.clone().setY(CHEF_AT.y + NOTCH_STEP.h)
const TORCH_TO = new THREE.Vector3(), TORCH_FACE = new THREE.Vector3()
const CREW_STAIR_NEAR = 1, CREW_STAIR_DEEP = 0.45
/** (item 1212) the second cook's hands taking something out of the freezer (the world): the one on the lid's edge, the one reaching in; and
 * the two as his figure's job has them (StaffFigure's handsAt), each to the hand on its side as he got there (handsKeep) */
const FZ_LID_HAND = new THREE.Vector3(), FZ_REACH_HAND = new THREE.Vector3(), FZ_HANDS = { left: FZ_LID_HAND, right: FZ_REACH_HAND, room: AT_THE_FREEZER }
const FZ_A = new THREE.Vector3(), FZ_B = new THREE.Vector3()
/** how far the lid hand's come in beside the other (game/freezerTake's freezerLidHandAt): what he's taken out goes from the hand that took
 * it to between the two as it does */
const FZ_IN = { v: 0 }
/** (item 1829) what goes over him as he takes something out of a store */
const TAKING: Said = { id: 'take', t: 0, amp: 1, free: 0 }
/** (item 2026) and at the lid or the glass door it's behind */
const LIDS: Said = { id: 'openLid', t: 0, amp: 1, free: 0 }
/** (item 1379) the second cook's hands taking something out of the fridge under the cook table (the world): the one on its door's pull, the
 * one reaching in; each to the hand on its side as he got there (handsKeep), as at the freezer */
const CB_DOOR_HAND = new THREE.Vector3(), CB_REACH_HAND = new THREE.Vector3(), CB_HANDS = { left: CB_DOOR_HAND, right: CB_REACH_HAND }
const CB_A = new THREE.Vector3(), CB_B = new THREE.Vector3()
/** the two to his figure, each to the hand on its side as he got there (the lid's on its own side of the way in) */
function fzHands(o: THREE.Object3D, lidOnRight: boolean) {
  FZ_HANDS.left = lidOnRight ? FZ_REACH_HAND : FZ_LID_HAND
  FZ_HANDS.right = lidOnRight ? FZ_LID_HAND : FZ_REACH_HAND
  o.userData.handsAt = FZ_HANDS
  o.userData.handsKeep = true
}
/** (item 1117) a cook in before the shop opens, at work getting ready just now: READY_ON seconds of it and READY_OFF off, each their own beat
 * (item 1238, the owner's 「閉店時，有人物在店內時，應該要找事做。」: two seconds off in every seven, they stood still a fifth of the getting
 * ready; a breath between, now) */
const READY_ON = 5, READY_OFF = 0.8
/** (item 1829) from how far off his place at the board the second cook brings up what he's carrying, and by how far off he has it up: before his hands,
 * out ahead of him, are at the table's edge (m) */
const COME_UP = 0.95, UP_BY = 0.35
/** ... and how long he may be turning round to it with it at the most, before it's put down whether or no (s of his own) */
const TURN_MOST = 0.5
const readying = (id: string) => (performance.now() / 1000 + (READY_ON + READY_OFF) * unit(id, 'ready')) % (READY_ON + READY_OFF) < READY_ON

/** (item 1409) the counter's hands from one of its jobs to the next (the tablet, a payment, a bag), over SWAP_S from where they were: each job's places are
 * the hands' own once they're at it, and the second, called from the tablet to a bag, threw her working hand 30 cm in a frame */
const SWAP_S = 0.3
type Hands = { left: THREE.Vector3; right: THREE.Vector3; arm?: number }
const newHands = (): Hands => ({ left: new THREE.Vector3(), right: new THREE.Vector3() })
const SWAPS = new WeakMap<THREE.Object3D, { at?: Hands; t: number; was: Hands; from: Hands; now: Hands }>()
function swapTo(o: THREE.Object3D, at: Hands | undefined, dt: number) {
  let s = SWAPS.get(o)
  if (!s) SWAPS.set(o, s = { t: SWAP_S, was: newHands(), from: newHands(), now: newHands() })
  if (s.at !== at) {
    s.t = s.at && at ? 0 : SWAP_S
    s.from.left.copy(s.was.left)
    s.from.right.copy(s.was.right)
    s.at = at
  } else if (s.t < SWAP_S) s.t += dt
  if (!at) return undefined
  const k = THREE.MathUtils.smoothstep(s.t, 0, SWAP_S), to = k < 1 ? s.now : at
  if (k < 1) { s.now.left.lerpVectors(s.from.left, at.left, k); s.now.right.lerpVectors(s.from.right, at.right, k); s.now.arm = at.arm }
  s.was.left.copy(to.left)
  s.was.right.copy(to.right)
  return to
}
/** (item 1396, the owner's 「下班後客人的手還惦念不忘」 (the cashier's)) her hands at the till's things only while she's sat at it
 * (game/staff/tillHands), from what she's at there: the bag's handles, the drawer and the change tray, the till as she gets it ready. They
 * were set as she sat and never unset: the night's leaving begun as she was giving change, her hands stayed held over the till as she got
 * up and walked off upstairs, 3.8 m from her (tests/e2e/_handsleave1396.mjs) */
function atTill(o: THREE.Object3D, seated: false): void
function atTill(o: THREE.Object3D, seated: true, prep: boolean, dt: number): void
function atTill(o: THREE.Object3D, seated: boolean, prep = false, dt = 0) {
  const r = tillReach({ seated, bag: bagOf('chair') && BAG_OVER.hands, paying: PAY_HANDS.on, prep })
  // (item 1654, the owner's 「測到這邊明明沒有客人，有點像在瞎忙，不像真人」: at none of its work, between bills: at a small job of the till's
  // (QUIET_TILL), or resting on its counter before her (COUNTER_REST), not her own hands tapping at its keys)
  // (item 1999: signing for what a van's brought, over all but a bag and a payment)
  const q = seated && (r === null || (r === 'prep' && tillAsked())) && quietOn('chair'), rest = seated && r === null && !q
  o.userData.handsAt = swapTo(o, r === 'bag' ? BAG_HANDS : r === 'pay' ? PAY_HANDS : q ? QUIET_TILL.chair : r === 'prep' ? TILL_PREP : rest && COUNTER_REST.chair.on ? COUNTER_REST.chair : undefined, dt)
  o.userData.handsKeep = keepsHands(r) ? true : undefined
  o.userData.counter = seated ? true : undefined
  o.userData.rest = rest ? true : undefined
  // (item 1829: down over the keys as the bill's rung up, and up at whoever's paying; item 2026: their change out of the drawer and over to them)
  o.userData.act = r === 'pay' && TILL_STATE.k >= 0 ? ringsUp(PAYING.u) ?? (TILL_STATE.card ? null : givesChange(PAYING.u, PAYING.paper)) ?? undefined : undefined
}
/** (item 1409) the same for the second, on the stool: at a takeaway's bag, a card's payment or the tablet (till/paying's STOOL_HANDS), else at rest over the
 * counter (COUNTER_REST), only while they're sat there */
function atStool(o: THREE.Object3D, seated: false): void
function atStool(o: THREE.Object3D, seated: true, dt: number): void
function atStool(o: THREE.Object3D, seated: boolean, dt = 0) {
  // (item 1654: and between bills at a small job of the till's (QUIET_TILL: the change tray squared; the tablet's is STOOL_HANDS), else at rest)
  const bag = seated && bagOf('stool') && BAG_OVER.hands, q = seated && !bag && (!STOOL_HANDS.on || tillAsked()) && quietOn('stool')
  const at = swapTo(o, !seated ? undefined : bag ? BAG_HANDS : q ? QUIET_TILL.stool : STOOL_HANDS.on ? STOOL_HANDS : COUNTER_REST.stool.on ? COUNTER_REST.stool : undefined, dt)
  o.userData.handsAt = at
  o.userData.handsKeep = at ? true : undefined
  o.userData.counter = seated ? true : undefined
  o.userData.rest = seated && !bag && !STOOL_HANDS.on && !q ? true : undefined
  o.userData.act = seated && !bag && TILL_STATE.k >= 0 && PAYING.seat === 'stool' ? ringsUp(PAYING.u) ?? undefined : undefined
}
/** (item 1654) whether guestbar/register has the hands of whoever's at `seat` at a small job of the till's just now (QUIET_TILL) */
const quietOn = (seat: 'chair' | 'stool') => QUIET_TILL[seat].on && (QUIET_TILL[seat].q.act !== 'rest' || tillAsked()) && performance.now() - QUIET_TILL[seat].seen < 250
/** (item 1654) where those sat at the till look now and then (game/staff/quietTill's LookTo), the world's: the way in (guestbar/entrance's look-door),
 * the cat clock on the wall (DiningRoom's catclock); found as they're first wanted (looked for again a few times if they're not there yet); the room,
 * out before them over the counter, to one side or the other */
const LOOK_PIECES = { door: null as THREE.Object3D | null, clock: null as THREE.Object3D | null, tries: 0, at: -1e9 }
const LOOK_W = new THREE.Vector3(), LOOK_TO = new THREE.Vector3()
/** (item 1654) what's going on at the till for a seat this frame (game/staff/quietTill's TillNow: scratch, none made anew each frame) */
const TILL_NOW = { job: false, calls: false, guests: 0 }
function lookPoint(scene: THREE.Object3D, to: LookTo, o: THREE.Object3D, side: number, out: THREE.Vector3) {
  const L = LOOK_PIECES, now = performance.now()
  if ((!L.door?.parent || !L.clock?.parent) && L.tries < 6 && now - L.at > 5000) {
    L.tries++
    L.at = now
    L.door = scene.getObjectByName('look-door') ?? null
    L.clock = null
    scene.traverse((c) => { if (!L.clock && c.userData?.editId === 'catclock') L.clock = c })
  }
  const p = to === 'door' ? L.door : to === 'clock' ? L.clock : null
  if (p?.parent) return p.getWorldPosition(out)
  const e = o.matrixWorld.elements
  o.getWorldPosition(out)
  LOOK_W.set(e[8], 0, e[10]).normalize()
  return out.addScaledVector(LOOK_W, 3).add(LOOK_W.set(e[0], 0, e[2]).normalize().multiplyScalar(side * 1.2))
}
/** (item 1409) how much further back on the stool they are, turned right round to the takeaways' table (Roasting's units) */
const STOOL_OFF = 0.06
/** (item 1409) how fast the counter's second goes over to the chair behind the two seats (Roasting's units a second) */
const OVER_PACE = 1.3
/** (item 1409) how far past their turn out from behind the two seats the chair's is, going home, before the second goes on (Roasting's units) */
const BY_GAP = 0.4
/** (item 1409) how long one who's got down off their seat is stood by it before they set off home (s) */
const OFF_SEAT_S = 0.15
/** (item 1409) how much later the counter's second sets off in from the door than anyone else's latest, all of them in at once as it opens (s) */
const STOOL_AFTER = 3.5
/** (item 1859) them on their way onto the chair this frame (counterCrew's chairBody) */
const CHAIR_NOW = newChairBody()

/** `off` (item 1393): no longer wanted today, someone else on the list in their place (game/staff/handover): what they're at finished, then home */
export function CrewWalk({ id, role, at, yaw, way, seat, round, fetcher, helper, off = false, children }: { id: string; role: Role; at: THREE.Vector3; yaw: number; way: THREE.Vector3[]; seat?: string; round?: boolean
  /** (items 845, 1902) the one who lends the floor a hand (kitchenCrew's helperOf: the second cook): his place kept in HELPER_OUT */
  fetcher?: boolean; helper?: boolean; off?: boolean; children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null)
  const trip = useRef<{ way: THREE.Vector3[]; len: number; gone: number } | null>(null)
  /** (item 1972) a cook's trip to the rice-ball counter, to put it away or set it out */
  const care = useRef(newCareTrip())
  /** (item 1409) the shadow under one with a seat, there only while they're on the floor */
  const shade = useRef<THREE.Object3D | null>(null)
  /** (one who sits (the cashier): how far they're sat down on their seat from their place on the floor beside it, 0 stood there .. 1 sat; and
   * the seat's place and turn in their frame, where it was last measured) */
  const sat = useRef(0)
  /** (item 1842) the third cook, stayed on for the closing up as the shop was left: off home at once after it, as briskly as the floor's (guestbar/closing's OFF_AFTER, OFF_STEP) */
  const stayed = useRef(false)
  const seatAt = useRef<{ p: THREE.Vector3; yaw: number } | null>(null)
  /** where they stand: their place (the third cook's is his own bay in the cook table now (SOUS_AT): it was out on the kitchen's floor and
   * moved off anything stood there each day (KITCHEN_ROUTE.clear: the warming counter was put where he stood); that moved him out of
   * his bay, it being the table's) */
  /** (item 1409) the place and the seat they're at: as they're given them; moved up from the stool to the chair (handover's crewChange), the ones
   * they're leaving till they've walked over (`over`: their way there, and how far along it) */
  const here = useRef({ at, yaw, seat })
  const over = useRef<{ pts: THREE.Vector3[]; d: number } | null>(null)
  const placeOf = () => here.current.at
  /** (item 1546) how they stood as they started onto their seat (turned from it onto it, and back to it getting down), and last frame's way onto it (for their
   * squash and stretch as they spring and land, counterCrew's chairHop); getting down off the chair, the way they turn to as they come down (`offYaw`:
   * counterCrew's chairOffYaw, the way out) */
  const mountYaw = useRef<number | null>(null)
  const offYaw = useRef<number | null>(null)
  const lastK = useRef(0)
  /** (item 1859) the chair's back's rail, where their hand takes hold of it (guestbar/register's till-chair-grip), and whether it's in their hand */
  const chairGrip = useRef<THREE.Object3D | null>(null)
  const chairHeld = useRef(false)
  /** how long getting onto their seat takes (the game's seconds): the chair, pulled out first and drawn in after, longer than the stool */
  const sitS = () => (here.current.seat === 'cashier-seat' ? CHAIR_ON.s : SIT_S)
  /** where they are `k` of the way from their place (stood, facing their work) onto their seat (sat, facing as it does): eased, a little up
   * over the step onto it */
  const sitBetween = (o: THREE.Group, k: number) => {
    const s = seatAt.current
    if (!s) return
    const e = k * k * (3 - 2 * k), p = placeOf(), chair = here.current.seat === 'cashier-seat', side = here.current.seat === 'helper-seat'
    // (item 1546: a squash and stretch as they spring up off the floor and come down on the seat, and as they push off it and land on their feet: StaffFigure's
    // hopAt)
    if (chairHop(lastK.current, k)) o.userData.hopAt = performance.now()
    // (item 1546: down off the chair and it pushed in, turned toward the way out (counterCrew's chairOffYaw); asked down before they'd turned to it, back round
    // to how they came)
    if (chair && k < lastK.current && offYaw.current === null) offYaw.current = lastK.current >= CHAIR_ON.turn[1] ? chairOffYaw(s.yaw) : mountYaw.current
    lastK.current = k
    if (chair) {
      // (item 1859, the owner's 「我希望他能夠拉開椅子然後在坐上椅子」: beside it on its left, a hand to its back, it pulled out and round, up by its rail onto its
      // seat, and drawn in to the counter with them on it (counterCrew's chairBody); the other way round getting off, it pushed back in)
      const c = chairBody(k, p, s.p, s.yaw, offYaw.current ?? mountYaw.current ?? here.current.yaw, CHAIR_NOW)
      o.position.set(c.x, c.y, c.z)
      o.rotation.y = c.yaw
      o.userData.sat = c.sat
      holdChair(c.chair)
      // (their right hand on its back's rail while it's moved)
      if (c.hold > 0.5) {
        if (!chairGrip.current?.parent) chairGrip.current = scene.getObjectByName('till-chair-grip') ?? null
        if (chairGrip.current) { chairGrip.current.updateWorldMatrix(true, false); o.userData.reachR = chairGrip.current.getWorldPosition(gripAt); chairHeld.current = true }
      } else if (chairHeld.current) { chairHeld.current = false; o.userData.reachR = undefined }
      return
    } else {
      o.position.lerpVectors(p, s.p, side ? sideOver(k) : e)
      // (item 1409: the stool got onto from beside it: in a line, they went through its edge)
      if (side) o.position.y = p.y + (s.p.y - p.y) * sideUp(k)
      o.position.y += Math.sin(e * Math.PI) * SIT_HOP
    }
    // (item 1546: turned from how they stood as they started onto it, not from how their place faces: walked in along the counter to it, they were put round a
    // quarter in a frame)
    const from = mountYaw.current ?? here.current.yaw, d = Math.atan2(Math.sin(s.yaw - from), Math.cos(s.yaw - from))
    o.rotation.y = from + d * e
  }
  /** (item 1546; item 1413) their hand at the low stool (till/paying's TILL_STOOL_OUT), pulling it out to sit on it (`out`) or pushing it back in under the
   * counter's top once they're down off it (counterCrew's stoolPullK, over STOOL_PULL_S): stood at their place by it, turned to their work, their right hand
   * out to its seat's edge (guestbar/register's till-stool-grip) and with it as it goes; whether they're at it this frame (done with it, or it's where it's
   * wanted: not) */
  const pull = useRef({ on: false, out: true, t: 0, from: 0 })
  // (gone from the room while on it or at it (taken off the list there and then): it in under the counter's top with them, not left out in the chair's way)
  useEffect(() => () => {
    if (here.current.seat === 'helper-seat' && (sat.current > 0 || pull.current.on)) { TILL_STOOL_OUT.k = 0; TILL_STOOL_OUT.at = -1e9 }
  }, [])
  const grip = useRef<THREE.Object3D | null>(null)
  const gripAt = useMemo(() => new THREE.Vector3(), [])
  const stoolHand = (o: THREE.Group, dt: number, out: boolean) => {
    const S = TILL_STOOL_OUT, p = pull.current
    // (where it's wanted already, or they're not by it (stood aside, on their way): nothing to do)
    if ((out ? S.k >= 1 : S.k <= 0) || (!p.on && o.position.distanceToSquared(placeOf()) > 0.0025)) {
      if (p.on) { p.on = false; o.userData.reachR = undefined }
      return false
    }
    if (!p.on || p.out !== out) { p.on = true; p.out = out; p.t = 0; p.from = S.k }
    p.t += tick(dt)
    const k = stoolPullK(p.t)
    S.k = p.t >= STOOL_PULL_S ? (out ? 1 : 0) : out ? p.from + (1 - p.from) * k : p.from * (1 - k)
    S.at = performance.now()
    o.position.copy(placeOf())
    o.rotation.y = turnToward(o.rotation.y, here.current.yaw, tick(dt))
    if (p.t >= STOOL_PULL_S) { p.on = false; o.userData.reachR = undefined; return false }
    if (!grip.current?.parent) grip.current = scene.getObjectByName('till-stool-grip') ?? null
    if (grip.current) { grip.current.updateWorldMatrix(true, false); o.userData.reachR = grip.current.getWorldPosition(gripAt) }
    return true
  }
  /** (item 1409) the counter's second, asked by the one in the chair to let them by (till/paying's COUNTER_BY): done with what they're at, down off the stool
   * and aside; once they're by, on to the chair if it's theirs now (goOver), or back to the stool; whether they're at it. `aside`: how far from its
   * side they are; `asking`: the chair's, off and asking */
  const aside = useRef(0)
  const asideAt = useRef<THREE.Vector3 | null>(null)
  const asking = useRef(false)
  const letBy = (o: THREE.Group, dt: number) => {
    if (here.current.seat !== 'helper-seat') return false
    const asked = askedBy()
    if (!asked && (aside.current <= 0 || seat !== 'helper-seat')) { aside.current = 0; return false }
    if (sat.current > 0) {
      if (sat.current >= 1 && ((TILL_STATE.k >= 0 && PAYING.seat === 'stool') || bagOf('stool') || onPhone('stool'))) return false
      atStool(o, false)
      sat.current = Math.max(0, sat.current - tick(dt) / SIT_S)
      sitBetween(o, sat.current)
      return true
    }
    // (item 1546: the stool pushed back in before they step aside: the chair's way down is beside it, its way out behind it)
    if (asked && aside.current <= 0 && stoolHand(o, dt, false)) return true
    const from = placeOf(), to = (asideAt.current ??= counterStand('aside')), len = from.distanceTo(to)
    aside.current = Math.min(len, Math.max(0, aside.current + (asked ? 1 : -1) * tick(dt) * OVER_PACE))
    o.position.lerpVectors(from, to, aside.current / len)
    const there = asked ? aside.current >= len : aside.current <= 0.2
    o.rotation.y = turnToward(o.rotation.y, there ? here.current.yaw : Math.atan2(to.x - from.x, to.z - from.z) + (asked ? 0 : Math.PI), tick(dt))
    return true
  }
  /** up off their seat and down onto the floor by it, their hands their own; whether they're still at it */
  const getDown = (o: THREE.Group, dt: number) => {
    const h = here.current
    if (h.seat === 'helper-seat') atStool(o, false); else if (h.seat === 'cashier-seat') atTill(o, false)
    if (sat.current > 0 && seatAt.current) {
      sat.current = Math.max(0, sat.current - tick(dt) / sitS())
      sitBetween(o, sat.current)
      return true
    }
    // (item 1546: off the stool for the chair, the stool pushed back in first: the chair's got onto from beside it)
    return h.seat === 'helper-seat' && stoolHand(o, dt, false)
  }
  /** (item 1409) moved up to the other seat at the counter: up off theirs, over behind the two of them, to be sat on the other; whether they're at it */
  const goOver = (o: THREE.Group, dt: number) => {
    const h = here.current
    if (h.seat === seat) { h.at = at; h.yaw = yaw; return false }
    if (seat === 'cashier-seat') overNow()
    if (getDown(o, dt)) return true
    // (back from the stool's side to the line behind the two seats first, then along it)
    const way = (over.current ??= (() => {
      const from = o.position.clone(), back = LAY.dot(at.clone().sub(from)) / LAY.lengthSq()
      return { pts: [from, from.clone().addScaledVector(LAY, back).setY(from.y), at.clone()], d: 0 }
    })())
    way.d += tick(dt) * OVER_PACE
    const left = pathLength(way.pts) - way.d
    if (left > 0) {
      const { p, dir } = alongPath(way.pts, way.d)
      o.position.copy(p)
      o.rotation.y = turnToward(o.rotation.y, left > 0.3 ? Math.atan2(dir.x, dir.z) : yaw, tick(dt))
      return true
    }
    over.current = null
    here.current = { at, yaw, seat }
    mark.current = null
    seatAt.current = null
    sat.current = 0
    return false
  }
  /**
   * (item 1562) the cassette torch his (kitchen/torch: the shop busy, the fire slow to catch, the owner away from it): over from his board to
   * the owner's place at the fire, round what's on the kitchen's floor as he goes for an order; there, stood on its step turned to what he's at
   * (the torch where it lies, the coals), his hands on it as kitchen/torch has them; done, back to his board. Whether he's at it
   */
  const torchWay = useRef<{ way: THREE.Vector3[]; len: number; gone: number } | null>(null)
  const torchTrip = (o: THREE.Group, dt: number) => {
    const P = TORCH
    if (P.leg === 'go' || P.leg === 'back') {
      if (!torchWay.current) {
        // (over to where he's to take it up; back to his board from where he's put it back)
        const to = P.leg === 'go' && o.parent ? o.parent.worldToLocal(TORCH_TO.copy(P.stand)).setY(TORCH_STAND.y) : o.position.clone()
        const w = P.leg === 'go' ? chefWay(at, to) : chefWay(at, to).reverse()
        w[0] = o.position.clone()
        torchWay.current = { way: w, len: pathLength(w), gone: 0 }
      }
      const w = torchWay.current
      w.gone = Math.min(w.len, w.gone + dt * CHEF_PACE * paceOfStaff(id))
      const { p, dir } = alongPath(w.way, w.gone)
      o.position.copy(p)
      // (the last of the way turned already to what's next: the fire going, his board coming back)
      const fire = Math.atan2(-TORCH_STAND.x, -TORCH_STAND.z)
      const want = w.len - w.gone < ARRIVE_TURN ? (P.leg === 'go' ? fire : yaw) : dir.x || dir.z ? Math.atan2(dir.x, dir.z) : o.rotation.y
      o.rotation.y = turnToward(o.rotation.y, want, dt)
      if (w.gone >= w.len) {
        torchWay.current = null
        if (P.leg === 'go') { P.leg = 'use'; P.t = 0; P.body = o }
        else { P.who = null; P.leg = 'use'; P.body = null; o.position.copy(at); return false }
      }
      return true
    }
    P.body = o
    if (o.parent) {
      // (stepped over to where he's to stand, at a step's pace at most (as Boss is), turned to what he's at)
      const to = o.parent.worldToLocal(TORCH_TO.copy(P.stand))
      const dx = to.x - o.position.x, dz = to.z - o.position.z, d = Math.hypot(dx, dz)
      if (d > 1e-4) { const go = Math.min(d, d * Math.min(1, dt * 8), dt * 1.4); o.position.x += (dx / d) * go; o.position.z += (dz / d) * go }
      o.position.y = TORCH_STAND.y
      const f = o.parent.worldToLocal(TORCH_FACE.copy(P.face))
      o.rotation.y = turnToward(o.rotation.y, Math.atan2(f.x - o.position.x, f.z - o.position.z), dt)
    }
    o.userData.handsAt = P.hands
    o.userData.lean = P.lean
    return true
  }
  /**
   * (item 1975) the kitchen's other place his now (game/staff/handover's crewChange: the second cook gone home at the end of his shift or out on his break, the third's at the board; and back
   * to his own bay as the second's in again): over from the one to the other, round what's on the kitchen's floor, as he goes for an order, the orders waiting in their stores for him
   * meanwhile. Whether he's on his way
   */
  const changing = useRef<Over | null>(null)
  const changeOver = (o: THREE.Group, dt: number) => {
    const h = here.current
    if (seat || h.seat) return false
    const w = changing.current = overFrom(changing.current, h.at, at, o.position)
    if (!w) { h.yaw = yaw; return false }
    w.gone = Math.min(w.len, w.gone + dt * CHEF_PACE * paceOfStaff(id))
    const { p, dir } = alongPath(w.way, w.gone)
    o.position.copy(p)
    o.rotation.y = turnToward(o.rotation.y, w.len - w.gone < ARRIVE_TURN ? yaw : dir.x || dir.z ? Math.atan2(dir.x, dir.z) : o.rotation.y, dt)
    // (let into his bay by the hearth's guard till he's out of it, and on his way back in)
    FIGURES.set(o, 'sous')
    if (fetcher) { CHEF_TRIP.seenAt = SEEN.ms; FETCHER.id = id; FETCHER.busy = true }
    // (nothing of the other place's work in his hands)
    o.userData.carry = o.userData.prep = o.userData.fetcher = false
    o.userData.lean = 0
    o.userData.handsAt = o.userData.handsKeep = o.userData.act = o.userData.look = o.userData.turnTo = o.userData.knife = undefined
    if (w.gone < w.len) return true
    changing.current = null
    here.current = { at, yaw, seat }
    return false
  }
  /** the second cook's round (fetcher): walking to a store or back, taking it out there, preparing and skewering it at the board, his
   * place; whether he's away (what's on the fire, and off it, is the owner's: Boss.tsx) */
  const walkTrip = (o: THREE.Group, dt: number) => {
    const T = CHEF_TRIP
    T.seenAt = SEEN.ms
    FETCHER.id = id
    FETCHER.busy = T.phase !== 'idle'
    // (at the board with nothing to fetch or prepare, and not out plating either: for how he tires (data/staff's activityOf))
    idleTick(id, T.phase === 'idle' && PLATER_OUT.id !== id && HELPER_OUT.id !== id && TORCH.who !== 'second' && !SHOP.leaving, dt)
    o.userData.fetcher = true
    // (item 1829: bent to where on the board he's at (roasting/boardHands), eased there and up again; what he acts there and looks at said afresh
    // each frame; how many seconds of his own go by in one, as last seen going)
    T.bend += ((T.phase === 'prepping' ? T.bendTo : 0) - T.bend) * Math.min(1, dt * 8)
    if (GAME_SPEED.value > 0) T.rate = GAME_SPEED.value * paceOfStaff(id)
    o.userData.lean = T.bend > 0.002 ? T.bend : 0
    o.userData.handsAt = undefined
    o.userData.handsKeep = undefined
    o.userData.act = undefined
    o.userData.look = undefined
    o.userData.turnTo = undefined
    o.userData.knife = undefined
    o.userData.carry = T.phase === 'toBoard' || (T.phase === 'taking' && T.t > inHandFrom(T.store, T.lidUp))
    // (and shaping the rice balls at the counter as he takes the rice)
    // (at the board only once he's turned round to it (item 516): home from a store he turned on the spot with his hands out over the board,
    // and they swept through the onions' sack and the vegetables' basket behind him; turning, they're at his sides)
    const toWork = Math.abs(Math.atan2(Math.sin(yaw - o.rotation.y), Math.cos(yaw - o.rotation.y))) < 0.35
    // (item 1117: in before the shop opens, at the board getting ready, a pause now and then)
    o.userData.prep = toWork && (T.phase === 'prepping' || (!SHOP.open && T.phase === 'idle' && readying(id)))
    o.userData.prepTop = (BOARD_TOP - at.y) / CHEF_SCALE
    o.userData.shape = T.phase === 'taking' && T.store === 'ricetub' && T.shape > 0 && T.t > TAKE_S ? (T.t - TAKE_S) / SHAPE_S : undefined
    o.userData.shapeAt = TRAY_AT[1] + 0.02
    o.userData.fanNow = false
    // (item 1562: at the torch, or on his way to it or back; let into the owner's notch by the hearth's guard meanwhile, as the owner is (as
    // one of the rest he was put back out of it, past the table's end))
    FIGURES.set(o, TORCH.who === 'second' ? 'owner' : role === 'sous' ? 'sous' : 'other')
    if (TORCH.who === 'second') { FETCHER.busy = true; if (torchTrip(o, dt)) return true }
    else torchWay.current = null
    // (what he carries where his hands hold it: before him as carried, or, lifting it out of a sack, between his hands (sackLift))
    const hand = () => {
      o.updateMatrixWorld()
      if (o.userData.handsAt === SACK_HANDS) T.hand.copy(SACK_HANDS.left).add(SACK_HANDS.right).multiplyScalar(0.5)
      // (item 1212: out of the freezer, in the hand that took it, then between the two as the other comes in beside it)
      else if (o.userData.handsAt === FZ_HANDS) T.hand.copy(FZ_LID_HAND).sub(FZ_REACH_HAND).multiplyScalar(0.5 * FZ_IN.v).add(FZ_REACH_HAND)
      // (item 1379: out of the fridge under the cook table, in the hand that took it)
      else if (o.userData.handsAt === CB_HANDS) T.hand.copy(CB_REACH_HAND)
      else if (o.userData.handsAt === CASE_HANDS) T.hand.copy(CASE_MID)
      else T.hand.set(...TRAY_AT).applyMatrix4(o.matrixWorld)
    }
    if (T.phase === 'toStore' || T.phase === 'toBoard') {
      const back = T.phase === 'toBoard'
      if (!trip.current) {
        let w: THREE.Vector3[]
        if (T.phase === 'toStore') {
          // (item 1972: rice balls made already, out of their case (caseTake))
          const s = o.parent ? caseSpot(id, T.store, T.keys.length, o.parent) ?? storeSpot(T.store, scene, o.parent, at) : null
          // (nowhere to be found: he brings it from where it was, at once)
          if (!s) { T.phase = 'prepping'; T.t = 0; return false }
          T.spot.copy(s.spot); T.face.copy(s.face)
          w = chefWay(at, T.spot)
        } else { w = chefWay(at, T.spot).reverse(); T.up = 0; T.lead = 0; T.began = -1 }
        trip.current = { way: w, len: pathLength(w), gone: 0 }
      }
      const w = trip.current
      // (worn out, at half pace (the owner's): walking, reaching in, preparing)
      w.gone = Math.min(w.len, w.gone + dt * CHEF_PACE * paceOfStaff(id))
      const { p, dir } = alongPath(w.way, w.gone)
      o.position.copy(p)
      // (the last of the way turned already to what's next (item 516): to the board coming home, to the store going out to it; walking
      // straight in, he came home from the freezer headed at the sacks beside his place, what he carried out before him in the onions' sack,
      // and turned round on the spot)
      const want = w.len - w.gone < ARRIVE_TURN ? (T.phase === 'toBoard' ? yaw : Math.atan2(T.face.x - T.spot.x, T.face.z - T.spot.z))
        : dir.x || dir.z ? Math.atan2(dir.x, dir.z) : o.rotation.y
      o.rotation.y = turnToward(o.rotation.y, want, dt)
      if (back) caseHeld(o, id, w.gone); else caseIsHis(id)
      // (back from the sacks with it lifted out before him till he's turned away and a step off them)
      if (T.phase === 'toBoard' && T.store === 'sacks' && w.gone < SACK_CLEAR_WALK) sackLift(o)
      // (item 1212: and from the freezer with it held in before him, turned with him, till he's a step off it)
      if (T.phase === 'toBoard' && T.store === 'freezer' && w.gone < FZ_CLEAR_WALK && o.parent) {
        freezerHold(o, T.lidOnRight ? -1 : 1, FZ_REACH_HAND)
        freezerHold(o, T.lidOnRight ? 1 : -1, FZ_LID_HAND)
        FZ_IN.v = 1
        fzHands(o, T.lidOnRight)
      }
      if (w.gone >= w.len) {
        trip.current = null
        T.t = 0
        if (T.phase === 'toStore') {
          // (the doors opened part way, as he reaches in; the freezer's lid his own hand lifts and lets down (item 1212): whether it's up already
          // (clicked open, or not yet down), and which of his hands is on its side of the way in, to hold it)
          if (T.store === 'freezer') {
            const lid = freezerLid(scene)
            T.lidUp = FREEZER.open || !lid || lid.rotation.x < -0.05
            if (lid && o.parent) {
              const yawF = Math.atan2(T.face.x - T.spot.x, T.face.z - T.spot.z), ax = Math.cos(yawF), az = -Math.sin(yawF)
              const g = o.parent.worldToLocal(freezerGrip(lid, 0, FZ_A)), r = o.parent.worldToLocal(freezerWay(lid, 2, false, FZ_B))
              T.lidOnRight = (g.x - T.spot.x) * ax + (g.z - T.spot.z) * az > (r.x - T.spot.x) * ax + (r.z - T.spot.z) * az
            }
          }
          // (item 1379: the fridge under the cook table's door his own hand pulls open and swings shut: whether it's open already (clicked
          // open: his hand only into it), and which of his hands is on the side its pull's on (crew's cubbySpot))
          else if (T.store === 'cubby') { T.lidUp = CUBBY_OPEN.left; T.lidOnRight = CUBBY_REACH.onRight }
        } else o.position.copy(at)
        T.phase = afterPhase(T.phase)
      }
      hand()
      // (item 1829: up over the table's edge with it, before his hands come to that)
      if (back) { o.worldToLocal(T.held.copy(T.hand)); comeOver(o, (COME_UP - (w.len - w.gone)) / (COME_UP - UP_BY), dt) }
      return T.phase !== 'prepping'
    }
    if (T.phase === 'taking') {
      o.position.copy(T.spot)
      o.rotation.y = turnToward(o.rotation.y, Math.atan2(T.face.x - T.spot.x, T.face.z - T.spot.z), dt)
      if (CASE_TRIP.on) { if (!caseTakes(o, id, T, dt * paceOfStaff(id))) { T.shape = -1; T.phase = afterPhase(T.phase); T.t = 0 } return true }
      // (bent over a sack's mouth (item 516): down into it as he takes hold, his hands in among the potatoes a moment, and up out of it with
      // them, his hands coming up together to carry them (from half way: carry); he stood upright a metre off and took them from the air)
      if (T.store === 'sacks' && o.parent) {
        const k = Math.min(1, T.t / TAKE_S)
        o.userData.lean = SACK_BEND.v * Math.sin(k * Math.PI)
        if (k < SACK_LIFT_AT) {
          SACK_HANDS.left.copy(SACK_MOUTH).addScaledVector(SACK_ACROSS, SACK_HAND_GAP)
          SACK_HANDS.right.copy(SACK_MOUTH).addScaledVector(SACK_ACROSS, -SACK_HAND_GAP)
          o.parent.localToWorld(SACK_HANDS.left)
          o.parent.localToWorld(SACK_HANDS.right)
          o.userData.handsAt = SACK_HANDS
        } else sackLift(o)
      }
      // (item 1212, the owner's 「二廚開完冰箱後，冰箱沒能馬上關」「就是要順的意思」: out of the freezer in one go, game/freezerTake: one hand
      // lifts the lid by its front edge and holds it part way up, the other goes in under it over the rim and out with what's wanted, the lid
      // let down shut by the hand that held it, and only then off back to the board; with it up already, both hands in and out, the lid left
      // as it was)
      if (T.store === 'freezer' && o.parent) {
        const lid = freezerLid(scene)
        if (lid) {
          const k = T.t, up = freezerLidAt(k, T.lidUp)
          // (his, from his hand's on its edge: the lid where his hand has it)
          if (up !== null && k >= FZ_TAKE.grip) { FREEZER_HELD.up = up; FREEZER_HELD.at = performance.now() }
          if (up !== null) freezerGrip(lid, freezerGripUp(up), FZ_LID_HAND)
          else freezerWay(lid, freezerReachAt(k, true), true, FZ_LID_HAND)
          freezerWay(lid, freezerReachAt(k, T.lidUp), false, FZ_REACH_HAND)
          // (out over the rim with it, in before him to carry it; the lid hand off the lid once it's down, in beside it: so he turns from it
          // with them before him)
          const inR = freezerHoldAt(k, T.lidUp), inL = freezerLidHandAt(k, T.lidUp)
          if (inR > 0) FZ_REACH_HAND.lerp(freezerHold(o, T.lidOnRight ? -1 : 1, FZ_A), inR)
          if (inL > 0) FZ_LID_HAND.lerp(freezerHold(o, T.lidOnRight ? 1 : -1, FZ_B), inL)
          FZ_IN.v = inL
          fzHands(o, T.lidOnRight)
          o.userData.lean = freezerLeanAt(k, T.lidUp)
        }
      }
      // (item 1379, the owner's 「檢查一下實際營業時，會不會翻冰箱、根莖蔬菜區拿食材，這點很重要，要有實際感。」: out of the fridge under the
      // cook table in one go, game/kitchen/cubbyTake: one hand pulls the door on what's wanted's side by its pull and lets go of it, the door
      // swinging on to stand open, the other goes in under the table's top to it and out with it, the first pushes the door back and lets it
      // swing itself shut, and only then off to the board. Before, its doors swung part way open by themselves for a second and a half of the wall's clock as he got there, and he stood
      // upright before them 0.7 s with his hands at his sides)
      if (T.store === 'cubby' && o.parent && CUBBY_REACH.leaf >= 0) {
        // (as far as the door may open, clear of what stands on the floor before it: crew's CUBBY_ROOM)
        const k = T.t, open = T.lidUp ? -1 : cubbyDoorAt(k) * CUBBY_REACH.openK
        // (the door where his hand has it, said every frame he has it: the cook table swings it so)
        if (open >= 0) { const h = CUBBY_HELD.left; h.leaf = CUBBY_REACH.leaf; h.k = open; h.at = performance.now() }
        o.updateMatrixWorld()
        freezerHold(o, T.lidOnRight ? 1 : -1, CB_A)
        if (open >= 0 && cubbyPull(scene, CUBBY_REACH.leaf, open, CB_B)) CB_DOOR_HAND.lerpVectors(CB_A, CB_B, cubbyDoorHandAt(k))
        else CB_DOOR_HAND.copy(CB_A)
        // (the other from where he carries it to the cupboard's mouth before it, in to it, and back out the same way with it)
        CB_A.set(...TRAY_AT).applyMatrix4(o.matrixWorld)
        const r = cubbyReachAt(k)
        if (r <= 1) CB_REACH_HAND.lerpVectors(CB_A, CUBBY_REACH.mouth, r)
        else CB_REACH_HAND.lerpVectors(CUBBY_REACH.mouth, CUBBY_REACH.item, r - 1)
        CB_HANDS.left = T.lidOnRight ? CB_REACH_HAND : CB_DOOR_HAND
        CB_HANDS.right = T.lidOnRight ? CB_DOOR_HAND : CB_REACH_HAND
        o.userData.handsAt = CB_HANDS
        o.userData.handsKeep = true
        o.userData.lean = cubbyLeanAt(k, CUBBY_REACH.bend)
      }
      // (no stand clear before it (what's on the floor moved into the way) or its doors not to be found: standing back from it, its door still
      // swung open and shut as he takes it out, as before, not left shut)
      else if (T.store === 'cubby' && !T.lidUp) {
        const open = cubbyDoorAt(T.t) * CUBBY_REACH.openK
        if (open >= 0) { const h = CUBBY_HELD.left; h.leaf = 0; h.k = open; h.at = performance.now() }
      }
      // (item 1829: his body in it: back with the lid or the door as he pulls it, down to what he's come for with his hand and up with it. He stood upright
      // at the freezer for a second and a half, only his hands going)
      const rice = T.store === 'ricetub', all = rice ? TAKE_S : takeOf(T.store, T.shape, T.lidUp)
      // (item 2026: the lid, or the glass door, with a motion of its own first (crewMotions' `openLid`), and then down to what's in there: the one motion went over both)
      const lid = T.lidUp || rice ? 0 : T.store === 'freezer' ? FZ_TAKE.lifted : T.store === 'cubby' ? CUBBY_TAKE.opened : 0
      if (T.t < lid) { LIDS.t = T.t / lid; o.userData.act = LIDS }
      else if (T.t < all) {
        TAKING.t = timedTo(TAKEN, T.t - lid, (T.store === 'freezer' ? (T.lidUp ? FZ_TAKE_UP : FZ_TAKE).inside : T.store === 'cubby' ? CUBBY_TAKE.inside : TAKE_S / 2) - lid, all - lid)
        TAKING.amp = T.store === 'cubby' ? 0.5 : 0.85
        TAKING.free = rice ? 1 : 0
        o.userData.act = TAKING
      }
      // (rice balls not to be had out of the case: all of them shaped there (items 129 and 1972))
      if (T.store === 'ricetub' && T.shape < 0) T.shape = T.keys.length
      T.t += dt * paceOfStaff(id)
      if (T.t >= takeOf(T.store, T.shape, T.lidUp)) {
        // (a rice ball's rice out of the cooker, for each one he's making (game/rice))
        if (T.store === 'ricetub') dishUp('Onigiri', T.keys.slice(0, Math.max(0, T.shape)))
        T.shape = -1
        T.phase = afterPhase(T.phase); T.t = 0
      }
      hand()
      return true
    }
    if (T.phase === 'prepping') {
      T.t += dt * paceOfStaff(id)
      // (item 1829: his hands at it, on the board; not turned round to it yet (home from the fridge under the table and the sacks he's there before he
      // is), or not said what it is: held over it as he brought it)
      const now = performance.now()
      if (T.began < 0 && ((toWork && heldUp()) || T.t > Math.min(TURN_MOST, prepOf(T.store) / 2))) T.began = T.t
      if (T.began < 0 || T.keys.length) comeOver(o, 1, dt)
      else boardHands(o, now)
      // (item 1825: nor before the rods he's pushing through it are in; nor with it still in his hands)
      if (!T.keys.length && prepDone(T.t, prepOf(T.store), T.rods && (!T.inBy || now < T.inBy) ? 0 : PUSH_S)) { T.phase = afterPhase(T.phase); T.t = 0; T.work.length = 0; T.rods = 0; T.rod = null }
    }
    return false
  }
  const gone = useRef(0)
  /** (item 1024) when the others set off home (the game's minutes), the cashier staying on at the till for those still to pay */
  const path = useRef<{ way: THREE.Vector3[]; len: number } | null>(null)
  const scene = useThree((s) => s.scene)
  const mark = useRef<THREE.Object3D | null>(null)
  // (their walk home as the shop shuts, or in as it opens (game/commute, commuteWalk); whether they've come in yet today)
  const commute = useRef<Trip | null>(null)
  const arrived = useRef(false)
  /** (item 1391) the way's point a step before the staff door where they nod to the room going out, on the way wayOf gave last (none, not
   * by the stair) */
  const wayStair = useRef<number | undefined>(undefined)
  /** (item 1977) the manager's round before the doors open, handed an order (./stockRound), and what it has of him */
  const take = useRef(newStockRound()), roundHas = useRef<RoundOf | null>(null)
  /** (item 1391) how far behind the staff door's pane they are this frame, on their way up the stair behind it or down it (the door's units);
   * not on it: none */
  const stairBack = useRef(-Infinity)
  /** (item 2026) and what they do with the whole of them on it */
  const treads = useRef(newStairActs())
  useEffect(() => {
    const o = g.current
    if (!o) return
    KITCHEN_FOLK.add(o)
    FIGURES.set(o, role === 'sous' ? 'sous' : 'other')
    CREW_OWN.set(id, o)
    // (item 1977: his round of the stock given up with him)
    const round = take.current
    return () => { KITCHEN_FOLK.delete(o); FIGURES.delete(o); SHOP.walking.delete(id); COMMUTERS.delete(id); if (CREW_OWN.get(id) === o) CREW_OWN.delete(id); dropRound(round, o, id) }
  }, [id, role])
  // (item 1409: one of tonight's at the counter, whose seat's whose (till/paying), till they're off the list)
  useEffect(() => {
    if (!seat) return
    COUNTER_CREW.set(id, seat === 'helper-seat' ? 'stool' : 'chair')
    return () => { COUNTER_CREW.delete(id) }
  }, [id, seat])
  /**
   * Their way out from a place (this frame, on the floor), through the door and a step past it: a cook across the kitchen round all that
   * stands on its floor (GuestBar3D's route) to the gate, the cashier along behind the till; home through the front door; a cook who lives
   * upstairs (game/commute) from the gate across the aisle to the staff door and up the stair behind it (item 1391: on up it, through the
   * opening at its top and past its wall, its point a step before the door kept, wayStair; it ended a step behind the door).
   */
  const wayOf = (from: THREE.Vector3, o: THREE.Group) => {
    wayStair.current = undefined
    const out = staffWayOut(GRILL_COUNTERS)
    const across = round && KITCHEN_ROUTE.route ? KITCHEN_ROUTE.route(toBar(from), out[0]) : null
    const toGate = across ? [from, ...across.slice(1).map(fromBar)] : null
    const floor = (v: THREE.Vector3) => v.setY(floorAt(v))
    const sd = commuteOf(role, id) === 'dorm' && o.parent ? scene.getObjectByName('staff-door') : undefined
    if (sd && o.parent) {
      sd.updateWorldMatrix(true, false)
      const dW = sd.getWorldPosition(new THREE.Vector3()), room = sd.localToWorld(new THREE.Vector3(-1, 0, 0)).sub(dW).setY(0).normalize()
      const here = (v: THREE.Vector3) => floor(o.parent!.worldToLocal(v))
      const head = toGate ?? [from, ...way.slice(1, -2)]
      // (out in front of the door first, then straight in: coming along the wall from the bar they'd have cut the corner through the helmet's
      // stand beside the door (the owner's, 2026-11-12))
      // (and from the gate out to the aisle behind the stools, along it to its corner, then to the door: from the gate straight across to the
      // door they walked through the first counter's stools, a hair off the second one's middle (item 49, tests/e2e/_chefway.mjs))
      const c0 = GRILL_COUNTERS[0], gate = gateOf(c0, BAR_GATES[0]).mid
      const aisle = [gate.clone().addScaledVector(c0.lay, -aisleOf(c0)), aisleCornerOf(GRILL_COUNTERS, GRILL_COUNTERS[1])].map((v) => floor(fromBar(v)))
      const toDoor = [...head.map((v, i) => (i ? floor(v) : v)), floor(fromBar(out[1])), ...aisle, here(dW.clone().addScaledVector(room, 1.6)), here(dW.clone().addScaledVector(room, NOD_OUT)),
        here(dW.clone()), here(dW.clone().addScaledVector(room, -0.6))]
      // (item 1391: their nod to the room a step before the door, out in the room: turned there from the room to the door and on through it
      // straight; nodded in the doorway, they turned there, and their sides swung into its jambs, 0.07 (tests/e2e/_stairs1391.mjs outside git))
      wayStair.current = toDoor.length - 3
      return [...toDoor, ...stairWayUp(sd, o.parent, toDoor[toDoor.length - 1], STAFF_W / 2)]
    }
    const w = (toGate ? [...toGate, ...out.slice(1).map(fromBar)] : [from, ...way.slice(1)]).map((v, i) => (i ? floor(v) : v))
    // (on out through the sliding door's open way and down its steps (item 410: a step past the door, through its shut middle))
    return [...w, ...crewOutOf(GRILL_COUNTERS).map((v) => floor(fromBar(v)))]
  }
  /** stood on the floor `d` along a way of theirs, as high as it is there, their shadow under them */
  const standOn = (o: THREE.Object3D, w: readonly THREE.Vector3[], d: number, s: number) => {
    // (down on the genkan's stone as they cross it, in or out by the front door (item 203: a step's height over it, in their shoes), and over the door's
    // steps, clear of them (item 1431: guestbar/doorStand, in the bar's frame))
    // (item 1457: on the floor's level, the customers' or the kitchen's dais's, up onto the dais and down off it as their round bottom has them, none of it
    // in its edge (guestbar/doorStand's), its top as much higher as they're still on its boards at their place: their way's height it was, straight from a
    // point on the one to the next on the other, their front into its edge)
    const st = staffStand(o), at = toBar(o.position), atX = at.x, atZ = at.z
    const lv = wayLevel(w, d, DAIS_LEVELS.floor, DAIS_LEVELS.top, DAIS_LEVELS.boards)
    const up = standAt(GRILL_COUNTERS, at, o.rotation.y, st, s, o.userData.tilt, 0, undefined, lv >= 0 ? lv / GRILL_SCALE : false) * GRILL_SCALE
    o.position.y = (lv >= 0 ? DAIS_LEVELS.floor : o.position.y) + up
    o.position.x += (at.x - atX) * GRILL_SCALE; o.position.z += (at.z - atZ) * GRILL_SCALE
    shadeUnder(o, st, o.scale.x / GRILL_SCALE)
  }
  /** (item 1977) a frame of the manager's round with the stock's list, off his seat and back up on it */
  const rounds = (o: THREE.Group, dt: number) => {
    if (take.current.leg === 'none' && !beforeHours()) return false
    let w = roundHas.current
    if (!w?.bar.parent) {
      const bar = scene.getObjectByName('bar-frame')
      if (!bar) return false
      w = roundHas.current = { id, scene, bar, free: false, down: () => false, home: placeOf(), yaw: 0, stand: standOn }
    }
    const at = here.current.seat === 'helper-seat' ? 'stool' : 'chair'
    // (nor with a driver's board held out to him there: item 1999)
    w.free = sat.current >= 1 && beforeHours() && !onPhone(at) && !bagOf(at) && !tillAsked() && !STAFF_DOZE.has(id)
    w.down = (quick) => getDown(o, dt * quick); w.home = placeOf(); w.yaw = here.current.yaw; w.stand = standOn
    return stockRound(take.current, o, tick(dt), w)
  }
  /** a step along their walk: where they stand and face, how much of them shows, their stretch and nod; whether it's done */
  const stepCommute = (o: THREE.Group, dt: number) => {
    const tr = commute.current!
    // (item 2026, the owner's 「老闆下來前門就開了，很不合邏輯，請製作開門的動作」: the door to the stair, or the front door, opened and shut by their own hand as they go through it: staff/tripDoor.
    // It slid open for anyone on their way to it, or on the stair behind it, before they were there)
    tripDoor(o, tr, tick(dt))
    const pose = tripStep(tr, tick(dt), stayed.current && tr.dir === 'out' ? OFF_STEP : 1.6, (v) => (o.parent ? o.parent.localToWorld(v.clone()) : v.clone()))
    if (pose.door) DOOR_BOUND.add(o); else DOOR_BOUND.delete(o)
    o.position.copy(pose.p)
    o.rotation.y = tripFaces(o, tr, pose, o.position, o.rotation.y, tick(dt))
    standOn(o, tr.way, tr.d, tick(dt))
    // (item 1391: up the stair behind the staff's door or down it: as high as they stand there, a hop a tread (as the owner, with their own
    // bottom's gait), and how far behind its pane they are)
    const stairDoor = tr.stair !== undefined && o.parent ? staffDoorOf(o) : null
    if (stairDoor && o.parent) {
      onStair(stairDoor, o.parent, o.position, ON_STAIR, STAIR_GAIT.crew)
      stairBack.current = ON_STAIR.back
      if (ON_STAIR.back > 0) o.position.y = ON_STAIR.y
    }
    // (item 2026: up it or down it with all of them, a tread at a time: they went up it as if it were the floor, only higher; at its door, their hand on that)
    o.userData.act = stairDoor ? stairActs(treads.current, ON_STAIR.back, tr.dir === 'out', STAIR_GAIT.crew) ?? undefined : undefined
    o.visible = pose.shown
    o.userData.fade = pose.vis
    o.userData.nod = pose.nod; o.userData.bow = pose.bow
    o.userData.stretch = pose.stretch
    // (their hand on it, last: where they are this frame)
    tripHands(o, tr)
    if (tr.done) { o.userData.fade = 1; o.userData.nod = 0; o.userData.bow = undefined; o.userData.stretch = false }
    return tr.done
  }
  /** (item 1393) off today, whether they go now: set off already; or done with what they were at (a round of the orders, out with plates or
   * for the floor, a customer's money or their bag at the till); on their way in still, turned back the way they came */
  const offNow = () => {
    if (take.current.leg !== 'none') return false
    const tr = commute.current
    if (tr?.dir === 'out') return true
    if (!arrived.current) {
      if (!tr || !mayTurnBack(id)) return false
      commute.current = turnBack(tr)
      SHOP.walking.add(id)
      return true
    }
    if (PLATER_OUT.id === id || HELPER_OUT.id === id || (fetcher && CHEF_TRIP.phase !== 'idle')) return false
    // (item 1837: only takeaways left to hand over, those at the counter stay while there's a bag on the stand by them, its customer to pay for it there; the
    // rest go straight from the kitchen into their customers' hands)
    if (seat && SHOP.few && TAKEOUT_STAND.bags.length) return false
    // (item 1409: with two at the counter, the payment now the other's no matter)
    // (item 1403: nor one of them on the shop's phone)
    if (seat === 'helper-seat') return !(TILL_STATE.k >= 0 && PAYING.seat === 'stool') && !bagOf('stool') && !onPhone('stool')
    return seat !== 'cashier-seat' || chairGoes(sat.current < 1, (TILL_STATE.k >= 0 && PAYING.seat !== 'stool') || PAY_HANDS.on || bagOf('chair') || onPhone('chair'))
  }
  useFrame((_, dt) => {
    const o = g.current
    if (!o) return
    stairBack.current = -Infinity
    // (item 1409: how far up on their seat, for how they hold themselves (StaffFigure's `sat`), their shadow on the floor only while they're on it)
    if (seat) {
      o.userData.sat = sat.current
      if (shade.current?.parent !== o) shade.current = blobOf(o)
      if (shade.current) shade.current.visible = sat.current < 0.12
    }
    // (and the chair's, off with the shop open: asking to be let by from when they first did till they're by behind the stool)
    if (!off || SHOP.leaving) asking.current = false
    const by = commute.current
    if (asking.current && (!by || by.d < pathLength(way.slice(0, 2)) + BY_GAP)) { COUNTER_BY.askedAt = performance.now(); overNow() }
    // (item 1393: the second cook changing over with the shop open, one on his way out, the next on his way in: the orders wait in their stores
    // for him (they came out onto the board by themselves with no one there to fetch them))
    if (fetcher && SHOP.open && !SHOP.leaving && (off || !arrived.current)) { CHEF_TRIP.seenAt = SEEN.ms; FETCHER.id = id }
    // (item 1842: home already, the shop just shut: not back at their place till the redraw takes them off; nor one who'd turned back on their way in (not `arrived`: with the
    // shop open yet, there at once))
    if (!off && goneHome(id)) { o.visible = false; return }
    // (item 1842: the third cook, some of the closing up left for him as the shop's left: at his board yet, or out at it (GuestBar3D), the shop not shut on him)
    // (item 1972: nor the one of the cooks seeing to the rice-ball counter, whose food's not left lying out on it)
    const stays = SHOP.leaving && ((!!helper && HELPER_OUT.stays) || (!seat && careKeeps(id))) && arrived.current && !commute.current
    if (!SHOP.leaving) stayed.current = false
    else if (stays) { stayed.current = true; SHOP.walking.add(id) }
    // (item 1977: nor on his round with the stock's list, off home once he's back from it)
    const listing = take.current.leg !== 'none'
    if (listing && SHOP.leaving) SHOP.walking.add(id)
    if ((!SHOP.leaving || stays || listing) && !(off && offNow())) {
      gone.current = 0
      path.current = null
      // (off fetching plates for the plating place: GuestBar3D walks them meanwhile; or out carrying for the floor, item 845. Item 1843: put away and shown as
      // that sets off and comes home (bar's crewAway); here, that it stays so)
      o.visible = PLATER_OUT.id !== id && HELPER_OUT.id !== id
      // (item 2046: called away to the plating, or out to the floor, half way over to the kitchen's other place (changeOver): that's where he's walked home to, and his going over's done with. Himself
      // again there, it went on from as far as it had got: over four metres away in one frame)
      if (!o.visible && changing.current) { here.current = { at, yaw, seat }; changing.current = null }
      if (helper) HELPER_OUT.atBoard = false
      // (coming in as the shop opens: in at the front door, or down the stair through the staff door, each at their own moment; unseen
      // before it. Item 1117: each at their own time of the day's getting ready before it opens (game/shopState's comeInNow), unseen till
      // then (at home, or upstairs still); come while the time was skipped over, there at their place)
      if (!arrived.current) {
        if (!commute.current || commute.current.dir !== 'in') {
          const how = comeInNow(id, minutesNow())
          if (how === 'wait') { o.visible = false; return }
          const w = how === 'walk' ? wayOf(placeOf().clone(), o) : null
          // (item 1391: down the stair from its top first, living upstairs: the staff door's plane on the way the other way round)
          const st = wayStair.current
          // (item 1409: the counter's second after the first: their way's behind the stool)
          if (w && w.length > 2) commute.current = makeTrip(id, 'in', w.reverse(), SHOP.open && !LATE_IN.has(id) ? delayOf(id, SHOP.day + 0.5) * 0.8 + (seat === 'helper-seat' ? STOOL_AFTER : 0) : 0.2, paceOf(id), st !== undefined ? w.length - 1 - st : undefined)
          else { arrived.current = true; clockIn(id, minutesNow()) }
          // (living upstairs: off down the stair up there as they set off (item 339))
          if (commuteOf(role, id) === 'dorm') { DORM_LIFE.downAt.set(id, performance.now()); DORM_LIFE.upAt.delete(id) }
        }
        if (!arrived.current) {
          if (!stepCommute(o, dt)) return
          commute.current = null
          arrived.current = true
        }
      }
      // (off plating or at the fire's charcoal, with no third cook to: the orders wait in their stores for him, not out onto the board by themselves)
      if (o.visible && changeOver(o, tick(dt))) return
      if (fetcher && !o.visible) { CHEF_TRIP.seenAt = SEEN.ms; FETCHER.id = id; FETCHER.busy = CHEF_TRIP.phase !== 'idle' }
      // (item 1972: the rice-ball counter put away as the night's orders are done, set out again before the doors open)
      if (!seat) {
        if (!o.visible) { cookIn(id, !fetcher, false); dropCare(care.current, o, id) }
        else if (careTrip(care.current, o, id, !fetcher, placeOf(), yaw, !fetcher || (CHEF_TRIP.phase === 'idle' && TORCH.who !== 'second'), tick(dt))) {
          if (fetcher) { CHEF_TRIP.seenAt = SEEN.ms; FETCHER.id = id; FETCHER.busy = o.userData.fetcher = true }
          if (helper) HELPER_OUT.atBoard = false
          return
        }
      }
      if (fetcher && o.visible && walkTrip(o, tick(dt))) return
      // (item 1117: the other cooks in before the shop opens busy at the counter before them, getting ready (the board work's own motion), a
      // pause now and then; put by as it opens, the shop's own work theirs then)
      if (!fetcher && !seat) {
        const busy = !SHOP.open && arrived.current && readying(id)
        if (busy || o.userData.readying) { o.userData.prep = busy; o.userData.readying = busy; o.userData.prepTop = -o.position.y / CHEF_SCALE }
      }
      if (seat && role === 'manager' && rounds(o, dt)) return
      if (seat && (letBy(o, dt) || goOver(o, dt))) return
      if (seat && o.parent) {
        if (!mark.current?.parent) mark.current = scene.getObjectByName(seat) ?? null
        const m = mark.current
        // (the seat's mark measured where it is now; one not yet placed in the world (its world matrix still the origin's: the till's chair
        // not drawn yet, or just put back) isn't sat on: they stand at their own place meanwhile. Read as it was, it sat the cashier in the
        // middle of the scene, which is the hearth's: a head over the fire (the owner saw two))
        m?.updateWorldMatrix(true, false)
        if (m && m.matrixWorld.elements[12] ** 2 + m.matrixWorld.elements[14] ** 2 > 0.01) {
          const inv = o.parent.matrixWorld.clone().invert()
          const dir = new THREE.Vector3(0, 0, -1).transformDirection(m.matrixWorld).transformDirection(inv)
          seatAt.current = { p: new THREE.Vector3().setFromMatrixPosition(m.matrixWorld).applyMatrix4(inv), yaw: Math.atan2(dir.x, dir.z) }
          // (item 1546: the low stool pulled out first, in under the counter's top as it's left; and how they stood as they start onto their seat, to turn from)
          if (sat.current <= 0) {
            if (seat === 'helper-seat' && stoolHand(o, dt, true)) return
            mountYaw.current = o.rotation.y
            offYaw.current = null
            lastK.current = 0
          }
          // (sat down from their place beside it over a moment, up and onto it (the owner's item 37: from the floor onto the seat, half a metre
          // up, in a frame), as the customers get onto their stools)
          sat.current = Math.min(1, sat.current + tick(dt) / sitS())
          sitBetween(o, sat.current)
          // (the cashier at the till: turned round in the chair to the takeaway stand behind them, hands out with a bag (till/bagOver))
          // (item 1409: and the second on the stool by the tablet, at the cards and the tablet (STOOL_HANDS), the bags theirs then)
          if (seat === 'cashier-seat' || seat === 'helper-seat') {
            const chair = seat === 'cashier-seat', hands = chair ? PAY_HANDS : STOOL_HANDS, bag = bagOf(chair ? 'chair' : 'stool')
            if (chair) { TAKEOUT_STAND.cashierAt = performance.now(); COUNTER_WHO.chair = id } else { COUNTER_WHO.stoolAt = performance.now(); COUNTER_WHO.stool = id }
            // (items 1356 and 1382: and toward the change tray on the stand on her left (the till's -x) as she's at it, between it and the
            // drawer (guestbar/register's PAY_HANDS.turn: her +y turns her that way), eased)
            const payTurn = (o.userData.payTurn as number | undefined) ?? 0
            // (item 1654: and between bills turned as a small job of the till's has them (QUIET_TILL: to the change tray as for a payment))
            const qn = chair ? 'chair' : 'stool', qs = QUIET_TILL[qn], qOn = quietOn(qn)
            o.userData.payTurn = payTurn + ((bag ? 0 : qOn ? qs.turn : hands.turn) - payTurn) * Math.min(1, tick(dt) * 10)
            // (item 1409: turned round to the table behind, a little further back on the stool: leant to it with a nod as they said the bag was ready, their
            // back was 2.4 cm in the marble's edge)
            if (bag && !chair) {
              const off = (STOOL_OFF * (1 - Math.cos(BAG_OVER.turn))) / 2
              o.position.x -= Math.sin(o.rotation.y) * off
              o.position.z -= Math.cos(o.rotation.y) * off
            }
            o.rotation.y += (bag ? BAG_OVER.turn : 0) + (o.userData.payTurn as number)
            // (item 1238, the owner's 「閉店時，有人物在店內時，應該要找事做。」: sat at the till before the doors open, nobody paying and no
            // bag out, getting it ready (game/staff/tillPrep): the day's change counted once, then the counter wiped till the doors open;
            // its time kept for the day, so sat down again the same day, she's on with the wiping. Her hands where guestbar/register says,
            // once it's said)
            const prepping = chair && !SHOP.open && !SHOP.leaving && !SHOP.closing && sat.current >= 1 && !PAY_HANDS.on && !bag
            if (prepping) {
              if (TILL_PREP.day !== SHOP.day) { TILL_PREP.day = SHOP.day; TILL_PREP.t = 0 }
              TILL_PREP.t += tick(dt)
              TILL_PREP.at = performance.now()
            }
            // (item 1654: or between bills with nobody in, the change counted once (QUIET_TILL's count): the till's own count as before the doors
            // open, its time the job's (guestbar/register counts game/staff/quietTill's QUIET_COUNT then: the notes and the big coins))
            const counting = chair && !prepping && qs.q.act === 'count' && qs.who === id && sat.current >= 1 && !PAY_HANDS.on && !bag
            if (counting) { TILL_PREP.t = qs.q.t; TILL_PREP.at = performance.now() }
            if (chair) TILL_PREP.on = prepping || counting
            const prepHands = (prepping || counting) && performance.now() - TILL_PREP.seen < 250
            // (item 1654, the owner's 「測到這邊明明沒有客人，有點像在瞎忙，不像真人」: between bills, the till's quiet (game/staff/quietTill): sat easy, a
            // look about now and then, a small job of the till's now and then (the counter wiped, the change counted, the tray squared, the tablet), longer
            // between with nobody in; none at its work (a payment, a bag, the phone, the manager's order, the till before the doors open), nor dozing.
            // Someone new sat there starts afresh. Their hands where guestbar/register says for it)
            if (qs.who !== id) { qs.who = id; qs.q = newQuiet(Math.random); qs.looked = -1 }
            const atWork = (TILL_STATE.k >= 0 && PAYING.seat === qn) || (chair ? PAY_HANDS.on || prepping : performance.now() - qs.work < 250) || !!bag || onPhone(qn)
              || sat.current < 1 || STAFF_DOZE.has(id) || (!SHOP.open && !SHOP.leaving && !SHOP.closing)
            const otherAct = QUIET_TILL[chair ? 'stool' : 'chair'].q.act
            TILL_NOW.job = atWork; TILL_NOW.calls = TILL_STATE.queue > 0 || !!PHONE.ring; TILL_NOW.guests = SHOP.inRoom + TAKEOUT.orders.length
            // (item 1959: at their phone, or in the middle of a talk (staff/IdleLife), the next small job waits till that's done, and is what they do first after it; begun regardless, the
            // phone was away again seconds after it was out, all night long)
            const own = IDLE_NOW.get(id)
            quietStep(qs.q, tick(dt), tillHour(TILL_NOW), jobsOf(qn), Math.random, otherAct === 'rest' ? null : otherAct, own === 'phone' || own === 'talk')
            // (a look about: turned in their seat to it (StaffFigure's, as far as one sat turns), not over someone else's look at them just now (the
            // welcome as a customer comes in); what they look at eased round from before them to it and back (quietTill's lookK), so the turn
            // starts and stops softly, not at once)
            if (qs.q.look && qs.q.lookSeq !== qs.looked) {
              qs.looked = qs.q.lookSeq
              const g = STAFF_GAZE.get(id), nowMs = performance.now(), mine = qs.gaze
              if (!g || g === mine || g.y !== undefined || nowMs >= g.until) {
                lookPoint(scene, qs.q.look, o, qs.q.lookSeq % 2 ? 1 : -1, LOOK_TO)
                qs.lx = LOOK_TO.x; qs.lz = LOOK_TO.z; mine.from = nowMs
                mine.until = nowMs + ((qs.q.lookLen - qs.q.lookT) / Math.max(0.25, GAME_SPEED.value)) * 1000 + 100
                STAFF_GAZE.set(id, mine)
              }
            }
            if (qs.q.look && STAFF_GAZE.get(id) === qs.gaze) {
              const e = o.matrixWorld.elements, k = lookK(qs.q.lookT, qs.q.lookLen)
              LOOK_W.set(e[8], 0, e[10]).normalize()
              o.getWorldPosition(LOOK_TO).addScaledVector(LOOK_W, 3)
              qs.gaze.x = LOOK_TO.x + (qs.lx - LOOK_TO.x) * k
              qs.gaze.z = LOOK_TO.z + (qs.lz - LOOK_TO.z) * k
            }
            // (item 1134: leaning out over the till with the bag as it's held out to its customer, and back, eased; item 1238: in a little to
            // what she's at as she gets the till ready)
            const lean = (o.userData.lean as number | undefined) ?? 0
            // (item 1356: out over the counter to the change tray, and a small bow as she sits back (PAY_HANDS.lean))
            const leanTo = Math.max(bag ? BAG_OVER.lean : 0, prepHands ? TILL_PREP.lean : 0, hands.lean, qOn ? qs.lean : 0)
            o.userData.lean = lean + (leanTo - lean) * Math.min(1, tick(dt) * 8)
            // (item 1382: rocked forward in her chair as she leans out to the change tray, bent low about her middle: bent at a standing one's
            // waist (StaffFigure's leanAt, 0.55 of her height), her bottom went 24 cm back through the chair's kumiko back, its top rail 9 cm
            // into her; and tipped about her seat, her bottom's front went 5 to 6 cm down into its rush: lifted by as much, for the lean and the
            // bend her figure drew this frame (before this), tests/e2e/_tray1382.mjs. Eased as her lean is, never a jump)
            // (and for her figure's tip as it's drawn, not her lean alone, and its squash and stretch: as she says something of her own, a nod
            // (0.16 more for half a second) and a squash (12% wider and lower about her seat, StaffFigure's), out over the tray her bottom's front
            // went 2.6 cm further down; her bottom taken as round, squashed and stretched with her (at neither, as it was). And all through
            // paying, however she's bent: her figure tips her about her seat however it bends her. Starting out from her drawer with the change,
            // still bent at her waist (her lean short of SEAT_FROM) and tipped 0.3 with a stretch, her bottom's front went 1 cm down, then was
            // lifted all at once as she was bent low (x2, a 40 ms frame). Eased in and out, never a jump; the till's getting ready as it was)
            // (item 1409: and all through a takeaway's bag, leant further out with it than she was)
            const bend = (o.userData.leanAt as number | undefined) ?? WAIST_BEND
            const paying = hands.on || hands.lean > 0.001 || bag || (qOn && qs.q.act === 'tray')
            const liftK = (o.userData.liftK as number | undefined) ?? 0
            o.userData.liftK = liftK + ((paying ? 1 : (WAIST_BEND - bend) / (WAIST_BEND - SEAT_BEND)) - liftK) * Math.min(1, tick(dt) * 8)
            let fb = FIG_BODY.get(o)
            if (!fb?.parent) { fb = o.getObjectByName('body'); if (fb) FIG_BODY.set(o, fb) }
            const tip = fb ? fb.rotation.x : SAT_TIP + lean, sw = fb ? fb.scale.x : 1, sh = fb ? fb.scale.y : 1
            o.position.y += SEAT_ROUND * (Math.cos(SAT_TIP) - 1 - sh * Math.cos(tip) + Math.hypot(sw * Math.sin(tip), sh * Math.cos(tip))) * liftK
            // (bent low only as she leans out, at her waist again as she sits back: her drawer's out before her then, and bent low about her
            // middle, her middle went 7 mm into its front; and so till she's sat back up from her bow, bent low as she started it)
            o.userData.leanAt = paying || bend < WAIST_BEND
              ? WAIST_BEND - (WAIST_BEND - SEAT_BEND) * THREE.MathUtils.smoothstep(o.userData.lean as number, SEAT_FROM, SEAT_TO) : WAIST_BEND
            // (item 1131: their hands at a takeaway's bag, as it's fetched and held out (GuestBar3D's BAG_HANDS))
            // (item 1133: and at the register's drawer as a customer's note goes into it and their change comes out (guestbar/register's))
            // (items 1356 and 1382: each of her hands kept to its own place while she's at the change tray (StaffFigure's handsKeep): matched to
            // them by where they are across her, her working hand and her other swapped as it went over to the drawer's notes past the other,
            // each 28 cm in a frame, tests/e2e/_tray1382.mjs)
            // (item 1859: her hands her own till the chair's drawn in with her on it)
            if (chair && sat.current < 1) atTill(o, false); else if (chair) atTill(o, true, prepHands, tick(dt)); else atStool(o, true, tick(dt))
            o.userData.tight = chair && drawerNear()
            // (item 1827: and whether the other seat's sat in: what they act out keeps their head off the next one's)
            o.userData.beside = chair ? stoolIn() : cashierIn()
          }
          return
        }
      }
      // (item 1396: the cashier not sat at the till (its chair not placed yet): her hands her own)
      if (seat === 'cashier-seat') atTill(o, false); else if (seat === 'helper-seat') atStool(o, false)
      o.position.copy(placeOf())
      // (turned back to their work a frame at a time: home from the stores, they snapped round to it)
      o.rotation.y = turnToward(o.rotation.y, yaw, tick(dt))
      // (item 845: the second cook's place at the board and the way he faces it, in the world, for GuestBar3D to walk him out from and back
      // to when he lends the floor a hand; and whether he's stood there now with no round on. Item 1525: the third cook's at the plating, he
      // the one now; stood there, not out for plates, the rice or the coal (PLATER_OUT: hidden then))
      if (helper && o.parent) {
        o.parent.localToWorld(HELPER_OUT.home.copy(placeOf()))
        HELPER_OUT.face.set(Math.sin(yaw), 0, Math.cos(yaw)).transformDirection(o.parent.matrixWorld)
        HELPER_OUT.homeSet = true
        HELPER_OUT.atBoard = o.visible
      }
      return
    }
    // (still out with plates, the coal or the rice (GuestBar3D walks them): home first, what's in hand put down, and only then out; set off
    // from their place meanwhile, what they carried floated on alone along their way (the owner's ghost plates))
    if ((PLATER_OUT.id === id || HELPER_OUT.id === id) && !commute.current) { o.visible = false; SHOP.walking.add(id); return }
    // (item 1024, the Tester window's 878: the staff set off 50 minutes past closing at the latest, the cashier with them, and two nights of
    // three a customer kept on for their food (item 1008) was still in the till's queue, rung up by someone else six minutes on. The cashier
    // stays sat at the till while anyone's still in the room (paying, or still to: SHOP.inRoom), the till working as ever; the shop shut once
    // they're out (SHOP.walking). Item 1842: however long that is (25 of the game's minutes at most, before: on a busy night there were three
    // in its line then): the others only set off with the last of them out of the door now, but for a window put away meanwhile)
    if (SHOP.leaving && seat === 'cashier-seat' && seatAt.current && !commute.current && sat.current >= 1) {
      // (item 1409: nor till the second's up off the stool: the chair's way out is behind it, no wider than one)
      if (SHOP.inRoom > 0 || stoolIn() || stoolBusy()) {
        TAKEOUT_STAND.cashierAt = performance.now()
        // (item 1396: her hands at what she's at there as ever, a bag or someone's change; not left where they were as the others set off)
        atTill(o, true, false, tick(dt))
        SHOP.walking.add(id)
        return
      }
    }
    // (item 1409: off with the shop open and someone on the stool: asked to let them by, sat where they are meanwhile (their way out's behind it))
    // (item 1546: and while the stool's being pushed back in: the chair's way down is beside it)
    if (!SHOP.leaving && here.current.seat === 'cashier-seat' && !commute.current && sat.current >= 1 && (stoolIn() || stoolBusy())) {
      asking.current = true
      // (item 1902: and no more taken on: the next to pay waits for their relief, the till's not theirs any more (bar's cashierIn), only the chair under them)
      TAKEOUT_STAND.cashierAt = -1e9
      holdChair(2)
      atTill(o, true, false, tick(dt))
      return
    }
    // (item 1409: the second, the card they're at seen through first)
    if (SHOP.leaving && seat === 'helper-seat' && seatAt.current && !commute.current && sat.current >= 1 && TILL_STATE.k >= 0 && PAYING.seat === 'stool') {
      COUNTER_WHO.stoolAt = performance.now()
      atStool(o, true, tick(dt))
      SHOP.walking.add(id)
      return
    }
    // (item 1396: up off the till's seat and away: her hands her own again, with her, not left at the till's things)
    if (!SHOP.leaving && seat === 'cashier-seat' && !commute.current) TAKEOUT_STAND.cashierAt = -1e9
    if (seat === 'cashier-seat') atTill(o, false); else if (seat === 'helper-seat') atStool(o, false)
    // (sat (the cashier): up off the seat and down onto the floor by their place first, over a moment, as they sat down: they dropped from
    // the seat to the floor in a frame and set off)
    if (seat && sat.current > 0 && seatAt.current && !commute.current) {
      sat.current = Math.max(0, sat.current - tick(dt) / sitS())
      sitBetween(o, sat.current)
      // (still on their way out, for the shop's shutting: everyone out of the door first)
      SHOP.walking.add(id)
      return
    }
    // (item 1546: down off the low stool, it pushed back in under the counter's top before they go)
    if (seat === 'helper-seat' && arrived.current && !commute.current && stoolHand(o, dt, false)) { SHOP.walking.add(id); return }
    if (!seat) dropCare(care.current, o, id)
    // (on their way: from where they are, down off a seat onto the floor, finishing up first, then home or upstairs)
    if (fetcher) { CHEF_TRIP.phase = 'idle'; CHEF_TRIP.keys = []; CHEF_TRIP.shape = -1; trip.current = null; o.userData.carry = o.userData.prep = false; FETCHER.busy = false }
    if (!commute.current || commute.current.dir !== 'out') {
      const w = wayOf(o.position.clone().setY(way[0].y), o)
      commute.current = SHOP.leaving ? makeTrip(id, 'out', w, stayed.current ? OFF_AFTER : delayOf(id, SHOP.day), paceOf(id), wayStair.current) : offTrip(id, w, wayStair.current)
      // (item 1842: the third cook, no longer at his board: some of the closing up come to be done as he walked home, he was sent out to it from there as well, two of him)
      if (helper) HELPER_OUT.atBoard = false
      // (item 1409: down off a seat, straight off: finishing up by it first as the others do (delayOf), the chair's stood in its back for up to 4 s)
      if (seat) commute.current.wait = OFF_SEAT_S
      SHOP.walking.add(id)
    }
    if (stepCommute(o, dt)) {
      // (through the staff door, living upstairs: on the stair up there now (item 339))
      // (item 1244: and their turn in the bath tonight booked)
      if (SHOP.walking.has(id) && commuteOf(role, id) === 'dorm') { DORM_LIFE.upAt.set(id, performance.now()); DORM_LIFE.downAt.delete(id); if (SHOP.leaving || SHOP.few) bathAfterWork(id) }
      SHOP.walking.delete(id)
    }
  })
  // (item 1391: on the stair behind the staff's door, up it or down it, or at the door to it: one of those at it (stairTrip's atStair), drawn in
  // turn with its pane; wholly through, only where its doorway's seen, their shadow off (out on the lot behind that wall, where they really
  // are), their look over their head and their words not with them (StaffFigure's, staffFigures' chainShown), nor dust at their feet on it.
  // After their frame's step (the frame above, which may stop short of it: none then))
  useFrame(() => {
    const o = g.current
    if (!o) return
    const b = o.visible ? stairBack.current : -Infinity, on = b > -CREW_STAIR_NEAR, deep = b > CREW_STAIR_DEEP
    atStair(id, on, deep)
    drawnInTurn(o, on ? stairTurn(deep) : 0)
    shadowsCast(o, !deep)
    o.userData.onStair = b > 0
    o.userData.stairDeep = deep
    // (item 1627: and how far behind it they are, their soft shadow gone before they're at its pane (scene/effects/BlobShadow): it stayed
    // under them out on the lot behind that wall, in the dark past the earth's edge from the top view, as they came down to work)
    o.userData.stairBack = b
  })
  useEffect(() => () => { atStair(id, false, false) }, [id])
  // (put at the first place they have, and from then on where the frame has them: given their place each time, React put them back there for a frame as the grill
  // redrew, and anyone walking home as the shop closed jumped back to it and on again; and given it as it changed (item 1975: the third cook taking the board over),
  // she was at the new one at once, four metres off, and only then on her way)
  const [first] = useState(() => ({ at: at.clone(), yaw }))
  // (item 1409: and the same userData: a new one each time had all that's said on it to their figure gone for a frame (how far they're sat, their lean,
  // their hands' places), and their hands went 39 cm out and back as the day's crew changed)
  const data = useMemo(() => ({ staffId: id }), [id])
  return <group ref={g} name={`crew-${id}`} userData={data} position={first.at} rotation-y={first.yaw} scale={CHEF_SCALE}>{children}</group>
}
