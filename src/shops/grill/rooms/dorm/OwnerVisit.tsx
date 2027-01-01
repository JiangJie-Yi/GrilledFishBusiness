// (item 1960, the owner's 「有時會跟老闆或是其他員工一起打遊戲」) The owner up here with those living in (game/staff/ownerVisit has when and for how long; staff/Boss walks him to
// the stair behind the staff's door and home from it, bar's HOME_VISIT between them): up its steps, across to a cushion, at something with them as anyone up here is (one of
// game/staff/dormHome's people), and what he had put by and down the stair again as he's had his time, or he's wanted downstairs.
import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CLIMB_S, WALK_MPS } from '@/game/staff/dormLife'
import type { Acting } from '@/game/staff/acting'
import { OWNER_AT_HOME, UP_S, askScene, askToGame, backSoon, callAway, canTalk, enterHome, leaveHome, wayOut, type HomePerson } from '@/game/staff/dormHome'
import { STAIR_TOP, footOver, lengthOfWay, onStair as stairAt, stepAlong, type Pt } from '@/game/staff/dormPlaces'
import type { HandLie } from '@/game/staff/dormPoses'
import { visitSeat } from '@/game/staff/ownerVisit'
import { CARRYING, POSED } from '@/game/staff/shortArm'
import { DORM_SAT } from '@/game/world/dormNow'
import type { CrewFace } from '@/scene/people/faceSheet'
import { applyReach, undoReach, type FigureReach } from '@/scene/people/bodyReach'
import { FigureHit } from '@/scene/people/FigureHit'
import { HOME_HINT } from '@/scene/people/StaffFigure'
import { makeEmote, type Emote } from '@/scene/people/crewEmote'
import { toDorm } from '@/scene/props/floors'
import { BossModel, HAND_HANG_L, HAND_HANG_R, drawnCentre, langNow } from '@/shops/grill/staff/Boss'
import { shortArms } from '@/shops/grill/staff/bossArms'
import { HOME_VISIT } from '@/shops/grill/bar'
import { newOwnerHands, ownerAtDoor } from '@/shops/grill/staff/ownerDoor'
import { atBalcony, newAtBalcony } from './balconyHand'
import { bathActing } from './bathHand'
import { makeHeld } from './held'
import { AT_HOME, HOME_CTX, type HomeJob } from './homeNow'
import type { Life } from './life'

const ID = OWNER_AT_HOME
/** the top of his head in his own frame */
const HEAD_TOP = 1.09
/** the longest he's waited for to put by what he has (s); how quick his steps are, how far they lift him and rock him */
const PUT_BY_S = 11, STEPS_S = 0.8 / 0.28, BOB = 0.035, ROCK = 0.09
/** how far he leans into his walk (radians) */
const WALK_LEAN = 0.09
const UNDO = new THREE.Matrix4(), P = new THREE.Vector3(), P2 = new THREE.Vector3(), HANG = new THREE.Vector3()
const STEP: Pt & { yaw: number } = { x: 0, z: 0, yaw: 0 }
/** (item 2015) called for downstairs with the washing not all in yet: so many times everybody's pace at the rest of it */
const CALLED_PACE = 2
const wrapPi = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
/** a hand of his where the pose has it, in his own frame, some of it (`on`) kept to where he sits as he leans (`undo`); his hands' parts rest at nothing, the mittens where they
 * hang (`hang`): turned about the mitten */
function handTo(o: THREE.Object3D | undefined, h: HandLie, hang: THREE.Vector3, undo: THREE.Matrix4) {
  if (!o || h.k <= 0) return
  P.set(h.x, h.y, h.z)
  if (h.on > 0) P.lerp(P2.copy(P).applyMatrix4(undo), h.on)
  P.lerp(hang, 1 - h.k)
  o.rotation.set(h.rx * h.k, h.ry * h.k, h.rz * h.k)
  o.position.copy(P).sub(HANG.copy(hang).applyEuler(o.rotation))
}

const atMouth = (h: HandLie) => h.k > 0.5 && h.y > 0.55 && Math.abs(h.x) < 0.2
/** (item 2031) his name over him and what he's at, as the others have theirs: what's behind him isn't pointed at through him */
const hisName = () => AT_HOME.nameOf?.(ID) ?? ''
const hisHint = () => { const act = AT_HOME.h.who.get(ID)?.act, l = langNow(); return act ? HOME_HINT[act === 'tv' ? 'watch' : act][l === 'ja' ? 1 : l === 'en' ? 2 : 0] : '' }

export const OwnerVisit = memo(function OwnerVisit({ top, living, fig, life, lifeMat }: {
  /** the stair's head; how many live in; his figure's size in the room */
  top: THREE.Vector3; living: number; fig: number; life: Life; lifeMat: THREE.Material }) {
  const g = useRef<THREE.Group>(null), body = useRef<THREE.Group>(null)
  const job = useMemo<HomeJob>(() => ({ home: null }), []), held = useMemo(() => makeHeld(life, lifeMat), [life, lifeMat])
  /** (item 2026) the balcony's glass door, slid open and shut by his own hand as it is by theirs: him at it, what his body does with it, and after his hand */
  const glass = useMemo(() => newAtBalcony(), []), slides = useRef<Acting | null>(null), hands = useMemo(() => newOwnerHands(), [])
  const acting = useMemo(() => () => (glass.w?.act ? (slides.current = bathActing(glass.w, slides.current)) : job.home?.a ?? null), [job, glass]), faceOf = useMemo(() => () => job.face as CrewFace | undefined, [job])
  const st = useRef({ mode: 'gone' as 'gone' | 'climb' | 'home' | 'down', t: 0, clock: 0, wait: 0, ph: 0, lean: 0, yaw: 0, way: [] as Pt[], len: 0, most: Infinity, stance: 'stand' as HomePerson['stance'], low: 0,
    hands: null as { r?: THREE.Object3D; l?: THREE.Object3D } | null, mark: null as Emote | null, short: null as FigureReach | null })
  useEffect(() => {
    AT_HOME.jobs.set(ID, job)
    return () => { if (AT_HOME.jobs.get(ID) === job) AT_HOME.jobs.delete(ID); leaveHome(AT_HOME.h, ID); DORM_SAT.delete(ID) }
  }, [job])
  useFrame((_, dt) => {
    const o = g.current, m = body.current?.children[0], s = st.current, V = HOME_VISIT, H = AT_HOME.h, floor = top.y
    if (!o || !m) return
    // (his figure's own frame, just before this, has put his hands afresh)
    if (s.short) undoReach(s.short, false)
    if (!V.on || V.gone) {
      if (s.mode !== 'gone') { s.mode = 'gone'; leaveHome(H, ID); DORM_SAT.delete(ID); H.forHim = null }
      if (o.visible) o.visible = false
      return
    }
    V.seen = performance.now()
    s.t += dt
    let person: HomePerson | null = null, moving = false, shown = true
    // (the room only now looked at: coming up the stair still, or at something with them already)
    if (s.mode === 'gone') {
      s.t = V.t; s.wait = 0
      // (item 2015: up for the washing: straight to it)
      H.forHim = V.leave ? null : V.errand
      if (V.t < CLIMB_S) s.mode = 'climb'
      // (just at the stair's head: come from the safe, on to the washing (staff/Boss))
      else { enterHome(H, ID, visitSeat(living), V.t < CLIMB_S + 0.2 ? STAIR_TOP : null, HOME_CTX); s.mode = 'home' }
    }
    /** stood, or sat (`low` of the way down onto it), at (x, z) */
    const place = (x: number, z: number, low: number) => { const k = low * low * (3 - 2 * low); o.position.set(x, floor + (AT_HOME.table ? footOver(x, z) : 0) - 0.03 * k, z) }
    /** on the stair, `c` of the way up it */
    const onStair = (c: number, down: boolean) => {
      stairAt(c, o.position)
      s.yaw = down ? 0 : Math.PI
      moving = true
    }
    if (s.mode === 'climb') {
      const c = Math.min(1, s.t / CLIMB_S)
      onStair(c, false)
      if (c >= 1) { enterHome(H, ID, visitSeat(living), STAIR_TOP, HOME_CTX).yaw = s.yaw; s.mode = 'home'; s.t = 0 }
    } else if (s.mode === 'home') {
      const p = person = H.who.get(ID) ?? enterHome(H, ID, visitSeat(living), STAIR_TOP, HOME_CTX)
      // (asked up for a game (the player's click on the console): to it)
      if (V.game && !V.leave && H.who.size > 1) { V.game = false; askToGame(H) }
      // (asked up to two at odds: the three of them sat down to it, if they're both about still)
      if (V.talk && !V.leave && AT_HOME.table) { if (V.talk.every((id) => H.who.has(id))) askScene(H, 'mediate', [...V.talk, ID]); V.talk = null }
      // (item 2015: that seen to, off down again)
      if (V.errand && !H.forHim && !p.act && !p.hold) V.leave = true
      if (V.errand && V.late && p.pace) p.pace = CALLED_PACE
      callAway(H, ID, V.leave)
      if (V.leave) s.wait += dt
      place(p.x, p.z, p.stance === 'sit' ? p.low : 0)
      // (item 2026: no further than the balcony's door till his hand has it out of the way; left open as he goes out only to take in what's hung there)
      p.most = atBalcony(glass, o, m, p.way, p.s, p.len, p.hold !== null, p.yaw, dt, backSoon(p), drawnCentre)
      s.yaw = glass.yaw
      moving = p.moving
      if (V.leave && ((!p.act && !p.way && !p.hold) || s.wait > PUT_BY_S)) {
        s.way = wayOut(H, ID) ?? [{ x: p.x, z: p.z }, STAIR_TOP]
        s.len = lengthOfWay(s.way); s.stance = p.stance; s.low = p.low
        leaveHome(H, ID)
        s.mode = 'down'; s.t = 0; s.most = Infinity; person = null
      }
    } else if (s.mode === 'down') {
      const up = s.stance === 'stand' ? 0 : UP_S[s.stance] * s.low, walk = s.len / WALK_MPS
      if (s.t < up) place(s.way[0].x, s.way[0].z, s.low * (1 - s.t / up))
      else if (s.t < up + walk) {
        // (item 2026: called in from out there, stood at its door till it's open)
        let d = (s.t - up) * WALK_MPS
        moving = d <= s.most
        if (!moving) { s.t -= (d - s.most) / WALK_MPS; d = s.most }
        stepAlong(s.way, s.len, d, STEP)
        s.yaw += wrapPi(STEP.yaw - s.yaw) * Math.min(1, dt * 9)
        place(STEP.x, STEP.z, 0)
        s.most = atBalcony(glass, o, m, s.way, d, s.len, false, s.yaw, dt, false, drawnCentre)
        s.yaw = glass.yaw
      } else {
        const c = 1 - (s.t - up - walk) / CLIMB_S
        if (c <= 0) { V.gone = true; shown = false } else onStair(c, true)
      }
    }
    if (o.visible !== shown) o.visible = shown
    o.rotation.y = s.yaw
    if (s.mode !== 'home') { job.home = null; job.face = undefined }
    // (his figure put back as it stands and what he's at laid on it, its own frame just before this: his step over that, then his hands)
    s.ph = moving ? s.ph + dt * STEPS_S * (person?.pace ?? 1) : 0
    const step = Math.sin(s.ph * Math.PI)
    // (leant into his walk; upright by the time he's at the balcony's door, and for his first step from it: his brow was in the glass)
    const atGlass = !!glass.w && (glass.w.hold / glass.w.per < 0.35 || (glass.w.pin?.k ?? 0) > 0)
    s.lean += ((moving && !atGlass ? WALK_LEAN : 0) - s.lean) * Math.min(1, dt * 7)
    m.rotation.x += s.lean
    if (moving) { m.position.y += Math.abs(step) * BOB; m.rotation.z += step * ROCK }
    const hs = s.hands ??= { r: m.getObjectByName('BossHandR'), l: m.getObjectByName('BossHandL') }, pose = job.home
    if (moving) { hs.r?.position.set(0, 0, step * 0.03); hs.l?.position.set(0, 0, -step * 0.03) }
    m.updateMatrix()
    if (pose) {
      UNDO.copy(m.matrix).invert()
      handTo(hs.r, pose.r, HAND_HANG_R, UNDO)
      handTo(hs.l, pose.l, HAND_HANG_L, UNDO)
    }
    // (item 2026: last of all that hand on the door's pull, his arm out to it and his body after it)
    ownerAtDoor(hands, m, glass.w?.pin, dt)
    // (what's over his head, as theirs: game/staff/heartPoses)
    if (pose && pose.mark !== 'none' && !s.mark) { s.mark = makeEmote(HEAD_TOP, HEAD_TOP * 0.36); m.add(s.mark.g); toDorm(s.mark.g) }
    s.mark?.update((s.clock += dt), pose?.mark ?? 'none', pose?.level ?? 0)
    held.draw(person, pose, m, living)
    // (item 2012: his arms no longer than they are, his body after them; a cup at his mouth goes with that)
    const sr = (s.short ??= shortArms(body.current!))
    sr.own[0] = !!pose && atMouth(pose.l); sr.own[1] = !!pose && atMouth(pose.r)
    applyReach(sr, dt, moving ? CARRYING : (pose && job.homeRoom) || POSED)
    if (person && canTalk(person)) { if (!DORM_SAT.has(ID)) DORM_SAT.set(ID, performance.now()) } else DORM_SAT.delete(ID)
  })
  return (
    <group ref={g} visible={false}>
      <group name="owner-visit" scale={fig}>
        <group ref={body}><BossModel face="idle" faceOf={faceOf} acting={acting} /><FigureHit title={hisName} hint={hisHint} own /></group>
        <primitive object={held.root} />
      </group>
    </group>
  )
})
