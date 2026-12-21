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
// getting there, or something of a round left holding him out with none going, it's let go of (candleParts' letGoRound).
import { memo, useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import {
  LIGHT_BEATS, LIGHT_FRESH, ROUND_REST_MS, beatsS, boxHeld, candleDue, caughtAt, doorOpenAt, holdsFire, lightBeat, lightCandle, lightPlan, matchAt,
  matchHeld, mayGoOut, nightOf, overdue, roundStuck, type LightBeat, type RoundStage,
} from '@/game/world/stoneCandle'
import { CANDLE as CANDLE_ID, MATCH as MATCH_ID } from '@/game/stock/candleStock'
import { OWNER_AT, SHOP, STAFF_SAY } from '@/game/world/shopState'
import { CANDLE_GO, CANDLE_GO_OPEN, CANDLE_LIT, CANDLE_NO_CANDLE, CANDLE_NO_MATCH } from '@/data/candleLines'
import { overTread, shadeSize } from '@/game/staff/doorSteps'
import { type Dais, daisOut } from '@/game/world/daisEdge'
import { VIEW_NOW } from '@/scene/kit/viewNow'
import { tick } from '@/scene/kit/speed'
import { warmLater } from '@/scene/render/Prewarm'
import { BlobShadow } from '@/scene/effects/BlobShadow'
import { getClock } from '@/ui/kit/clockStore'
import { BOSS_BED, CAT_FEED, CAT_PET, FIGURES, KITCHEN_FOLK, OWNER_GRILL, OWNER_OUT, SEATS_TAKEN, SUPPLIES, bossAway, ownerAway, ownerFree } from '@/shops/grill/bar'
import { PET_STROKES, petBeat, petCrouch, petLen, petWanted, strokeHand } from '@/game/world/catPet'
import { CAT_PET_SAY } from '@/data/catPetLines'
import { getEdit } from '@/shops/grill/edit'
import { COMMUTERS } from '@/shops/grill/staff/commuteWalk'
import { FIRST_LINE, firstLineIn, waitLag } from '@/shops/grill/staff/ownerHands'
import { BOSS_TURN, FIRST_GATE, turnPace } from '@/game/staff/firstGate'
import { GATE_TURNS, crossingAhead, gateGo, gatesLeft, type Crossing } from '@/game/staff/gateTurn'
import { BOSS_DRINK, BOSS_TASTE, drawnCentre } from '@/shops/grill/staff/Boss'
import { DAIS_BOARDS, DAIS_FLOOR, DAIS_PTS, DAIS_STAND, daisIn, floorWay } from '@/shops/grill/staff/daisFrame'
import { lanternDoorSound, matchStrikeSound } from '@/shops/grill/sounds/candleSound'
import { FLAME_CORE_MAT, FLAME_GEO, FLAME_MAT, HEAD_GEO, HEAD_MAT, MATCH_LEN, STICK_GEO, STICK_MAT, STONE_CANDLE, flicker, setCandle } from './candleParts'
import { type OwnerPose, ownerOverDais } from './doorStand'
import { OwnerWalker, type StoopShape } from './ownerWalker'
import { STAFF_SCALE } from './fixedSizes'
import { SPEED } from './walking'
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
  strikeB: [0.47, 0.17, 0.81], flourish: [0.55, 0.2, 0.92] }
/** (the world's) the match, a long one: how long its stick is, how far up from straight in at the window it points (level: turned up more,
 * his mitt behind it is down in the window's sill; turned down, up in its top), how far it's drawn straight back out of the window (its
 * head out past the window's frame: put in and taken out so, it's never through the sill as it's turned); the box (how far its middle is
 * from where it's held, to the held end's other side) */
const MATCH = { len: MATCH_LEN, up: 0, pull: 0.21, boxIn: 0.08 }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __candleTune: { STAND, HAND, MATCH } })
/** his id among those walking (the bar's gate swings for him; item 1782: candleParts', what's kept for him let go of by it there too) */
const WALKER_ID = LANTERN_WALKER
/** (item 1493) where his way crosses the first gate's line ahead of him (game/staff/gateTurn's crossingAhead); his frame's scale */
const TURN_CROSS: Crossing = { gate: -1, to: 0, side: 0 }, TURN_WS = new THREE.Vector3()

type Round = {
  /** (item 1680: 'toPet' on his way over to a cat out on the street, 'pet' crouched beside it stroking it) */
  phase: 'go' | 'light' | 'back' | 'toPet' | 'pet'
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
  /** (item 1782) how long it's been under way (game seconds), and how many times a round had been let go of as it set out (candleParts'
   * letGo: moved on since, it's been let go of from outside it) */
  age: number
  gen: number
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
/** (item 1652, the world's) his hand as a burnt-down candle's changed: out from the window's middle, down from it (at its mouth, not in it) */
const SWAP_HAND = { out: 0.07, down: 0.06 }
/** (item 1652) how many of a thing there are in stock (bar's SUPPLIES; none running, as many as wanted) */
const stockOf = (id: string) => { const n = SUPPLIES.has(id); return n < 0 ? Infinity : n }
const ACROSS = new THREE.Vector3(), RAISED = new THREE.Vector3(), SHAKEN = new THREE.Vector3(), M_DIR = new THREE.Vector3(), Z_AXIS = new THREE.Vector3(0, 0, 1)
const ease = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x) }
const turnTo = (from: number, to: number, k: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * Math.min(1, k)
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
const PET_UP_HEAD = 0.15, PET_UP_BACK = 0.13, PET_LIFT = 0.07, PET_KNEE = [0.5, -0.24, 0.42]
/** (item 1680) crouched to it (ownerWalker's StoopShape): down on his heels, his body near upright, his head bowed to it (bent at the waist as
 * he sweeps (0.7), his big head went right down onto its head: tests/e2e/_pet1680.mjs's shots) */
const PET_KNEEL: StoopShape = { bend: 0.2, squat: 0.45, back: 0.08, nod: 0.4 }
const P_HEAD = new THREE.Vector3(), P_BACK = new THREE.Vector3()

/** a place of his own (forward of his feet, to his left, up from them) in the world */
const mine = (r: Round, v: readonly number[], out: THREE.Vector3) => out.copy(r.feet).addScaledVector(r.fwd, v[0]).addScaledVector(r.left, v[1]).addScaledVector(UP, v[2])

/** the matchbox (red card), shared, and the match (candleParts'): each held in his hand as his figure's own while it's out */
const BOX_GEO = new THREE.BoxGeometry(0.3, 0.028, 0.075).translate(MATCH.boxIn, 0, 0)
const BOX_MAT = new THREE.MeshToonMaterial({ color: '#b2402f' })

/** a way's points' running lengths, up and down with it (item 1430: over the steps he's as much slower along as he goes up or down them, not
 * down a step in the time the flat of it takes) */
function runOf(pts: THREE.Vector3[]) {
  const cum = [0]
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]))
  return cum
}
/** where along a way `d` is: its point and the way it goes there */
function along(pts: THREE.Vector3[], cum: number[], d: number, at: THREE.Vector3, go: THREE.Vector3) {
  let i = 1
  while (i < pts.length - 1 && cum[i] < d) i++
  const a = pts[i - 1], b = pts[i], seg = cum[i] - cum[i - 1]
  const k = seg > 1e-6 ? Math.min(1, Math.max(0, (d - cum[i - 1]) / seg)) : 1
  at.copy(a).lerp(b, k)
  go.copy(b).sub(a).setY(0)
}

/** (item 1457) the kitchen's dais in his frame where his way has him on it: its block's top, or its boards' at his place (staff/daisFrame's) */
const ON_DAIS: Dais = { pts: DAIS_PTS, top: 0 }
/**
 * (item 1457) His feet's height (`at`'s y, the way in's frame) on the floor's level, the customers' or the kitchen's dais's: up onto the dais and down off it
 * as his round bottom has him, none of it in its edge, leant, rocked and squashed as his figure is (guestbar/doorStand's ownerOverDais). His way's height it
 * was, straight from a point on the one to the next on the other, and his front went into the dais's edge as he came up to it (5.6 cm on the way out,
 * tests/e2e/_hands1452.mjs outside git), his back as he stepped down off it. How far over the customers' floor that has him while his middle's off the dais
 * (his soft shadow's there); -1 off the floor's level (the door's steps and the street: his way's own heights). His place's on its boards: as far as he's
 * come off them or gone onto them (floorWay's), the dais's top that much higher, not the customers' floor
 */
function onFloor(par: THREE.Object3D, r: Round, at: THREE.Vector3, dt: number, pose: OwnerPose | undefined) {
  const f = BOSS_BED.frame
  if (!f) return -1
  daisIn(f, par)
  const lv = floorWay(r.pts, r.d)
  if (lv < 0) return -1
  ON_DAIS.top = DAIS_STAND.top + lv
  at.y = Math.max(DAIS_FLOOR.y, ownerOverDais(ON_DAIS, Math.max(0, DAIS_BOARDS.y - ON_DAIS.top), at.x, at.z, r.yaw, dt, pose))
  return daisOut(DAIS_STAND, at.x, at.z) > 0 ? at.y - DAIS_FLOOR.y : 0
}

export const LanternRound = memo(function LanternRound() {
  const scene = useThree((s) => s.scene)
  const g = useRef<THREE.Group>(null)
  /** (item 1430) his soft shadow: on the step under him, not at his feet (game/staff/doorSteps' overTread) */
  const shade = useRef<THREE.Group>(null)
  const round = useRef<Round | null>(null)
  const props = useRef<{ box: THREE.Group; match: THREE.Group; flame: THREE.Group } | null>(null)
  const held = useRef<{ box: THREE.Object3D; match: THREE.Object3D } | null>(null)
  const lastTry = useRef(0)
  /** (item 1383) since when his fire's been held for him (ms), and till when it's not to be again */
  const holdFrom = useRef(0), holdRest = useRef(0)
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
  useEffect(() => () => {
    if (round.current) { ownerAway('lantern', false); STONE_CANDLE.beatT = -1; STONE_CANDLE.fresh = false; STONE_CANDLE.beats = LIGHT_BEATS; CAT_PET.coming = false }
    COMMUTERS.delete(WALKER_ID)
    gatesLeft(GATE_TURNS, WALKER_ID)
    round.current = null
    STONE_CANDLE.holdFire = false
    STONE_CANDLE.round = 'none'
    STONE_CANDLE.recall = false
  }, [])
  /** (item 1782) his round dropped where it is (let go of: candleParts' letGoRound, from outside it or held up too long): his figure out there
   * hidden (his own's back at his place), the bar's gate no longer swung for him, nothing in his hands */
  const dropRound = (o: THREE.Object3D) => {
    round.current = null
    COMMUTERS.delete(WALKER_ID)
    gatesLeft(GATE_TURNS, WALKER_ID)
    STONE_CANDLE.round = 'none'
    o.visible = false
    const ud = o.userData
    ud.holdR = undefined; ud.holdL = undefined; ud.stoop = false
    if (props.current) { props.current.box.visible = false; props.current.match.visible = false }
  }
  /** (item 1782) the player's hand at the lantern while he's on his way out to it: back home from where he is, along the way he came as far as
   * his way out from his place and back along that (over to a cat: home once he's done with it); a word as he turns; the kitchen no longer
   * waiting on him, not out to it again for a while (the player's to light it) */
  const turnBack = (r: Round, now: number) => {
    STONE_CANDLE.recall = false
    if (r.phase === 'go') {
      const to = r.home.slice().reverse(), came = cameBy(r)
      const pts = joinWays(came, to) ?? joinWays(came.slice(0, 1), to, Infinity)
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
    if (o) o.userData.stoop = false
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
    const o = g.current, par = o?.parent
    if (!o || !par) return
    const dt = tick(delta), now = performance.now()
    // (item 1782: his round heard of by the lantern each frame it's going, in developer mode too (it stands still there))
    if (round.current) STONE_CANDLE.roundFrame = STONE_CANDLE.frames
    if (getEdit().on) return
    let r = round.current
    // (item 1782: let go of from outside it (the lantern found nothing of it going): dropped where it is)
    if (r && r.gen !== STONE_CANDLE.letGo) { dropRound(o); r = null }
    if (r) {
      r.age += dt
      // (item 1782: the player's hand at it while he's on his way out to it: he turns back)
      if (STONE_CANDLE.recall || (STONE_CANDLE.hand.t >= 0 && stageOf(r) === 'way')) turnBack(r, now)
      STONE_CANDLE.round = stageOf(r)
      STONE_CANDLE.roundAge = r.age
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
      if (now - lastTry.current < 400) return
      lastTry.current = now
      const c = getClock(), open = SHOP.open, closing = SHOP.leaving || SHOP.closing
      // (item 1652: due, and something to light it with: a match, and a spare if it's burnt down (lightPlan); without, his fire's not held for
      // him and he doesn't go)
      // (item 1782: not for a while after he's turned back for the player's hand at it, or his round's been let go of: the player's to light)
      const dueNow = candleDue(c.day, c.minute, STONE_CANDLE.candle) && (STONE_CANDLE.force || now >= STONE_CANDLE.restUntil)
      const plan = dueNow ? lightPlan(STONE_CANDLE.candle, c.day, c.minute, stockOf(CANDLE_ID), stockOf(MATCH_ID)) : null
      const due = dueNow && !!plan?.ok, late = overdue(c.minute)
      // (free to go but for his fire: its window and his way out known, at his place, on nothing else)
      const canGo = STONE_CANDLE.win.ok && !!BOSS_BED.cat && !!BOSS_BED.frame && ownerFree('lantern') && OWNER_OUT.by === null && !bossAway()
        && !BOSS_TASTE.at && !BOSS_DRINK.at && now - OWNER_AT.hereAt <= 600
      // (item 1383: kept waiting too long with the doors open, his fire's let clear for him to go, nothing more put on it; never for longer
      // than HOLD_MS at a stretch, then let be a while)
      const hold = holdsFire({ open, closing, due, overdue: late, canGo, out: false }) && now >= holdRest.current
      if (hold && !STONE_CANDLE.holdFire) holdFrom.current = now
      STONE_CANDLE.holdFire = hold
      if (hold && now - holdFrom.current > HOLD_MS) { STONE_CANDLE.holdFire = false; holdRest.current = now + HOLD_REST_MS }
      // (item 1652: nothing to light it with: he'd have set out now, and says why he doesn't, once a night)
      if (dueNow && plan && !plan.ok && !STONE_CANDLE.force) {
        const night = nightOf(c.day, c.minute) ?? -1
        if (canGo && STONE_CANDLE.hand.t < 0 && STONE_CANDLE.lackNight !== night && mayGoOut({ open, closing, free: CAT_FEED.free && !CAT_FEED.coming,
          atFire: VIEW_NOW.id === 'grill', onFire: OWNER_GRILL.over, onBoard: OWNER_GRILL.onBoard, sinceOpen: now - SHOP.openedAt, overdue: late })) {
          STONE_CANDLE.lackNight = night
          STAFF_SAY.say('owner', plan.lack === 'match' ? CANDLE_NO_MATCH : CANDLE_NO_CANDLE)
        }
        return
      }
      // (item 1388: not while the player's hand is at it)
      if (!canGo || !BOSS_BED.cat || !BOSS_BED.frame || (!STONE_CANDLE.force && !due) || STONE_CANDLE.hand.t >= 0) return
      if (!STONE_CANDLE.force && !mayGoOut({ open, closing, free: CAT_FEED.free && !CAT_FEED.coming, atFire: VIEW_NOW.id === 'grill',
        onFire: OWNER_GRILL.over, onBoard: OWNER_GRILL.onBoard, sinceOpen: now - SHOP.openedAt, overdue: late })) return
      const boss = scene.getObjectByName('BossFollow')
      if (!boss) return
      // (his way: from where he stands at his place, out the way he goes to a cat at the door, to where he stands at the window)
      const fr = BOSS_BED.frame, win = STONE_CANDLE.win
      fr.updateWorldMatrix(true, false)
      par.updateWorldMatrix(true, false)
      boss.updateWorldMatrix(true, false)
      const home = boss.getWorldPosition(new THREE.Vector3())
      const stand = S_W.copy(win.mid).addScaledVector(win.out, STAND.out).addScaledVector(win.side, STAND.side)
      const way = BOSS_BED.cat(fr.worldToLocal(home.clone()), stand.clone(), CAT_FEED.groundW)
      if (!way || way.length < 2) return
      const pts = way.map((p) => par.worldToLocal(fr.localToWorld(p.clone())))
      const cum = runOf(pts)
      // (which way he faces at his place, and toward the window, in this frame)
      const face = boss.getWorldDirection(V1)
      L_A.copy(home); L_B.copy(home).add(face); par.worldToLocal(L_A); par.worldToLocal(L_B)
      const homeYaw = Math.atan2(L_B.x - L_A.x, L_B.z - L_A.z)
      L_A.copy(stand); L_B.copy(win.wick); par.worldToLocal(L_A); par.worldToLocal(L_B)
      const winYaw = Math.atan2(L_B.x - L_A.x, L_B.z - L_A.z)
      r = round.current = { phase: 'go', pts, cum, d: 0, t: 0, yaw: homeYaw, homeYaw, winYaw, feet: new THREE.Vector3(), fwd: new THREE.Vector3(),
        left: new THREE.Vector3(), said: false, lit: false, heard: 0, home: pts, homeFr: fr.worldToLocal(home.clone()), petted: false, after: 'go',
        petLook: 0, petYaw: 0, stroke: -1, age: 0, gen: STONE_CANDLE.letGo }
      STONE_CANDLE.force = false
      // (item 1782: on his way out to it, as the lantern knows it from now)
      STONE_CANDLE.round = 'way'
      STONE_CANDLE.roundAge = 0
      STONE_CANDLE.roundFrame = STONE_CANDLE.frames
      // (item 1388: a new one in if what's left wouldn't burn till daybreak; item 1652: and there's a spare to put in, changed before he takes his
      // matches out)
      STONE_CANDLE.fresh = !!plan?.ok && plan.fresh
      STONE_CANDLE.beats = STONE_CANDLE.fresh ? LIGHT_FRESH : LIGHT_BEATS
      ownerAway('lantern', true)
      STONE_CANDLE.holdFire = holdsFire({ open, closing, due, overdue: late, canGo, out: true })
      STAFF_SAY.say('owner', open ? CANDLE_GO_OPEN : CANDLE_GO)
      o.position.copy(pts[0])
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
    // (item 1744: not while a customer's on their way to it or at it: one at a time)
    if ((r.phase === 'go' || r.phase === 'back') && !r.petted && !CAT_PET.coming && now - r.petLook > 250 && BOSS_BED.cat && BOSS_BED.frame) {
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
    if (r.phase === 'go' || r.phase === 'back' || r.phase === 'toPet') {
      // (walking: an unhurried walk, the gate and the door kept for him)
      const len = r.cum[r.cum.length - 1]
      // (item 1493: his turn at the first gate, as the boss's own (staff/Boss): while someone else is going through it he's stood
      // FIRST_GATE.hold short of its line till they're by, out of the swing of the leaf they push open toward him; they wait for him; item 1687:
      // and a body behind any of them waiting for it before him on his side, ownerHands' waitLag)
      const wsc = par.getWorldScale(TURN_WS).x || 1
      let pace = 1, hold = Infinity
      if (firstLineIn(par, wsc) && crossingAhead(r.pts, r.cum, FIRST_LINE, r.d, wsc, TURN_CROSS)) {
        const to = TURN_CROSS.to - waitLag(TURN_CROSS.side, TURN_CROSS.to)
        if (!gateGo(GATE_TURNS[0], WALKER_ID, to, TURN_CROSS.side, now / 1000, dt, BOSS_TURN)) { pace = turnPace(to); hold = r.d + (to - FIRST_GATE.hold) / wsc }
      } else gatesLeft(GATE_TURNS, WALKER_ID)
      const d0 = r.d
      r.d = Math.min(len, r.d + SPEED * dt * pace)
      if (d0 <= hold) r.d = Math.min(r.d, hold)
      along(r.pts, r.cum, r.d, o.position, W_GO)
      // (item 1430: upright over the genkan's step and the door's, from the aisle on)
      ud.onSteps = ease((o.position.z - STEPS.from) / STEPS.over)
      // (turned along his way only while he's on it: at its end, still turned toward its last stretch each frame as well as back to the
      // way he faced at his place, the two pulled him about half way between and held him there; home, he was never turned near enough
      // to be done, and stood there his job still 'lantern' (his fire waiting on him) till a frame a tenth of a second long turned him all
      // the way at once: 12 minutes shut, an hour open, tests/e2e/_candleflow1365.mjs)
      const there = r.d >= len - 1e-4
      if (!there && W_GO.lengthSq() > 1e-10) r.yaw = turnTo(r.yaw, Math.atan2(W_GO.x, W_GO.z), dt * 10)
      o.rotation.set(0, r.yaw, 0)
      // (item 1457: up onto the kitchen's dais and down off it as his round bottom has him, turned as he is now (onFloor); his soft shadow on the floor under
      // him while his middle's off it, as on the step under him by the door)
      const over = Math.max(overTread(o.position.z, o.position.y), onFloor(par, r, o.position, dt, ud.ownerPose as OwnerPose | undefined))
      if (shade.current) { shade.current.position.y = -over / STAFF_SCALE; shade.current.scale.setScalar(shadeSize(over)) }
      o.updateWorldMatrix(true, false)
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
          r.yaw = turnTo(r.yaw, r.homeYaw, dt * 10)
          o.rotation.set(0, r.yaw, 0)
          if (Math.abs(Math.atan2(Math.sin(r.homeYaw - r.yaw), Math.cos(r.homeYaw - r.yaw))) < 0.05) {
            round.current = null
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
      return
    }
    if (r.phase === 'pet') {
      // ---- (item 1680) beside the cat: a look at it, crouched down to it, his right hand out to its head, PET_STROKES strokes from its head
      // along its back to between its shoulders (lifted back over it to its head), his hand back by his knee, a moment there, up again; on
      // with his round
      r.t += dt
      const t = r.t, b = petBeat(t)
      r.yaw = turnTo(r.yaw, r.petYaw, dt * 6)
      o.rotation.set(0, r.yaw, 0)
      ud.stoop = petCrouch(t) > 0.15 ? PET_KNEEL : false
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
    r.yaw = turnTo(r.yaw, r.winYaw, dt * 6)
    o.rotation.set(0, r.yaw, 0)
    // (his hands' places, the world's: his own before him, and at the window)
    mine(r, HAND.lower, LOWER)
    mine(r, HAND.box, BOX_AT)
    mine(r, HAND.pick, PICK)
    mine(r, HAND.flourish, FLOURISH)
    EDGE_AT.copy(win.edge).addScaledVector(win.out, HAND.off + HAND.shut * (1 - doorOpenAt(t, beats)))
    SWAP_AT.copy(win.mid).addScaledVector(win.out, SWAP_HAND.out).addScaledVector(UP, -SWAP_HAND.down)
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
      // (item 1652: a match from stock as he takes his matches out, the spare candle as he changes the burnt-down one)
      if (b.beat === 'box' && !(r.heard & 8)) { r.heard |= 8; SUPPLIES.take(MATCH_ID, 1) }
      if (b.beat === 'swap' && !(r.heard & 16)) { r.heard |= 16; SUPPLIES.take(CANDLE_ID, 1) }
    }
    let right = true, left = false
    if (!b || (b.beat === 'stoop' && b.k < 0.4) || (b.beat === 'rise' && b.k >= 0.45)) right = false
    else if (b.beat === 'stoop') R_HAND.copy(LOWER)
    else if (b.beat === 'reach') R_HAND.copy(LOWER).lerp(EDGE_AT, ease(b.k / 0.7))
    else if (b.beat === 'open') R_HAND.copy(EDGE_AT)
    // (item 1652: at the window's mouth while the candle's changed, following it a little, and back to the door's edge)
    else if (b.beat === 'swap') {
      R_HAND.copy(EDGE_AT).lerp(SWAP_AT, ease(b.k / 0.2)).addScaledVector(win.side, 0.02 * Math.sin(Math.min(1, b.k / 0.85) * Math.PI * 2))
      if (b.k > 0.85) R_HAND.lerp(EDGE_AT, ease((b.k - 0.85) / 0.15))
    }
    else if (b.beat === 'box') { R_HAND.copy(EDGE_AT).lerp(PICK, ease(b.k / 0.6)); left = b.k >= 0.15 }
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
    } else if (b.beat === 'close') R_HAND.copy(DRAWN).lerp(EDGE_AT, ease(b.k / 0.35))
    else if (b.beat === 'rise') R_HAND.copy(EDGE_AT).lerp(LOWER, ease(b.k / 0.45))
    ud.holdR = right ? R_HAND : undefined
    ud.holdL = left ? L_HAND.copy(BOX_AT) : undefined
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
      // (item 1388: lit on what's left, or a new one, from now; seen to for the night)
      const c = getClock()
      setCandle(lightCandle(STONE_CANDLE.candle, c.day, c.minute, STONE_CANDLE.fresh))
      STONE_CANDLE.fresh = false
    }
    if (b?.beat === 'rise' && !r.said) { r.said = true; STAFF_SAY.say('owner', CANDLE_LIT) }
    if (t >= beatsS(beats)) {
      // (done: back the way he came)
      STONE_CANDLE.beatT = -1
      ud.holdR = undefined; ud.holdL = undefined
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
    </group>
  )
})
