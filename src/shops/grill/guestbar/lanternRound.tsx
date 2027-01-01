// The owner's round out to the stone lantern before the way in (item 1365, the owner's 「這邊是手動員工或老闆去點燈(蠟燭)」, a shot of it lit
// at night on the gravel: its paper came on by itself): each evening he walks out of the door, down its steps and along the gravel before
// them to stand off its corner, opens the little door of its street window, strikes a long match (an altar's, 28 cm), lights the candle
// inside with it, shuts the door again and comes back in to his fire (game/world/stoneCandle: when he's to go and when he may, his beats at
// it). From dusk (17:00; item 1383: from 16:00 before, in the daylight) if he's free and the fire's not the player's; with the doors open,
// while his fire's quiet, or, kept waiting too long (from 17:15: an open evening's fire is never quiet), once his fire's let clear, nothing
// more put on it meanwhile nor while he's out (STONE_CANDLE.holdFire, Roasting's: what's on his board waits till he's back). A figure of
// him out there (OwnerWalker, as on the floor in a server's stead), his own at his place hidden meanwhile (OWNER_OUT, his job 'lantern');
// his way out and back the one he takes to a cat at the door (BOSS_BED.cat): the bar's gate swings for him (COMMUTERS), the door slides open
// for him (FIGURES). The candle burns through the night and is out by daybreak (stoneLantern.tsx). (Item 1388) it's burnt down as it goes:
// what's left wouldn't burn till daybreak (most nights, burnt down the night before), he puts a new one in as he takes his matches out;
// lit or put out by the player's hand this night, he leaves it be, and doesn't set out while that hand's at it. (Item 1652, the owner's
// 「初次打開蠟燭會突然現行?! 應該是本來就有，然後老闆去點。」 and 「火柴盒與蠟燭也是耗材之一」) a burnt-down one's changed with the door open, before he
// takes his matches out ('swap': his hand at the window as the stub's lifted out and the spare's stood up in its place, stoneLantern.tsx),
// no longer shrunk away and grown anew; each lighting takes a match from stock (his own long ones: the house box in the lantern holds short
// ones, and a short one would have his big mitt in the little window), a new candle a candle; with none to be had he doesn't go, and says
// so once a night. (Item 1782, the owner's 「這個應該也有做錯到，我現在沒法手動點燃他」) the player's hand comes first: a click at the lantern while
// he's on his way out to it has him turn back (STONE_CANDLE.recall); and his round's watched (stoneCandle's roundStuck): out too long without
// getting there, or something of a round left holding him out with none going, it's let go of (candleParts' letGoRound). (Item 1811, the
// owner's 「蠟燭僅需一根除非有換掉，要換記得要去儲藏室拿」) none kept in the lantern: with one to change he goes by the stock room first (BOSS_BED.store), takes
// a new one off the spares' shelf, carries it before him round by the aisles and out to the lantern, and there lifts the old one's stub out with his
// left hand, puts it by and stands the new one in with his right; by day too, the player having asked him to (a click at the burnt-down candle), changed
// only, not lit. (Item 1836) as the shop opens, the hood over his fire first, then the lantern; opened while he's out at it, his fire's kept for him from then.
import { memo, useEffect, useMemo, useRef } from 'react'
import { keep } from '@/game/system/hotKeep'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import {
  HAND_LIGHT, HAND_OPEN, LIGHT_BEATS, LIGHT_CHANGE, LIGHT_FRESH, ROUND_REST_MS, SWAP_NEW, absMin, beatsS, boxHeld, caughtAt, changePlan,
  doorOpenAt, goesOut, goMinute, holdsFire, lightBeat, lightCandle, lightPlan, matchAt, matchHeld, mayGoOut, minsLeft, newCandle, nightOf, overdue, roundStuck,
  type LightBeat, type RoundStage,
} from '@/game/world/stoneCandle'
import { CANDLE as CANDLE_ID, MATCH as MATCH_ID } from '@/game/stock/candleStock'
import { SPARE_CANDLES } from '@/shops/grill/decor/spareCandleState'
import { OWNER_AT, SHOP, STAFF_SAY } from '@/game/world/shopState'
import { HOOD_DUTY } from '@/game/kitchen/hoodDuty'
import { CANDLE_CHANGED, CANDLE_FETCH, CANDLE_FETCH_SHORT, CANDLE_GO, CANDLE_GO_OPEN, CANDLE_LIT, CANDLE_NO_CANDLE, CANDLE_NO_MATCH } from '@/data/candleLines'
import { overTread, shadeSize } from '@/game/staff/doorSteps'
import { atHearth } from '@/shops/grill/kitchen/hearthHands'
import { GAME_SPEED, tick } from '@/scene/kit/speed'
import { warmLater } from '@/scene/render/Prewarm'
import { BlobShadow } from '@/scene/effects/BlobShadow'
import { getClock } from '@/ui/kit/clockStore'
import { BOSS_BED, CAT_FEED, CAT_PET, FIGURES, KITCHEN_FOLK, OWNER_GRILL, OWNER_OUT, SEATS_TAKEN, STORE_PASS, STORE_STATE, SUPPLIES, bossAway, ownerAway,
  GRILL_SCALE, ownerFree, ownerReady, ownerWaited } from '@/shops/grill/bar'
import { PET_STROKES, petBeat, petCrouch, petLen, petWanted, strokeHand } from '@/game/world/catPet'
import { CAT_PET_SAY } from '@/data/catPetLines'
import { getEdit } from '@/shops/grill/edit'
import { COMMUTERS, turnEase } from '@/shops/grill/staff/commuteWalk'
import { setOffPace } from '@/game/staff/setOff'
import { atGate, backOnWay, byLine, facesGate, standsAt, type AtGate, type OffWay } from '@/shops/grill/staff/gateWay'
import { FIRST_LINE, SECOND_LINE, firstLineIn, secondLineIn, waitLag } from '@/shops/grill/staff/ownerHands'
import { BOSS_TURN, FIRST_GATE, turnPace } from '@/game/staff/firstGate'
import { GATE_TURNS, crossingAhead, gateGo, gatesLeft, type Crossing } from '@/game/staff/gateTurn'
import { BOSS_DRINK, BOSS_TASTE, drawnCentre } from '@/shops/grill/staff/Boss'
import { doorHands, doorOnWay, doorPlace, doorYaw, leaveDoor, newPin, type DoorWalk, type How } from '@/shops/grill/staff/doorRun'
import { floorWay } from '@/shops/grill/staff/daisFrame'
import { boxSetSound, lanternDoorSound, matchStrikeSound } from '@/shops/grill/sounds/candleSound'
import { FLAME_CORE_MAT, FLAME_GEO, FLAME_MAT, HEAD_GEO, HEAD_MAT, MATCH_LEN, STICK_GEO, STICK_MAT, STONE_CANDLE, flicker, setCandle } from './candleParts'
import type { OwnerPose } from './doorStand'
import { along, facing, onFloor, runOf } from './ownerTrip'
import { boxRound, clearForBoxes, dropBoxRound } from './boxRound'
import { atStacks, byLantern } from './doorBoxes'
import { ownerMayGo } from './ownerThrough'
import { carrying } from './porter'
import { dropFanRound, fanRound } from './fanRound'
import { dropOwnerMeal, ownerMeal } from './ownerMeal'
import { dropMarketRide, marketRide } from './marketRide'
import { dropOwnerCare, ownerCare } from './ownerCare'
import { dropWallRound, wallRound } from './wallRound'
import { OwnerWalker, type StoopShape } from './ownerWalker'
import { STAFF_SCALE } from './fixedSizes'
import { LANE_TAKEN, SPEED } from './walking'
import { vanInLane } from './vanNow'
import { CANDLE, candleShape, sizeCandle } from './candleWax'
// (item 1782: the player's hand at it first, his round watched and let go of)
import { CANDLE_RECALL } from '@/data/candleLines'
import { LANTERN_WALKER, letGoIfGone, letGoRound, roundWatch } from './candleParts'

/** (the world's) where he stands at its street window: out from the paper, and along it toward the door's free edge (the steps' side): on
 * the gravel before the lower step, off the lantern's corner, turned to it. (His figure's head is as wide as the lantern, his skirt as wide
 * as the lower step's deep, and the window's at his face: on the lower step his skirt's in the upper one and his face in the lantern
 * (tests/e2e/_candlefit1365.mjs, outside git); nearer than this, his left mitt on the door's edge as it swings open toward him is in his
 * face (tests/e2e/_candletune1365.mjs)) */
// (item 1499: the lantern moved 0.05 out toward the street and 0.04 away from the steps (the floor's units, entrance.tsx's STONE_LANTERN_AT,
// 0.10 and 0.08 of the world's): stood 0.85 out from it, his skirt's hem was in the gravel bed's curb behind him, up to 6 cm of the world's
// for 2 s of his beats, and his feet 1.2 cm down in the gravel (the way's ground (strayCat's groundUnder) knows no gravel bed: he was up
// on the stepping stone's edge there, and 4 cm on he's off it); here he stands where he stood before, on the gravel before the lower step,
// so much nearer the window and further along it (tests/e2e/_round1499.mjs, outside git))
const STAND = { out: 0.75, side: 0.45 }
/** (item 1430, the way in's frame) his walk over the steps (OwnerWalker's onSteps): from how far out it begins, the aisle's line, and how much
 * further out he's all in it: before his middle's over the genkan's edge */
const STEPS = { from: -1.08, over: 0.18 }
/** (item 1383, ms) his fire held for him (nothing more put on it) no longer than this at a stretch without his going (something else keeps
 * him: it's let be), then not again for the other while: the kitchen never stopped for good */
const HOLD_MS = 90000, HOLD_REST_MS = 60000
/** (the world's) his left mitt's palm out from the door's free edge as he swings it, the door open, and more as it's shut (shut, its edge is
 * behind the window's jamb: nearer, the mitt's in the jamb; open, nearer his face); and his hands' places away from the window, his own
 * (forward of his feet, to his left, up from them; below his head, before his body): where his left mitt comes up to before it goes up to
 * the window, and comes back down to after (straight between his side and the window it'd go through his face); the box held before him
 * by its end (BossHandL, his figure's on his right), where his left (BossHandR) takes a match out of it, strikes it along its face (from,
 * to: the match across before him, its head to his right), holds it up as it flares */
const HAND = { off: 0.1, shut: 0.05, lower: [0.55, 0.3, 0.8], box: [0.46, -0.2, 0.8], pick: [0.43, 0.23, 0.84], strikeA: [0.47, 0.3, 0.81],
  strikeB: [0.47, 0.17, 0.81], flourish: [0.55, 0.2, 0.92],
  // (item 1811: up at the stock room's noren as he goes in under it, his right, and out, his left (both before him: its doorway no wider than he is with
  // them at his sides); his left down by his side as his right goes up to the spares' shelf for the candle (item 1820: on the water bottles' rack before him); his left down by his side, the stub put by)
  noren: [0.5, -0.12, 1.02], norenOut: [0.5, 0.14, 1.02], steady: [0.12, 0.3, 0.42], take: [0.62, -0.1, 0.72], pocket: [0.16, 0.36, 0.48] }
/** (item 1811, the world's) where a candle's foot is in the hand that has it, from its palm's middle: on before it, down from it (its own fist round the
 * new one, both its ends seen; the stub, no taller than his thumb, between its fingertips) */
const GRIP = { fresh: { out: 0.045, down: 0.055 }, stub: { out: 0.075, down: 0.005 } }
/** (item 1811, game seconds) at the spares' shelf: his hand out to it (`to`: from, till), the candle in it from (`has`), back before him (`back`), and
 * turned round to the doorway (`turn`), shares of `s`; and how he bows to it */
const TAKE = { s: 2, to: [0.08, 0.34], has: 0.44, back: [0.5, 0.72], turn: [0.66, 1] } as const
const TAKE_BOW: StoopShape = { bend: 0.24, squat: 0, back: 0, nod: 0.2 }
/** (item 1811) from how far through the swap the stub's all in his hand (stoneCandle's swapParts: out of the window by then) */
const STUB_OUT = 0.32
/**
 * (item 1811, the way in's frame: the bar's units) the stock room's doorway: he waits this far short of it (`back`: just out of the side counter's gate,
 * clear of the stock keeper's way out of it) while the keeper's by it or one of the floor's staff is in the lane, no longer than `most` (game seconds);
 * asks the keeper to stay in at his place from this near it (`near`); has the noren aside within `noren` of it; his hands before him from `hands` short of
 * the spot before it, till as far past that on his way out; the lane his till `clear` past it
 */
const STORE = { back: 1.15, most: 24, near: 3, noren: 0.32, hands: 0.3, clear: 0.45 } as const
/** (the world's) the match, a long one: how long its stick is, how far up from straight in at the window it points (level: turned up more,
 * his mitt behind it is down in the window's sill; turned down, up in its top), how far it's drawn straight back out of the window (its
 * head out past the window's frame: put in and taken out so, it's never through the sill as it's turned); the box (how far its middle is
 * from where it's held, to the held end's other side) */
const MATCH = { len: MATCH_LEN, up: 0, pull: 0.21, boxIn: 0.08 }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __candleTune: { STAND, HAND, MATCH } })
/** his id among those walking (the bar's gate swings for him; item 1782: candleParts', what's kept for him let go of by it there too) */
const WALKER_ID = LANTERN_WALKER
/** (item 1796②) his round, kept through a hot update while the game's being worked on (game/system/hotKeep, as item 1770's dress): a change
 * to this file ran the component's effects over again, and their clearing up let go of him (OWNER_OUT) with his round still going on the
 * floor, his own figure back at his place beside it for the rest of the way, two of him for ten seconds and more. Now the round's here, not
 * in the component, and `mounts` counts its effects run: a clearing up lets go of the round only if none's run again after it */
const ROUND = keep(import.meta.hot, 'lanternRound', { current: null as Round | null, mounts: 0 })
/** (item 1493) where his way crosses the first gate's line ahead of him (game/staff/gateTurn's crossingAhead); his frame's scale */
const TURN_CROSS: Crossing = { gate: -1, to: 0, side: 0 }, TURN_WS = new THREE.Vector3()

/** (item 2026) the front door on his way: how he comes to it, what holds his hand on it */
const FRONT = ['front'] as const, DOOR_HOW: How = { hands: 'free', broad: true }, DOOR_PIN = newPin()
type Round = {
  /** (item 2026) how far off his way he's stood at the second gate, drawing it open */
  off?: OffWay
  /** (item 2026) at the front door, opened and shut by his own hand (staff/doorRun) */
  front: DoorWalk | null
  /** (item 1680: 'toPet' on his way over to a cat out on the street, 'pet' crouched beside it stroking it; item 1811: 'fetch' on his way to the
   * stock room for a new candle, 'take' at its spares' shelf) */
  phase: 'fetch' | 'take' | 'go' | 'light' | 'back' | 'toPet' | 'pet'
  /** his way (the way in's frame, this group's parent's), its points' running lengths, how far along it he is */
  pts: THREE.Vector3[]
  cum: number[]
  d: number
  /** game seconds at the lantern */
  t: number
  yaw: number
  /** which way he faced at his place (this frame), and the way to face the window (toward its wick) */
  homeYaw: number
  winYaw: number
  /** (at it, the world's) where his feet are, which way he faces, his left: where his hands' own places are from */
  feet: THREE.Vector3
  fwd: THREE.Vector3
  left: THREE.Vector3
  said: boolean
  lit: boolean
  /** (item 1388) the sounds of his beats made (1 the door swung open, 2 the match struck, 4 the door shut); (item 1652) what he's taken from
   * stock (8 a match, 16 a candle) */
  heard: number
  /** (item 1680) his way from his place to the lantern (this frame's): out and back along it whatever detour he's taken; his place (BOSS_BED's
   * frame); whether he's stroked a cat this round, what he goes on with after (out to the lantern still, or home), when he last looked for
   * one (ms), which way he faces it crouched (this frame), and the stroke he's in (-1 none yet) */
  home: THREE.Vector3[]
  homeFr: THREE.Vector3
  petted: boolean
  after: 'go' | 'back'
  petLook: number
  petYaw: number
  stroke: number
  /** (item 1811) a new candle to fetch first (null: none): his way on from the stock room, round by the aisles and out to the lantern (this frame's); how far
   * along his way to it the spot before its doorway is, and how far the doorway; how far along his way on it's before the doorway again, and where that's come
   * onto his way out as ever; how long he's waited before it (game seconds); whether it's his to go in */
  fetch: { on: THREE.Vector3[]; front: number; door: number; out: number; join: number; waited: number; inside: boolean } | null
  /** (item 1811) a new candle in his right hand (till it's stood in the lantern) */
  has: boolean
  /** (item 1820) the spare candle on the stock room's shelf he takes, its foot (the world's); null: none drawn in his reach (taken as before) */
  spare: THREE.Vector3 | null
  /** (item 1782) how long it's been under way (game seconds), and how many times a round had been let go of as it set out (candleParts'
   * letGo: moved on since, it's been let go of from outside it) */
  age: number
  gen: number
  /** (item 1836) whether the doors were open at its last frame */
  open?: boolean
  /** (item 1843) home, how long he's been turning to the way his own figure faces (game seconds) */
  turned?: number
}
/** (item 1782) how his round stands, for the lantern (STONE_CANDLE.round): on his way out to it (over to a cat on the way, and out to it
 * after), at its window, on his way back in (over to a cat on the way back in, too) */
const stageOf = (r: Round): RoundStage =>
  r.phase === 'light' ? 'at' : r.phase === 'back' || ((r.phase === 'toPet' || r.phase === 'pet') && r.after === 'back') ? 'back' : 'way'

const W_AT = new THREE.Vector3(), W_GO = new THREE.Vector3(), L_A = new THREE.Vector3(), L_B = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0)
const R_HAND = new THREE.Vector3(), L_HAND = new THREE.Vector3(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3()
const BOX_AT = new THREE.Vector3(), PICK = new THREE.Vector3(), FLOURISH = new THREE.Vector3(), WICK_AT = new THREE.Vector3(), DRAWN = new THREE.Vector3()
const EDGE_AT = new THREE.Vector3(), POINT = new THREE.Vector3(), Q_W = new THREE.Quaternion(), Q_P = new THREE.Quaternion(), M_LOOK = new THREE.Matrix4()
const S_W = new THREE.Vector3(), LOWER = new THREE.Vector3(), FL = { h: 1, w: 1, lean: 0 }, SWAP_AT = new THREE.Vector3()
const GRAB = new THREE.Vector3()
const H_AT = new THREE.Vector3(), POCKET = new THREE.Vector3(), SWAP_R = new THREE.Vector3(), FOOT = new THREE.Vector3()
/** (item 1652, the world's) his hand as a burnt-down candle's changed: out from the window's middle, down from it (at its mouth, not in it); (item
 * 1811) and to its own side along it, his left's for the stub, his right's with the new one after */
const SWAP_HAND = { out: 0.12, down: 0.06, side: 0.03 }
/** (item 1652) how many of a thing there are in stock (bar's SUPPLIES; none running, as many as wanted) */
const stockOf = (id: string) => { const n = SUPPLIES.has(id); return n < 0 ? Infinity : n }
const ACROSS = new THREE.Vector3(), RAISED = new THREE.Vector3(), SHAKEN = new THREE.Vector3(), M_DIR = new THREE.Vector3(), Z_AXIS = new THREE.Vector3(0, 0, 1)
const ease = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x) }
/** (item 1843) the most he's turned for at his place before his own figure's there again (game seconds), should it be turning itself */
const HOME_TURN = 1.2
/** which way the match points (the world's): across before him, its head to his right, as it's taken out of the box and struck along it;
 * raised up and out as it flares; turned to point in at the window (POINT) as it's brought up before it, and so as it's put in to the wick
 * and drawn back out; turned up and off to his left once it's out, as it's shaken out */
function matchWay(b: { beat: LightBeat; k: number } | null, r: Round, out: THREE.Vector3) {
  ACROSS.copy(r.left).negate().addScaledVector(r.fwd, 0.12).normalize()
  RAISED.copy(r.fwd).multiplyScalar(0.5).addScaledVector(r.left, -0.3).addScaledVector(UP, 1).normalize()
  SHAKEN.copy(r.left).multiplyScalar(0.35).addScaledVector(r.fwd, -0.1).addScaledVector(UP, 1).normalize()
  if (!b || b.beat === 'box') return out.copy(ACROSS)
  if (b.beat === 'strike') return b.k < 0.6 ? out.copy(ACROSS) : out.copy(ACROSS).lerp(RAISED, ease((b.k - 0.6) / 0.4)).normalize()
  if (b.beat === 'carry') return out.copy(RAISED).lerp(POINT, ease(b.k / 0.6)).normalize()
  if (b.beat === 'shake') return out.copy(POINT).lerp(SHAKEN, ease((b.k - 0.25) / 0.15)).normalize()
  return out.copy(POINT)
}
/**
 * (item 1680) A way from where he is to the end of `to` (each this frame's): back along the way he came (`came`, from where he is) as far as
 * the first of it that's on `to` (within JOIN of it: the way out of the door and along its lane they share), then on along `to` from there.
 * Null if they never meet
 */
const JOIN = 0.03
function joinWays(came: THREE.Vector3[], to: THREE.Vector3[], within = JOIN) {
  const seg = new THREE.Line3(), near = new THREE.Vector3()
  for (let i = 0; i < came.length; i++) {
    let best = Infinity, at = -1
    for (let j = 1; j < to.length; j++) {
      seg.set(to[j - 1], to[j])
      const d = seg.closestPointToPoint(came[i], true, near).distanceTo(came[i])
      if (d < best) { best = d; at = j }
    }
    if (best < within && at > 0) return [...came.slice(0, i + 1), ...to.slice(at)]
  }
  return null
}
/** (item 1680) the way he's come along his way so far, from where he is back to its start; and the rest of it, from where he is on */
function cameBy(r: Round) {
  const here = new THREE.Vector3(), go = new THREE.Vector3()
  along(r.pts, r.cum, r.d, here, go)
  const back = [here]
  for (let i = r.pts.length - 1; i >= 0; i--) if (r.cum[i] < r.d - 1e-4) back.push(r.pts[i].clone())
  return back
}
function aheadOf(r: Round) {
  const here = new THREE.Vector3(), go = new THREE.Vector3()
  along(r.pts, r.cum, r.d, here, go)
  return [here, ...r.pts.filter((_, i) => r.cum[i] > r.d + 1e-4).map((p) => p.clone())]
}
/** (item 1680, the world's) where his palm's middle goes over the cat's head and its back as he strokes it (his mitten on its fur: staff/Boss's
 * PET_UP_HEAD, PET_UP_BACK), how high it's lifted back over it; his hand's rest by his knee, crouched (his own: forward, left, up) */
const PET_UP_HEAD = 0.09, PET_UP_BACK = 0.07, PET_LIFT = 0.05, PET_KNEE = [0.5, -0.24, 0.42]
/** (item 1680) crouched to it (ownerWalker's StoopShape): down on his heels, his body near upright, his head bowed to it (bent at the waist as
 * he sweeps (0.7), his big head went right down onto its head: tests/e2e/_pet1680.mjs's shots) */
const PET_KNEEL: StoopShape = { bend: 0.2, squat: 0.45, back: 0.08, nod: 0.4 }
const P_HEAD = new THREE.Vector3(), P_BACK = new THREE.Vector3()

/** a place of his own (forward of his feet, to his left, up from them) in the world */
const mine = (r: Round, v: readonly number[], out: THREE.Vector3) => out.copy(r.feet).addScaledVector(r.fwd, v[0]).addScaledVector(r.left, v[1]).addScaledVector(UP, v[2])
/** (item 1811) where he stands and which way he faces, the world's, as he goes: his hands' own places are from these */
function stands(r: Round, o: THREE.Object3D, par: THREE.Object3D) {
  o.getWorldPosition(r.feet)
  r.fwd.set(Math.sin(r.yaw), 0, Math.cos(r.yaw)).transformDirection(par.matrixWorld).setY(0).normalize()
  r.left.crossVectors(UP, r.fwd).normalize()
}
/** (item 1811, the world's) a candle's foot in a hand of his whose palm's at `palm` */
const footIn = (r: Round, palm: THREE.Vector3, g: { out: number; down: number }, out: THREE.Vector3) =>
  out.copy(palm).addScaledVector(r.fwd, g.out).addScaledVector(UP, -g.down)
/** (item 1820) how far up a spare candle on the shelf his hand's on it as he takes it (over the open pack's side) */
const SPARE_GRIP = 0.12
/** (item 1820) the spare candle he takes off the stock room's shelf (dining/spareCandles): the next one's foot (the world's), if it's within reach
 * before him as he faces in from the doorway (`me`: where he stands, the world's); null, none (or the shelf's been moved off) */
function spareBy(r: Round, par: THREE.Object3D, me: THREE.Vector3) {
  const w = r.fetch!.on, foot = new THREE.Vector3()
  if (!SPARE_CANDLES.next?.(foot)) return null
  V1.set(w[0].x - w[1].x, 0, w[0].z - w[1].z).transformDirection(par.matrixWorld).setY(0).normalize()
  V2.crossVectors(UP, V1).normalize()
  V3.copy(foot).sub(me)
  const ahead = V3.dot(V1), side = Math.abs(V3.dot(V2))
  return ahead > 0.3 && ahead < 1 && side < 0.45 && V3.y > 0.5 && V3.y < 1.35 ? foot : null
}
/** (item 1811) how far through a stretch [from, till] a share of the whole is, eased */
const part = (k: number, [a, b]: readonly [number, number]) => ease((k - a) / (b - a))
/** (item 1811) whether the stock room's doorway's free for him: the stock keeper in at his own place, or out past his spot on the aisle, or not about; none
 * of the floor's staff in its lane */
// (item 1977: nor with a supplier's driver in it with his boxes)
const storeFree = (now: number) => (now - STORE_PASS.at > 400 || STORE_PASS.stay) && !LANE_TAKEN.staff && !vanInLane()

/** the matchbox (red card), shared, and the match (candleParts'): each held in his hand as his figure's own while it's out */
const BOX_GEO = new THREE.BoxGeometry(0.3, 0.028, 0.075).translate(MATCH.boxIn, 0, 0)
const BOX_MAT = new THREE.MeshToonMaterial({ color: '#b2402f' })

export const LanternRound = memo(function LanternRound() {
  const scene = useThree((s) => s.scene)
  const g = useRef<THREE.Group>(null)
  /** (item 1430) his soft shadow: on the step under him, not at his feet (game/staff/doorSteps' overTread) */
  const shade = useRef<THREE.Group>(null)
  const props = useRef<{ box: THREE.Group; match: THREE.Group; flame: THREE.Group } | null>(null)
  /** (item 1811) the new candle in his right hand and the old one's stub in his left (candleWax's, as the lantern's own is drawn), on his figure's group */
  const [fresh, stub] = useMemo(() => {
    const make = () => { const c = candleShape(); c.g.visible = false; sizeCandle(c, CANDLE.h); return c }
    return [make(), make()]
  }, [])
  /** (item 1811) one of them put with its foot at `at` (the world's), upright and as big as the lantern's */
  const inHand = (c: typeof fresh, at: THREE.Vector3 | null) => {
    const o = g.current
    c.g.visible = !!at && !!o
    if (!at || !o) return
    o.updateWorldMatrix(true, false)
    c.g.position.copy(o.worldToLocal(H_AT.copy(at)))
    c.g.scale.setScalar(STONE_CANDLE.palm.k / Math.max(1e-6, o.getWorldScale(V3).x))
  }
  const held = useRef<{ box: THREE.Object3D; match: THREE.Object3D } | null>(null)
  const lastTry = useRef(0)
  /** (item 1843) he'd be off but for what's in his hands: asked for till the next look */
  const waits = useRef(false)
  /** (item 1383) since when his fire's been held for him (ms), and till when it's not to be again */
  const holdFrom = useRef(0), holdRest = useRef(0), holding = useRef(false)
  // (what he holds made once, programs made with the rest as the page loads)
  useEffect(() => {
    const box = new THREE.Group(), match = new THREE.Group(), flame = new THREE.Group()
    box.add(new THREE.Mesh(BOX_GEO, BOX_MAT))
    match.add(new THREE.Mesh(STICK_GEO, STICK_MAT), new THREE.Mesh(HEAD_GEO, HEAD_MAT), flame)
    const outer = new THREE.Mesh(FLAME_GEO, FLAME_MAT), core = new THREE.Mesh(FLAME_GEO, FLAME_CORE_MAT)
    core.scale.setScalar(0.55)
    core.position.y = 0.04
    flame.add(outer, core)
    flame.position.z = MATCH.len + 0.004
    box.visible = false
    match.visible = false
    props.current = { box, match, flame }
    warmLater(box)
    warmLater(match)
    return () => { box.removeFromParent(); match.removeFromParent(); props.current = null; held.current = null }
  }, [])
  // (let go of if he's taken away mid-round: his own figure back at his place, the door and the gate no longer kept for him)
  useEffect(() => {
    const mine = ++ROUND.mounts
    // (item 1796②: once the effects being run together are done with (a hot update runs this one over, cleared up and run again, or mounts
    // the component afresh, in one go): if none's run again, it's gone, and so's his round; else the one run again goes on with it)
    return () => queueMicrotask(() => { if (ROUND.mounts === mine) letGoAll() })
  }, [])
  const letGoAll = () => {
    dropOwnerMeal()
    dropFanRound()
    dropMarketRide()
    dropBoxRound()
    dropOwnerCare()
    dropWallRound()
    leaveDoor(ROUND.current?.front)
    if (ROUND.current) { ownerAway('lantern', false); STONE_CANDLE.beatT = -1; STONE_CANDLE.fresh = false; STONE_CANDLE.beats = LIGHT_BEATS; CAT_PET.coming = false }
    COMMUTERS.delete(WALKER_ID)
    gatesLeft(GATE_TURNS, WALKER_ID)
    ROUND.current = null
    STONE_CANDLE.holdFire = false
    STONE_CANDLE.round = 'none'
    STONE_CANDLE.recall = false
  }
  /** (item 1782) his round dropped where it is (let go of: candleParts' letGoRound, from outside it or held up too long): his figure out there
   * hidden (his own's back at his place), the bar's gate no longer swung for him, nothing in his hands */
  const dropRound = (o: THREE.Object3D) => {
    leaveDoor(ROUND.current?.front)
    ROUND.current = null
    COMMUTERS.delete(WALKER_ID)
    gatesLeft(GATE_TURNS, WALKER_ID)
    STONE_CANDLE.round = 'none'
    o.visible = false
    const ud = o.userData
    ud.holdR = undefined; ud.holdL = undefined; ud.stoop = false
    if (props.current) { props.current.box.visible = false; props.current.match.visible = false }
    inHand(fresh, null); inHand(stub, null)
  }
  /** (item 1811) his way home from where he is in the shop, on his way for a new candle or with it: out of the stock room first if he's in it, then by whichever
   * of the bar's gates is nearer, round all that's there (BOSS_BED.home); null with none found */
  const homeFrom = (r: Round) => {
    const par = g.current?.parent, fr = BOSS_BED.frame, f = r.fetch
    if (!par || !fr || !BOSS_BED.home || !f) return null
    par.updateWorldMatrix(true, false)
    fr.updateWorldMatrix(true, false)
    const here = new THREE.Vector3(), go = new THREE.Vector3()
    along(r.pts, r.cum, r.d, here, go)
    // (in it, or in its doorway: out by the spot before it)
    const inIt = r.phase === 'take' || (r.phase === 'fetch' ? r.d > f.front : r.d < f.out)
    const out = !inIt ? [] : r.phase === 'fetch' ? cameBy(r).slice(0, r.d > f.door ? 3 : 2) : r.phase === 'take' ? f.on.slice(0, 3) : aheadOf(r).slice(0, r.d < f.out * 0.5 ? 3 : 2)
    const from = out.length ? out[out.length - 1] : here
    const way = BOSS_BED.home(fr.worldToLocal(par.localToWorld(from.clone())), r.homeFr.clone())
    if (!way || way.length < 2) return null
    const pts = way.map((p) => par.worldToLocal(fr.localToWorld(p.clone())))
    return out.length ? [...out.map((p) => p.clone()), ...pts.slice(1)] : pts
  }
  /** (item 1782) the player's hand at the lantern while he's on his way out to it: back home from where he is, along the way he came as far as
   * his way out from his place and back along that (over to a cat: home once he's done with it); a word as he turns; the kitchen no longer
   * waiting on him, not out to it again for a while (the player's to light it) */
  const turnBack = (r: Round, now: number) => {
    STONE_CANDLE.recall = false
    if (r.phase === 'fetch' || r.phase === 'take' || r.phase === 'go') {
      const to = r.home.slice().reverse()
      // (item 1811: in the shop still, for a candle or with one, not yet on his way out as ever: home from there. None found: back the way he came)
      const inShop = !!r.fetch && (r.phase !== 'go' || r.d < r.fetch.join)
      const came = cameBy(r), pts = (inShop && (homeFrom(r) ?? (r.phase === 'fetch' ? came : null))) || (joinWays(came, to) ?? joinWays(came.slice(0, 1), to, Infinity))
      const o = g.current
      if (o) o.userData.stoop = false
      r.pts = pts && pts.length > 1 ? pts : to
      r.cum = runOf(r.pts)
      r.d = 0
      r.phase = 'back'
    } else if ((r.phase === 'toPet' || r.phase === 'pet') && r.after === 'go') r.after = 'back'
    else return
    STONE_CANDLE.round = 'back'
    STONE_CANDLE.fresh = false
    STONE_CANDLE.beats = LIGHT_BEATS
    STONE_CANDLE.holdFire = false
    STONE_CANDLE.restUntil = now + ROUND_REST_MS
    STAFF_SAY.say('owner', CANDLE_RECALL)
  }
  /** (item 1680) done with the cat (or it's gone off): on with his round from where he is, out to the lantern still or home, back along the
   * way he came over to it as far as that way */
  const petDone = (r: Round) => {
    CAT_PET.coming = false
    r.petted = true
    const o = g.current
    if (o) { o.userData.stoop = false; o.userData.armOut = false; o.userData.lay = 0 }
    const to = r.after === 'go' ? r.home : r.home.slice().reverse()
    const came = r.phase === 'pet' ? r.pts.slice().reverse() : cameBy(r)
    // (never off the way: failing that, straight to the nearest of it)
    const pts = joinWays(came, to) ?? joinWays(came.slice(0, 1), to, Infinity)
    r.phase = r.after
    r.pts = pts && pts.length > 1 ? pts : to
    r.cum = runOf(r.pts)
    r.d = 0
  }
  useFrame((_, delta) => {
    // (item 1820: the one in his hand's gone from the shelf, dining/spareCandles)
    SPARE_CANDLES.out = !!ROUND.current?.has
    const o = g.current, par = o?.parent
    if (!o || !par) return
    const dt = tick(delta), now = performance.now()
    // (item 1782: his round heard of by the lantern each frame it's going, in developer mode too (it stands still there))
    if (ROUND.current) STONE_CANDLE.roundFrame = STONE_CANDLE.frames
    if (getEdit().on) return
    let r = ROUND.current
    // (item 2032: a rare fish off his fire carried round to the bar, and had there)
    if (!r && ownerMeal(o, par, dt, now, scene, shade.current)) return
    // (item 2032: off to the market on his scooter, and home again: this figure of him, none of the rest meanwhile)
    if (!r && marketRide(o, par, dt, now, scene, shade.current)) return
    // (item 1884: his round to the wall fan, this figure of him out for it: none to the lantern meanwhile)
    if (!r && fanRound(o, par, dt, now, scene, shade.current)) return
    // (item 1999: and out to what a van's brought, to sign for it and carry it in)
    if (!r && boxRound(o, par, dt, now, scene, shade.current)) return
    // (item 1972: and his round to the rice-ball counter, with no cook in to see to it)
    if (!r && ownerCare(o, par, dt, now, scene, shade.current)) return
    // (item 2034: and to the wall by the way in with what's come for it, the shop shut)
    if (!r && wallRound(o, par, dt, now, scene, shade.current)) return
    // (item 1782: let go of from outside it (the lantern found nothing of it going): dropped where it is)
    if (r && r.gen !== STONE_CANDLE.letGo) { dropRound(o); r = null }
    if (r) {
      r.age += dt
      atStacks(WALKER_ID, o.getWorldPosition(W_AT))
      // (item 1782: the player's hand at it while he's on his way out to it: he turns back)
      // (item 1811: only as it lights it: its door opened to look in, or to see the burnt-down candle he's bringing a new one for, he comes on)
      if (STONE_CANDLE.recall || (STONE_CANDLE.hand.t >= 0 && STONE_CANDLE.hand.beats === HAND_LIGHT && stageOf(r) === 'way')) turnBack(r, now)
      STONE_CANDLE.round = stageOf(r)
      STONE_CANDLE.roundAge = r.age
      STONE_CANDLE.roundFetch = !!r.fetch
      // (item 1836: the doors opened with him out at it: nothing put on his fire from then till he's back, as when he sets out with them open)
      if (SHOP.open && !r.open) STONE_CANDLE.holdFire = true
      r.open = SHOP.open
      // (item 1782: held up somewhere for good, let go of, he's back at his place; his beats on while he's not at it, off)
      const why = roundStuck(roundWatch())
      if (why === 'long') {
        if (import.meta.env.DEV) console.warn(`[lantern round] let go of: ${r.phase} ${r.age.toFixed(1)} s out, ${r.d.toFixed(2)} of ${r.cum[r.cum.length - 1]?.toFixed(2)} along`)
        letGoRound(now)
        dropRound(o)
        r = null
      } else if (why === 'beats') STONE_CANDLE.beatT = -1
    } else {
      STONE_CANDLE.round = 'none'
      STONE_CANDLE.recall = false
      // (item 1782: something of a round left holding him out, or his beats on, with none going: let go of)
      letGoIfGone(now)
    }
    if (!r) {
      o.visible = false
      // (once in a while: whether it wants lighting, and whether he may go now)
      if (now - lastTry.current < 400) { if (waits.current) ownerWaited('lantern'); return }
      lastTry.current = now
      waits.current = false
      // (item 1965: since the doors opened, by the game's time)
      const c = getClock(), open = SHOP.open, closing = SHOP.leaving || SHOP.closing, sinceOpen = (now - SHOP.openedAt) * GAME_SPEED.value
      // (item 1652: due, and something to light it with: a match, and a spare if it's burnt down (lightPlan); without, his fire's not held for
      // him and he doesn't go)
      // (item 1782: not for a while after he's turned back for the player's hand at it, or his round's been let go of: the player's to light)
      // (item 1965: from a little before the dusk, for it to be lit as that comes)
      const dueNow = goesOut(c.day, c.minute, STONE_CANDLE.candle) && (STONE_CANDLE.force || now >= STONE_CANDLE.restUntil)
      const plan = dueNow ? lightPlan(STONE_CANDLE.candle, c.day, goMinute(c.minute), stockOf(CANDLE_ID), stockOf(MATCH_ID)) : null
      // (item 1811: or the player's asked him for a new candle: gone for as soon as he can, whatever the hour, as one kept waiting too long)
      const asked = STONE_CANDLE.ask ? changePlan(STONE_CANDLE.candle, c.day, c.minute, stockOf(CANDLE_ID), stockOf(MATCH_ID)) : null
      if (!asked) STONE_CANDLE.ask = false
      const due = (dueNow && !!plan?.ok) || !!asked, late = overdue(c.minute) || !!asked
      // (free to go but for his fire: its window and his way out known, at his place, on nothing else)
      const canGo = STONE_CANDLE.win.ok && !!BOSS_BED.cat && !!BOSS_BED.frame && ownerFree('lantern') && OWNER_OUT.by === null && !bossAway()
        && !BOSS_TASTE.at && !BOSS_DRINK.at && now - OWNER_AT.hereAt <= 600 && !HOOD_DUTY.wait && !byLantern() && (late || !carrying())
      // (item 1383: kept waiting too long with the doors open, his fire's let clear for him to go, nothing more put on it; never for longer
      // than HOLD_MS at a stretch, then let be a while)
      const hold = holdsFire({ open, closing, due, overdue: late, canGo, out: false }) && now >= holdRest.current
      if (hold && !holding.current) holdFrom.current = now
      holding.current = hold
      if (hold && now - holdFrom.current > HOLD_MS) { holding.current = false; holdRest.current = now + HOLD_REST_MS }
      // (item 1999: or for him to carry in what's been left by the front door too long, no stock keeper in: boxRound)
      STONE_CANDLE.holdFire = holding.current || clearForBoxes()
      // (item 1652: nothing to light it with: he'd have set out now, and says why he doesn't, once a night)
      if (dueNow && plan && !plan.ok && !asked && !STONE_CANDLE.force) {
        const night = nightOf(c.day, goMinute(c.minute)) ?? -1
        if (canGo && STONE_CANDLE.hand.t < 0 && STONE_CANDLE.lackNight !== night && mayGoOut({ open, closing, free: CAT_FEED.free && !CAT_FEED.coming,
          atFire: atHearth(), onFire: OWNER_GRILL.over, onBoard: OWNER_GRILL.raw, sinceOpen, overdue: late })) {
          STONE_CANDLE.lackNight = night
          STAFF_SAY.say('owner', plan.lack === 'match' ? CANDLE_NO_MATCH : CANDLE_NO_CANDLE)
        }
        return
      }
      // (item 1965: what lies ready on his board for him, not the orders still in their stores: with the first of those in at half past four, he'd nothing in his hands till a quarter past five and stayed)
      // (item 1388: not while the player's hand is at it; item 1811: its door left open on a burnt-down candle, he may: he's to bring a new one)
      const left = minsLeft(STONE_CANDLE.candle, absMin(c.day, c.minute)), handAt = STONE_CANDLE.hand.t >= 0 && !(left <= 0 && STONE_CANDLE.hand.beats === HAND_OPEN)
      if (!canGo || !BOSS_BED.cat || !BOSS_BED.frame || (!STONE_CANDLE.force && !due) || handAt) return
      if (!STONE_CANDLE.force && !mayGoOut({ open, closing, free: CAT_FEED.free && !CAT_FEED.coming, atFire: atHearth(),
        onFire: OWNER_GRILL.over, onBoard: OWNER_GRILL.raw, sinceOpen, overdue: late })) return
      const boss = scene.getObjectByName('BossFollow')
      if (!boss) return
      // (his way: from where he stands at his place, out the way he goes to a cat at the door, to where he stands at the window)
      const fr = BOSS_BED.frame, win = STONE_CANDLE.win
      fr.updateWorldMatrix(true, false)
      par.updateWorldMatrix(true, false)
      boss.updateWorldMatrix(true, false)
      const home = boss.getWorldPosition(new THREE.Vector3())
      const stand = S_W.copy(win.mid).addScaledVector(win.out, STAND.out).addScaledVector(win.side, STAND.side)
      // (item 1811: a new one to be put in: by the stock room first, and from there round by the aisles onto this way out where it turns to the door. (Before
      // his way out: what's by his hands along it is that one's, staff/ownerWay's))
      const change = !!asked || (!!plan?.ok && plan.fresh)
      const store = change && BOSS_BED.store ? BOSS_BED.store(fr.worldToLocal(home.clone())) : null
      const way = BOSS_BED.cat(fr.worldToLocal(home.clone()), stand.clone(), CAT_FEED.groundW)
      if (!way || way.length < 2) return
      // (item 1843: what's in his hands put down first, his tongs on their rest. Asked for once there's a way to go: with none he'd have put them down and taken
      // them up again and again)
      if (!ownerReady('lantern')) { waits.current = true; return }
      const mineOf = (p: THREE.Vector3) => par.worldToLocal(fr.localToWorld(p.clone()))
      const pts = way.map(mineOf)
      let first = pts, fetch: Round['fetch'] = null
      if (store) {
        const to = store.to.map(mineOf), on = store.on.map(mineOf), end = on[on.length - 1], at = runOf(to), out = runOf(on)
        let j = 0
        for (let i = 1; i < pts.length; i++) if (pts[i].distanceToSquared(end) < pts[j].distanceToSquared(end)) j = i
        fetch = { on: [...on, ...pts.slice(j + 1).map((p) => p.clone())], front: at[to.length - 3], door: at[to.length - 2], out: out[2], join: out[on.length - 1],
          waited: 0, inside: false }
        first = to
      }
      const cum = runOf(first)
      // (which way he faces at his place, and toward the window, in this frame)
      const homeYaw = facing(boss, par)
      L_A.copy(stand); L_B.copy(win.wick); par.worldToLocal(L_A); par.worldToLocal(L_B)
      const winYaw = Math.atan2(L_B.x - L_A.x, L_B.z - L_A.z)
      // (item 1811: no way to the stock room (none in the shop): a new one in his hand from his place)
      r = ROUND.current = { phase: fetch ? 'fetch' : 'go', pts: first, cum, d: 0, t: 0, yaw: homeYaw, homeYaw, winYaw, feet: new THREE.Vector3(),
        fwd: new THREE.Vector3(), left: new THREE.Vector3(), said: false, lit: false, heard: 0, home: pts, homeFr: fr.worldToLocal(home.clone()), petted: false,
        after: 'go', petLook: 0, petYaw: 0, stroke: -1, fetch, has: change && !fetch, spare: null, front: null, age: 0, gen: STONE_CANDLE.letGo }
      STONE_CANDLE.force = false
      STONE_CANDLE.roundFetch = !!fetch
      // (item 1782: on his way out to it, as the lantern knows it from now)
      STONE_CANDLE.round = 'way'
      STONE_CANDLE.roundAge = 0
      STONE_CANDLE.roundFrame = STONE_CANDLE.frames
      // (item 1388: a new one in if what's left wouldn't burn till daybreak; item 1652: and there's a spare to put in, changed before he takes his
      // matches out)
      STONE_CANDLE.fresh = change
      STONE_CANDLE.beats = asked ?? (change ? LIGHT_FRESH : LIGHT_BEATS)
      ownerAway('lantern', true)
      STONE_CANDLE.holdFire = holdsFire({ open, closing, due, overdue: late, canGo, out: true })
      r.open = open
      STAFF_SAY.say('owner', fetch ? (left > 0 ? CANDLE_FETCH_SHORT : CANDLE_FETCH) : open ? CANDLE_GO_OPEN : CANDLE_GO)
      o.position.copy(first[0])
      o.rotation.set(0, homeYaw, 0)
    }
    o.visible = true
    const ud = o.userData
    ud.trayDown = true
    // (what he holds put in his hands once his figure's drawn: each at its palm, sized to the world)
    if (!held.current && props.current) {
      const hr = o.getObjectByName('BossHandR'), hl = o.getObjectByName('BossHandL')
      if (hr && hl) {
        const at = (bone: THREE.Object3D, thing: THREE.Object3D) => {
          thing.position.copy(drawnCentre(o, bone))
          bone.add(thing)
          bone.updateWorldMatrix(true, false)
          thing.scale.setScalar(1 / Math.max(1e-6, bone.getWorldScale(V3).x))
        }
        at(hr, props.current.match)
        at(hl, props.current.box)
        held.current = { box: props.current.box, match: props.current.match }
      }
    }
    // (item 1680: out of the door with a cat out on the street near enough (the shop not busy, none stroked yet this round): over to it on his
    // way, back along the way he came as far as the way out to it (out of the door, along its lane), on along that to beside it; it waits for
    // him. Gone off before he's there (waited too long, taken up), on with his round from where he is)
    // (item 1744: not while a customer's on their way to it or at it: one at a time; item 1811: nor with a candle in his hand)
    if ((r.phase === 'go' || r.phase === 'back') && !r.has && !r.petted && !CAT_PET.coming && now - r.petLook > 250 && BOSS_BED.cat && BOSS_BED.frame) {
      r.petLook = now
      o.updateWorldMatrix(true, false)
      const me = o.getWorldPosition(V1)
      CAT_PET.boss.copy(me)
      const dist = Math.hypot(CAT_PET.at.x - me.x, CAT_PET.at.z - me.z)
      if (petWanted({ out: floorWay(r.pts, r.d) < 0, petted: r.petted, catOk: CAT_PET.ok, dist, open: SHOP.open, seats: SEATS_TAKEN.size,
        held: STONE_CANDLE.holdFire, feeding: CAT_FEED.call || CAT_FEED.coming || CAT_FEED.down })) {
        const fr = BOSS_BED.frame, way = BOSS_BED.cat(r.homeFr.clone(), CAT_PET.stand.clone(), CAT_FEED.groundW)
        fr.updateWorldMatrix(true, false)
        const to = way && way.length > 1 ? way.map((p) => par.worldToLocal(fr.localToWorld(p.clone()))) : null
        // (back toward his place: the way he's come, out; the rest of his way, on his way back in)
        const pts = to && joinWays(r.phase === 'go' ? cameBy(r) : aheadOf(r), to)
        if (pts && pts.length > 1) {
          r.after = r.phase === 'go' ? 'go' : 'back'
          r.phase = 'toPet'; r.pts = pts; r.cum = runOf(pts); r.d = 0; r.stroke = -1
          CAT_PET.coming = true; CAT_PET.gone = false; CAT_PET.visit = CAT_FEED.visits; CAT_PET.guest = -1
        } else r.petted = true
      }
    }
    if (r.phase === 'toPet' || r.phase === 'pet') {
      CAT_PET.boss.copy(o.getWorldPosition(V1))
      if (CAT_PET.gone || !CAT_PET.coming) petDone(r)
    }
    if (r.phase === 'fetch' || r.phase === 'go' || r.phase === 'back' || r.phase === 'toPet') {
      // (walking: an unhurried walk, the gate and the door kept for him)
      const len = r.cum[r.cum.length - 1]
      // (item 1493: his turn at the first gate, as the boss's own (staff/Boss): while someone else is going through it he's stood
      // FIRST_GATE.hold short of its line till they're by, out of the swing of the leaf they push open toward him; they wait for him; item 1687:
      // and a body behind any of them waiting for it before him on his side, ownerHands' waitLag)
      const wsc = par.getWorldScale(TURN_WS).x || 1
      let pace = 1, hold = Infinity, atLeaf: AtGate | null = null
      if (firstLineIn(par, wsc) && crossingAhead(r.pts, r.cum, FIRST_LINE, r.d, wsc, TURN_CROSS)) {
        const to = TURN_CROSS.to - waitLag(TURN_CROSS.side, TURN_CROSS.to)
        if (!gateGo(GATE_TURNS[0], WALKER_ID, to, TURN_CROSS.side, now / 1000, dt, BOSS_TURN)) { pace = turnPace(to); hold = r.d + (to - FIRST_GATE.hold) / wsc }
      // (item 1811: at the side counter's, on his way to the stock room, as any of the crew at it (guestbar's gatesGo): stood where he is till it's his)
      } else if (secondLineIn(par, wsc) && crossingAhead(r.pts, r.cum, SECOND_LINE, r.d, wsc, TURN_CROSS)) {
        if (!gateGo(GATE_TURNS[1], WALKER_ID, TURN_CROSS.to, TURN_CROSS.side, now / 1000, dt)) hold = r.d
        // (item 2026: from the floor he draws it open, a step up to it and back again)
        else { const at = atGate(1, o, TURN_CROSS.to / GRILL_SCALE, TURN_CROSS.side, dt, TURN_CROSS.side < 0 ? byLine(o.position, r.yaw, SECOND_LINE[0], GRILL_SCALE / wsc) : undefined); if (at.hold) { hold = r.d; atLeaf = at } else pace = 1 - at.ease }
      } else gatesLeft(GATE_TURNS, WALKER_ID)
      // (item 1811: the stock room's doorway his to go in at: waited for just out of the gate, the stock keeper asked to stay in at his place meanwhile; his
      // till he's out of it again)
      const f = r.phase === 'fetch' ? r.fetch : null, onAgain = r.phase === 'go' && r.fetch && r.d < r.fetch.out + STORE.clear
      if (f) {
        const stop = f.front - STORE.back
        if (f.front - r.d < STORE.near) STORE_PASS.boss = now + 600
        if (!f.inside && r.d >= stop - 0.02) {
          if (storeFree(now) || f.waited > STORE.most) f.inside = true
          else f.waited += dt
        }
        if (!f.inside) hold = Math.min(hold, stop)
      }
      if (f?.inside || onAgain) { LANE_TAKEN.ownerAt = now; STORE_PASS.boss = now + 600 }
      // (item 2029: at the bar's gate and by the front door, one way at a time with those carrying in what's been left there)
      if (!f && r.phase !== 'toPet' && !ownerMayGo(o.getWorldPosition(W_AT), r.d, dt)) hold = Math.min(hold, r.d)
      // (item 1843: turned to his way first, and on along it as he comes round to it: how he's turned held to how fast anyone turns now (commuteWalk's
      // turnEase), and at full pace from the first frame he'd have set off backward)
      // (item 2026: the front door by his own hand, there and back: it had slid open for him by itself. His candle in his left, it's his right that does it)
      DOOR_HOW.free = r.has ? 1 : undefined
      r.front = doorOnWay(r.front, FRONT, o, r.pts, r.d, dt, DOOR_HOW)
      if (r.front) hold = Math.min(hold, r.d + r.front.hold / r.front.per)
      along(r.pts, r.cum, r.d, W_AT, W_GO)
      if (W_GO.lengthSq() > 1e-10) pace *= setOffPace(Math.atan2(W_GO.x, W_GO.z) - r.yaw, r.d * wsc)
      const d0 = r.d
      r.d = Math.min(len, r.d + SPEED * dt * pace)
      if (d0 <= hold) r.d = Math.min(r.d, hold)
      along(r.pts, r.cum, r.d, o.position, W_GO)
      r.off ??= { x: 0, z: 0 }
      if (atLeaf) standsAt(r.off, o.position, SECOND_LINE[0], GRILL_SCALE / wsc, atLeaf); else backOnWay(r.off, o.position, GRILL_SCALE / wsc, dt)
      doorPlace(r.front, par, o.position)
      // (its noren aside as he goes in under it, and out)
      const norenAt = f ? f.door : onAgain ? r.cum[1] : Infinity
      if (Math.abs(r.d - norenAt) < STORE.noren) { STORE_STATE.owner = now; STORE_STATE.ownerDir = f ? 1 : -1 }
      // (item 1430: upright over the genkan's step and the door's, from the aisle on)
      ud.onSteps = ease((o.position.z - STEPS.from) / STEPS.over)
      // (turned along his way only while he's on it: at its end, still turned toward its last stretch each frame as well as back to the
      // way he faced at his place, the two pulled him about half way between and held him there; home, he was never turned near enough
      // to be done, and stood there his job still 'lantern' (his fire waiting on him) till a frame a tenth of a second long turned him all
      // the way at once: 12 minutes shut, an hour open, tests/e2e/_candleflow1365.mjs)
      const there = r.d >= len - 1e-4
      const toLeaf = atLeaf ? facesGate(SECOND_LINE[0]) : doorYaw(r.front, par)
      if (!there && (toLeaf !== null || W_GO.lengthSq() > 1e-10)) r.yaw = turnEase(r.yaw, toLeaf ?? Math.atan2(W_GO.x, W_GO.z), dt)
      o.rotation.set(0, r.yaw, 0)
      // (item 1457: up onto the kitchen's dais and down off it as his round bottom has him, turned as he is now (onFloor); his soft shadow on the floor under
      // him while his middle's off it, as on the step under him by the door)
      const over = Math.max(overTread(o.position.z, o.position.y), onFloor(par, r, o.position, dt, ud.ownerPose as OwnerPose | undefined))
      if (shade.current) { shade.current.position.y = -over / STAFF_SCALE; shade.current.scale.setScalar(shadeSize(over)) }
      o.updateWorldMatrix(true, false)
      doorHands(o, r.front, DOOR_PIN, drawnCentre)
      const me = o.getWorldPosition(W_AT), c = COMMUTERS.get(WALKER_ID)
      if (c) { c.go.copy(W_GO).transformDirection(par.matrixWorld).setY(0); c.p.copy(me) } else COMMUTERS.set(WALKER_ID, { p: me.clone(), go: new THREE.Vector3() })
      if (there) {
        if (r.phase === 'toPet') {
          // (item 1680: beside it: turned to it, crouching to it)
          r.phase = 'pet'; r.t = 0; COMMUTERS.delete(WALKER_ID); gatesLeft(GATE_TURNS, WALKER_ID)
          L_A.copy(CAT_PET.at); par.worldToLocal(L_A)
          r.petYaw = Math.atan2(L_A.x - o.position.x, L_A.z - o.position.z)
          r.feet.copy(me)
          r.fwd.set(Math.sin(r.petYaw), 0, Math.cos(r.petYaw)).transformDirection(par.matrixWorld).setY(0).normalize()
          r.left.crossVectors(UP, r.fwd).normalize()
        } else if (r.phase === 'fetch') {
          r.phase = 'take'; r.t = 0; COMMUTERS.delete(WALKER_ID); gatesLeft(GATE_TURNS, WALKER_ID)
          r.spare = spareBy(r, par, me)
        } else if (r.phase === 'go') {
          r.phase = 'light'; r.t = 0; COMMUTERS.delete(WALKER_ID); gatesLeft(GATE_TURNS, WALKER_ID)
          // (item 1782: at its window from now, as the lantern knows it: a click's his till he's done)
          STONE_CANDLE.round = 'at'
          // (where he stands at it and which way he'll face, the world's: his hands' own places are from these)
          r.feet.copy(me)
          r.fwd.set(Math.sin(r.winYaw), 0, Math.cos(r.winYaw)).transformDirection(par.matrixWorld).setY(0).normalize()
          r.left.crossVectors(UP, r.fwd).normalize()
        }
        else {
          // (home: turned back the way he faced at his place, and his own figure there again)
          // (item 1843: the way that one faces now, as on the floor's jobs (item 1386): it goes on with what it's at while he's out, and he came home facing as
          // he'd set out and was seen turned right round from it the next frame)
          const own = OWNER_OUT.own as THREE.Object3D | null | undefined, to = own ? facing(own, par) : r.homeYaw
          r.turned = (r.turned ?? 0) + dt
          r.yaw = turnEase(r.yaw, to, dt)
          o.rotation.set(0, r.yaw, 0)
          if (Math.abs(Math.atan2(Math.sin(to - r.yaw), Math.cos(to - r.yaw))) < 0.05 || r.turned > HOME_TURN) {
            ROUND.current = null
            COMMUTERS.delete(WALKER_ID)
            gatesLeft(GATE_TURNS, WALKER_ID)
            ownerAway('lantern', false)
            STONE_CANDLE.holdFire = false
            STONE_CANDLE.round = 'none'
            o.visible = false
          }
        }
      }
      ud.holdR = undefined; ud.holdL = undefined; ud.stoop = false
      if (props.current) { props.current.box.visible = false; props.current.match.visible = false }
      // (item 1811: his hands before him in at the stock room's doorway and out of it, the one up at its noren; the new candle in his right on his way)
      inHand(stub, null)
      const goesIn = !!f && r.d > f.front - STORE.hands, comesOut = r.phase === 'go' && !!r.fetch && r.d < r.fetch.out + STORE.hands
      if (o.visible && (goesIn || comesOut || r.has)) {
        stands(r, o, par)
        if (goesIn) { ud.holdL = mine(r, HAND.noren, L_HAND); ud.holdR = mine(r, HAND.steady, R_HAND) }
        else {
          if (r.has) ud.holdL = mine(r, HAND.box, L_HAND)
          if (comesOut) ud.holdR = mine(r, HAND.norenOut, R_HAND)
        }
      }
      inHand(fresh, r.has && o.visible ? footIn(r, L_HAND, GRIP.fresh, FOOT) : null)
      return
    }
    if (r.phase === 'take' && r.fetch) {
      // ---- (item 1811) in at the spares' shelf: his left hand on it, a bow to it, his right out to it and back before him with a new candle, and round to
      // the doorway; on with it to the lantern
      r.t += dt
      LANE_TAKEN.ownerAt = now; STORE_PASS.boss = now + 600
      const k = r.t / TAKE.s, w = r.fetch.on, inYaw = Math.atan2(w[0].x - w[1].x, w[0].z - w[1].z)
      r.yaw = inYaw + Math.PI * part(k, TAKE.turn)
      o.rotation.set(0, r.yaw, 0)
      stands(r, o, par)
      // (item 1820: the one he takes is the one drawn on the shelf, his hand on its upper part, over the open pack's side; let down through his
      // hand to where he carries it as he brings it back before him)
      const back = part(k, TAKE.back)
      if (r.spare) GRAB.copy(r.spare).addScaledVector(r.fwd, -GRIP.fresh.out).addScaledVector(UP, SPARE_GRIP)
      else mine(r, HAND.take, GRAB)
      if (!r.has && k >= TAKE.has) { r.has = true; boxSetSound(GRAB) }
      // (item 1820: the shelf's as high as his chin: no bow to it)
      ud.stoop = !r.spare && k > 0.06 && k < TAKE.back[1] - 0.08 ? TAKE_BOW : false
      mine(r, HAND.noren, L_HAND).lerp(GRAB, part(k, TAKE.to)).lerp(mine(r, HAND.box, V2), back)
      ud.holdL = L_HAND
      ud.holdR = mine(r, HAND.steady, R_HAND).lerp(mine(r, HAND.norenOut, V1), part(k, TAKE.turn))
      const down = r.spare ? SPARE_GRIP + (GRIP.fresh.down - SPARE_GRIP) * back : GRIP.fresh.down
      inHand(fresh, r.has ? footIn(r, L_HAND, { out: GRIP.fresh.out, down }, FOOT) : null)
      if (k >= 1) { r.phase = 'go'; ud.stoop = false; r.pts = r.fetch.on; r.cum = runOf(r.pts); r.d = 0 }
      return
    }
    if (r.phase === 'pet') {
      // ---- (item 1680) beside the cat: a look at it, crouched down to it, his right hand out to its head, PET_STROKES strokes from its head
      // along its back to between its shoulders (lifted back over it to its head), his hand back by his knee, a moment there, up again; on
      // with his round
      r.t += dt
      const t = r.t, b = petBeat(t)
      r.yaw = turnEase(r.yaw, r.petYaw, dt, 6)
      o.rotation.set(0, r.yaw, 0)
      ud.stoop = petCrouch(t) > 0.15 ? PET_KNEEL : false
      ud.armOut = true
      // (item 1893: and his hand flat on its fur, not hung square off his arm's end)
      ud.lay = b.beat === 'reach' ? b.k : b.beat === 'stroke' ? 1 : b.beat === 'back' ? 1 - b.k : 0
      P_HEAD.copy(CAT_PET.head).addScaledVector(UP, PET_UP_HEAD)
      P_BACK.copy(CAT_PET.back).addScaledVector(UP, PET_UP_BACK)
      if (b.beat === 'reach') ud.holdR = R_HAND.copy(P_HEAD)
      else if (b.beat === 'stroke') {
        const n = b.k * PET_STROKES, s = Math.min(PET_STROKES - 1, Math.floor(n)), h = strokeHand(n - s)
        ud.holdR = R_HAND.copy(P_HEAD).lerp(P_BACK, h.along).addScaledVector(UP, PET_LIFT * h.lift)
        if (s !== r.stroke) {
          r.stroke = s
          // (it pushes its head up into his hand at the first stroke and the last: a chirp, its hearts up; his fond word at the first)
          if (s === 0 || s === PET_STROKES - 1) CAT_PET.petAt = now
          if (s === 0) STAFF_SAY.say('owner', CAT_PET_SAY)
        }
      } else if (b.beat === 'back' || b.beat === 'linger') ud.holdR = mine(r, PET_KNEE, R_HAND)
      else ud.holdR = undefined
      ud.holdL = undefined
      if (t >= petLen()) petDone(r)
      return
    }
    // ---- at the lantern, beat by beat
    r.t += dt
    const t = r.t, win = STONE_CANDLE.win, beats = STONE_CANDLE.beats
    STONE_CANDLE.beatT = t
    r.yaw = turnEase(r.yaw, r.winYaw, dt, 6)
    o.rotation.set(0, r.yaw, 0)
    // (his hands' places, the world's: his own before him, and at the window)
    mine(r, HAND.lower, LOWER)
    mine(r, HAND.box, BOX_AT)
    mine(r, HAND.pick, PICK)
    mine(r, HAND.flourish, FLOURISH)
    EDGE_AT.copy(win.edge).addScaledVector(win.out, HAND.off + HAND.shut * (1 - doorOpenAt(t, beats)))
    SWAP_AT.copy(win.mid).addScaledVector(win.out, SWAP_HAND.out).addScaledVector(UP, -SWAP_HAND.down)
    SWAP_R.copy(SWAP_AT).addScaledVector(win.side, SWAP_HAND.side)
    SWAP_AT.addScaledVector(win.side, -SWAP_HAND.side)
    mine(r, HAND.pocket, POCKET)
    // (the match points in at the window: its world turn, where his palm's to be for its head to be at the wick, and drawn straight back out
    // from there, its head just out of the window)
    POINT.copy(win.out).negate().addScaledVector(UP, MATCH.up).normalize()
    WICK_AT.copy(win.wick).addScaledVector(POINT, -(MATCH.len + 0.004))
    DRAWN.copy(WICK_AT).addScaledVector(win.out, MATCH.pull)
    const b = lightBeat(t, beats)
    // (item 1388: its door's creak as he swings it open, the match's rasp and flare as he strikes it, the door's knock as he shuts it)
    if (b) {
      const ev = b.beat === 'open' ? 1 : b.beat === 'strike' && b.k >= 0.5 ? 2 : b.beat === 'close' && b.k >= 0.85 ? 4 : 0
      if (ev && !(r.heard & ev)) {
        r.heard |= ev
        if (ev === 2) matchStrikeSound(win.wick)
        else lanternDoorSound(win.mid, ev === 1)
      }
      // (item 1652: a match from stock as he takes his matches out, the spare candle as he changes the burnt-down one; item 1811: as the new one goes in, the
      // one in the lantern from then on)
      if (b.beat === 'box' && !(r.heard & 8)) { r.heard |= 8; SUPPLIES.take(MATCH_ID, 1) }
      if (b.beat === 'swap' && b.k >= SWAP_NEW && !(r.heard & 16)) {
        r.heard |= 16
        r.has = false
        SUPPLIES.take(CANDLE_ID, 1)
        setCandle(newCandle(STONE_CANDLE.candle))
        STONE_CANDLE.fresh = false
        STONE_CANDLE.ask = false
      }
    }
    // (item 1811: changing it: the stub in his left hand from out of the window till it's put by at his side; the new one in his right till it's at the window)
    const sw = b?.beat === 'swap' ? b.k : -1
    let right = true, left = false
    if (!b || (b.beat === 'stoop' && b.k < 0.4) || (b.beat === 'rise' && b.k >= 0.45)) right = false
    else if (b.beat === 'stoop') R_HAND.copy(LOWER)
    else if (b.beat === 'reach') R_HAND.copy(LOWER).lerp(EDGE_AT, ease(b.k / 0.7))
    else if (b.beat === 'open') R_HAND.copy(EDGE_AT)
    // (item 1652: at the window's mouth while the candle's changed, and back to the door's edge; item 1811: his left for the stub, down to his side with it, as
    // his right comes up with the new one)
    else if (b.beat === 'swap') R_HAND.copy(EDGE_AT).lerp(SWAP_AT, part(b.k, [0, 0.1])).lerp(POCKET, part(b.k, [0.33, SWAP_NEW - 0.02])).lerp(EDGE_AT, part(b.k, [0.82, 1]))
    else if (b.beat === 'box') { R_HAND.copy(EDGE_AT).lerp(PICK, ease(b.k / 0.6)); left = b.k >= 0.15 || beats === LIGHT_FRESH }
    else if (b.beat === 'strike') {
      left = true
      mine(r, HAND.strikeA, V1); mine(r, HAND.strikeB, V2)
      if (b.k < 0.6) R_HAND.copy(PICK).lerp(V1, ease(b.k / 0.15)).lerp(V2, ease((b.k - 0.15) / 0.45))
      else R_HAND.copy(V2).lerp(FLOURISH, ease((b.k - 0.6) / 0.4))
    } else if (b.beat === 'carry') {
      // (brought up before the window as it's turned to point in, then put in straight to the wick)
      if (b.k < 0.6) R_HAND.copy(FLOURISH).lerp(DRAWN, ease(b.k / 0.6))
      else R_HAND.copy(DRAWN).lerp(WICK_AT, ease((b.k - 0.6) / 0.4))
      left = b.k < 0.5
    } else if (b.beat === 'catch') R_HAND.copy(WICK_AT).addScaledVector(UP, 0.004 * Math.sin(t * 7))
    else if (b.beat === 'shake') {
      // (drawn straight back out, then shaken out there)
      R_HAND.copy(WICK_AT).lerp(DRAWN, ease(b.k / 0.25))
      if (b.k > 0.3) R_HAND.addScaledVector(r.left, 0.035 * Math.sin((b.k - 0.3) * Math.PI * 2 * 4) * (1 - ease((b.k - 0.75) / 0.25)))
    // (item 1811: changed only, it's at the door's edge already)
    } else if (b.beat === 'close') R_HAND.copy(beats === LIGHT_CHANGE ? EDGE_AT : DRAWN).lerp(EDGE_AT, ease(b.k / 0.35))
    else if (b.beat === 'rise') R_HAND.copy(EDGE_AT).lerp(LOWER, ease(b.k / 0.45))
    ud.holdR = right ? R_HAND : undefined
    ud.holdL = left || r.has || sw >= 0 ? L_HAND.copy(BOX_AT) : undefined
    if (sw >= 0) {
      L_HAND.lerp(SWAP_R, part(sw, [0.3, SWAP_NEW - 0.02])).lerp(BOX_AT, part(sw, [0.82, 1]))
      footIn(r, R_HAND, GRIP.stub, STONE_CANDLE.palm.stub)
      footIn(r, L_HAND, GRIP.fresh, STONE_CANDLE.palm.spare)
      sizeCandle(stub, STONE_CANDLE.palm.stubH)
    }
    inHand(fresh, r.has ? footIn(r, L_HAND, GRIP.fresh, FOOT) : null)
    inHand(stub, sw >= STUB_OUT && sw < SWAP_NEW - 0.02 ? STONE_CANDLE.palm.stub : null)
    // (the box and the match: shown while in his hands, the match turned the way it's held, its flame as struck and shaken out)
    if (props.current && held.current) {
      const { box, match, flame } = props.current
      box.visible = boxHeld(t, beats)
      match.visible = matchHeld(t, beats)
      if (match.visible && match.parent) {
        Q_W.setFromUnitVectors(Z_AXIS, matchWay(b, r, M_DIR))
        match.parent.getWorldQuaternion(Q_P)
        match.quaternion.copy(Q_P.invert().multiply(Q_W))
        const f = matchAt(t, beats)
        flame.visible = f > 0.01
        if (flame.visible) {
          flicker(t, 0.7, FL)
          // (its flame upright whatever way the stick points: turned back from the stick's turn to the world's up)
          flame.quaternion.copy(Q_W).invert()
          flame.rotation.z += FL.lean
          flame.scale.set(0.05 * f * FL.w, 0.075 * f * FL.h, 0.05 * f * FL.w)
        }
      }
      if (box.visible && box.parent) {
        // (the box flat before him, its long side across)
        M_LOOK.lookAt(V1.set(0, 0, 0), V2.copy(r.fwd).negate(), UP)
        Q_W.setFromRotationMatrix(M_LOOK)
        box.parent.getWorldQuaternion(Q_P)
        box.quaternion.copy(Q_P.invert().multiply(Q_W))
      }
    }
    // (the wick caught: lit for the night, kept)
    if (!r.lit && caughtAt(t, beats) > 0) {
      r.lit = true
      // (item 1388: lit on what's left, or a new one, from now; seen to for the night. Item 1811: a new one's its own candle by then)
      const c = getClock()
      setCandle(lightCandle(STONE_CANDLE.candle, c.day, c.minute, STONE_CANDLE.fresh))
      STONE_CANDLE.fresh = false
    }
    if (b?.beat === 'rise' && !r.said) { r.said = true; STAFF_SAY.say('owner', beats === LIGHT_CHANGE ? CANDLE_CHANGED : CANDLE_LIT) }
    if (t >= beatsS(beats)) {
      // (done: back the way he came)
      STONE_CANDLE.beatT = -1
      ud.holdR = undefined; ud.holdL = undefined
      r.has = false
      inHand(fresh, null); inHand(stub, null)
      r.phase = 'back'
      STONE_CANDLE.round = 'back'
      // (item 1680: back along his way out from his place, not the way he came over from a cat)
      r.pts = r.home.slice().reverse()
      r.cum = runOf(r.pts)
      r.d = 0
    }
  })
  return (
    <group ref={(o) => {
      const was = g.current
      if (was && was !== o) { KITCHEN_FOLK.delete(was); FIGURES.delete(was) }
      g.current = o
      if (o) { KITCHEN_FOLK.add(o); FIGURES.set(o, 'owner') }
    }} name="owner-floor" scale={STAFF_SCALE} visible={false} userData={{ trayDown: true }}>
      <group ref={shade}><BlobShadow r={0.2} /></group>
      <OwnerWalker />
      <primitive object={fresh.g} />
      <primitive object={stub.g} />
    </group>
  )
})
