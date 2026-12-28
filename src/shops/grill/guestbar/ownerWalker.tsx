import { memo, Suspense, useCallback, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { reachArm } from '@/scene/people/sleeves'
import { applyReach, newFigureReach, undoReach, type FigureReach } from '@/scene/people/bodyReach'
import { AT_THE_DOOR, AT_WORK, CARRYING, POSED, WORKING, type Room as ReachRoom } from '@/game/staff/shortArm'
import { layTurn } from '@/scene/people/layHand'
import { TRAY_FOOT, OBON_AT, OBON_HAND_X, OBON_HAND_Y, SweepBroom, ownerSweepPose, floorWipePose, LEAN_WAIST, OWNER_BEND } from '@/scene/people/StaffFigure'
import { motionOf } from '@/scene/people/crewMotionStore'
import { pinHand, type Pin } from '@/scene/people/pinnedHand'
import { carryHand, mopPose } from '@/scene/people/cleanTools'
import { STEPS_BOB } from '@/game/staff/doorSteps'
import { gateHands, waddleLeft } from '@/game/staff/gateHands'
import { BossModel, drawnCentre, eyeFold, layOwnerAct, layOwnerActing, turnOwnerHead } from '@/shops/grill/staff/Boss'
import { HELD_DIP, newRoom, type Room } from '@/scene/people/moodPose'
import { TO_SIGHT } from '@/data/moodActs'
import { actAt, stillActing, type Acting } from '@/game/staff/acting'
import type { CrewMotionId } from '@/game/staff/crewMotions'
import { unbent } from '@/shops/grill/staff/doorRun'
import { atGates, doorLane, drawIn, firstGateLane } from '@/shops/grill/staff/ownerHands'
import { alongWay, doorIn, firstGateIn, keptOn, suckStep } from '@/game/staff/firstGate'
import { OWNER_OUT } from '@/shops/grill/bar'
import { FOLLOW_STAND_IN } from '@/scene/kit/viewNow'
import { tick } from '@/scene/kit/speed'
import type { CrewFace } from '@/scene/people/faceSheet'
import type { HeldCloth } from '@/scene/props/clothShapes'
import { makeEmote, type Emote } from '@/scene/people/crewEmote'
import { OVERHEAD_MARKS } from '@/scene/people/overheadMarks'
import { HeldUmbrella, type Carrier } from '@/scene/people/heldUmbrella'
import { footDust, newSteps } from '@/scene/effects/DustPuffs'
import { OWNER_HAND, OWNER_BONE, OWNER_TRAY_GEO } from './staffPoses'
import { OWNER_IN_STAFF } from './fixedSizes'
import type { OwnerPose } from './doorStand'

/** the owner out serving (no server hired): his figure with a rock and a bob as he walks, and a lacquered tray held in front */
// (item 374: never drawn again with the bar. His rock and bob by how far he's gone since the last frame, eased in and out as he sets off
// and stops: a walking flag the bar kept for him (and each server, and the plater), set as they set off and stopped, had his figure drawn
// again each time, and the rock came and went at once)
const OWNER_AT = new THREE.Vector3()
/**
 * (item 1055, the owner's 「當玻璃瓶碎裂時，老闆走過得步伐變的很僵硬」: out on the floor in a server's stead (to sweep the glass up with no
 * server hired) he rocked a little by the clock, 0.05 to a side, 1.4 cm up, upright, his hands still at his sides, where at his fire (Boss)
 * he waddles) his walk as at his fire: by how far he's gone a step at a time, STEP_OF his height a step; up at each step (BOB_OF his height),
 * rocking side to side (ROCK), leant in (LEAN), squashed a little as he lands (SQUASH); his hands, when they're free (no tray, no broom, no
 * job), swinging forward and back opposite each other (SWING, his hands' own units, as Boss's), a little up as they come forward. (Item 1430)
 * over steps (his group's userData.onSteps, 0 to 1: lanternRound's, out of the door and in again) upright, each step's his hop: how high he
 * is along them's made for his round bottom as it is upright, the same both ways (game/staff/doorSteps); leant in, it's lower before him
 * than behind him by a third of a step; STEPS_BOB of his bob
 */
const STEP_OF = 0.2, BOB_OF = 0.025, ROCK = 0.09, LEAN = 0.09, SQUASH = 0.04, SWING = 0.08
/**
 * How he gets down to the floor's work (sweeping glass up, wiping the floor, a drink taken up off it). (item 1129, the owner's
 * 「再打掃的時候應該要彎喲?」, a shot of him sweeping, the whole of him tipped forward about his feet like a tumbler going over) bent at his
 * waist instead (`bend`): his body over it, his hips' part (Boss's BossHips) kept upright under him, as he bends at the waist in his futon
 * (items 1110, 1111). (item 1298, the owner's 「老闆彎下腰打掃的樣子很怪」, a shot of him sweeping glass up by the fridge: bent 0.65 at his
 * waist, his round body and his big head went over toward the floor, as if he were falling) squatted down to it as well, as he crouches by
 * the cat (Boss's CAT_LEAN, CAT_SQUAT): his hips' part folded down under him (`squat` of its height given up, a little wider: his legs
 * bent), the joint between come down with it. (item 1328, the owner's 「打掃應該要彎腰」, a shot from above of him sweeping glass up by a bar
 * stool, standing straight up: 0.36 at his waist and squatted 0.3, his head's top came down 6% of his height and his head stayed over his
 * middle, so from above and behind he looked upright) further forward at his waist, his body back over his heels as he gets down (`back`,
 * of his model's frame: a squat's seat goes back as its back leans forward, so he's down over his feet, not going over them), and his head
 * bowed to what he's at (`nod`, about his neck's top, as Boss's nodHead). His head's front no further out than it went tipped (OWNER_BEND
 * about his feet), so his sweeping's places by the bar (GuestBar3D's STOOP_CLEAR) hold. In development `__ownerStoop`
 */
const STOOP = { bend: 0.7, squat: 0.42, back: 0.12, nod: 0.3 }
/** (item 1710) stood over the long broom or the mop, a little bent, no squat */
const STOOP_LONG = { bend: 0.22, squat: 0, back: 0.02, nod: 0.12 }
/** (item 1680) how he gets down, as STOOP: a job's own (his group's userData.stoop an object of these, e.g. crouched to stroke a cat: down on
 * his heels, his body near upright, only his head bowed: bent at the waist as for the sweep, his big head went right down onto the cat's) */
export type StoopShape = typeof STOOP
/** (item 1328) how far his right hand's held up off the cloth he wipes the floor with (his frame), past a server's: set a hand's thickness
 * over it as the server's is (StaffFigure's floorWipePose, 0.03 then), his bigger mitt went 3 cm into the boards under it (its lowest point
 * -0.036); 0.07 over it in all */
const WIPE_LIFT = 0.034
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __ownerStoop: STOOP })
/** (item 1298) his huff as he says who broke it (game/spills' CROSS_S): how long it lasts, how far he's shaken side to side by it, how much
 * he swells up with it */
const HUFF_S = 0.5, HUFF = 0.05, HUFF_UP = 0.06
/**
 * (item 1508) Squeezing through the narrow way in by the drinks' fridges (GuestBar3D's userData.suckIn, game/staff/gateSwing's squeezeAt: its
 * doorway, its leaf swung open beside it, and the plate rack and the root sacks inside it, no wider than he is; at his head's height the bar's
 * bamboo lip's end and the plate rack's corner 0.876 apart, the world's, his head 1.0 across): a breath held in, all of him drawn in (`wide` of
 * it, his head too, as a cartoon's squeezed through) and up (`tall`), his waddle held still and both hands before his belly; let out as he's
 * through, a little wider than he is for a moment and settling (a spring: `k`, `c`, a little under half damped). From `hands` of the way in,
 * both hands
 * (item 1691, the owner's 「我覺得這樣做狹窄空間的穿越很怪，動作請做細緻些。」 on him from behind there, a narrow capsule: never sized now (`wide` 0.16
 * and `tall` 0.07 gone): his waddle held and his hands in before him only. Measured 12-19 (tests/e2e/_door1691.mjs outside git) after items
 * 1609 and 1678, at his head's height it's 3.4 m clear; its narrowest is at his knees and belly, 0.98 to 1.03 between the plate rack and the
 * vegetable crate's end, his belly 0.9 across)
 */
const SUCK = { k: 90, c: 9, hands: 0.15 } as const
/**
 * (item 1328) his head bowed `a` about his neck's top (Boss's nodHead, by the numbers styledBoss put on his head's bone, `nod`), his
 * moustache (a bone of its own beside it) with it: its height kept as where BossModel bobs it from (its userData.rest), so the two agree
 * whichever of them goes first in a frame. 0: as he stands. Nothing made
 */
function bowHead(model: THREE.Object3D, a: number) {
  const head = model.getObjectByName('BossHeadBone'), n = head?.userData.nod as { rest: number[]; neck: number[] } | undefined
  if (!head || !n) return
  const c = Math.cos(a), s = Math.sin(a), ny = n.neck[1], nz = n.neck[2], y = n.rest[1] - ny, z = n.rest[2] - nz
  head.position.set(n.rest[0], ny + y * c - z * s, nz + y * s + z * c)
  head.rotation.x = a
  const tache = model.getObjectByName('BossMoustache')
  if (!tache || tache.parent !== head.parent) return
  const u = tache.userData as { rest?: number; upright?: [number, number] }
  // (where it sits upright: its height before its bob, its depth as it was first found)
  const from = (u.upright ??= [u.rest ?? tache.position.y, tache.position.z])
  const bob = tache.position.y - (u.rest ?? from[0]), ty = from[0] - ny, tz = from[1] - nz
  u.rest = ny + ty * c - tz * s
  tache.position.y = u.rest + bob
  tache.position.z = nz + ty * s + tz * c
  tache.rotation.x = a
}
/** (items 1299, 1303) how long his right hand takes out to what it holds, and back (a server's reach's REACH_S); item 1406: and both to where a
 * job of the floor's has them */
const OWNER_HOLD_S = 0.3
const TRAY_M = new THREE.Matrix4()
/** (item 1843) how far below where it's held his tray comes up from and goes down to (his walker's units) */
const TRAY_DROP = 0.2
/** (item 1420, scratch) the tray turned as it's put down; his hands' spot on it (his walker's parent's frame), and each hand's from where it
 * rests to there (its bone's parent's frame); up */
const TRAY_TURN_M = new THREE.Matrix4(), HOLD_P = new THREE.Vector3(), HOLD_BASE = [new THREE.Vector3(), new THREE.Vector3()]
const LAY_D = new THREE.Vector3(), LAY_MID = new THREE.Vector3(), LAY_Q = new THREE.Quaternion(), LAY_G = new THREE.Quaternion(), LAY_P = new THREE.Quaternion()
const UP = new THREE.Vector3(0, 1, 0)
const WAS_AT = new THREE.Vector3(), TALL_BOX = new THREE.Box3(), TALL_SIZE = new THREE.Vector3(), FIRST_AT = new THREE.Vector3(), DOOR_AT = new THREE.Vector3()
/** (item 1298) his head's top in his own frame, for the mark over it: his drawn body's own box as he stands, its skin's bones put on it (the
 * box round all of his figure, what he carries hidden too, came out two thirds again as tall: the mark and its steam hung half his height
 * over his head) */
const TOP_BOX = new THREE.Box3(), TOP_INV = new THREE.Matrix4()
function headTop(o: THREE.Object3D, body: THREE.Object3D) {
  let skin: THREE.SkinnedMesh | undefined
  body.traverse((q) => { if (!skin && (q as THREE.SkinnedMesh).isSkinnedMesh) skin = q as THREE.SkinnedMesh })
  if (!skin) return 0
  o.updateWorldMatrix(true, true)
  skin.computeBoundingBox()
  return TOP_BOX.copy(skin.boundingBox!).applyMatrix4(skin.matrixWorld).applyMatrix4(TOP_INV.copy(o.matrixWorld).invert()).max.y
}
/** (item 2025) how quick his head comes round to what he looks at (a second) */
const LOOK_RATE = 9
export const OwnerWalker = memo(OwnerWalkerImpl)
function OwnerWalkerImpl() {
  const g = useRef<THREE.Group>(null)
  const last = useRef<THREE.Vector3 | null>(null)
  const pace = useRef(0)
  const tray = useRef<THREE.Mesh>(null)
  /** (item 1055) his figure (squashed as he lands), how far through his steps he is, his height (the world's; his frame's) */
  const body = useRef<THREE.Group>(null)
  /** (item 2012) his arms short, his body after his hands (scene/people/bodyReach) */
  const shortReach = useRef<FigureReach | null>(null)
  const steps = useRef(0)
  /** (item 1821) his footfalls out in the rain, to the stone lantern and back (scene/effects/DustPuffs: a small splash at each; never dust) */
  const falls = useRef(newSteps())
  const tall = useRef<{ world: number; own: number } | null>(null)
  /** his hands (the model's own nodes) and where they rest, found once he's drawn */
  const hands = useRef<{ node: THREE.Object3D; at: THREE.Vector3; q: THREE.Quaternion; upper: boolean }[] | null>(null)
  /** (item 1452) how far his hands are drawn in through the bar's gates */
  const gateHold = useRef(gateHands())
  /** (item 1508) how far he's drawn in for the narrow way in by the fridges, as drawn (sprung after how far the way has it), and how fast */
  const suck = useRef({ at: 0, vel: 0 })
  /** (item 1493) and through the first gate and along the till counter (game/staff/firstGate), so */
  const first = useRef({ at: 0, vel: 0 })
  /** (items 1299, 1303) how far his right hand's out at what it holds (eased, 0 to 1), and where that is (his hand's bone's parent's frame:
   * kept as it was let go, to ease back from) */
  const holdLin = useRef(0)
  const holdTo = useRef(new THREE.Vector3())
  // (item 1300: his left hand's, as his right's)
  const holdLinL = useRef(0)
  const holdToL = useRef(new THREE.Vector3())
  /** (item 1406) how far both hands are out where a job of the floor's has them (GuestBar3D's handsAt: eased, 0 to 1; they were there at once), and
   * where that is for each, his left's first (its bone's parent's frame: kept as they're let go, to ease back from) */
  const atLin = useRef(0)
  const atTo = useRef([new THREE.Vector3(), new THREE.Vector3()])
  // (item 1420: his hands on his tray's ends as he carries it, eased there and back as a hold is)
  const carryLin = useRef(0)
  /** (item 1843) how much of his tray's in his hands (0 to 1): up into them as he sets off with it (`shownFor`, how long he's been shown, s), down out of
   * them as it's put by with nothing taken up instead. It was there and gone from one frame to the next, as he went over from his own figure and back */
  const trayIn = useRef(0), shownFor = useRef(0)
  /** (item 1129) how far he's bent at the waist just now, and where his model stands in his figure upright */
  const stoop = useRef(0)
  /** (item 1680) the way he's getting down, or last got down (kept as he gets up again) */
  const stoopShape = useRef<StoopShape>(STOOP)
  const squat = useRef(0)
  /** (item 2025) how far his head's turned to what he's at just now */
  const looking = useRef(0)
  const modelAt = useRef<THREE.Vector3 | null>(null)
  /** (item 1832) the acting over his pose just now, and how far he bends at his waist for the job it's of (0 to 1), not about his feet */
  const actS = useRef<Acting | null>(null)
  const atWaist = useRef(0)
  // (item 1298: his face as the floor's work has it (GuestBar3D's userData.face: cross at glass broken), his own otherwise)
  const faceOf = useCallback(() => g.current?.parent?.userData.face as CrewFace | undefined, [])
  /** (item 1764, the owner's 「下雨天人在外面應該要撐傘」) out before the shop in the rain (to the stone lantern, guestbar/lanternRound): the
   * shop's umbrella over his shoulder from the door out and back (scene/people/heldUmbrella, by where he is and the rain), on his model (it
   * goes over with him as he stoops: his model's turned about his hips); his hands (the model's own) to see whether one's up over his head */
  const brollyOn = useRef<{ model: THREE.Object3D | null; hands: (THREE.Object3D | null)[] }>({ model: null, hands: [null, null] })
  const brollyModel = useCallback(() => {
    const m = body.current?.children[0] ?? null, w = brollyOn.current
    if (m !== w.model) { w.model = m; w.hands[0] = m?.getObjectByName('BossHandL') ?? null; w.hands[1] = m?.getObjectByName('BossHandR') ?? null }
    // (item 2032: at his scooter his helmet's what keeps it off him)
    return g.current?.parent?.userData.noBrolly ? null : m
  }, [])
  const brollyHands = useCallback(() => brollyOn.current.hands, [])
  const brolly = useMemo<Carrier>(() => ({ on: brollyModel, hands: brollyHands }), [brollyModel, brollyHands])
  /** (item 1298) his temper over his head as he says who broke it: the staff's anger mark and its steam bursting off his top (scene/crewEmote),
   * made once his height's known; its own clock, the game's */
  const emote = useRef<Emote | null>(null)
  const clock = useRef(0)
  useEffect(() => () => {
    const e = emote.current
    if (e) { e.g.removeFromParent(); OVERHEAD_MARKS.delete(e.main) }
    emote.current = null
  }, [])
  // (item 1386, the owner's 「剛剛老闆去喝飲料的時候，我再切老闆視角發現有BUG!」: out on the floor's jobs in his stead, his own figure hidden at
  // his place (bar's OWNER_OUT), the boss view goes with this one (scene/kit/viewNow's FOLLOW_STAND_IN, claimed each frame below) and its
  // head's folded away for it as his own is (Boss's eyeFold); let go of as it's gone)
  const standIn = useRef<THREE.Object3D | null>(null)
  /** (item 1457) how he's leant, rocked and squashed, and how big he's drawn, put on his group's userData each frame (guestbar/doorStand's ownerOverDais) */
  const pose = useRef<OwnerPose>({ lean: 0, rock: 0, wide: 1, tall: 1, size: 1 })
  useEffect(() => {
    const off = body.current ? eyeFold(body.current, () => !!standIn.current && FOLLOW_STAND_IN.obj === standIn.current) : null
    return () => { off?.(); if (standIn.current && FOLLOW_STAND_IN.obj === standIn.current) FOLLOW_STAND_IN.obj = null }
  }, [])
  useFrame((_, delta) => {
    if (shortReach.current) undoReach(shortReach.current)
    const o = g.current
    if (!o) return
    const dt = tick(delta)
    // (item 1386: shown, out in his stead: the boss view's through this one; not, and it was: through his own again)
    const grp = o.parent
    let out = !!grp && OWNER_OUT.on
    for (let q: THREE.Object3D | null = grp; out && q; q = q.parent) if (!q.visible) out = false
    if (out && grp) { FOLLOW_STAND_IN.obj = grp; standIn.current = grp } else if (grp && FOLLOW_STAND_IN.obj === grp) FOLLOW_STAND_IN.obj = null
    // (how fast he's going, 0 to 1 at a walk (as the staff's figures have it); from nothing while he's out of sight, not from where he was
    // put away)
    if (o.parent && !o.parent.visible) { last.current = null; pace.current = 0; falls.current.last = null }
    else {
      const at = o.getWorldPosition(OWNER_AT)
      // (item 2032: riding his scooter, he's carried: none of his steps)
      const moved = last.current && !o.parent?.userData.riding ? Math.hypot(at.x - last.current.x, at.z - last.current.z) : 0
      const sp = moved / Math.max(dt, 1e-3)
      ;(last.current ??= new THREE.Vector3()).copy(at)
      pace.current += (Math.min(1, sp / 0.6) - pace.current) * Math.min(1, dt * 8)
      // (his height, once he's drawn: a step's length from it)
      if (!tall.current && body.current) {
        TALL_BOX.setFromObject(body.current).getSize(TALL_SIZE)
        if (TALL_SIZE.y > 0) tall.current = { world: TALL_SIZE.y, own: TALL_SIZE.y / Math.max(1e-6, o.getWorldScale(WAS_AT).y) }
      }
      if (tall.current) {
        steps.current += moved / (STEP_OF * tall.current.world)
        footDust(falls.current, at, pace.current, tall.current.world, dt, 'owner', Math.floor(steps.current))
      }
    }
    // (item 1508: drawn in through the narrow way in by the fridges, sprung: settling as it's let out)
    const sqTo = o.parent?.visible ? ((o.parent.userData.suckIn as number | undefined) ?? 0) : 0, sk = suck.current
    if (!o.parent?.visible) { sk.at = 0; sk.vel = 0 }
    else {
      const h = Math.min(dt, 0.05)
      sk.vel += (SUCK.k * (sqTo - sk.at) - SUCK.c * sk.vel) * h
      sk.at += sk.vel * h
    }
    // (item 1493: through the first gate and along the till counter, drawn in as his own figure is there (game/staff/firstGate), as far as
    // where his group's put has it (not where he's moved to in it, below), kept to the line through it and turned along it: his way through it
    // as it was laid had his head in the bamboo lip's end or the till counter's marble, drawn in or not (lighting the stone lantern, 6 cm
    // toward the lip))
    const fk = first.current, lane = o.parent?.visible ? firstGateLane() : null
    let fTo = 0
    o.position.x = 0; o.position.z = 0; o.rotation.y = 0
    if (lane && o.parent) {
      const at = o.parent.getWorldPosition(FIRST_AT)
      const ox = at.x - lane.x, oz = at.z - lane.z, off = ox * lane.offX + oz * lane.offZ
      fTo = firstGateIn(ox * lane.outX + oz * lane.outZ, off)
      if (fTo > 0) {
        const by = keptOn(off, fTo) - off, e = o.parent.matrixWorld.elements
        o.parent.worldToLocal(at.set(at.x + lane.offX * by, at.y, at.z + lane.offZ * by))
        o.position.x = at.x; o.position.z = at.z
        o.rotation.y = alongWay(Math.atan2(e[8], e[10]), Math.atan2(lane.outX, lane.outZ)) * fTo
      }
    }
    // (item 1646: and through the way in's sliding door, out to light the stone lantern and in again (game/staff/firstGate's doorIn): only drawn in, his
    // way through it's down its middle; and held still where his own way's narrower than he is, as his own figure is (game/staff/gateHands' snug, as his hands went
    // along it last frame))
    const dl = o.parent?.visible ? doorLane() : null
    let dTo = 0
    if (dl && o.parent) {
      const at = o.parent.getWorldPosition(DOOR_AT), ox = at.x - dl.x, oz = at.z - dl.z
      dTo = doorIn(ox * dl.outX + oz * dl.outZ, ox * dl.offX + oz * dl.offZ)
    }
    if (!o.parent?.visible) { fk.at = 0; fk.vel = 0 } else suckStep(fk, Math.max(fTo, dTo, gateHold.current.snug), dt)
    const held = Math.max(Math.min(1, Math.max(0, sk.at)), Math.min(1, Math.max(0, fk.at)))
    // (item 1458: less of his waddle in the narrow places on his way to the bar's first gate; item 1508: none of it squeezed through)
    const k = pace.current, waddle = k * waddleLeft(gateHold.current) * (1 - held * held * (3 - 2 * held))
    // (item 1055: a step at a time, as at his fire)
    const ph = steps.current * Math.PI
    o.rotation.z = Math.sin(ph) * ROCK * waddle
    // (item 1298: a huff as he says who broke it, shaken side to side and swelling up, settling)
    const huff = o.parent?.userData.huff as number | undefined
    const puff = huff !== undefined && huff < HUFF_S ? Math.sin(Math.PI * huff / HUFF_S) : 0
    if (puff) o.rotation.z += Math.sin(huff! * 40) * HUFF * puff
    // (and the anger mark by his head, throbbing, the steam bursting off his top, as long as he stands there cross; shrunk away as he gets
    // down to it. Among the marks the page's bubbles keep clear of (item 1221): his bubble's tail ends on it)
    clock.current += dt
    if (!emote.current && body.current && o.parent?.visible && stoop.current < 0.01) {
      const top = headTop(o, body.current)
      if (top > 0) {
        emote.current = makeEmote(top, top * 0.36)
        o.add(emote.current.g)
        emote.current.main.userData.who = 'owner'
        OVERHEAD_MARKS.add(emote.current.main)
      }
    }
    emote.current?.update(clock.current, huff !== undefined ? 'anger' : 'none', 0.9)
    const onSteps = (o.parent?.userData.onSteps as number | undefined) ?? 0
    o.position.y = Math.abs(Math.sin(ph)) * BOB_OF * (tall.current?.own ?? 0) * k * (1 - (1 - STEPS_BOB) * onSteps)
    if (body.current) {
      const q = 1 - Math.abs(Math.cos(ph)) * SQUASH * waddle
      const wide = 1 - HUFF_UP * 0.5 * puff
      body.current.scale.set(OWNER_IN_STAFF * (2 - q) * wide, OWNER_IN_STAFF * q * (1 + HUFF_UP * puff), OWNER_IN_STAFF * (2 - q) * wide)
    }
    // (sweeping up broken glass, or the broom carried: the tray put by)
    // (nor while he's down sweeping or wiping the floor (item 116: the tray showed in his hands as he wiped, a black disc on the floor))
    // (nor on an errand, the till, the skewers, the sink or sweeping up, there and back (trayDown, item 249: back from sweeping up broken glass
    // he had it in his hands again, an empty black disc, "a black plate"))
    // (item 1843: nor put away: his hands went to its ends then, and as he was shown next they were out before him on whatever job he'd set off on, and came
    // down to his sides from there: 66 cm of a second jump, 82 at the most, on every one of his ways out)
    const seen = !!o.parent?.visible
    shownFor.current = seen ? shownFor.current + dt : 0
    const withTray = seen && !o.parent?.userData.broom && !o.parent?.userData.mop && o.parent?.userData.mopping === undefined && o.parent?.userData.scrub === undefined && o.parent?.userData.sweep === undefined
      && o.parent?.userData.floorWipe === undefined && o.parent?.userData.washHands === undefined
      // (item 1381: kept in his left hand while his right works at the bins by the sink)
      && (o.parent?.userData.handsAt === undefined || !!o.parent?.userData.trayHeld)
      && !o.parent?.userData.trayDown
    // (sweeping: both his hands on the broom's handle, going with it from side to side, as a server's are (the owner's, 2026-11-11: his hands
    // stood still at his sides while the broom swept); back where they rest after)
    if (!hands.current) {
      const l = o.getObjectByName('BossHandL'), r = o.getObjectByName('BossHandR')
      // (each hand's palm, where it's drawn, from its bone's origin (in the bone's parent's frame): the bone's origin isn't in the hand, so it's
      // the palm that's put on the handle (the owner's, 2026-11-12: set by its origin, his hands stood out wide at his sides, off the broom).
      // Worked out each frame he's at a job (below), not kept from the first)
      if (l && r && l.parent && r.parent) hands.current = [l, r].map((node, k) => ({ node, at: node.position.clone(), q: node.quaternion.clone(), upper: k === 1 }))
    }
    const sweep = o.parent?.userData.sweep as number | undefined
    // (item 1710: mopping the floor (seconds in), and the long things carried up at his belly (the broom and the pan, or the mop))
    const mopping = o.parent?.userData.mopping as number | undefined
    const toting = !!o.parent?.userData.broom || !!o.parent?.userData.mop
    // (wiping a spill off the floor after (item 164): stooped as for the sweep, the broom put by, a hand on the cloth)
    const floorWipe = o.parent?.userData.floorWipe as number | undefined
    const wipeAt = o.parent?.userData.wipeAt as [number, number, number] | undefined
    // (washing up at the sink (item 103): leant a little over the basin, both hands down in it, the right scrubbing round on the plate)
    const scrub = o.parent?.userData.scrub as number | undefined
    // (washing a plate up by hand (item 174): each hand where the washing has it, in the world: the left on the plate, the right with the sponge)
    // (or both at a job's places in the world: the open sake bottle as he pours a customer's tokkuri at the sake station (item 177))
    const washHands = (o.parent?.userData.washHands ?? o.parent?.userData.handsAt) as { left: THREE.Vector3; right: THREE.Vector3 } | undefined
    const atJob = !!washHands && !o.parent?.userData.washHands
    atLin.current = !seen ? 0 : Math.min(1, Math.max(0, atLin.current + (atJob ? 1 : -1) * dt / OWNER_HOLD_S))
    const atK = atLin.current * atLin.current * (3 - 2 * atLin.current)
    // (items 1299, 1303: a drink in his right hand, the world's point its palm's at (GuestBar3D's holdR: taken up off the floor, carried to
    // its fridge and put back in it), eased out to it and back as a reach is, his other hand let hang; and squatted down to it on the floor
    // (`stoop`), as for the sweep)
    const holdR = o.parent?.userData.holdR as THREE.Vector3 | undefined
    holdLin.current = !seen ? 0 : Math.min(1, Math.max(0, holdLin.current + (holdR ? 1 : -1) * dt / OWNER_HOLD_S))
    const holdK = holdLin.current * holdLin.current * (3 - 2 * holdLin.current)
    // (item 1300: and his left at the top of a drink of his own in his right as he opens it (GuestBar3D's holdL), eased to it and back as the
    // right is)
    const holdL = o.parent?.userData.holdL as THREE.Vector3 | undefined
    holdLinL.current = !seen ? 0 : Math.min(1, Math.max(0, holdLinL.current + (holdL ? 1 : -1) * dt / OWNER_HOLD_S))
    const holdKL = holdLinL.current * holdLinL.current * (3 - 2 * holdLinL.current)
    // (stooped over the small broom while he sweeps, upright after: bent at the waist, item 1129, his figure upright under it)
    // (leant in a little as he walks, item 1055)
    const stooped = sweep !== undefined || mopping !== undefined || floorWipe !== undefined || !!o.parent?.userData.stoop
    const how = o.parent?.userData.stoop as boolean | StoopShape | undefined
    if (stooped) stoopShape.current = typeof how === 'object' && how ? how : sweep !== undefined || mopping !== undefined ? STOOP_LONG : STOOP
    const shape = stoopShape.current
    // (item 1406: clearing a place, his tray down on the bar beside it, as far as his hands go out over the bar (GuestBar3D's lean))
    const trayOff = o.parent?.userData.trayOff as [number, number] | undefined
    // (item 1832: or at a job with its own acting, as far as it has him: bent at his waist, his heels gone back as a server's do (StaffFigure's))
    const acts = o.parent?.userData.act as { id: CrewMotionId; t: number; amp: number; free: number } | undefined
    const leant = trayOff || acts ? (o.parent?.userData.lean as number | undefined) ?? 0 : OWNER_BEND * 0.35
    // (item 2032: and as far as his round has him leant to what he's at (`leanBy`))
    o.rotation.x += ((stooped ? 0 : scrub !== undefined || washHands || acts ? leant : LEAN * k * (1 - onSteps)) + ((o.parent?.userData.leanBy as number | undefined) ?? 0) - o.rotation.x) * 0.2
    atWaist.current = Math.min(1, Math.max(0, atWaist.current + (acts ? dt : -dt) / OWNER_HOLD_S))
    if (atWaist.current > 0) o.position.z -= LEAN_WAIST * OWNER_IN_STAFF * Math.sin(o.rotation.x) * atWaist.current
    // (item 1457: as he's leant, rocked and squashed about his feet, and as big as he's drawn in his group's parent's frame (his group's scale, his body's in
    // it), for how high he stands by the kitchen's dais's edge, none of his round bottom in it)
    if (o.parent) {
      const ps = pose.current
      ps.lean = o.rotation.x; ps.rock = o.rotation.z; ps.size = o.parent.scale.x * o.scale.x * OWNER_IN_STAFF
      if (body.current) { ps.wide = body.current.scale.x / OWNER_IN_STAFF; ps.tall = body.current.scale.y / OWNER_IN_STAFF }
      o.parent.userData.ownerPose = ps
    }
    stoop.current += ((stooped ? shape.bend : 0) - stoop.current) * 0.2
    squat.current += ((stooped ? shape.squat : 0) - squat.current) * 0.2
    {
      const model = body.current?.children[0], hips = model?.getObjectByName('BossHips')
      if (model && hips) {
        // (his body turned forward about his hips' joint (J, in his model's frame), his hips' part turned back as much: his legs as they
        // stood, his hips where they were)
        modelAt.current ??= model.position.clone()
        // (item 1298: and his hips' part folded down (squatted), shorter by `sq` of it about the joint, the whole of him lowered as much)
        const th = stoop.current, sq = squat.current, J = hips.position, c = Math.cos(th), s = Math.sin(th)
        // (item 1328: back over his heels and his head bowed as far as he's got down, eased in and out with it)
        const down = shape.bend > 0 ? Math.min(1, th / shape.bend) : shape.squat > 0 ? Math.min(1, sq / shape.squat) : 0
        // (turned or swayed only by the acting, laid on after his hands below)
        model.rotation.set(th, 0, 0)
        hips.rotation.x = -th
        hips.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5)
        model.position.set(modelAt.current.x, modelAt.current.y + J.y - (J.y * c - J.z * s) - J.y * sq,
          modelAt.current.z + J.z - (J.y * s + J.z * c) - shape.back * down)
        // (item 1868: and back with a drink, his cheeks out with a mouthful (GuestBar3D's sipPose))
        bowHead(model, shape.nod * down - ((o.parent?.userData.sipHead as number | undefined) ?? 0))
      }
    }
    const job = sweep !== undefined || mopping !== undefined || toting || scrub !== undefined || floorWipe !== undefined || !!washHands
    // (item 1811: his other hand alone at something (`holdL`, no `holdR`: a candle carried out to the stone lantern): this one swings as he walks, and is
    // drawn in where it's narrow, as with nothing in either)
    const oneHand = !job && holdK <= 0 && holdKL > 0
    const posing = job || holdK > 0 || oneHand
    // (item 1420: carrying his tray, no job's hands: his hands at its short ends, as a server's are (StaffFigure's OBON_HAND_X), turned with
    // it as it's put down, eased there from his sides as he takes it up and back as he puts it by; at a job's start and end, from and to
    // there. They hung at his sides as he carried it, the tray before him on nothing)
    const carrying = withTray && !posing
    carryLin.current = !seen ? 0 : Math.min(1, Math.max(0, carryLin.current + (carrying ? 1 : -1) * dt / OWNER_HOLD_S))
    trayIn.current = withTray ? (shownFor.current < OWNER_HOLD_S ? Math.min(1, trayIn.current + dt / OWNER_HOLD_S) : 1) : seen && !posing ? Math.max(0, trayIn.current - dt / OWNER_HOLD_S) : 0
    if (tray.current) tray.current.visible = trayIn.current > 0
    const carryK = carryLin.current * carryLin.current * (3 - 2 * carryLin.current), holds = carryK > 0
    const trayTurn = (o.parent?.userData.trayTurn as number | undefined) ?? 0, trayLift = (o.parent?.userData.trayLift as number | undefined) ?? 0
    // (each hand's palm, where it's drawn, from its bone's origin, in the bone's parent's frame: worked out afresh each frame he's at a job,
    // his whole figure's matrices and its skin's brought up to date first (item 174: worked out once, as he came to a job and leant in, it
    // came out a hand's width off, and stayed so: his hands a hand's width off the plate and the sponge, the broom's handle, the cloth))
    if ((posing || holds) && hands.current) { o.updateWorldMatrix(true, false); o.updateMatrixWorld(true) }
    // (his hands free as he walks (no tray shown, no broom, no job): swinging, item 1055)
    const free = (!posing || oneHand) && !withTray
    const sw = free ? Math.sin(ph) * SWING * k : 0
    // (item 1452: and drawn in before his belly through the bar's gates and by what stands at them, as his own figure's; his right hand's side
    // the world's, as he was turned last frame)
    const gh = gateHold.current
    if (last.current) {
      const e = o.matrixWorld.elements, l = Math.hypot(e[0], e[2]) || 1
      atGates(gh, last.current.x, last.current.z, e[0] / l, e[2] / l, free, dt, true, false, sqTo > SUCK.hands || fk.at > SUCK.hands)
    }
    if (hands.current) for (const h of hands.current) {
      if ((!posing && !holds) || !h.node.parent) {
        const s = h.upper ? sw : -sw
        OWNER_HAND.set(0, Math.max(0, s) * 0.6, s)
        drawIn(gh, h.upper, OWNER_HAND)
        h.node.position.copy(h.at).add(OWNER_HAND)
        // (item 2026: nor his arm out to anything: a door's pull, below)
        reachArm(h.node, 0)
        // (item 1406: back from where a job of the floor's had them)
        if (atK > 0) h.node.position.lerp(atTo.current[h.upper ? 1 : 0], atK)
        h.node.quaternion.copy(h.q)
        continue
      }
      const parent = h.node.parent
      const palm = parent.worldToLocal(h.node.localToWorld(drawnCentre(o, h.node))).sub(parent.worldToLocal(h.node.getWorldPosition(OWNER_BONE)))
      // (where the hand is when no job has it: at the tray's end as far as he's taken it up, else where it rests)
      const base = HOLD_BASE[h.upper ? 1 : 0]
      if (holds && o.parent) {
        // (item 2012: out to a side of him on that hand, under its middle; the other off it: as the staff's)
        const aside = (o.parent.userData.trayByHand as number | undefined) ?? 0, there = (h.upper ? 1 : -1) * (trayOff?.[0] ?? 0) > 0, off = there ? 0 : aside
        OWNER_HAND.set((h.upper ? 1 : -1) * OBON_HAND_X * (there ? 1 - aside : 1), 0, -0.02).applyAxisAngle(UP, trayTurn)
          .add(HOLD_P.set(OBON_AT[0] + (trayOff?.[0] ?? 0), OBON_HAND_Y + trayLift, OBON_AT[2] + (trayOff?.[1] ?? 0)))
        base.copy(parent.worldToLocal(o.parent.localToWorld(OWNER_HAND))).sub(palm)
        base.lerpVectors(h.at, base, carryK * (1 - off))
      } else base.copy(h.at)
      // (item 1851: down to a cat, his arm all the way out to his hand)
      // (item 1931: and to a drinks fridge's door and in to its shelves, both of them)
      const arms = o.parent?.userData as { armOut?: boolean; armL?: number; armR?: number } | undefined
      reachArm(h.node, h.upper ? (arms?.armOut ? 1 : arms?.armR ?? 0) * holdK : (arms?.armL ?? 0) * holdKL)
      if (!posing) {
        h.node.position.copy(base)
        if (atK > 0) h.node.position.lerp(atTo.current[h.upper ? 1 : 0], atK)
        h.node.quaternion.copy(h.q)
        continue
      }
      if ((holdK > 0 || oneHand) && !washHands && scrub === undefined && floorWipe === undefined && sweep === undefined) {
        if (h.upper && oneHand) {
          OWNER_HAND.set(0, Math.max(0, sw) * 0.6, sw)
          drawIn(gh, true, OWNER_HAND)
          h.node.position.copy(h.at).add(OWNER_HAND)
        } else if (h.upper) {
          if (holdR) holdTo.current.copy(parent.worldToLocal(OWNER_HAND.copy(holdR))).sub(palm)
          h.node.position.lerpVectors(base, holdTo.current, holdK)
          // (item 1893: laid flat on what's under it (`lay` of the way: a cat he strokes), its fingers the way his arm comes to it, about its palm's middle)
          const lay = ((o.parent?.userData.lay as number | undefined) ?? 0) * holdK
          if (lay > 0 && holdR) {
            // (from his shoulder, his sleeve's own bone, to it)
            const arm = o.getObjectByName(h.node.name.replace('Hand', 'Upper')) ?? parent
            LAY_D.copy(holdR).sub(arm.getWorldPosition(OWNER_BONE)).setY(0)
            if (LAY_D.lengthSq() > 1e-6) {
              const mid = LAY_MID.copy(drawnCentre(o, h.node)).multiply(h.node.scale)
              LAY_Q.copy(h.q).slerp(layTurn(LAY_D.normalize(), LAY_G).premultiply(parent.getWorldQuaternion(LAY_P).invert()), lay)
              h.node.position.add(LAY_D.copy(mid).applyQuaternion(h.node.quaternion)).sub(mid.applyQuaternion(LAY_Q))
              h.node.quaternion.copy(LAY_Q)
              continue
            }
          }
        } else {
          if (holdL) holdToL.current.copy(parent.worldToLocal(OWNER_HAND.copy(holdL))).sub(palm)
          if (holdKL > 0) h.node.position.lerpVectors(base, holdToL.current, holdKL)
          else h.node.position.copy(base)
        }
        h.node.quaternion.copy(h.q)
        continue
      }
      if (washHands) {
        h.node.position.copy(parent.worldToLocal(OWNER_HAND.copy(h.upper ? washHands.right : washHands.left))).sub(palm)
        // (with acting to come over it, from where that has them (below))
        if (atJob) { atTo.current[h.upper ? 1 : 0].copy(h.node.position); if (acts) h.node.position.copy(base); else h.node.position.lerpVectors(base, atTo.current[h.upper ? 1 : 0], atK) }
        continue
      }
      if (scrub !== undefined) {
        const k = scrub * Math.PI * 10
        OWNER_HAND.set(h.upper ? 0.09 + Math.cos(k) * 0.035 : -0.08, 0.36 + (h.upper ? Math.sin(k) * 0.02 : 0), 0.3 + (h.upper ? Math.sin(k) * 0.03 : 0))
        h.node.position.copy(parent.worldToLocal(o.localToWorld(OWNER_HAND))).sub(palm)
        continue
      }
      if (floorWipe !== undefined) {
        // (his own frame is the server's he stands in for, scaled up to his height: the cloth's place brought into it)
        // (item 1407: over to the floor's cloth on his dustpan and back, as a server's)
        const w = floorWipePose(OWNER_HAND.set(...(wipeAt ?? [0.05, 0.004, 0.62])).divideScalar(OWNER_IN_STAFF), (o.parent?.userData.floorCloth as HeldCloth | undefined)?.at)
        OWNER_HAND.copy(h.upper ? w.right : w.left)
        if (h.upper) OWNER_HAND.y += WIPE_LIFT
        h.node.position.copy(parent.worldToLocal(o.localToWorld(OWNER_HAND))).sub(palm)
        continue
      }
      // (item 1710: both hands on the long broom's handle or the mop's; carrying them, up at his belly)
      if (mopping !== undefined) {
        const p = mopPose(mopping)
        h.node.position.copy(parent.worldToLocal(o.localToWorld(OWNER_HAND.copy(h.upper ? p.upper : p.lower)))).sub(palm)
        continue
      }
      if (sweep === undefined) {
        h.node.position.copy(parent.worldToLocal(o.localToWorld(carryHand(OWNER_HAND, h.upper, o.parent?.userData)))).sub(palm)
        if (!h.upper && !o.parent?.userData.broom) h.node.position.copy(base)
        continue
      }
      const p = ownerSweepPose(sweep)
      h.node.position.copy(parent.worldToLocal(o.localToWorld(OWNER_HAND.copy(h.upper ? p.upper : p.lower)))).sub(palm)
    }
    // (item 1827: what he feels acted out, out here too (BossModel has what: Boss's bossFeels), over how he's set just now; and how much of him what
    // he's at leaves free for it, for the next frame: nothing of a tray, a broom, a job of the floor's is let go of for it)
    {
      const model = body.current?.children[0]
      if (model) {
        const r = (model.userData.actRoom ??= newRoom()) as Room, full = job || !!acts || withTray || holdK > 0 || holdKL > 0 || atK > 0 || carryK > 0
        r.head = stooped ? 0.5 : 1
        r.dip = full ? HELD_DIP : 1
        r.wide = k > 0.3 ? 0 : 1
        r.body = stooped || onSteps > 0 ? 0 : full || sqTo > 0 ? 0.35 : k > 0.3 ? 0.7 : 1
        r.up = r.body < 0.7 ? 0 : r.body
        r.spin = r.body === 1 ? TO_SIGHT.stand : 0
        r.r = r.l = full || stooped || onSteps > 0 || sqTo > 0 ? 0 : 1
        layOwnerAct(model)
        // (item 2025: his head turned to what he's at (`look`, radians to his left), his body stood aside from it)
        looking.current += (((o.parent?.userData.look as number | undefined) ?? 0) - looking.current) * (1 - Math.exp(-LOOK_RATE * dt))
        if (Math.abs(looking.current) > 1e-3) turnOwnerHead(model, looking.current)
      }
    }
    // (item 1832: the acting over it all, as on the crew's figures (StaffFigure): made afresh each frame, so it never adds up)
    const acted = acts && body.current?.children[0]
    if (acted) layOwnerActing(acted, unbent(acts.id, actAt(motionOf(acts.id), acts.t, (actS.current ??= stillActing()), acts.amp, acts.free)))
    // (item 1829: his hands where the job has them for all that, the body bent and turned under them: they went with it, up to 17 cm off what they were at)
    if (acted && atK > 0 && hands.current) {
      o.updateMatrixWorld(true)
      for (const h of hands.current) {
        const parent = h.node.parent, to = atTo.current[h.upper ? 1 : 0]
        if (!parent) continue
        // (let go of: from where they were last)
        if (washHands) {
          OWNER_BONE.copy(parent.worldToLocal(h.node.localToWorld(OWNER_HAND.copy(drawnCentre(o, h.node))))).sub(h.node.position)
          to.copy(parent.worldToLocal(OWNER_HAND.copy(h.upper ? washHands.right : washHands.left))).sub(OWNER_BONE)
        }
        h.node.position.lerp(to, atK)
      }
    }
    // (item 1832: and the hand that's on the fire irons still on them, last of all)
    const pin = o.parent?.userData.pin as Pin | undefined
    if (pin && hands.current) pinHand(hands.current[pin.side > 0 ? 1 : 0].node, pin)
    // (item 2032: what his round has to lay on him over all that: his helmet's fit, a look about (`after`, guestbar/ownerRides))
    const drawn = body.current?.children[0]
    if (drawn) (o.parent?.userData.after as ((model: THREE.Object3D) => void) | undefined)?.(drawn)
    // (item 1406: his tray steady as he rocks, bobs and leans, as what's on it is (GuestBar3D lays it by where he is, not by his figure), as high
    // as a server's, lifted as theirs is, and put down on the bar beside a place as he clears it (trayLift, trayOff); item 1420: where theirs is
    // held (OBON_AT, the oblong one's middle), turned about it square to the counter as it's put down (trayTurn))
    // (item 2012, last of all: his hands no further off than a short arm goes, his body after them)
    if (hands.current && body.current) {
      const [l, r] = hands.current, sr = (shortReach.current ??= newFigureReach(body.current, [l.node, r.node], [o.getObjectByName('BossUpperL'), o.getObjectByName('BossUpperR')]))
      sr.into = pin?.into ?? null
      applyReach(sr, dt, (pin?.k ?? 0) > 0 && (pin!.into || /^(slide|push)/.test((o.parent?.userData.act as { id?: string } | undefined)?.id ?? '')) ? AT_THE_DOOR : o.parent?.userData.reachRoom ? (o.parent.userData.reachRoom as ReachRoom) : holdK > 0 || holdKL > 0 || !!washHands || scrub !== undefined || atK > 0 ? AT_WORK : posing || holds ? (pace.current > 0.5 ? CARRYING : WORKING) : POSED)
    }
    const t = tray.current
    if (t?.visible) {
      o.updateMatrix()
      t.matrixAutoUpdate = false
      t.matrix.copy(o.matrix).invert().multiply(TRAY_M.makeTranslation(OBON_AT[0] + (trayOff?.[0] ?? 0), TRAY_FOOT + trayLift, OBON_AT[2] + (trayOff?.[1] ?? 0)))
      if (trayTurn !== 0) t.matrix.multiply(TRAY_TURN_M.makeRotationY(trayTurn))
      // (item 1843: up from below as it's come into his hands, and down out of them)
      if (trayIn.current < 1) { const u = trayIn.current * trayIn.current * (3 - 2 * trayIn.current); t.matrix.multiply(TRAY_TURN_M.makeScale(u, u, u).setPosition(0, -TRAY_DROP * (1 - u), 0)) }
      t.matrixWorldNeedsUpdate = true
    }
  })
  return (
    <group ref={g}>
      <group ref={body} scale={OWNER_IN_STAFF}><BossModel faceOf={faceOf} joins={g} /></group>
      <Suspense fallback={null}><HeldUmbrella carry={brolly} /></Suspense>
      {/* (the broom, when he sweeps up broken glass in a server's stead) */}
      <SweepBroom />
      <mesh ref={tray} position={[OBON_AT[0], TRAY_FOOT, OBON_AT[2]]} geometry={OWNER_TRAY_GEO}>
        <meshToonMaterial color="#3a1a14" />
      </mesh>
    </group>
  )
}
