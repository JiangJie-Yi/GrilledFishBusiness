// The seasonings' lids on the hearth's ledge (item 1972; blender/ledgelids.py's ledgeLids.glb): nine caps of bent wood, and the nine brass tongues they hang on. Nothing's written on them
// (item 2009, the owner's 「我知道是醬料碟的蓋子，但不用寫上名稱，hover會顯示即可。」): pointed at, on its vessel or hung, or the vessel itself, it says which it is.
// At rest, all on or all hung, one draw a material (a copy of them each way, StaticBatch's homeCopy); by themselves while they're being put on or taken down (lidsStore).
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import type { Seasoning } from '@/data/menu'
import { LID_FROM, LID_SPOTS, LIDS_S, lidAt, lidSway, SWAY_S } from '@/game/service/ledgeLids'
import { SHOP } from '@/game/world/shopState'
import { HOVER } from '@/scene/interact/hoverGlow'
import { aimTip, setTip, whoTold } from '@/scene/interact/hoverTip'
import { NO_RAY } from '@/scene/interact/pickable'
import { tick } from '@/scene/kit/speed'
import { inkModel } from '@/scene/render/inkHull'
import { homeCopy } from '@/scene/render/StaticBatch'
import { reflectStudio, useStudio } from '@/scene/render/studio'
import { TOOL_NAMES } from '@/shops/grill/roasting/tools'
import { LIDS, lidsTick } from './lidsStore'

const URL = import.meta.env.BASE_URL + 'models/ledgeLids.glb'
useGLTF.preload(URL)
const AT = [0, 0, 0, 0]
/** the ledge's top over its middle (blender/ledgelids.py's TOP, blender/grilledfish.py's ledge) */
const LEDGE_TOP = 0.015

/** a lid's there to be pointed at under the ledge only while it hangs there */
const HUNG_RAY = LID_SPOTS.map((_, i) => function (this: THREE.Mesh, r: THREE.Raycaster, hits: THREE.Intersection[]) { if (LIDS.p <= LID_FROM[i]) THREE.Mesh.prototype.raycast.call(this, r, hits) })
/** what's said of the `i`th, pointed at as it hangs, or at its vessel */
const says = (i: number, hung: boolean) => ({ title: TOOL_NAMES[LID_SPOTS[i].of as Seasoning],
  hint: hung ? '碟子的木蓋，收店時蓋回去' : LIDS.p > LID_FROM[i] ? '蓋著木蓋' : SHOP.open ? '老闆調味用的' : '拖到食物上' })
type Pointed = { stopPropagation: () => void; eventObject?: THREE.Object3D; camera?: THREE.Camera; nativeEvent?: Event }
/** only named: whoever's in front of it keeps their own tag, and so does the seasoning itself, pointed at to be taken up (Roasting's); nothing of what a press on it does is changed */
const named = (i: number, hung: boolean) => {
  let mine = false
  const say = (e: Pointed) => {
    if (HOVER.paused) return
    e.stopPropagation()
    if (whoTold()) { mine = false; return }
    if (LIDS.tagged) { if (mine) setTip(null); mine = false; return }
    aimTip(e)
    setTip(says(i, hung))
    mine = true
  }
  return { onPointerOver: say, onPointerMove: say, onPointerOut: () => { if (mine) setTip(null); mine = false } }
}

/** (Roasting's frame) the ledge's middle, and which way it's turned: its x along it, its z out to the cook */
export function LedgeLids({ at, yaw }: { at: THREE.Vector3; yaw: number }) {
  useStudio()
  const { scene } = useGLTF(URL) as unknown as { scene: THREE.Group }
  const frame = useRef<THREE.Group>(null)
  const model = useMemo(() => {
    const root = (scene.getObjectByName('LedgeLids') ?? scene).clone(true), made = new Map<THREE.Material, THREE.Material>()
    root.position.set(0, 0, 0)
    root.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const src = m.material as THREE.MeshStandardMaterial
      let t = made.get(src)
      if (!t) {
        if (/Brass/.test(src.name)) { const b = new THREE.MeshStandardMaterial({ color: src.color.clone(), metalness: 0.7, roughness: 0.35, envMapIntensity: 0.9 }); reflectStudio(b); t = b } else t = new THREE.MeshToonMaterial({ map: src.map ?? null })
        t.name = src.name
        made.set(src, t)
      }
      m.material = t
      m.castShadow = m.receiveShadow = true
      m.raycast = NO_RAY
    })
    // (the pots' own line)
    inkModel(root, () => false, { width: 0.0016, weld: true })
    const lids = LID_SPOTS.map((_, i) => root.getObjectByName(`Lid${i}`)!), tongues = root.getObjectByName('LedgeTongues')!
    /** each where it is `p` s into putting them on; just let go of on their tongues, still swaying `s` s after */
    const lay = (p: number, s = SWAY_S) => {
      const sway = p === 0 ? lidSway(s) : 0
      for (let i = 0; i < lids.length; i++) {
        lidAt(i, p, AT)
        const r = LID_SPOTS[i].r, k = i % 2 ? sway : -0.7 * sway
        // (about its rim on the tongue)
        lids[i].position.set(AT[0], AT[1] + r * (1 - Math.cos(k)), AT[2] + r * Math.sin(k))
        lids[i].rotation.set(AT[3] - k, 0, 0)
      }
    }
    lay(LIDS_S)
    const on = homeCopy(root, [...lids, tongues])
    lay(0)
    const hung = homeCopy(root, [...lids, tongues])
    const now = { as: '' }
    const step = (dt: number) => {
      LIDS.group = frame.current
      lidsTick(dt)
      const s = LIDS.clock - LIDS.hungAt, as = LIDS.p === LIDS_S ? 'on' : LIDS.p === 0 && s >= SWAY_S ? 'hung' : 'going'
      if (as === 'going') lay(LIDS.p, s)
      if (as === now.as) return
      now.as = as
      on.home(false)
      hung.home(false)
      if (as === 'on') on.home(true)
      else if (as === 'hung') hung.home(true)
    }
    return { root, step }
  }, [scene])
  useFrame((_, dt) => model.step(tick(dt)))
  const points = useMemo(() => LID_SPOTS.map((_, i) => [named(i, false), named(i, true)]), [])
  return (
    <group ref={frame} name="ledge-lids" position={[at.x, at.y + LEDGE_TOP, at.z]} rotation-y={yaw}>
      <primitive object={model.root} />
      {LID_SPOTS.map((l, i) => (
        <group key={l.of} position-x={l.x}>
          <mesh visible={false} position-y={(l.on + 0.01) / 2} {...points[i][0]}><cylinderGeometry args={[l.r, l.r, l.on + 0.01, 12]} /></mesh>
          <mesh visible={false} position={[0, l.hung, l.out - 0.015]} rotation-x={Math.PI / 2} raycast={HUNG_RAY[i]} {...points[i][1]}><cylinderGeometry args={[l.r, l.r, 0.045, 12]} /></mesh>
        </group>
      ))}
    </group>
  )
}
