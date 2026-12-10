import { useMemo, useRef, type RefObject } from 'react'
import { createPortal, useFrame, useThree, type ThreeElements } from '@react-three/fiber'
import * as THREE from 'three'

/**
 * A point light that hangs in the scene itself, following a mark where it's placed: so hiding what it's in doesn't take it away. A piece
 * kept out of sight until it's been measured (Movable) hid its light with it, and the scene's count of lights changed as it came back: every
 * material compiled meanwhile was compiled again, about seventy programs kept for nothing. Its intensity and the rest are its own, set
 * through `light` as before.
 */
export function AnchoredLight({ light, position, ...props }: { light?: RefObject<THREE.PointLight | null>; position: [number, number, number] } & Omit<ThreeElements['pointLight'], 'position' | 'ref'>) {
  const mark = useRef<THREE.Group>(null)
  const own = useRef<THREE.PointLight>(null)
  const scene = useThree((s) => s.scene)
  useFrame(() => {
    const m = mark.current, l = own.current
    if (!m || !l) return
    m.getWorldPosition(l.position)
  })
  return (
    <>
      <group ref={mark} position={position} />
      {createPortal(<pointLight ref={(l: THREE.PointLight | null) => { own.current = l; if (light) light.current = l }} {...props} />, scene)}
    </>
  )
}

/**
 * The same for a spot light, thrown from `position` toward `aim`, both in the frame it's put in, its aim in the scene with it. (item 1451: the
 * exit sign's and the altar's lights were hidden with the wall they're on as the camera went round behind it, and every lit material was
 * linked again there and then: a frame of seconds.)
 */
export function AnchoredSpot({ position, aim, ...props }: { position: [number, number, number]; aim: [number, number, number] } & Omit<ThreeElements['spotLight'], 'position' | 'target' | 'ref'>) {
  const from = useRef<THREE.Group>(null), to = useRef<THREE.Group>(null)
  const own = useRef<THREE.SpotLight>(null)
  const target = useMemo(() => new THREE.Object3D(), [])
  const scene = useThree((s) => s.scene)
  useFrame(() => {
    const f = from.current, t = to.current, l = own.current
    if (!f || !t || !l) return
    f.getWorldPosition(l.position)
    t.getWorldPosition(target.position)
  })
  return (
    <>
      <group ref={from} position={position} />
      <group ref={to} position={aim} />
      {createPortal(<><primitive object={target} /><spotLight ref={own} target={target} {...props} /></>, scene)}
    </>
  )
}
