import { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { inkModel } from '@/scene/render/inkHull'
import { mergeByMaterial } from '@/scene/render/StaticBatch'
import { tl, type Lang } from '@/data/i18n'
import { openRedBook } from '@/ui/panels/RedBook'
import { lensOver, tipOver } from '@/shops/grill/bar'
import { getEdit } from '@/shops/grill/edit'

/**
 * The shop's red book (item 1405, the owner's 「底下紅圈放一本紅皮書，裏頭詳細記載著現場客人、外送訂單、外帶客人 的流程。」), from
 * blender/redbook.py: an A5 book bound in red leather, its title in gold (item 1470, the owner's 「紅皮書，營業教戰手則 這樣命名」: 營業教戰守則,
 * as 教戰守則's usually written; 営業心得, the shop playbook), lying on a box on the till counter's low shelf; it glows under the
 * pointer and opens (ui/panels/RedBook) when it's clicked. Drawn in toon, as the boxes it lies among and the register's manual beside it are. In
 * the till's own frame, its foot (the back cover's underside) at the origin's height.
 */
const URL = import.meta.env.BASE_URL + 'models/redBook.glb'

let book: THREE.Object3D | null = null
function bookOf(gltf: { scene: THREE.Group }) {
  if (book) return book
  const root = gltf.scene.clone(true)
  root.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    const src = m.material as THREE.MeshStandardMaterial
    m.material = new THREE.MeshToonMaterial({ color: src.color.clone(), map: src.map })
    m.castShadow = true
    m.receiveShadow = true
  })
  // (its outline as the boxes' is, a little finer: it's thinner than they are)
  inkModel(root, () => false, { width: 0.0012, weld: true })
  book = mergeByMaterial(root)
  return book
}

export function RedBook3D({ lang }: { lang: Lang }) {
  const gltf = useGLTF(URL) as unknown as { scene: THREE.Group }
  const obj = useMemo(() => bookOf(gltf), [gltf])
  const tip = tipOver(tl(lang, '紅皮書：營業教戰守則', '赤本：営業心得', 'The red book: the shop playbook'), tl(lang, '點一下翻閱', 'クリックで読む', 'Click to read'), lensOver)
  return (
    // (handlers on a group round it: a primitive's own aren't attached)
    <group {...tip} onClick={(e) => { e.stopPropagation(); if (!getEdit().on) openRedBook() }}>
      <primitive object={obj} />
    </group>
  )
}
useGLTF.preload(URL)
