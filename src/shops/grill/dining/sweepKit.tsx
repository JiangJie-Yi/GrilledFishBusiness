import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { StaticBatch } from '@/scene/render/StaticBatch'
import { NO_RAY } from '@/scene/interact/pickable'
import { BROOM_HELD, BROOM_ON_PAN, PAN_GRIP_END, sweepSetGeometry } from '@/scene/people/StaffFigure'
import { STAFF_SCALE } from '@/shops/grill/guestbar/staffPoses'
import { KIT, SWEEP_KIT } from '@/shops/grill/bar'
import { canvasTex } from './base'

/**
 * The sweeping things in the stock room's far corner (item 1304, the owner's 「角落會放一些掃地用具，給需要的人使用」, a red ring round the
 * empty corner against the far end wall under its lamp, in a shot from over the room): in its own frame (x in from the shop wall's face, z
 * along it; `zw` the far end wall's face), as bar.ts's KIT lays them out.
 * - A low cedar stand against the far wall, 17 cm high (at a figure's hands as they hang at its sides: taken up and put back with no stoop),
 *   on it a dustpan at each of its two places with its hand broom laid over it, their grips and handles toward the room, a little over the
 *   stand's front edge: the very pan and broom whoever sweeps has in hand (StaffFigure's, as big as they are there), each set one draw, gone
 *   from the stand while it's out (SWEEP_KIT.out) and back on it as it's put back.
 * - A square tin can (一斗缶, its top cut off) in the corner beside it, for what's swept up: 「ガラス」 written on a strip of tape on its front,
 *   a few shards seen in it from over the room.
 * Each part apart from the next (no two faces in one plane: the stand's sides inside its top's ends, the can's walls between its front and
 * back), its feet a millimetre into the mortar floor (its top 6.5 mm up). Where the things are in the world (the sets' grips and handles, the
 * can's mouth, where to stand to them) kept in SWEEP_KIT each frame: the floor's staff reach for them there (GuestBar3D), and the piece may be
 * moved in edit mode.
 */
export function SweepKit({ zw }: { zw: number }) {
  const set = useMemo(() => sweepSetGeometry(), [])
  useEffect(() => () => set.dispose(), [set])
  const root = useRef<THREE.Group>(null)
  const sets = useRef<(THREE.Mesh | null)[]>([null, null])
  const { stand, can } = KIT
  const S = STAFF_SCALE
  /** where each set stands (the pan's floor's middle, its underside a millimetre over the stand's top) */
  const setAt = useMemo(() => KIT.sets.map((x) => new THREE.Vector3(x, stand.top + 0.003 * S + 0.001, zw - KIT.setBack)), [zw, stand.top, S])
  // (the places in the kit's own frame: each set's grip's end and its broom's handle where it's held, the can's mouth where the pan's held
  // tipped over it (its grip a little short of the can's middle, 7.5 cm over its rim: the pan out over the can from it), where to stand,
  // and a point straight before that toward the wall)
  const local = useMemo(() => {
    const handle = new THREE.Vector3(0, BROOM_HELD, 0).applyQuaternion(BROOM_ON_PAN.q).add(BROOM_ON_PAN.at)
    return {
      grip: setAt.map((p) => PAN_GRIP_END.clone().multiplyScalar(S).add(p)),
      cane: setAt.map((p) => handle.clone().multiplyScalar(S).add(p)),
      mouth: new THREE.Vector3(can.x, can.h + 0.075, zw - can.back - 0.055),
      stand: new THREE.Vector3(KIT.spot.x, 0, zw - KIT.spot.back),
      ahead: new THREE.Vector3(KIT.spot.x, 0, zw),
    }
  }, [setAt, S, can, zw])
  const seen = useRef<number[]>([])
  useEffect(() => () => {
    SWEEP_KIT.ready = false
    SWEEP_KIT.by.fill(null)
    SWEEP_KIT.out.fill(false)
  }, [])
  useFrame(() => {
    const g = root.current
    if (!g) return
    // (gone from the stand while it's out)
    for (let k = 0; k < sets.current.length; k++) { const m = sets.current[k]; if (m) m.visible = !SWEEP_KIT.out[k] }
    g.updateWorldMatrix(true, false)
    const e = g.matrixWorld.elements, s = seen.current
    if (SWEEP_KIT.ready && s.length && e[0] === s[0] && e[2] === s[1] && e[12] === s[2] && e[13] === s[3] && e[14] === s[4]) return
    seen.current = [e[0], e[2], e[12], e[13], e[14]]
    for (let k = 0; k < local.grip.length; k++) {
      g.localToWorld(SWEEP_KIT.grip[k].copy(local.grip[k]))
      g.localToWorld(SWEEP_KIT.cane[k].copy(local.cane[k]))
    }
    g.localToWorld(SWEEP_KIT.mouth.copy(local.mouth))
    g.localToWorld(SWEEP_KIT.stand.copy(local.stand))
    g.localToWorld(SWEEP_KIT.ahead.copy(local.ahead))
    SWEEP_KIT.ready = true
  })
  // (the stand: its top board, a side board under each end (inside the top's ends), a rail across its back between them)
  const w = stand.x1 - stand.x0, d = stand.front - 0.008, zc = zw - 0.008 - d / 2, foot = 0.0055, board = 0.012
  // (the can: its four walls, 4 mm tin, the front and back across its whole side, the sides between them; its floor's dark inside 3 cm up,
  // the shards on it)
  const cs = can.side, cz = zw - can.back, t = 0.004
  return (
    <group ref={root}>
      <StaticBatch plain>
        <mesh position={[stand.x0 + w / 2, stand.top - board / 2, zc]} castShadow receiveShadow>
          <boxGeometry args={[w, board, d]} /><meshToonMaterial color="#b98a5a" />
        </mesh>
        {[stand.x0 + 0.004 + board / 2, stand.x1 - 0.004 - board / 2].map((x) => (
          <mesh key={x} position={[x, (foot + stand.top - board + 0.001) / 2, zc]} castShadow receiveShadow>
            <boxGeometry args={[board, stand.top - board + 0.001 - foot, d - 0.008]} /><meshToonMaterial color="#9c7046" />
          </mesh>
        ))}
        <mesh position={[stand.x0 + w / 2, 0.08, zw - 0.008 - 0.004 - 0.009]} castShadow>
          <boxGeometry args={[w - 0.008 - 2 * board - 0.002, 0.03, 0.018]} /><meshToonMaterial color="#9c7046" />
        </mesh>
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
        {SHARDS.map(([x, z, r, k], i) => (
          <mesh key={i} position={[can.x + x * cs, 0.03 + 0.004, cz + z * cs]} rotation-y={r} geometry={SHARD_GEO[k % SHARD_GEO.length]}>
            <meshToonMaterial color={SHARD_COLOURS[k % SHARD_COLOURS.length]} />
          </mesh>
        ))}
      </StaticBatch>
      {/* (its tape across its front, written on in marker: a millimetre and a half proud of the tin) */}
      <mesh position={[can.x, can.h * 0.62, cz - cs / 2 - 0.0015]} rotation-y={Math.PI} raycast={NO_RAY}>
        <planeGeometry args={[cs * 0.7, cs * 0.26]} />
        <meshToonMaterial color="#ffffff" map={CAN_TAPE} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
      </mesh>
      {setAt.map((p, k) => (
        <mesh key={k} ref={(m) => { sets.current[k] = m }} geometry={set} material={SET_MAT} position={p} scale={S} castShadow raycast={NO_RAY} />
      ))}
    </group>
  )
}
/** the sets' plain colours in their points (StaffFigure's own handheld things are drawn so: one program for all of them) */
const SET_MAT = new THREE.MeshToonMaterial({ vertexColors: true })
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
