// The shop front's security camera and the bins' floodlight (item 1368, the owner's 「紅色圈裝一台監視器，黃色裝一盞照明燈，照往垃圾桶的區域」,
// his shot the shop's front by night with a red circle round the head beam's right end over the doorway; no yellow one drawn: the lamp's
// place ours to choose): blender/frontwatch.py's two models, each its own piece on the shop front (entrance.tsx, in the facade's frame:
// moved, it takes them with it, as its lanterns go with it).
// - DoorCam: a bullet camera (防犯カメラ) hung from the eave's underside at its front right corner, looking back down at the doorway and the way up to
//   it, the open gravel at the shop's left in its picture's left; the ring of infrared lights round its lens a faint dull red from dusk to dawn, as a
//   real one's are seen by night. Its picture's on the stock room's TV (item 1395, dining/storeTv).
// - BinFlood: an LED floodlight (LED投光器) on its U bracket on top of the shop front's left end, aimed down along the front: its lens lit from dusk to
//   dawn, a soft glow round it seen from before it. (Item 1976, the owner's 「將垃圾桶往後院移動」: the bins it lit are in the yard behind, the light that
//   was thrown from it theirs still, from the street lamp there (binLamp.tsx); it lights the gravel where the deliveries are set down, its pool on the
//   ground laid there: floodPool.tsx)
// Both drawn with the room's plain colours (on their points, merged), inked, casting no shadow; the camera's infrared ring and the
// floodlight's lens a picture, unlit, as the lanterns' lit paper is (its program).
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { useFlare } from '@/scene/effects/lightFlare'
import { inkModel } from '@/scene/render/inkHull'
import { StaticBatch } from '@/scene/render/StaticBatch'
import { nameOver } from '@/shops/grill/bar'
import { FLARE } from '@/shops/grill/decor/lampFlares'
import { litNow } from './binLamp'
import { DOOR_EYE } from './doorEye'
import { FLOOD_LIT } from './floodPool'

const CAM_URL = import.meta.env.BASE_URL + 'models/securityCam.glb'
const FLOOD_URL = import.meta.env.BASE_URL + 'models/floodLight.glb'
useGLTF.preload(CAM_URL)
useGLTF.preload(FLOOD_URL)

/** where each is put on the shop front (its frame: x along it, the bins' way -x; y up; z out to the street; the models made in metres are
 * drawn in its own units, a person about 0.9 of them tall), as measured (tests/e2e/_place1368.mjs, _eave2_1395.mjs): the camera's plate on the eave's
 * boards (1.805 up there, going down to the street) between two rafters, 10 cm in from the gable board's back, its body under the board's foot
 * (1.76): seen from the street where it was before, at the front's top right corner (the owner's red circle). (Item 1368 had it on the wall beside
 * the doorway, half a metre in, under the beam's right end; from there the big lantern hung right before its lens, and past the earth's edge there
 * was nothing to see: item 1395, the owner's 「增加一台掛壁電視，可以看門口監控。」); the floodlight's foot on the top of the
 * band of the menu's lit boards (y 2.5342; half a millimetre off it) at its left end, nothing round its lamp */
const CAM_AT: THREE.Vector3Tuple = [0.545, 1.805, 0.975]
const FLOOD_AT: THREE.Vector3Tuple = [-0.936, 2.5342, 0.28]
const CAM_SAYS = nameOver('【門口】監視器', '照著門口與門前的空地｜天一暗，鏡頭旁那圈紅外線燈就亮起來')
const FLOOD_SAYS = nameOver('【門口】照明燈', 'LED 投光燈，照著門前卸貨的空地｜天一暗就自己亮起來，天亮熄')

/** the models' plain colours as the room's toon ones (one each, for as long as the page is open) */
const TOONS = new Map<string, THREE.MeshToonMaterial>()
const toonOf = (src: THREE.MeshStandardMaterial) => {
  let t = TOONS.get(src.name)
  if (!t) {
    t = new THREE.MeshToonMaterial({ color: src.color })
    t.name = src.name
    TOONS.set(src.name, t)
  }
  return t
}
/** a white texel: the picture the infrared ring's drawn with (its colour its own) */
const WHITE = (() => {
  const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)
  t.needsUpdate = true
  return t
})()
/** the infrared ring: its dark red plastic by day, its faint glow by night */
const IR_DAY = new THREE.Color('#2e0b0c'), IR_NIGHT = new THREE.Color('#7a1c15')
const IR_MAT = new THREE.MeshBasicMaterial({ map: WHITE, color: IR_DAY, toneMapped: false })
IR_MAT.name = 'CamIR'
/** the floodlight's lens: the LED board behind its glass (the reflector's silver, its cups in four rows of six, a chip of yellow phosphor
 * in each), drawn flat with hard edges as the room's pictures are; dulled by day, lit past white from dusk to dawn */
const BOARD = (() => {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 96
  const g = c.getContext('2d')!
  g.fillStyle = '#a7abae'
  g.fillRect(0, 0, 128, 96)
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
    const x = 14 + i * 20, y = 15 + j * 22
    g.fillStyle = '#7d8286'
    g.beginPath(); g.arc(x, y, 9.5, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#d3d7da'
    g.beginPath(); g.arc(x, y, 8, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#f3d77e'
    g.fillRect(x - 4, y - 4, 8, 8)
    g.fillStyle = '#fff0b8'
    g.fillRect(x - 2, y - 2, 4, 4)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
})()
const LENS_DAY = new THREE.Color(0.75, 0.75, 0.75)
const LENS_MAT = new THREE.MeshBasicMaterial({ map: BOARD, color: LENS_DAY, toneMapped: false })
LENS_MAT.name = 'FloodLens'
/** (item 1712, the owner's 「增加光源的擬真感」, his shot of it lit: one flat white) lit, the board as an LED floodlight's is to the eye: each
 * chip a white-hot point past white, the reflector's cup round it lit in the LED's colour, the board between them dimmer; all of it
 * brightest at its middle, falling to the LED's colour toward its edge. By day as drawn (dulled). How lit: FLOOD_LIT, each frame. Its program
 * its own, made with the page (in the scene from the first) */
const LENS_LIT = { value: 0 }
LENS_MAT.onBeforeCompile = (s) => {
  s.uniforms.uLit = LENS_LIT
  s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uLit;\nvoid main() {').replace('#include <map_fragment>', `#include <map_fragment>
  {
    vec3 t = sampledDiffuseColor.rgb;
    float chip = smoothstep(0.12, 0.35, t.r - t.b);
    float cup = smoothstep(0.42, 0.6, dot(t, vec3(0.3, 0.59, 0.11))) * (1.0 - chip);
    vec2 q = (vMapUv - 0.5) * vec2(1.0, 1.33);
    float hot = exp(-dot(q, q) * 7.0);
    vec3 led = vec3(1.0, 0.92, 0.82);
    vec3 lit = led * (0.16 + 0.62 * cup + 0.55 * hot) + vec3(1.0, 0.98, 0.93) * chip * (1.6 + 2.0 * hot);
    diffuseColor.rgb = mix(diffuseColor.rgb, lit, uLit);
  }`)
}
LENS_MAT.customProgramCacheKey = () => 'flood-lens-1712'
/** how fast the camera's infrared ring comes on and goes off (half a second) */
const IR_FADE = 2

/** what's made here of a loaded model, let go with it: what isn't the loaded model's own (its shapes are shared) */
function letGo(loaded: THREE.Object3D, made: THREE.Object3D) {
  const shared = new Set<THREE.BufferGeometry>()
  loaded.traverse((o) => { if ((o as THREE.Mesh).isMesh) shared.add((o as THREE.Mesh).geometry) })
  made.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !shared.has(m.geometry)) m.geometry.dispose() })
}

/** the security camera under the eave (entrance.tsx's piece `doorcam`) */
export function DoorCam() {
  const gltf = useGLTF(CAM_URL) as unknown as { scene: THREE.Group }
  const { model, eye } = useMemo(() => {
    const r = gltf.scene.getObjectByName('SecurityCam')!.clone(true)
    r.position.set(0, 0, 0)
    // (item 1395: its lens's middle and the way it faces)
    const eye = lensOf(r)
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const src = m.material as THREE.MeshStandardMaterial
      if (src.name === 'CamIR') {
        // (drawn with a picture: a place on it for each of its points)
        m.geometry = m.geometry.clone()
        m.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(m.geometry.attributes.position.count * 2), 2))
        m.material = IR_MAT
      } else m.material = toonOf(src)
      m.castShadow = false
      m.receiveShadow = m.material !== IR_MAT
    })
    // (ink round its solids, not round the flat glass, lens and ring on its front)
    inkModel(r, (m) => m.material === IR_MAT || /^Cam(Glass|Lens)$/.test(m.name), { width: 0.0015, weld: true })
    return { model: r, eye }
  }, [gltf])
  useEffect(() => () => letGo(gltf.scene, model), [gltf, model])
  // (its ring lit as the light goes, out as it comes: -1 till its first frame, which takes the page's time of day as it is)
  const k = useRef(-1)
  useFrame((_, dt) => {
    const want = litNow() ? 1 : 0
    if (k.current === want) return
    k.current = k.current < 0 ? want : want > k.current ? Math.min(1, k.current + dt * IR_FADE) : Math.max(0, k.current - dt * IR_FADE)
    IR_MAT.color.lerpColors(IR_DAY, IR_NIGHT, k.current)
  })
  return (
    <group position={CAM_AT}>
      <StaticBatch plain><group {...CAM_SAYS}><primitive object={model} /></group></StaticBatch>
      <object3D ref={eyeRef} name="doorcam-eye" position={eye.at} quaternion={eye.turn} />
    </group>
  )
}
/** (item 1395) where the camera's lens is and how it's turned (a three camera's way: looking along its -z, up as near straight up as that lets it):
 * from its lens's own points and the way they face, a little out of it (its eye before its glass) */
function lensOf(cam: THREE.Object3D) {
  cam.updateMatrixWorld(true)
  const m = cam.getObjectByName('CamLens') as THREE.Mesh, p = m.geometry.attributes.position, n = m.geometry.attributes.normal
  const at = new THREE.Box3().setFromBufferAttribute(p as THREE.BufferAttribute).getCenter(new THREE.Vector3()).applyMatrix4(m.matrixWorld), to = new THREE.Vector3(), v = new THREE.Vector3()
  for (let i = 0; i < n.count; i++) to.add(v.fromBufferAttribute(n, i))
  to.transformDirection(m.matrixWorld)
  at.addScaledVector(to, EYE_OUT)
  const turn = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(at, v.copy(at).add(to), new THREE.Vector3(0, 1, 0)))
  return { at, turn }
}
/** how far before its lens the camera's eye is (its hood's front: 1.4 cm on from the lens since item 1667 shortened the camera, 2.1 before) */
const EYE_OUT = 0.0155
const eyeRef = (o: THREE.Object3D | null) => { DOOR_EYE.o = o }

const floodLit = () => FLOOD_LIT.k
/** how fast the floodlight comes on and goes out (a little under half a second) */
const FLOOD_FADE = 5
/** the floodlight on the shop front's top (entrance.tsx's piece `binflood`) and its glow */
export function BinFlood() {
  const gltf = useGLTF(FLOOD_URL) as unknown as { scene: THREE.Group }
  const { model, look, glowAt } = useMemo(() => {
    const r = gltf.scene.getObjectByName('FloodLight')!.clone(true)
    r.position.set(0, 0, 0)
    r.updateMatrixWorld(true)
    // (its light's marks: its lens's middle, a hair out, and a metre on along its aim)
    const at = (name: string) => r.getObjectByName(name)!.getWorldPosition(new THREE.Vector3())
    const from = at('FloodBeam'), to = at('FloodAim')
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const src = m.material as THREE.MeshStandardMaterial
      m.material = src.name === 'FloodLens' ? LENS_MAT : toonOf(src)
      m.castShadow = false
      m.receiveShadow = m.material !== LENS_MAT
    })
    inkModel(r, (m) => m.material === LENS_MAT, { width: 0.0015, weld: true })
    // (its glow two centimetres before the lens's middle)
    const glowAt = from.clone().lerp(to, 0.02)
    // (item 1712: its glow and star drawn with the other lamps' (decor/lampFlares' FLARE.flood), seen down its beam, less from its side, none
    // from behind it; its lens lit as an LED board is)
    return { model: r, look: { ...FLARE.flood, face: to.clone().sub(from).normalize().toArray() }, glowAt: glowAt.toArray() }
  }, [gltf])
  useEffect(() => () => letGo(gltf.scene, model), [gltf, model])
  const glow = useRef<THREE.Object3D>(null)
  useFlare(glow, look, floodLit)
  // (as the page is at its first frame: a game loaded by night has it on from the start)
  const begun = useRef(false)
  useFrame((_, dt) => {
    const want = litNow() ? 1 : 0, k = FLOOD_LIT.k
    if (!begun.current) { begun.current = true; FLOOD_LIT.k = want }
    else if (k !== want) FLOOD_LIT.k = want > k ? Math.min(1, k + dt * FLOOD_FADE) : Math.max(0, k - dt * FLOOD_FADE)
    LENS_LIT.value = FLOOD_LIT.k
  })
  return (
    <group position={FLOOD_AT}>
      <StaticBatch plain><group {...FLOOD_SAYS}><primitive object={model} /></group></StaticBatch>
      <object3D ref={glow} position={glowAt} />
    </group>
  )
}
