// (item 1950) What's over a figure's head, a child of it, kept as high as its words hang just now (edgeAnchor's hangNow).
import { useRef, type ReactNode } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import type { Group } from 'three'
import { hangNow } from './edgeAnchor'

export function Hung({ usual, children }: { usual: number; children: ReactNode }) {
  const g = useRef<Group>(null), camera = useThree((s) => s.camera)
  useFrame(() => { const o = g.current; if (o?.parent) o.position.y = hangNow(o.parent, usual, camera) })
  return <group ref={g} position-y={usual}>{children}</group>
}
