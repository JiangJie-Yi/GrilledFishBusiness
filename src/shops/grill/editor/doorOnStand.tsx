// (item 2026) A real door on the character viewer's stage for the motions done at one: a toilet's own (dining/wc: its frame, its leaf, the rail it runs on), stood before the figure as it
// stands in the shop, opened or shut by the motion being played just as it is there (game/world/doorHands): the leaf wherever the hand has it, let go of to roll the last of its way; their
// feet and their shoulder after it. Only in the motion editor.
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { DOORS, gripAt, gripsOf, handFor, handOn, leafAlone, standFor, type DoorId } from '@/game/world/doorHands'
import { pinHand, type Pin } from '@/scene/people/pinnedHand'
import { inkBoxes } from '@/scene/render/inkHull'
import { DOOR_LIFT, DOOR_OUT, useWcDoor } from '@/shops/grill/dining/wc'
import { drawnCentre } from '@/shops/grill/staff/Boss'
import { PLAY, REST, usePlayed } from './motionPlayer'
import type { Rig } from './motionRigs'

/** how tall a grown-up is, in a door's measure and in their own figure's (the owner's a little less): how big the door is to them */
const TALL = { door: 1.07, crew: 0.97, boss: 0.95 }
/** shoved open with a shoulder: how far side on they are to it and how much nearer (staff/doorRun's SHOULDERED) */
const SHOVED = { round: 1.15, near: 0.1 }
/** the stage turned for it: seen from behind them, on the side of the hand that does it; the camera this much further back, aimed this much higher and up over that */
const TURNED = Math.PI - 0.82, BACK = 1.5, AIMED = 0.16, OVER = 0.75
/** back to where it began for another go, this long before that (of the rest after it) */
const AGAIN = 0.16
const HAND = { along: 0, out: 0 }, HELD = { grip: 0, drawn: 0 }
const soft = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x) }
/** which of the motions are done at a door, and which door: the one their right hand does it at */
const AT: Record<string, { door: Extract<DoorId, 'wcM' | 'wcF'>; does: 'open' | 'shut'; shove?: boolean }> = {
  slideOpen: { door: 'wcM', does: 'open' }, slideShut: { door: 'wcF', does: 'shut' }, shoveDoor: { door: 'wcM', does: 'open', shove: true } }
export const doneAtDoor = (id: string) => id in AT

type Group = React.RefObject<THREE.Group | null>
/** `figure`: who's on the stand (scaled to it); `feet`: what they stand in, moved with them; `turn`: the turntable; `home`: the stage put back as it was fitted (the viewer's) */
type OnStand = { boss: boolean; figure: Group; feet: Group; turn: Group; home: React.RefObject<(() => void) | null> }
export function DoorOnStand({ rig, ...on }: OnStand & { rig: Rig }) {
  const id = usePlayed(rig), at = AT[id]
  return at ? <TheDoor key={id} {...at} {...on} /> : null
}

function TheDoor({ door: which, does, shove, boss, figure, feet, turn, home }: OnStand & (typeof AT)[string]) {
  const made = useWcDoor(), d = DOORS[which]
  const { frame, leaf, rail } = useMemo(() => {
    const leaf = made.panel()
    leaf.add(inkBoxes(leaf, [[leaf]], 0.0026))
    return { frame: made.frame(), leaf, rail: made.rail() }
  }, [made])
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
  const pin = useMemo<Pin>(() => ({ side: -1, at: new THREE.Vector3(), k: 0, palm: null }), [])
  const camera = useThree((s) => s.camera), controls = useThree((s) => s.controls) as unknown as { target: THREE.Vector3; update: () => void } | null
  // (turned about and stood back from, for them and the door both to be seen (its 回正 too); put back as it was after)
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
  useFrame(() => {
    const g = figure.current, f = feet.current, r = root.current, l = slid.current
    if (!g || !f || !r || !l) return
    // (as big to them as it is in the shop)
    const u = (g.scale.x * (boss ? TALL.boss : TALL.crew)) / TALL.door
    r.scale.setScalar(u)
    const m = PLAY.rig.of(PLAY.id), t = PLAY.t, now = gripAt(m, Math.min(t, 1), HELD), grips = gripsOf(m)
    // (gone back to begin again, the last of the rest)
    const again = m.loop || !PLAY.again ? 0 : soft((t - (1 + REST - AGAIN)) / AGAIN)
    const alone = leafAlone(m, t, does), start = does === 'open' ? 0 : 1, k = alone + (start - alone) * again
    l.position.z = d.opens * d.run * k
    // (their hand where it's on it, or was as they let it go)
    const on = t <= grips.off ? alone : leafAlone(m, grips.off - 1e-6, does), side = handFor(d, false, does)
    handOn(d, false, on, HAND, does)
    const slide = shove ? 0 : standFor(d, false, does, HAND.along, side), near = shove ? SHOVED.near * now.grip : 0
    r.position.set(0, 0, d.stop.out * u)
    // (along the wall is off to their right as they face it)
    const s0 = shove ? 0 : (handOn(d, false, start, BEGAN, does), standFor(d, false, does, BEGAN.along, side))
    f.position.set(-(slide + (s0 - slide) * again) * u, 0, near * u)
    f.rotation.y = shove ? -d.opens * SHOVED.round * now.grip : 0
    if (shove || now.grip <= 0) return
    const off = m.touch
    r.updateWorldMatrix(true, false)
    pin.at.set(-HAND.out - (off?.[2] ?? 0), d.pull.up + (off?.[1] ?? 0), HAND.along + d.opens * (does === 'open' ? 1 : -1) * (off?.[0] ?? 0))
    r.localToWorld(pin.at)
    const right = side > 0, hand = g.getObjectByName(right ? 'handL' : 'handR') ?? g.getObjectByName(right ? 'BossHandL' : 'BossHandR')
    if (!hand) return
    pin.k = now.grip
    pin.palm = boss ? drawnCentre(g, hand) : null
    g.updateWorldMatrix(true, true)
    pinHand(hand, pin)
  })
  // (its rail as it lies in the shop: made toward +z, the men's turned about its own line)
  const men = which === 'wcM'
  return (
    <group ref={root} rotation-y={-Math.PI / 2} name="door-on-stand">
      <primitive object={frame} />
      <group position-x={men ? -2 * DOOR_OUT : 0} rotation-y={men ? Math.PI : 0}><primitive object={rail} /></group>
      <group ref={slid}><group position={[-DOOR_OUT, DOOR_LIFT, 0]} scale={[1, 1, men ? 1 : -1]}><primitive object={leaf} /></group></group>
      {/* (a boarded sill under it and the way it runs, past the turntable's edge) */}
      <mesh position={[-0.03, -0.045, d.opens * d.run * 0.5]} receiveShadow>
        <boxGeometry args={[0.34, 0.08, d.way + d.run + 0.24]} />
        <meshStandardMaterial color="#4a3222" roughness={0.7} />
      </mesh>
    </group>
  )
}
const BEGAN = { along: 0, out: 0 }
