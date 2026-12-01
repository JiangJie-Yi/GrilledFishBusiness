import { memo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { TRAY_AT as HELD_AT, SweepBroom, ownerSweepPose, floorWipePose, OWNER_BEND } from '@/scene/people/StaffFigure'
import { BossModel, drawnCentre } from '@/shops/grill/staff/Boss'
import { tick } from '@/scene/kit/speed'
import { OWNER_IN_STAFF, OWNER_HAND, OWNER_BONE, OWNER_TRAY_GEO } from './staffPoses'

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
 * job), swinging forward and back opposite each other (SWING, his hands' own units, as Boss's), a little up as they come forward
 */
const STEP_OF = 0.2, BOB_OF = 0.025, ROCK = 0.09, LEAN = 0.09, SQUASH = 0.04, SWING = 0.08
/** (item 1129, the owner's 「再打掃的時候應該要彎喲?」, a shot of the owner sweeping, the whole of him tipped forward about his feet like a
 * tumbler going over) how far he bends at his waist to sweep or wipe the floor: his body over it, his hips' part (Boss's BossHips) kept
 * upright under him and his hips where they were, as he bends at the waist in his futon (items 1110, 1111). No further than his head went
 * tipped (OWNER_BEND about his feet), so his sweeping's places by the bar (GuestBar3D's STOOP_CLEAR) hold: as far forward at most */
const OWNER_STOOP = 0.65
const WAS_AT = new THREE.Vector3(), TALL_BOX = new THREE.Box3(), TALL_SIZE = new THREE.Vector3()
export const OwnerWalker = memo(OwnerWalkerImpl)
function OwnerWalkerImpl() {
  const g = useRef<THREE.Group>(null)
  const last = useRef<THREE.Vector3 | null>(null)
  const pace = useRef(0)
  const tray = useRef<THREE.Mesh>(null)
  /** (item 1055) his figure (squashed as he lands), how far through his steps he is, his height (the world's; his frame's) */
  const body = useRef<THREE.Group>(null)
  const steps = useRef(0)
  const tall = useRef<{ world: number; own: number } | null>(null)
  /** his hands (the model's own nodes) and where they rest, found once he's drawn */
  const hands = useRef<{ node: THREE.Object3D; at: THREE.Vector3; q: THREE.Quaternion; upper: boolean }[] | null>(null)
  /** (item 1129) how far he's bent at the waist just now, and where his model stands in his figure upright */
  const stoop = useRef(0)
  const modelAt = useRef<THREE.Vector3 | null>(null)
  useFrame((_, delta) => {
    const o = g.current
    if (!o) return
    const dt = tick(delta)
    // (how fast he's going, 0 to 1 at a walk (as the staff's figures have it); from nothing while he's out of sight, not from where he was
    // put away)
    if (o.parent && !o.parent.visible) { last.current = null; pace.current = 0 }
    else {
      const at = o.getWorldPosition(OWNER_AT)
      const moved = last.current ? Math.hypot(at.x - last.current.x, at.z - last.current.z) : 0
      const sp = moved / Math.max(dt, 1e-3)
      ;(last.current ??= new THREE.Vector3()).copy(at)
      pace.current += (Math.min(1, sp / 0.6) - pace.current) * Math.min(1, dt * 8)
      // (his height, once he's drawn: a step's length from it)
      if (!tall.current && body.current) {
        TALL_BOX.setFromObject(body.current).getSize(TALL_SIZE)
        if (TALL_SIZE.y > 0) tall.current = { world: TALL_SIZE.y, own: TALL_SIZE.y / Math.max(1e-6, o.getWorldScale(WAS_AT).y) }
      }
      if (tall.current) steps.current += moved / (STEP_OF * tall.current.world)
    }
    const k = pace.current
    // (item 1055: a step at a time, as at his fire)
    const ph = steps.current * Math.PI
    o.rotation.z = Math.sin(ph) * ROCK * k
    o.position.y = Math.abs(Math.sin(ph)) * BOB_OF * (tall.current?.own ?? 0) * k
    if (body.current) {
      const q = 1 - Math.abs(Math.cos(ph)) * SQUASH * k
      body.current.scale.set(OWNER_IN_STAFF * (2 - q), OWNER_IN_STAFF * q, OWNER_IN_STAFF * (2 - q))
    }
    // (sweeping up broken glass, or the broom carried: the tray put by)
    // (nor while he's down sweeping or wiping the floor (item 116: the tray showed in his hands as he wiped, a black disc on the floor))
    // (nor on an errand, the till, the skewers, the sink or sweeping up, there and back (trayDown, item 249: back from sweeping up broken glass
    // he had it in his hands again, an empty black disc, "a black plate"))
    if (tray.current) tray.current.visible = !o.parent?.userData.broom && o.parent?.userData.scrub === undefined && o.parent?.userData.sweep === undefined
      && o.parent?.userData.floorWipe === undefined && o.parent?.userData.washHands === undefined && o.parent?.userData.handsAt === undefined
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
    // (wiping a spill off the floor after (item 164): stooped as for the sweep, the broom put by, a hand on the cloth)
    const floorWipe = o.parent?.userData.floorWipe as number | undefined
    const wipeAt = o.parent?.userData.wipeAt as [number, number, number] | undefined
    // (washing up at the sink (item 103): leant a little over the basin, both hands down in it, the right scrubbing round on the plate)
    const scrub = o.parent?.userData.scrub as number | undefined
    // (washing a plate up by hand (item 174): each hand where the washing has it, in the world: the left on the plate, the right with the sponge)
    // (or both at a job's places in the world: the open sake bottle as he pours a customer's tokkuri at the sake station (item 177))
    const washHands = (o.parent?.userData.washHands ?? o.parent?.userData.handsAt) as { left: THREE.Vector3; right: THREE.Vector3 } | undefined
    // (stooped over the small broom while he sweeps, upright after: bent at the waist, item 1129, his figure upright under it)
    // (leant in a little as he walks, item 1055)
    const stooped = sweep !== undefined || floorWipe !== undefined
    o.rotation.x += ((stooped ? 0 : scrub !== undefined || washHands ? OWNER_BEND * 0.35 : LEAN * k) - o.rotation.x) * 0.2
    stoop.current += ((stooped ? OWNER_STOOP : 0) - stoop.current) * 0.2
    {
      const model = body.current?.children[0], hips = model?.getObjectByName('BossHips')
      if (model && hips) {
        // (his body turned forward about his hips' joint (J, in his model's frame), his hips' part turned back as much: his legs as they
        // stood, his hips where they were)
        modelAt.current ??= model.position.clone()
        const th = stoop.current, J = hips.position, c = Math.cos(th), s = Math.sin(th)
        model.rotation.x = th
        hips.rotation.x = -th
        model.position.set(modelAt.current.x, modelAt.current.y + J.y - (J.y * c - J.z * s), modelAt.current.z + J.z - (J.y * s + J.z * c))
      }
    }
    const posing = sweep !== undefined || scrub !== undefined || floorWipe !== undefined || !!washHands
    // (each hand's palm, where it's drawn, from its bone's origin, in the bone's parent's frame: worked out afresh each frame he's at a job,
    // his whole figure's matrices and its skin's brought up to date first (item 174: worked out once, as he came to a job and leant in, it
    // came out a hand's width off, and stayed so: his hands a hand's width off the plate and the sponge, the broom's handle, the cloth))
    if (posing && hands.current) { o.updateWorldMatrix(true, false); o.updateMatrixWorld(true) }
    // (his hands free as he walks (no tray shown, no broom, no job): swinging, item 1055)
    const free = !posing && !o.parent?.userData.broom && !tray.current?.visible
    const sw = free ? Math.sin(ph) * SWING * k : 0
    if (hands.current) for (const h of hands.current) {
      if (!posing || !h.node.parent) {
        const s = h.upper ? sw : -sw
        h.node.position.copy(h.at)
        if (s || h.node.position.z !== h.at.z) h.node.position.add(OWNER_HAND.set(0, Math.max(0, s) * 0.6, s))
        h.node.quaternion.copy(h.q)
        continue
      }
      const parent = h.node.parent
      const palm = parent.worldToLocal(h.node.localToWorld(drawnCentre(o, h.node))).sub(parent.worldToLocal(h.node.getWorldPosition(OWNER_BONE)))
      if (washHands) {
        h.node.position.copy(parent.worldToLocal(OWNER_HAND.copy(h.upper ? washHands.right : washHands.left))).sub(palm)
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
        const w = floorWipePose(OWNER_HAND.set(...(wipeAt ?? [0.05, 0.004, 0.62])).divideScalar(OWNER_IN_STAFF))
        h.node.position.copy(parent.worldToLocal(o.localToWorld(OWNER_HAND.copy(h.upper ? w.right : w.left)))).sub(palm)
        continue
      }
      const p = ownerSweepPose(sweep!)
      h.node.position.copy(parent.worldToLocal(o.localToWorld(OWNER_HAND.copy(h.upper ? p.upper : p.lower)))).sub(palm)
    }
  })
  return (
    <group ref={g}>
      <group ref={body} scale={OWNER_IN_STAFF}><BossModel /></group>
      {/* (the broom, when he sweeps up broken glass in a server's stead) */}
      <SweepBroom owner />
      <mesh ref={tray} position={[HELD_AT[0], HELD_AT[1] - 0.003, HELD_AT[2]]} geometry={OWNER_TRAY_GEO}>
        <meshToonMaterial color="#3a1a14" />
      </mesh>
    </group>
  )
}
