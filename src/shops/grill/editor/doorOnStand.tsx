// (item 2026) A real door on the character viewer's stage for the motions done at one: a toilet's own (dining/wc: its frame, its leaf, the timbers it runs in), stood before the figure as it
// stands in the shop, opened or shut by the motion being played just as it is there (game/world/doorHands): the leaf wherever the hand has it, let go of to roll the last of its way; their
// feet and their shoulder after it. And one of the bar's swing doors (roasting/barGate's own) for the one they're pushed at. Only in the motion editor.
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { DOORS, gripAt, gripsOf, handFor, handOn, leafAlone, roundTo, SHOP_ME, SHOULDERED, standFor, type DoorId } from '@/game/world/doorHands'
import { newUmbPose } from '@/game/guests/rainGear'
import { SHOVE, shoved, shovedAt } from '@/game/staff/gateShove'
import { GATE_LEAF, leafAt } from '@/game/staff/gateSwing'
import type { Pin } from '@/scene/people/pinnedHand'
import type { GearAt } from '@/scene/people/rainGear3D'
import { inkBoxes } from '@/scene/render/inkHull'
import { BAR_GATES } from '@/shops/grill/bar'
import { DOOR_LIFT, DOOR_OUT, useWcDoor } from '@/shops/grill/dining/wc'
import { OWNER_IN_STAFF, STAFF_SCALE } from '@/shops/grill/guestbar/fixedSizes'
import { LeafOf, PostOf } from '@/shops/grill/roasting/barGate'
import { newOwnerHands, ownerAtDoor, ownerLetsGo } from '@/shops/grill/staff/ownerDoor'
import { PLAY, REST, usePlayed } from './motionPlayer'
import type { Rig } from './motionRigs'

/** a customer's hand on it, as the shop tells them it (their figure's `gear`); none, not at one */
const GEAR: GearAt = { umb: -1, pose: newUmbPose(), standAt: null, coat: -1, worn: false, coatPose: null, bundle: 0 }
export const gearOnStand = () => (GEAR.door ? GEAR : null)
/** the figure's hand held to what they're at, as the shop tells them (StaffFigure's and the owner's walker's userData.pin, a customer's gear): their arm and their body after it as there */
function held(g: THREE.Object3D, pin: Pin | null) {
  g.userData.pin = pin ?? undefined
  if (pin) { const d = (GEAR.door ??= { at: pin.at, k: 0, left: false }); d.at = pin.at; d.k = pin.k; d.left = pin.side > 0; d.into = pin.into } else GEAR.door = undefined
}
/** (and let go of as the stage's cleared of it) */
const useLetGo = (figure: Group) => useEffect(() => { const g = figure.current; return () => { if (g) held(g, null) } }, [figure])
/** the owner's own hand on it, once his model's had its frame: he's no walker here to have it so */
function useHisHand(boss: boolean, figure: Group) {
  const his = useMemo(() => newOwnerHands(), [])
  useFrame((_, dt) => {
    const g = figure.current
    if (!boss || !g) return
    let m = g.getObjectByName('BossHandL') ?? null
    while (m && m.parent !== g) m = m.parent
    if (m) ownerAtDoor(his, m, g.userData.pin as Pin | undefined, dt)
  })
  useEffect(() => () => ownerLetsGo(his), [his])
}
/** the stage turned for it: seen from behind them, on the side of the hand that does it; the camera this much further back, aimed this much higher and up over that */
const TURNED = Math.PI - 0.82, BACK = 1.5, AIMED = 0.16, OVER = 0.75
/** back to where it began for another go, this long before that (of the rest after it) */
const AGAIN = 0.16
const HAND = { along: 0, out: 0 }, HELD = { grip: 0, drawn: 0 }
const soft = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x) }
/** which of the motions are done at a door, and which door: the one their right hand does it at */
const AT: Record<string, { door: Extract<DoorId, 'wcM' | 'wcF'>; does: 'open' | 'shut'; shove?: boolean }> = {
  slideOpen: { door: 'wcM', does: 'open' }, slideShut: { door: 'wcF', does: 'shut' }, shoveDoor: { door: 'wcM', does: 'open', shove: true } }
/** (and the one that's done at the bar's swing door) */
const PUSHED = 'pushDoor'

type Group = React.RefObject<THREE.Group | null>
/** `figure`: who's on the stand (scaled to it); `feet`: what they stand in, moved with them; `turn`: the turntable; `home`: the stage put back as it was fitted (the viewer's) */
type OnStand = { boss: boolean; figure: Group; feet: Group; turn: Group; home: React.RefObject<(() => void) | null> }
export function DoorOnStand({ rig, ...on }: OnStand & { rig: Rig }) {
  const id = usePlayed(rig), at = AT[id]
  if (id === PUSHED) return <TheGate {...on} />
  return at ? <TheDoor key={id} {...at} {...on} /> : null
}

/** the stage turned about and stood back from, for them and the door both to be seen (its 回正 too); put back as it was after */
function useTurned({ feet, turn, home }: Pick<OnStand, 'feet' | 'turn' | 'home'>) {
  const camera = useThree((s) => s.camera), controls = useThree((s) => s.controls) as unknown as { target: THREE.Vector3; update: () => void } | null
  useEffect(() => {
    const t = turn.current, f = feet.current, own = home.current
    if (!t || !controls) return
    const place = () => {
      own?.()
      t.rotation.y = TURNED
      camera.position.sub(controls.target).multiplyScalar(BACK).add(controls.target)
      controls.target.y += AIMED
      camera.position.y += OVER
      controls.update()
    }
    home.current = place
    place()
    return () => { home.current = own; own?.(); f?.position.set(0, 0, 0); f?.rotation.set(0, 0, 0) }
  }, [camera, controls, feet, turn, home])
}

/** the bar's swing door as it's hung by the drinks' fridges, its tip to their right: how far open it goes (rad); how far short of being at it they are to begin with, and how far in after it they step
 * (the bar's measure) */
const GATE = { G: BAR_GATES[1].leaf, open: 1.4, from: 0.16, step: 0.17 }, SWUNG = { ang: 0, vel: 0 }
function TheGate({ boss, figure, feet, turn, home }: OnStand) {
  const root = useRef<THREE.Group>(null), leaf = useRef<THREE.Group>(null)
  const pin = useMemo<Pin>(() => ({ side: -1, at: new THREE.Vector3(), k: 0, palm: null, into: new THREE.Vector3(), arm: true }), [])
  useTurned({ feet, turn, home })
  useLetGo(figure)
  useFrame(() => {
    const g = figure.current, f = feet.current, r = root.current, l = leaf.current
    if (!g || !f || !r || !l) return
    held(g, null)
    // (as big to them as it is in the shop)
    const u = g.scale.x / STAFF_SCALE
    r.scale.setScalar(u)
    r.position.set((GATE.G / 2) * u, 0, (boss ? SHOVE.belly : SHOVE.hand) * u)
    const m = PLAY.rig.of(PLAY.id), t = PLAY.t, now = gripAt(m, Math.min(t, 1), HELD), { on, off, v } = gripsOf(m)
    const again = m.loop || !PLAY.again ? 0 : soft((t - (1 + REST - AGAIN)) / AGAIN)
    // (in their hand; let go of, on by itself)
    SWUNG.ang = now.drawn * GATE.open; SWUNG.vel = v * GATE.open
    if (t > off) shoved(SWUNG, GATE.open, (t - off) * m.s)
    const ang = SWUNG.ang * (1 - again), [x, z] = leafAt(ang, 1)
    l.position.set(x, 0, z)
    l.rotation.y = ang
    const at = -GATE.from * (1 - soft(t / Math.max(0.01, on))) + GATE.step * soft((t - on) / Math.max(0.01, off - on))
    f.position.set(0, 0, (at + (-GATE.from - at) * again) * u)
    // (the owner's belly's at it before his hands are)
    if (boss || now.grip <= 0) return
    const touch = m.touch
    l.updateWorldMatrix(true, false)
    l.localToWorld(pin.at.set(shovedAt(GATE.G / 2, GATE.G) + (touch?.[0] ?? 0), SHOVE.up + (touch?.[1] ?? 0), GATE_LEAF.thick / 2 + SHOVE.palm - (touch?.[2] ?? 0)))
    pin.k = now.grip
    // (square before them, however far it's swung)
    f.getWorldDirection(pin.into!)
    held(g, pin)
  }, -1)
  return (
    <group ref={root} rotation-y={Math.PI} name="door-on-stand">
      <group ref={leaf}><LeafOf end={1} G={GATE.G} /></group>
      <PostOf end={1} />
    </group>
  )
}

function TheDoor({ door: which, does, shove, boss, figure, feet, turn, home }: OnStand & (typeof AT)[string]) {
  const made = useWcDoor(), d = DOORS[which]
  const { frame, leaf, rail } = useMemo(() => {
    const leaf = made.panel()
    leaf.add(inkBoxes(leaf, [[leaf]], 0.0026))
    return { frame: made.frame(), leaf, rail: made.rail(which === 'wcM' ? 'm' : 'f') }
  }, [made, which])
  // (its own shapes and stuffs, not its ink's (the shop's too))
  useEffect(() => () => {
    for (const o of [frame, leaf, rail]) o.traverse((q) => {
      const m = q as THREE.Mesh
      if (!m.isMesh) return
      m.geometry.dispose()
      for (const x of ([] as THREE.Material[]).concat(m.material)) if ((x as THREE.MeshToonMaterial).isMeshToonMaterial) x.dispose()
    })
  }, [frame, leaf, rail])
  const root = useRef<THREE.Group>(null), slid = useRef<THREE.Group>(null)
  const pin = useMemo<Pin>(() => ({ side: -1, at: new THREE.Vector3(), k: 0, palm: null, into: new THREE.Vector3(), arm: true }), [])
  useTurned({ feet, turn, home })
  useLetGo(figure)
  useFrame(() => {
    const g = figure.current, f = feet.current, r = root.current, l = slid.current
    if (!g || !f || !r || !l) return
    held(g, null)
    // (as big to them as it is in the shop: the doors' own measure's the staff's, game/world/doorHands)
    const u = g.scale.x / (boss ? OWNER_IN_STAFF : 1)
    r.scale.setScalar(u)
    const m = PLAY.rig.of(PLAY.id), t = PLAY.t, now = gripAt(m, Math.min(t, 1), HELD), grips = gripsOf(m)
    // (gone back to begin again, the last of the rest)
    const again = m.loop || !PLAY.again ? 0 : soft((t - (1 + REST - AGAIN)) / AGAIN)
    const alone = leafAlone(m, t, does), start = does === 'open' ? 0 : 1, k = alone + (start - alone) * again
    l.position.z = d.opens * d.run * k
    // (their hand where it's on it, or was as they let it go)
    const on = t <= grips.off ? alone : leafAlone(m, grips.off - 1e-6, does), side = handFor(d, false, does)
    handOn(d, false, on, HAND, does)
    const slide = shove ? 0 : standFor(d, false, does, HAND.along, side), near = shove ? (d.stop.out - d.pull.out - SHOULDERED.from) * now.grip : 0
    r.position.set(0, 0, d.stop.out * u)
    // (along the wall is off to their right as they face it)
    const s0 = shove ? 0 : (handOn(d, false, start, BEGAN, does), standFor(d, false, does, BEGAN.along, side))
    const stood = slide + (s0 - slide) * again
    f.position.set(-stood * u, 0, near * u)
    f.rotation.y = shove ? -d.opens * SHOULDERED.round * now.grip : -roundTo(false, side, true, HAND.along, stood) * now.grip
    if (shove || now.grip <= 0) return
    const off = m.touch
    r.updateWorldMatrix(true, false)
    pin.at.set(-HAND.out - (off?.[2] ?? 0), d.pull.up + (off?.[1] ?? 0), HAND.along + d.opens * (does === 'open' ? 1 : -1) * (off?.[0] ?? 0))
    r.localToWorld(pin.at)
    pin.side = side > 0 ? -1 : 1
    pin.k = now.grip
    pin.into!.set(1, 0, 0).transformDirection(r.matrixWorld)
    held(g, pin)
    // (the clock first, then this, then the figure: motionPlayer's MotionClock)
  }, -1)
  useHisHand(boss, figure)
  // (its rail as it lies in the shop: made toward +z, the men's turned about its own line)
  const men = which === 'wcM'
  return (
    <group ref={root} rotation-y={-Math.PI / 2} name="door-on-stand">
      <group scale={1 / SHOP_ME}>
        <primitive object={frame} />
        <primitive object={rail} />
      </group>
      <group ref={slid}><group scale={1 / SHOP_ME}><group position={[-DOOR_OUT, DOOR_LIFT, 0]} scale={[1, 1, men ? 1 : -1]}><primitive object={leaf} /></group></group></group>
      {/* (a boarded sill under it and the way it runs, past the turntable's edge) */}
      <mesh position={[-0.03, -0.045, d.opens * d.run * 0.5]} receiveShadow>
        <boxGeometry args={[0.34, 0.08, d.way + d.run + 0.24]} />
        <meshStandardMaterial color="#4a3222" roughness={0.7} />
      </mesh>
    </group>
  )
}
const BEGAN = { along: 0, out: 0 }
