import { memo, useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useGLTF } from '@react-three/drei'
import { inkTogether } from '@/scene/render/inkHull'

const SCREEN_URL = import.meta.env.BASE_URL + 'models/riceScreen.glb'
useGLTF.preload(SCREEN_URL)
/** its middle's lay and its kitchen post's middle along, in the room floor's frame (bar.ts's RICE_MAT, before `slid`): between the rice (the sack that leans there from lay
 * 2.598, the mat from 2.678) and the willow (its leaves to 2.559), nothing of either within 6 mm of it (tests/e2e/_2019.mjs, outside git: at 2.568 its leaves
 * are in the lattice, at 2.588 the sack's seam), the store as wide as can be; its post level with the mat's side, its other post 1.145 on (blender/ricescreen.py's
 * LONG), its end within the room's light indoors (to 3.62 along: app/sceneParts' SHOP_INDOORS; past it the post stood in the sun, orange over 0.25 and dark under it) */
const RICE_SCREEN = { lay: 2.58, along: 2.433 }

/**
 * The rice corner's screen (item 2019, the owner's 「這邊增加日式合式小隔板，看起來像是小儲藏間」, his red box along the straw mat's edge toward the willow): the back of a little
 * store for the rice and the sake, from the mat's corner by the kitchen out to the floor's open edge: two posts and a lintel with a tag hung from it, 「米・酒」, and between them,
 * breast high, boards with a lattice over them that lets what's behind it through (blender/ricescreen.py). The mat's long side is the way in, open. Stood in the room floor's
 * frame, as the mat is. One picture, one draw and its line.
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
