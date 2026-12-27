import { memo, useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useGLTF } from '@react-three/drei'
import { inkTogether } from '@/scene/render/inkHull'

const SCREEN_URL = import.meta.env.BASE_URL + 'models/riceScreen.glb'
useGLTF.preload(SCREEN_URL)
/** its middle's lay and its post's middle along, in the room floor's frame (bar.ts's RICE_MAT, before `slid`): between the mat (from lay 2.68) and the willow's pot (to 2.545) */
const RICE_SCREEN = { lay: 2.62, along: 2.433 }

/**
 * The rice corner's screen (item 2019, the owner's 「這邊增加日式合式小隔板，看起來像是小儲藏間」, his red box along the straw mat's edge toward the willow): the back of a little store
 * for the rice and the sake, from the outer wall to the mat's outer corner: a post, a tie through its head back to the wall with a tag hung from it, 「米・酒」, and
 * between them, breast high, boards with a lattice over them that lets what's behind it through (blender/ricescreen.py). The mat's other long side is the way in,
 * open. Stood in the room floor's frame, as the mat is . One picture, one draw and its line.
 */
export const RiceScreen = memo(function RiceScreen({ slid }: { slid: number }) {
  const gltf = useGLTF(SCREEN_URL)
  const made = useMemo(() => {
    const src = gltf.scene.getObjectByName('RiceScreen') as THREE.Mesh, look = src.material as THREE.MeshStandardMaterial
    const mat = new THREE.MeshToonMaterial({ color: '#ffffff', map: look.map, normalMap: look.normalMap })
    mat.name = 'RiceScreenWood'
    return { shape: src.geometry, mat, ink: inkTogether([new THREE.Mesh(src.geometry)], { width: 0.003, weld: true }) }
  }, [gltf])
  useEffect(() => () => { made.mat.dispose(); made.ink?.geometry.dispose() }, [made])
  return (
    <group name="rice-screen" position={[-RICE_SCREEN.lay, 0, RICE_SCREEN.along + slid]} rotation-y={-Math.PI / 2}>
      <mesh geometry={made.shape} material={made.mat} castShadow receiveShadow />
      {made.ink && <primitive object={made.ink} />}
    </group>
  )
})
