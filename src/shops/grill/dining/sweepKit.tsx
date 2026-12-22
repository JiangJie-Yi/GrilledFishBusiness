import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { StaticBatch } from '@/scene/render/StaticBatch'
import { NO_RAY } from '@/scene/interact/pickable'
import { BROOM_HOLD, BROOM_ON_PAN, CLEAN_MAT, CLEAN_URL, PAN_HOLD, TOOL_K, sweepSetGeometry, toolGeometry } from '@/scene/people/cleanTools'
import { STAFF_SCALE } from '@/shops/grill/guestbar/fixedSizes'
import { KIT, MOP_KIT, SWEEP_KIT } from '@/shops/grill/bar'
import { canvasTex } from './base'

/**
 * The cleaning things in the stock room's far corner (item 1304, the owner's 「角落會放一些掃地用具，給需要的人使用」; item 1710, his 「增加等身高的
 * 掃把與拖把。」: the low stand with its hand brooms and little dustpans gone for the long things), in its own frame (x in from the shop wall's
 * face, z along it; `zw` the far end wall's face), as bar.ts's KIT lays them out:
 * - A cedar rail on the end wall with two pegs, on each a set hung by its pan's grip: a long-handled dustpan, its mouth to the room, the long
 *   broom clipped to its pole behind it, both as tall as whoever takes them (scene/people/cleanTools: the very ones in hand, one draw a set),
 *   gone from the wall while it's out (SWEEP_KIT.out) and back as it's put back.
 * - The mop standing in its yellow bucket's wringer beside them, leant back against the wall (gone while it's out: MOP_KIT.out), the
 *   wringer's lever turned down as it's wrung (MOP_KIT.press).
 * - A square tin can (一斗缶, its top cut off) in the corner, for what's swept up: 「ガラス」 written on a strip of tape on its front, a few
 *   shards seen in it from over the room.
 * Where the things are in the world (the sets' pan poles and broom handles where they're taken by, the can's mouth, the mop's handle and head,
 * the lever's grip, where to stand to them) kept in SWEEP_KIT and MOP_KIT as it's moved: the floor's staff reach for them there (GuestBar3D).
 */
export function SweepKit({ zw }: { zw: number }) {
  const gltf = useGLTF(CLEAN_URL) as unknown as { scene: THREE.Group }
  const set = useMemo(() => sweepSetGeometry(gltf.scene), [gltf])
  useEffect(() => () => set.dispose(), [set])
  const bucket = useMemo(() => toolGeometry(gltf.scene, 'MopBucket'), [gltf])
  const lever = useMemo(() => toolGeometry(gltf.scene, 'MopLever'), [gltf])
  const mopGeo = useMemo(() => toolGeometry(gltf.scene, 'Mop'), [gltf])
  const root = useRef<THREE.Group>(null)
  const sets = useRef<(THREE.Mesh | null)[]>([null, null])
  const mop = useRef<THREE.Mesh>(null)
  const leverRef = useRef<THREE.Mesh>(null)
  const { can, rail } = KIT
  const S = STAFF_SCALE, k = S
  /** where each set stands (its pan's middle at the floor), turned with its mouth to the room (its +z the room's -z) */
  const setAt = useMemo(() => KIT.sets.map((x) => new THREE.Vector3(x, 0.0075, zw - KIT.setBack)), [zw])
  // (the mop's bucket: its middle; turned with its wringer to the wall; the mop's head in the wringer, its handle leant back to the wall)
  const bucketAt = useMemo(() => new THREE.Vector3(KIT.mop.x, 0.0065, zw - KIT.mop.back - 0.125 * TOOL_K * k), [zw, k])
  const mopFoot = useMemo(() => bucketAt.clone().add(new THREE.Vector3(0, 0.1 * TOOL_K * k, 0.035 * TOOL_K * k)), [bucketAt, k])
  const mopLean = 0.16
  /** the lever's pivot on the wringer's side (the bucket's frame turned round: its +x the room's -x) */
  const pivot = useMemo(() => bucketAt.clone().add(new THREE.Vector3(-0.085, 0.2, 0.065).multiplyScalar(TOOL_K * k)), [bucketAt, k])
  // (the places in the kit's own frame: each set's pan's pole and broom's handle where they're held, the can's mouth where the pan's held
  // tipped over it, where to stand, and a point straight before that toward the wall; the mop's, turned to its bucket (item 1820))
  const local = useMemo(() => {
    const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI)
    const pole = PAN_HOLD.clone().applyQuaternion(turn).multiplyScalar(k), cane = BROOM_ON_PAN.clone().setY(BROOM_HOLD).applyQuaternion(turn).multiplyScalar(k)
    const up = new THREE.Vector3(0, 1, 0).applyAxisAngle(new THREE.Vector3(1, 0, 0), mopLean)
    const grip = (press: number) => new THREE.Vector3(0, 0.18 * TOOL_K * k, 0.032 * TOOL_K * k).applyAxisAngle(new THREE.Vector3(1, 0, 0), -press * LEVER_DOWN).add(pivot)
    return {
      grip: setAt.map((p) => pole.clone().add(p)),
      cane: setAt.map((p) => cane.clone().add(p)),
      mouth: new THREE.Vector3(can.x, can.h + can.hand.up, zw - can.hand.back),
      stand: new THREE.Vector3(KIT.spot.x, 0, zw - KIT.spot.back),
      ahead: new THREE.Vector3(KIT.spot.x, 0, zw),
      handle: mopFoot.clone().addScaledVector(up, BROOM_HOLD * k),
      head: mopFoot.clone(),
      lever: [grip(0), grip(1)],
      mopStand: new THREE.Vector3(KIT.mopSpot.x, 0, zw - KIT.mopSpot.back),
      mopAhead: mopFoot.clone().setY(0),
    }
  }, [setAt, k, can, zw, mopFoot, pivot])
  const seen = useRef<number[]>([])
  useEffect(() => () => {
    SWEEP_KIT.ready = false
    SWEEP_KIT.by.fill(null)
    SWEEP_KIT.out.fill(false)
    MOP_KIT.ready = false
    MOP_KIT.by = null
    MOP_KIT.out = false
    MOP_KIT.press = 0
  }, [])
  useFrame(() => {
    const g = root.current
    if (!g) return
    // (gone from the wall while it's out; the mop from its bucket; the lever as far down as it's pressed)
    for (let i = 0; i < sets.current.length; i++) { const m = sets.current[i]; if (m) m.visible = !SWEEP_KIT.out[i] }
    if (mop.current) mop.current.visible = !MOP_KIT.out
    if (leverRef.current) leverRef.current.rotation.x = -MOP_KIT.press * LEVER_DOWN
    g.updateWorldMatrix(true, false)
    const e = g.matrixWorld.elements, s = seen.current
    if (SWEEP_KIT.ready && MOP_KIT.ready && s.length && e[0] === s[0] && e[2] === s[1] && e[12] === s[2] && e[13] === s[3] && e[14] === s[4]) return
    seen.current = [e[0], e[2], e[12], e[13], e[14]]
    for (let i = 0; i < local.grip.length; i++) {
      g.localToWorld(SWEEP_KIT.grip[i].copy(local.grip[i]))
      g.localToWorld(SWEEP_KIT.cane[i].copy(local.cane[i]))
    }
    g.localToWorld(SWEEP_KIT.mouth.copy(local.mouth))
    g.localToWorld(SWEEP_KIT.stand.copy(local.stand))
    g.localToWorld(SWEEP_KIT.ahead.copy(local.ahead))
    g.localToWorld(MOP_KIT.handle.copy(local.handle))
    g.localToWorld(MOP_KIT.head.copy(local.head))
    g.localToWorld(MOP_KIT.lever[0].copy(local.lever[0]))
    g.localToWorld(MOP_KIT.lever[1].copy(local.lever[1]))
    g.localToWorld(MOP_KIT.stand.copy(local.mopStand))
    g.localToWorld(MOP_KIT.ahead.copy(local.mopAhead))
    SWEEP_KIT.ready = true
    MOP_KIT.ready = true
  })
  // (the rail: a cedar batten on the wall at the pans' grips, a peg out of it under each)
  const railW = rail.x1 - rail.x0, railT = 0.012
  // (the can: its four walls, 4 mm tin, the front and back across its whole side, the sides between them; its floor's dark inside 3 cm up,
  // the shards on it)
  const cs = can.side, cz = zw - can.back, t = 0.004, foot = 0.0055
  return (
    <group ref={root}>
      <StaticBatch plain>
        <mesh position={[rail.x0 + railW / 2, rail.y, zw - railT / 2]} castShadow receiveShadow>
          <boxGeometry args={[railW, 0.04, railT]} /><meshToonMaterial color="#b98a5a" />
        </mesh>
        {setAt.map((p, i) => (
          <mesh key={`peg${i}`} position={[p.x, rail.y, zw - railT - 0.018]} rotation-x={Math.PI / 2} castShadow>
            <cylinderGeometry args={[0.006, 0.006, 0.036, 8]} /><meshToonMaterial color="#9c7046" />
          </mesh>
        ))}
        {[-1, 1].map((sd) => (
          <mesh key={`fb${sd}`} position={[can.x, (foot + can.h) / 2, cz + sd * (cs / 2 - t / 2)]} castShadow receiveShadow>
            <boxGeometry args={[cs, can.h - foot, t]} /><meshToonMaterial color="#b6babb" />
          </mesh>
        ))}
        {[-1, 1].map((sd) => (
          <mesh key={`sd${sd}`} position={[can.x + sd * (cs / 2 - t / 2), (foot + can.h - 0.002) / 2, cz]} castShadow receiveShadow>
            <boxGeometry args={[t, can.h - 0.002 - foot, cs - 2 * t - 0.001]} /><meshToonMaterial color="#a9adae" />
          </mesh>
        ))}
        <mesh position={[can.x, 0.03, cz]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[cs - 2 * t - 0.002, cs - 2 * t - 0.002]} /><meshToonMaterial color="#3d4144" />
        </mesh>
        {SHARDS.map(([x, z, r, n], i) => (
          <mesh key={i} position={[can.x + x * cs, 0.03 + 0.004, cz + z * cs]} rotation-y={r} geometry={SHARD_GEO[n % SHARD_GEO.length]}>
            <meshToonMaterial color={SHARD_COLOURS[n % SHARD_COLOURS.length]} />
          </mesh>
        ))}
      </StaticBatch>
      {/* (its tape across its front, written on in marker: a millimetre and a half proud of the tin) */}
      <mesh position={[can.x, can.h * 0.62, cz - cs / 2 - 0.0015]} rotation-y={Math.PI} raycast={NO_RAY}>
        <planeGeometry args={[cs * 0.7, cs * 0.26]} />
        <meshToonMaterial color="#ffffff" map={CAN_TAPE} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
      </mesh>
      {setAt.map((p, i) => (
        <mesh key={i} ref={(m) => { sets.current[i] = m }} geometry={set} material={CLEAN_MAT} position={p} rotation-y={Math.PI} scale={S} castShadow raycast={NO_RAY} />
      ))}
      <mesh geometry={bucket} material={CLEAN_MAT} position={bucketAt} rotation-y={Math.PI} scale={S} castShadow receiveShadow raycast={NO_RAY} />
      <mesh ref={leverRef} geometry={lever} material={CLEAN_MAT} position={pivot} rotation-y={Math.PI} scale={S} castShadow raycast={NO_RAY} />
      <mesh ref={mop} geometry={mopGeo} material={CLEAN_MAT} position={mopFoot} rotation-x={mopLean} scale={S} castShadow raycast={NO_RAY} />
    </group>
  )
}
/** how far the wringer's lever turns down as it's pressed (radians, toward the room) */
const LEVER_DOWN = 0.9
/** a few shards of brown and green bottle glass lying in the can (across and along its side from its middle, turned, which shape) */
const SHARDS: [number, number, number, number][] = [[-0.22, 0.12, 0.4, 0], [0.18, -0.2, 1.9, 1], [0.05, 0.25, 2.8, 2], [-0.12, -0.18, 4.1, 1], [0.27, 0.15, 5.2, 0]]
const SHARD_COLOURS = ['#6b4a24', '#3e6b3a', '#8f6a3c']
/** a shard: a low flat wedge of glass (a 4-sided block, 8 faces), three of them */
const SHARD_GEO = [[0.03, 0.018], [0.022, 0.026], [0.034, 0.014]].map(([a, b]) => {
  const g = new THREE.BufferGeometry()
  const v = [-a / 2, 0, -b / 2, a / 2, 0, -b / 3, a / 3, 0, b / 2, -a / 2, 0, b / 3, -a / 4, 0.006, -b / 5, a / 5, 0.007, 0]
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3))
  g.setIndex([0, 4, 1, 1, 4, 5, 1, 5, 2, 2, 5, 3, 3, 5, 4, 3, 4, 0, 0, 1, 3, 1, 2, 3])
  g.computeVertexNormals()
  return g
})
/** the tape on the can's front: off-white, its ends torn a little ragged, 「ガラス」 in black marker across it, a little uneven */
const CAN_TAPE = canvasTex(192, 72, (g) => {
  g.fillStyle = '#efe9d8'
  g.beginPath()
  g.moveTo(4, 3)
  for (let y = 3; y <= 69; y += 6) g.lineTo(y % 12 ? 0 : 5, y)
  g.lineTo(188, 69)
  for (let y = 69; y >= 3; y -= 6) g.lineTo(y % 12 ? 192 : 186, y)
  g.closePath()
  g.fill()
  g.fillStyle = '#1d1a17'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = '700 46px "Noto Sans JP", "Yu Gothic", "Meiryo", sans-serif'
  g.save()
  g.translate(96, 38)
  g.rotate(-0.03)
  g.fillText('ガラス', 0, 0)
  g.restore()
})
