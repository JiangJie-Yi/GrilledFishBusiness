// The cap on the bowl of beaten egg by the stove (item 1972, the owner's 「都沒人在，食材就這樣裸露」: it stood open day and night): bent sugi, 玉子 burnt into it, a gap either side for the
// chopsticks laid across the bowl (blender/prepcare.py's CareEggLid, in the stove's own measure). Hung in the stove's piece (decor/Decor), so it goes where that's moved to.
import { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { NO_RAY } from '@/scene/interact/pickable'
import { inkModel } from '@/scene/render/inkHull'
import { ALONG, GRILL_OFFSET, KITCHEN_DROP, LAY, WORK_TOP } from '@/shops/grill/bar'
import { CARE_URL, careLook } from './PrepCounter'
import { STOVE_AT, STOVE_SCALE } from './Stove'

/** the bowl's middle by the stove's (blender/gasstove.py's EX, EZ) */
const BOWL = new THREE.Vector3(-0.254, 0, -0.068)
/** the stove's own place and turn (kitchen/Stove) */
const AT = new THREE.Vector3().addScaledVector(ALONG, STOVE_AT.along).addScaledVector(LAY, STOVE_AT.lay).setY(GRILL_OFFSET.y - KITCHEN_DROP + WORK_TOP)
const YAW = Math.atan2(-ALONG.x, -ALONG.z)

export function EggLid() {
  const { scene } = useGLTF(CARE_URL) as unknown as { scene: THREE.Group }
  const lid = useMemo(() => {
    const src = scene.getObjectByName('CareEggLid') as THREE.Mesh | undefined, g = new THREE.Group()
    if (!src?.isMesh) return g
    const m = new THREE.Mesh(src.geometry, careLook(scene).of(src.material as THREE.Material))
    m.name = 'egg-lid'
    m.castShadow = m.receiveShadow = true
    m.raycast = NO_RAY
    m.position.copy(BOWL)
    g.add(m)
    inkModel(g, () => false, { width: 0.0014, weld: true })
    return g
  }, [scene])
  return <group position={AT} rotation-y={YAW} scale={STOVE_SCALE}><primitive object={lid} /></group>
}
