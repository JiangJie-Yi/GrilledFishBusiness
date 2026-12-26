// The seasonings' lids on the hearth's ledge (item 1972; blender/ledgelids.py's ledgeLids.glb): nine caps of bent wood, what's under each burnt into it, and the nine brass tongues they hang on.
// At rest, all on or all hung, one draw a material (a copy of them each way, StaticBatch's homeCopy); by themselves while they're being put on or taken down (lidsStore).
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { LID_SPOTS, LIDS_S, lidAt, lidSway, SWAY_S } from '@/game/service/ledgeLids'
import { NO_RAY } from '@/scene/interact/pickable'
import { tick } from '@/scene/kit/speed'
import { inkModel } from '@/scene/render/inkHull'
import { homeCopy } from '@/scene/render/StaticBatch'
import { reflectStudio, useStudio } from '@/scene/render/studio'
import { LIDS, lidsTick } from './lidsStore'

const URL = import.meta.env.BASE_URL + 'models/ledgeLids.glb'
useGLTF.preload(URL)
const AT = [0, 0, 0, 0]
/** the ledge's top over its middle (blender/ledgelids.py's TOP, blender/grilledfish.py's ledge) */
const LEDGE_TOP = 0.015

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
  return <group ref={frame} name="ledge-lids" position={[at.x, at.y + LEDGE_TOP, at.z]} rotation-y={yaw}><primitive object={model.root} /></group>
}
