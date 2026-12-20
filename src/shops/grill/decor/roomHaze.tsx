import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { AIR } from '@/game/world/air'
import { NO_RAY } from '@/scene/interact/pickable'
import { getLights } from '@/scene/render/lightsStore'
import { lanternsAt } from '@/shops/grill/dining/pendant'

/**
 * (item 1655, the owner's 「室內空氣乾淨，空氣清晰」) The room's smoke as it's seen: soft puffs of haze round the dining room's lanterns (where a
 * smoky room shows it most, their light caught in it, the smoke gathered up under the ceiling), between each two of them, and over the hearth
 * by the hood's mouth, as thick as the room's air is smoky (game/world/air's AIR.smoke): none in clean air, a faint veil once it's smoky,
 * plain to see when it's thick; dimmer with the room's lights out. Each turned square to the camera, turning slowly in its own plane, drifting
 * and breathing a little, and smaller close to the camera (a puff filling the view was a grey sheet over it). One instanced quad for them all,
 * one draw (none while the air's clean); its material the lamps' halos' kind (a picture on an instanced quad, see-through, not tone mapped:
 * dining/pendant's lamp-halos), so no program of its own; in the scene from the first.
 */
const HAZE_TEX = (() => {
  if (typeof document === 'undefined') return null
  const S = 128
  const c = document.createElement('canvas')
  c.width = c.height = S
  const g = c.getContext('2d')
  if (!g) return null
  // (a cloud: soft value noise, a few octaves, inside a round soft edge; white, its shape in its alpha)
  let n = 1655
  const rnd = () => { n = (n * 16807) % 2147483647; return (n - 1) / 2147483646 }
  const G = 9, grid = Array.from({ length: G * G }, rnd)
  const at = (x: number, y: number) => grid[((y % G) + G) % G * G + ((x % G) + G) % G]
  const smooth = (t: number) => t * t * (3 - 2 * t)
  const value = (x: number, y: number) => {
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = smooth(x - x0), fy = smooth(y - y0)
    const a = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * fx, b = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * fx
    return a + (b - a) * fy
  }
  const img = g.createImageData(S, S)
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S
    let cloud = 0, amp = 0.5, f = 3
    for (let o = 0; o < 4; o++) { cloud += amp * value(u * f + o * 3.1, v * f + o * 1.7); amp *= 0.5; f *= 2 }
    const r = Math.hypot(u - 0.5, v - 0.5) / 0.5
    const edge = r >= 1 ? 0 : (1 - r * r) ** 2
    const k = (y * S + x) * 4
    img.data[k] = img.data[k + 1] = img.data[k + 2] = 255
    img.data[k + 3] = Math.round(255 * Math.max(0, Math.min(1, edge * (0.35 + 0.9 * cloud))))
  }
  g.putImageData(img, 0, 0)
  return new THREE.CanvasTexture(c)
})()
/** the haze lit by the room's lamps (a warm grey) and with them out (the night's dark through it) */
const LIT = new THREE.Color('#d6cdbf'), DARK = new THREE.Color('#57534d')
const HAZE = new THREE.MeshBasicMaterial({ map: HAZE_TEX, transparent: true, depthWrite: false, toneMapped: false, color: LIT, opacity: 0 })
const QUAD = new THREE.PlaneGeometry(1, 1)
/** each puff's opacity with the room's air at its thickest (1), and from how smoky it shows at all (fading in to AIR_SHOWN) */
const HAZE_MAX = 0.2
const AIR_SHOWN = 0.12
/** a puff's opacity under which there's nothing to see (and nothing's drawn) */
const SEEN = 0.004
/** how many puffs at the most (the shop's 7 lanterns, the 6 between them, the hearth's 2) */
const CAP = 24
/** a puff's width round a lantern, between two, over the hearth (m); how far over a lantern's middle its puff hangs; two lanterns further
 * apart than this aren't neighbours (the bar's last and the side's first, across the room): no puff between them */
const W_LAMP = 1.5, W_MID = 1.15, W_HEARTH = 1.1, OVER_LAMP = 0.12, NEIGHBOURS = 1.7
/** close to the camera a puff shrinks away: gone nearer than NEAR0, whole from NEAR1 (m) */
const NEAR0 = 0.9, NEAR1 = 2.6

const AT = Array.from({ length: 12 }, () => new THREE.Vector3())
const P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), M = new THREE.Matrix4()
const CP = new THREE.Vector3(), CQ = new THREE.Quaternion(), CS = new THREE.Vector3(), SPIN = new THREE.Quaternion(), FACING = new THREE.Vector3(0, 0, 1)
/** the frame's puffs as they're put: into which mesh, its clock, how many so far */
const PUT = { mesh: null as THREE.InstancedMesh | null, t: 0, k: 0 }
/** a puff (number `i`: its own drift, turn and breath) `w` wide at (x, y, z) in the world, turned square to the camera (CP, CQ), smaller
 * close to it */
function puff(x: number, y: number, z: number, w: number, i: number) {
  const m = PUT.mesh, t = PUT.t
  if (!m || PUT.k >= CAP) return
  P.set(x + 0.12 * Math.sin(t * 0.07 + i * 1.7), y + 0.05 * Math.sin(t * 0.05 + i), z + 0.12 * Math.cos(t * 0.06 + i * 2.3))
  const near = THREE.MathUtils.smoothstep(P.distanceTo(CP), NEAR0, NEAR1)
  if (near <= 0.001) return
  SPIN.setFromAxisAngle(FACING, i * 2.4 + t * 0.03 * (i % 2 ? 1 : -1))
  const s = w * (0.92 + 0.08 * Math.sin(t * 0.11 + i * 0.9)) * near
  m.setMatrixAt(PUT.k++, M.compose(P, Q.copy(CQ).multiply(SPIN), S.set(s, s, 1)))
}

/** the room's haze, the hood's mouth (where the hearth's puffs hang) from decor/hearthLamp's HEARTH_HOOD */
export function RoomHaze({ hood }: { hood: { mouth: THREE.Vector3; set: boolean } }) {
  const scene = useThree((s) => s.scene)
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(QUAD, HAZE, CAP)
    m.name = 'room-haze'
    // (its copies move with the lanterns and turn with the camera: three's own sphere for them is made once; the shop's own culling works
    // theirs out as they're set (scene/render/materialNormalize's outOfView). Not the pointer's: it goes through it)
    m.frustumCulled = false
    m.matrixAutoUpdate = false
    m.raycast = NO_RAY
    m.renderOrder = 1
    m.count = 0
    return m
  }, [])
  // (in the scene from the first, in the world's own frame (the lanterns' places and the camera's turn are the world's))
  useLayoutEffect(() => {
    scene.add(mesh)
    return () => { mesh.removeFromParent() }
  }, [scene, mesh])
  useEffect(() => () => mesh.dispose(), [mesh])
  const time = useRef(0)
  useFrame(({ camera }, dt) => {
    const smoke = AIR.smoke
    const k = HAZE_MAX * Math.min(1, smoke) * THREE.MathUtils.smoothstep(smoke, AIR_SHOWN * 0.25, AIR_SHOWN)
    // (none to see: not drawn at all (the hood on in a busy evening keeps the air at some 0.03, a draw for nothing))
    if (k < SEEN) {
      if (mesh.count) mesh.count = 0
      return
    }
    time.current += dt
    HAZE.opacity = k
    HAZE.color.copy(getLights().on ? LIT : DARK)
    camera.matrixWorld.decompose(CP, CQ, CS)
    PUT.mesh = mesh
    PUT.t = time.current
    PUT.k = 0
    const n = lanternsAt(AT, scene)
    for (let i = 0; i < n; i++) puff(AT[i].x, AT[i].y + OVER_LAMP, AT[i].z, W_LAMP, i)
    for (let i = 0; i + 1 < n; i++) {
      const a = AT[i], b = AT[i + 1]
      if (a.distanceTo(b) <= NEIGHBOURS) puff((a.x + b.x) / 2, (a.y + b.y) / 2 + OVER_LAMP, (a.z + b.z) / 2, W_MID, 20 + i)
    }
    if (hood.set) {
      puff(hood.mouth.x, hood.mouth.y + 0.05, hood.mouth.z, W_HEARTH, 40)
      puff(hood.mouth.x, hood.mouth.y + 0.4, hood.mouth.z, W_HEARTH * 0.8, 41)
    }
    mesh.count = PUT.k
    mesh.instanceMatrix.needsUpdate = true
  })
  return null
}
