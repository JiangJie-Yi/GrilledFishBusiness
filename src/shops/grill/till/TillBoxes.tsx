import { useMemo, type ReactNode } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { inkModel } from '@/scene/render/inkHull'
import { StaticBatch, mergeByMaterial } from '@/scene/render/StaticBatch'
import type { Lang } from '@/data/i18n'
import { openRegisterManual } from '@/ui/panels/RegisterManual'
import { tipOver } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'

/**
 * The till counter's low shelf, from blender/tillboxes.py: cardboard boxes of supplies (paper bags, napkins, till rolls, coasters, chopsticks), each
 * its own board and tape, and on the biggest the register's
 * operating manual, which opens when it's clicked. In the till's own frame.
 */
const URL = import.meta.env.BASE_URL + 'models/tillboxes.glb'
/** the parts too small or too flat for an ink line: the printing, the tape, the cover's band and drawing */
const UNINKED = /(Label|Sub|Up|Seam|Tape|Band|Title|Foot|Pic|Staple|Stamp)/

/** the model, cut into its three pieces once: each box (and its tape and printing) and the manual, so each can be moved on its own */
export const BOXES = ['bags', 'napkins', 'rolls', 'coasters', 'chopsticks'] as const
export type TillPart = (typeof BOXES)[number] | 'manual'
/** (item 1131) each drawn this much of its model's size, about the middle of its foot: they were 1.3 to 1.7 times a carton of their sort
 * (in metres in the till's frame, the bar's, 2 to the world) and the manual an A3 binder 4.7 cm thick; what lies on another (the coasters
 * on the till rolls, the manual on the bags) let down with the top it's on (`ON`) */
export const BOX_SIZE: Record<TillPart, number> = { bags: 0.7, napkins: 0.65, rolls: 0.72, coasters: 0.85, chopsticks: 0.85, manual: 0.8 }
const ON: Partial<Record<TillPart, TillPart>> = { coasters: 'rolls', manual: 'bags' }
let pieces: Record<TillPart, THREE.Object3D> | null = null
function piecesOf(gltf: { scene: THREE.Group }) {
  if (pieces) return pieces
  const { boxes, manual } = (() => {
    const root = gltf.scene.clone(true)
    const toon = new Map<THREE.Material, THREE.Material>()
    root.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const src = m.material as THREE.MeshStandardMaterial
      let t = toon.get(src)
      if (!t) {
        t = new THREE.MeshToonMaterial({ color: src.color.clone(), map: src.map })
        // (the printing: one picture of all of it (TillBoxPrint), on quads a hair proud of the boards, its letters the picture's alpha: cut out by
        // it (alphaTest), not blended (item 574's till region: blended, each box's printing was drawn by itself, six of them; cut out, solid, the
        // room's merge draws them together; their alpha's all but on or off, 4% of it in between))
        if (src.transparent) Object.assign(t, { alphaTest: 0.5, side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })
        toon.set(src, t)
      }
      m.material = t
      m.castShadow = !UNINKED.test(m.name)
      m.receiveShadow = true
    })
    inkModel(root, (m) => UNINKED.test(m.name), { width: 0.0018, weld: true })
    // (the manual comes away from the boxes: it's handled on its own, the boxes are batched)
    const manual = root.getObjectByName('TillManual')!
    manual.removeFromParent()
    return { boxes: root, manual }
  })()
  const out = { manual } as Record<TillPart, THREE.Object3D>
  for (const k of BOXES) out[k] = new THREE.Group()
  // (each box with everything on it: its name, TillBox<Name>, starts every part of it)
  // (they hang under the model's own root node, TillBoxes, not straight under the scene: looked for there)
  const holder = boxes.getObjectByName('TillBoxes') ?? boxes
  for (const o of [...holder.children]) {
    const k = BOXES.find((b) => o.name.startsWith('TillBox' + b[0].toUpperCase() + b.slice(1)))
    if (k) out[k].add(o)
  }
  pieces = out
  return pieces
}

/** a piece's box in the till's frame (its parent's, attached or not), from its meshes' own boxes */
function tillBox(o: THREE.Object3D) {
  o.updateWorldMatrix(true, true)
  const inv = new THREE.Matrix4().copy(o.parent?.matrixWorld ?? new THREE.Matrix4()).invert(), b = new THREE.Box3(), m = new THREE.Matrix4()
  o.traverse((q) => {
    const g = (q as THREE.Mesh).geometry
    if (!(q as THREE.Mesh).isMesh || !g) return
    if (!g.boundingBox) g.computeBoundingBox()
    b.union(g.boundingBox!.clone().applyMatrix4(m.multiplyMatrices(inv, q.matrixWorld)))
  })
  return b
}
/** (item 1131) where each piece's foot's middle is in the till's frame, and how far down it's let with the box it lies on */
const FEET = new Map<TillPart, { at: [number, number, number]; back: [number, number, number] }>()
function footOf(gltf: { scene: THREE.Group }, part: TillPart) {
  let f = FEET.get(part)
  if (f) return f
  const ps = piecesOf(gltf), b = tillBox(ps[part]), on = ON[part]
  const lift = on ? (() => { const u = tillBox(ps[on]); return (u.max.y - u.min.y) * (BOX_SIZE[on] - 1) })() : 0
  const x = (b.min.x + b.max.x) / 2, z = (b.min.z + b.max.z) / 2
  f = { at: [x, b.min.y + lift, z], back: [-x, -b.min.y, -z] }
  FEET.set(part, f)
  return f
}

/** one piece of the shelf's things: a box, or the manual (which opens when it's clicked) */
export function TillBoxes({ part, lang }: { part: TillPart; lang: Lang }) {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  // (where its foot is, before it's drawn anywhere; then each piece drawn a few parts at a time)
  const foot = useMemo(() => footOf(gltf, part), [gltf, part])
  const obj = useMemo(() => mergeByMaterial(piecesOf(gltf)[part]), [gltf, part])
  const sized = (inner: ReactNode) => <group position={foot.at}><group scale={BOX_SIZE[part]}><group position={foot.back}>{inner}</group></group></group>
  if (part !== 'manual') return sized(<StaticBatch><primitive object={obj} /></StaticBatch>)
  const tip = lang === 'ja' ? tipOver('レジスター取扱説明書', 'クリックで読む') : tipOver('收銀機操作說明書', '點一下翻閱')
  return sized(
    // (handlers on a group round it: a primitive's own aren't attached)
    <group {...tip} onClick={(e) => { e.stopPropagation(); if (!getEdit().on) openRegisterManual() }}>
      <primitive object={obj} />
    </group>,
  )
}
useGLTF.preload(URL)
